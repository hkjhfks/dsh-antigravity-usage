import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { UsageIndexer, normalizeDshSessionRevision } from '../lib/indexer.js'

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
  const total = chunks.reduce((a, c) => a + c.length, 0)
  const out = new Uint8Array(total)
  let off = 0
  for (const c of chunks) { out.set(c, off); off += c.length }
  return out
}
const fVarint = (f, v) => concatBytes(encodeVarint((f << 3) | 0), encodeVarint(v))
const fBytes = (f, b) => concatBytes(encodeVarint((f << 3) | 2), encodeVarint(b.length), b)
const fStr = (f, s) => fBytes(f, new TextEncoder().encode(s))
const encDur = (s) => concatBytes(fVarint(1, s), fVarint(2, 0))

function createSampleDb(dbPath, { tsSec, input = 5000, cacheRead = 45000, output = 1000, textOut = 600, thought = 400, model = 'gemini-4-hydrogen', label = 'Gemini 4 Hydrogen (High)' }) {
  const db = new DatabaseSync(dbPath)
  db.exec(`
    CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, status INTEGER, metadata BLOB);
    CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB, size INTEGER);
  `)
  const stepMeta = concatBytes(fBytes(1, encDur(tsSec)), fBytes(7, encDur(tsSec + 6)))
  db.prepare('INSERT INTO steps VALUES (1, 1, 3, ?)').run(stepMeta)
  db.prepare('INSERT INTO steps VALUES (2, 15, 3, ?)').run(stepMeta)

  const usage = concatBytes(fVarint(2, input), fVarint(3, output), fVarint(5, cacheRead), fVarint(9, thought), fVarint(10, textOut))
  const grp = fBytes(1, concatBytes(fStr(1, 'Chat Messages'), fVarint(3, input + cacheRead)))
  const cwm = concatBytes(fVarint(1, input + cacheRead), fVarint(2, 512000), fBytes(3, grp))
  const chat = concatBytes(
    fBytes(4, usage),
    fBytes(9, fBytes(10, cwm)),
    fBytes(11, encDur(2)),
    fBytes(12, encDur(4)),
    fStr(19, model),
    fStr(21, label),
  )
  const blob = concatBytes(fBytes(1, chat), fVarint(2, 2))
  db.prepare('INSERT INTO gen_metadata VALUES (0, ?, ?)').run(blob, blob.length)
  db.close()
}

describe('UsageIndexer & Aggregator end-to-end', () => {
  it('fuses ACP SQLite + DSH other-model sessions without double-counting, supports local CLI toggle & quota estimates', async () => {
    const root = mkdtempSync(join(tmpdir(), 'dsh-usage-idx-'))
    try {
      const dshHome = join(root, 'dsh-home')
      const acpHome = join(dshHome, 'cache', 'antigravity-acp')
      const acpConvDir = join(acpHome, 'agy', 'conversations')
      const cliDir = join(root, 'local-cli')
      const cliConvDir = join(cliDir, 'conversations')
      mkdirSync(acpConvDir, { recursive: true })
      mkdirSync(cliConvDir, { recursive: true })

      const nowSec = Math.floor(Date.now() / 1000) - 120
      const acpUuid = '11111111-1111-1111-1111-111111111111'
      const cliUuid = '22222222-2222-2222-2222-222222222222'
      const oldUuid = '33333333-3333-3333-3333-333333333333'

      createSampleDb(join(acpConvDir, `${acpUuid}.db`), { tsSec: nowSec })
      createSampleDb(join(acpConvDir, `${oldUuid}.db`), { tsSec: nowSec - 6 * 3600 })
      createSampleDb(join(cliConvDir, `${cliUuid}.db`), { tsSec: nowSec - 60, model: 'gemini-4-neon', label: 'Gemini 4 Neon (High)' })
      const sumDb = new DatabaseSync(join(cliDir, 'conversation_summaries.db'))
      sumDb.exec('CREATE TABLE conversation_summaries (conversation_id TEXT, title TEXT, preview TEXT, workspace_uris TEXT);')
      sumDb.prepare('INSERT INTO conversation_summaries VALUES (?, ?, ?, ?)').run(
        cliUuid,
        'Local CLI Session Title',
        '',
        '["file:///root/cli-workspace"]',
      )
      sumDb.close()

      writeFileSync(
        join(acpHome, 'session-index.json'),
        JSON.stringify({
          'dsh-sess-acp': {
            acpSessionId: acpUuid,
            accountId: 'default',
            engineMode: 'native',
            sessionCwd: '/root/project-alpha',
            updatedAt: Date.now(),
          },
        }),
      )

      // Mock DSH sessionPersistence with 1 ACP session (must NOT double count!) and 1 DeepSeek session
      const dshEventsById = {
        'dsh-sess-acp': [
          { type: 'session/title', seq: 0, time: nowSec * 1000, data: { title: 'ACP Refactor Task' } },
          { type: 'request/header', seq: 1, time: nowSec * 1000, data: { header: { config: { provider: 'antigravity', model: 'gemini-4-hydrogen' } } } },
          { type: 'assistant/message', seq: 2, time: nowSec * 1000 + 5000, data: { turn: 1, step: 1, usage: { inputTokens: 5000, outputTokens: 1000, cacheReadTokens: 45000 } } },
        ],
        'dsh-sess-deepseek': [
          { type: 'session/title', seq: 0, time: nowSec * 1000, data: { title: 'DeepSeek Quick Check' } },
          { type: 'request/header', seq: 1, time: nowSec * 1000, data: { header: { config: { provider: 'my-cpa', model: 'cn:deepseek-v4.1-flash' } } } },
          { type: 'step/start', seq: 2, time: nowSec * 1000, data: { turn: 1, step: 1 } },
          { type: 'assistant/message', seq: 3, time: nowSec * 1000 + 2000, data: { turn: 1, step: 1, usage: { inputTokens: 2000, outputTokens: 500, cacheReadTokens: 8000 } } },
        ],
      }

      const mockPersistence = {
        async list() {
          return [
            { header: { id: 'dsh-sess-acp', createdAt: nowSec * 1000, cwd: '/root/project-alpha' }, revision: 'rev-1' },
            { header: { id: 'dsh-sess-deepseek', createdAt: nowSec * 1000, cwd: '/root/project-beta' }, revision: 'rev-1' },
          ]
        },
        async open(id) {
          const evs = dshEventsById[id] || []
          return {
            async read(offset = 0, length = 500) {
              return { events: evs.slice(offset, offset + length) }
            },
            async close() {},
          }
        },
      }

      const resetIso = new Date(Date.now() + 3 * 3600_000).toISOString()
      const mockAcpRemote = {
        status: () => ({
          home: acpHome,
          contextWindow: 512_000,
          accounts: [{ id: 'default', label: 'Primary', email: 'me@example.com', geminiDir: acpHome, enabled: true, subscriptionTier: 'PRO' }],
        }),
        accounts: async () => [{ id: 'default', label: 'Primary', email: 'me@example.com', geminiDir: acpHome, enabled: true, subscriptionTier: 'PRO' }],
        quota: async () => ({
          groups: [
            {
              kind: 'gemini',
              name: 'Gemini Models',
              buckets: [
                { id: '5h', name: '5h', window: '5h', remainingFraction: 0.9, resetTime: resetIso },
                { id: 'weekly', name: 'Weekly', window: 'weekly', remainingFraction: 0.95, resetTime: new Date(Date.now() + 5 * 86_400_000).toISOString() },
              ],
            },
          ],
        }),
      }

      const indexer = new UsageIndexer({
        dshHome,
        getAcpRemote: () => mockAcpRemote,
        getSessionPersistence: () => mockPersistence,
      })
      indexer.saveSettings({ localAgyCliDir: cliDir, mergeLocalAgyCli: false })

      const ov = await indexer.getOverview({ range: '30d' })
      // 2 ACP calls (2 * 51,000 tok) + 1 DeepSeek call (10,500 tok) = 3 calls, 112,500 tok (no double count, no CLI yet)
      assert.equal(ov.kpis.totalCalls, 3)
      assert.equal(ov.kpis.totalSessions, 3)
      assert.equal(ov.kpis.totalTokens, 112_500)
      assert.equal(ov.projectRanking.length, 3)
      assert.ok(ov.projectRanking.some((p) => p.projectName === 'project-alpha'))
      assert.equal(ov.sessions.find((s) => s.dshSessionId === 'dsh-sess-acp')?.title, 'ACP Refactor Task')

      // Enable local CLI merge -> now 4 calls, 4 sessions, real CLI title & workspace, AND merged into default account's quota cycle!
      indexer.saveSettings({ mergeLocalAgyCli: true })
      const ovWithCli = await indexer.getOverview({ range: '30d' })
      assert.equal(ovWithCli.kpis.totalCalls, 4)
      assert.equal(ovWithCli.kpis.totalSessions, 4)
      const cliSess = ovWithCli.sessions.find((s) => s.acpSessionId === cliUuid)
      assert.equal(cliSess?.title, 'Local CLI Session Title')
      assert.equal(cliSess?.projectName, 'cli-workspace')

      // Session dock for ACP session
      const dock = await indexer.getSessionDock('dsh-sess-acp')
      assert.equal(dock.active, true)
      assert.equal(dock.calls, 1)
      assert.equal(dock.usage.total, 51_000)
      assert.equal(dock.context.used, 50_000)
      assert.equal(dock.context.groups.length, 1)

      // Models & Speed
      const ms = await indexer.getModelsAndSpeed({ range: '30d' })
      assert.equal(ms.models.length, 3)
      assert.ok(ms.speedRows.length >= 2)
      assert.equal(ms.roi.planId, 'pro')

      // Requests
      const reqs = await indexer.getRequests({ range: '30d' })
      assert.equal(reqs.total, 4)

      // Quota report before CLI merge -> then toggle mergeLocalAgyCli -> calibration must reset cleanly (no stale anchor spike)
      indexer.saveSettings({ mergeLocalAgyCli: false })
      const qrBefore = await indexer.getQuotaReport(false)
      const est5hBefore = qrBefore.accounts[0].groups[0].buckets[1].tokenEstimate
      assert.equal(est5hBefore.cycleTokensUsed, 51_000)

      indexer.saveSettings({ mergeLocalAgyCli: true })
      // Quota report: includes BOTH ACP call (51,000) and merged local CLI call (51,000) in Gemini 5h cycle = 102,000 + USD API cost!
      const qr = await indexer.getQuotaReport(false)
      assert.equal(qr.acpAvailable, true)
      assert.equal(qr.accounts.length, 1)
      assert.equal(qr.accounts[0].groups[0].buckets.length, 2)
      assert.equal(qr.accounts[0].groups[0].buckets[0].window, 'weekly')
      assert.equal(qr.accounts[0].groups[0].buckets[1].window, '5h')
      const est5h = qr.accounts[0].groups[0].buckets[1].tokenEstimate
      assert.equal(est5h.cycleTokensUsed, 102_000)
      assert.ok(est5h.cycleCostUsd > 0, '5h cycleCostUsd should include ACP + merged CLI API cost')
      // Hydrogen (5k*1.5 + 45k*0.075 + 1k*7.5)/1e6 = 0.018375; Neon = 2x = 0.03675; sum = 0.055125
      assert.ok(Math.abs(est5h.cycleCostUsd - 0.0551) < 0.001)
      assert.ok(Math.abs(est5h.estTotalCostUsd - 0.5513) < 0.005, `expected clean 10x of $0.0551, got ${est5h.estTotalCostUsd}`)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('ignores global corpusRevision changes on legacy (<v4) DSH sessions while still re-indexing real file edits', async () => {
    const hashA = 'a'.repeat(64)
    const hashB = 'b'.repeat(64)
    assert.equal(
      normalizeDshSessionRevision(`64513:1525570:190233:1790315166904838605:1790315166904838605:${hashA}`),
      '64513:1525570:190233:1790315166904838605:1790315166904838605:legacy',
    )
    assert.equal(
      normalizeDshSessionRevision('64513:1527598:440623:1796688025634115868:1796688025634115868'),
      '64513:1527598:440623:1796688025634115868:1796688025634115868',
    )
    assert.equal(normalizeDshSessionRevision('rev-1'), 'rev-1')

    const root = mkdtempSync(join(tmpdir(), 'dsh-usage-rev-'))
    try {
      const dshHome = join(root, 'dsh-home')
      mkdirSync(dshHome, { recursive: true })
      const nowMs = Date.now()
      const legacyCount = 10

      let currentHash = hashA
      let activeV4Size = 1000
      let legacy0Size = 2000
      let legacy1Migrated = false
      const openCounts = new Map()

      const makeEvents = (title, tokens) => [
        { type: 'session/title', seq: 0, time: nowMs - 10_000, data: { title } },
        { type: 'request/header', seq: 1, time: nowMs - 10_000, data: { header: { config: { provider: 'my-cpa', model: 'cn:deepseek-v4.1-flash' } } } },
        { type: 'assistant/message', seq: 2, time: nowMs - 9_000, data: { turn: 1, step: 1, usage: { inputTokens: tokens, outputTokens: 100, cacheReadTokens: 0 } } },
      ]

      const mockPersistence = {
        async list() {
          const items = [
            {
              header: { id: 'session-active-v4', createdAt: nowMs - 1_000, cwd: '/root/proj' },
              revision: `64513:900001:${activeV4Size}:1796707227960101897:1796707227960101897`,
            },
          ]
          for (let i = 0; i < legacyCount; i += 1) {
            const size = i === 0 ? legacy0Size : 2000 + i
            const baseRev = `64513:${100000 + i}:${size}:1788195571903035060:1788195571903035060`
            items.push({
              header: { id: `legacy-${i}`, createdAt: nowMs - 86_400_000 - i * 1000, cwd: '/root/proj' },
              revision: i === 1 && legacy1Migrated ? `64513:999001:3333:1796708000000000000:1796708000000000000` : `${baseRev}:${currentHash}`,
            })
          }
          return items
        },
        async open(id) {
          openCounts.set(id, (openCounts.get(id) || 0) + 1)
          const evs =
            id === 'session-active-v4'
              ? makeEvents('Active V4', activeV4Size)
              : id === 'legacy-0'
                ? makeEvents('Legacy 0', legacy0Size)
                : makeEvents(id, 500)
          return {
            async read(offset = 0, length = 500) {
              return { events: evs.slice(offset, offset + length) }
            },
            async close() {},
          }
        },
      }

      let clockMs = nowMs
      const indexer = new UsageIndexer({
        dshHome,
        getSessionPersistence: () => mockPersistence,
        now: () => clockMs,
      })

      // Cold rebuild indexes initial 6 sessions synchronously, then drains remaining 5 in background backfill
      const rebuilt = await indexer.rebuildIndex()
      assert.equal(rebuilt.indexedDshSessions, 6)
      assert.equal(rebuilt.backfillPending, 5)
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const snap = await indexer.getOverview({ range: 'all' })
        if (snap.backfillPending === 0) break
        await new Promise((r) => setTimeout(r, 100))
      }
      const afterCold = await indexer.getOverview({ range: 'all' })
      assert.equal(afterCold.backfillPending, 0)
      assert.equal(indexer.getIndexStats().indexedDshSessions, 1 + legacyCount)
      openCounts.clear()

      // Active v4 session updates after 30s cooldown -> corpusRevision hash flips from hashA to hashB for all 10 legacy sessions
      clockMs += 31_000
      activeV4Size = 1500
      currentHash = hashB
      const ov1 = await indexer.getOverview({ range: 'all' })
      assert.equal(ov1.backfillPending, 0)
      assert.equal(openCounts.get('session-active-v4'), 1)
      for (let i = 0; i < legacyCount; i += 1) {
        assert.equal(openCounts.get(`legacy-${i}`) ?? 0, 0, `legacy-${i} should not re-read when only corpusHash changed`)
      }

      // A genuine edit to legacy-0 (size changes) and migration of legacy-1 to v4 after 30s cooldown MUST trigger re-indexing
      openCounts.clear()
      clockMs += 31_000
      legacy0Size = 2500
      legacy1Migrated = true
      const ov2 = await indexer.getOverview({ range: 'all' })
      assert.equal(ov2.backfillPending, 0)
      assert.equal(openCounts.get('legacy-0'), 1)
      assert.equal(openCounts.get('legacy-1'), 1)
      assert.equal(openCounts.get('legacy-2') ?? 0, 0)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
