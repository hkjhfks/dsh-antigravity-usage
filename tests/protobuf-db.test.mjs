import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import {
  decodeGenMetadataBlob,
  decodeStepMetadataBlob,
  normalizeModelIdentity,
} from '../lib/protobuf.js'
import {
  readAgySessionContextDetail,
  readAgySessionDb,
  statDbSignature,
} from '../lib/agy-db.js'

// --- Minimal Protobuf encoder for realistic test fixtures ---
function encodeVarint(num) {
  let n = BigInt(num)
  const out = []
  do {
    let b = Number(n & 0x7fn)
    n >>= 7n
    if (n > 0n) b |= 0x80
    out.push(b)
  } while (n > 0n)
  return Uint8Array.from(out)
}

function concatBytes(...chunks) {
  const total = chunks.reduce((acc, c) => acc + c.length, 0)
  const out = new Uint8Array(total)
  let off = 0
  for (const c of chunks) {
    out.set(c, off)
    off += c.length
  }
  return out
}

function fVarint(field, val) {
  return concatBytes(encodeVarint((field << 3) | 0), encodeVarint(val))
}

function fBytes(field, bytes) {
  return concatBytes(encodeVarint((field << 3) | 2), encodeVarint(bytes.length), bytes)
}

function fStr(field, str) {
  return fBytes(field, new TextEncoder().encode(str))
}

function encodeDuration(sec, nanos = 0) {
  return concatBytes(fVarint(1, sec), fVarint(2, nanos))
}

function buildGenBlob({
  stepIndices = [5],
  input = 1200,
  output = 800,
  cacheWrite = 0,
  cacheRead = 18000,
  thought = 300,
  textOut = 500,
  used = 24000,
  max = 512000,
  ttftSec = 2,
  streamSec = 5,
  rawModel = 'gemini-4-hydrogen',
  label = 'Gemini 4 Hydrogen (XHigh)',
  groups = [
    { label: 'System Prompt', tokens: 6000, children: [{ label: 'core-system', tokens: 4000 }, { label: 'rules', tokens: 2000 }] },
    { label: 'Tools', tokens: 8000, children: [{ label: 'run_command', tokens: 5000 }, { label: 'read_file', tokens: 3000 }] },
    { label: 'Chat Messages', tokens: 10000, children: [{ label: 'turn-1', tokens: 10000 }] },
  ],
} = {}) {
  const usageMsg = concatBytes(
    fVarint(1, 412),
    fVarint(2, input),
    fVarint(3, output),
    fVarint(4, cacheWrite),
    fVarint(5, cacheRead),
    fStr(7, 'resp-1'),
    fVarint(9, thought),
    fVarint(10, textOut),
  )
  const groupMsgs = groups.map((g) => {
    const childMsgs = (g.children || []).map((ch) => fBytes(5, concatBytes(fStr(1, ch.label), fVarint(3, ch.tokens))))
    // Real agy 1.5 wire format: group f3=1 (flag) and f4=tokens
    return fBytes(1, concatBytes(fStr(1, g.label), fVarint(3, 1), fVarint(4, g.tokens), ...childMsgs))
  })
  const breakdownMsg = concatBytes(...groupMsgs)
  const cwmMsg = concatBytes(fVarint(1, used), fVarint(2, max), fBytes(3, breakdownMsg))
  const startMsg = fBytes(10, cwmMsg)
  const chatMsg = concatBytes(
    fVarint(3, 412),
    fBytes(4, usageMsg),
    fBytes(9, startMsg),
    fBytes(11, encodeDuration(ttftSec, 500_000_000)),
    fBytes(12, encodeDuration(streamSec, 0)),
    fStr(19, rawModel),
    fStr(21, label),
  )
  const stepPacked = concatBytes(...stepIndices.map((i) => encodeVarint(i)))
  return concatBytes(fBytes(1, chatMsg), fBytes(2, stepPacked))
}

function buildStepMeta(startSec, endSec) {
  return concatBytes(
    fBytes(1, encodeDuration(startSec, 0)),
    fBytes(7, encodeDuration(endSec, 0)),
  )
}

describe('protobuf & agy-db', () => {
  it('decodes gen_metadata including breakdown groups, optional children, durations, and model identity', () => {
    const blob = buildGenBlob()
    const compact = decodeGenMetadataBlob(blob, { includeBreakdownGroups: true, includeBreakdownChildren: false })
    assert.ok(compact)
    assert.deepEqual(compact.stepIndices, [5])
    assert.equal(compact.usage.inputTokens, 1200)
    assert.equal(compact.usage.cachedReadTokens, 18000)
    assert.equal(compact.usage.outputTokens, 800)
    assert.equal(compact.usage.thoughtTokens, 300)
    assert.equal(compact.usage.textOutTokens, 500)
    assert.equal(compact.ttftSeconds, 2.5)
    assert.equal(compact.streamSeconds, 5)
    assert.equal(compact.wallSeconds, 7.5)
    assert.equal(compact.rawModel, 'gemini-4-hydrogen')
    assert.equal(compact.label, 'Gemini 4 Hydrogen (XHigh)')
    assert.equal(compact.context.usedTokens, 24000)
    assert.equal(compact.context.maxTokens, 512000)
    assert.equal(compact.context.groups.length, 3)
    assert.equal(compact.context.groups[0].children, undefined)

    const detailed = decodeGenMetadataBlob(blob, { includeBreakdownGroups: true, includeBreakdownChildren: true })
    assert.equal(detailed.context.groups[0].children.length, 2)
    assert.equal(detailed.context.groups[0].children[0].label, 'core-system')
    assert.equal(detailed.context.groups[0].children[0].tokens, 4000)

    const ident = normalizeModelIdentity(compact.rawModel, compact.label)
    assert.equal(ident.model, 'gemini-4-hydrogen')
    assert.equal(ident.effort, 'xhigh')
  })

  it('decodes steps.metadata timestamps cleanly', () => {
    const meta = buildStepMeta(1765100000, 1765100012)
    const dec = decodeStepMetadataBlob(meta)
    assert.ok(dec)
    assert.equal(dec.startSec, 1765100000)
    assert.equal(dec.endSec, 1765100012)
  })

  it('enforces lock-safe SQLite signature modes (0-byte skip, immutable, WAL+SHM ro, WAL-without-SHM skip)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-usage-sig-'))
    try {
      const zeroPath = join(dir, 'zero.db')
      writeFileSync(zeroPath, '')
      assert.equal(statDbSignature(zeroPath)?.mode, 'skip')

      const okPath = join(dir, 'ok.db')
      const db = new DatabaseSync(okPath)
      db.exec('CREATE TABLE t (x INT);')
      db.close()
      assert.equal(statDbSignature(okPath)?.mode, 'immutable')

      writeFileSync(`${okPath}-wal`, 'nonempty-wal')
      assert.equal(statDbSignature(okPath)?.mode, 'skip')

      writeFileSync(`${okPath}-shm`, 'shm-bytes')
      assert.equal(statDbSignature(okPath)?.mode, 'ro')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('streams SQLite DB into session summary, tool timing, compaction detection, and on-demand context detail', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-usage-db-'))
    try {
      const dbPath = join(dir, 'sess-1.db')
      const db = new DatabaseSync(dbPath)
      db.exec(`
        CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, status INTEGER, metadata BLOB);
        CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB, size INTEGER);
      `)
      const insStep = db.prepare('INSERT INTO steps (idx, step_type, status, metadata) VALUES (?, ?, ?, ?)')
      const insGen = db.prepare('INSERT INTO gen_metadata (idx, data, size) VALUES (?, ?, ?)')

      // Turn 1: user step (idx 1), model step (idx 2), tool step (idx 3, 4s), model step (idx 4)
      insStep.run(1, 1, 3, buildStepMeta(1765100000, 1765100000))
      insStep.run(2, 15, 3, buildStepMeta(1765100001, 1765100009))
      insStep.run(3, 8, 3, buildStepMeta(1765100009, 1765100013)) // 4000ms tool step
      insStep.run(4, 15, 3, buildStepMeta(1765100014, 1765100022))

      const g1 = buildGenBlob({ stepIndices: [2], used: 50000, input: 2000, cacheRead: 48000, output: 1000, textOut: 600, thought: 400 })
      // Simulate compaction drop 50k -> 20k on step 4
      const g2 = buildGenBlob({ stepIndices: [4], used: 20000, input: 1000, cacheRead: 19000, output: 900, textOut: 500, thought: 400 })
      insGen.run(0, g1, g1.length)
      insGen.run(1, g2, g2.length)
      db.close()

      const res = readAgySessionDb(dbPath, {
        acpSessionId: 'sess-1',
        dshSessionId: 'dsh-1',
        source: 'dsh-acp',
        accountId: 'acc-main',
        accountLabel: 'Main',
        sessionTitle: 'Test Chat',
        projectPath: '/root/my-proj',
      })
      assert.ok(res)
      assert.equal(res.calls.length, 2)
      assert.equal(res.session.turns, 1)
      assert.equal(res.session.calls, 2)
      assert.equal(res.session.toolMs, 4000)
      assert.equal(res.session.llmMs, 15000)
      assert.equal(res.session.compactionCount, 1)
      assert.equal(res.session.contextUsed, 20000)
      assert.equal(res.session.contextGroups.length, 3)
      assert.equal(res.calls[0].timestamp, 1765100001000)
      assert.equal(res.calls[1].compactedBefore, true)

      const detail = readAgySessionContextDetail(dbPath, {
        sessionId: 'dsh-1',
        acpSessionId: 'sess-1',
        source: 'dsh-acp',
        accountLabel: 'Main',
      })
      assert.ok(detail)
      assert.equal(detail.used, 20000)
      assert.equal(detail.groups.length, 3)
      assert.ok(detail.groups.some((g) => g.children && g.children.length > 0))
      assert.equal(detail.timeline.length, 2)
      assert.equal(detail.timeline[1].compacted, true)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
