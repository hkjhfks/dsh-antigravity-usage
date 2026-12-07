import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { evaluateDegradeFingerprint, isGemini4Flagship } from '../lib/degrade.js'

describe('5-dimensional ACP shadow-degradation fingerprint', () => {
  it('skips non-Gemini-4 models', () => {
    assert.equal(isGemini4Flagship('claude-sonnet-5-5'), false)
    assert.equal(isGemini4Flagship('gemini-4-hydrogen'), true)
    const res = evaluateDegradeFingerprint({
      model: 'claude-sonnet-5-5',
      effort: 'high',
      step: {
        inputTokens: 128000,
        outputTokens: 500,
        cachedReadTokens: 0,
        thoughtTokens: 0,
        textOutTokens: 500,
        ttftSeconds: 1,
        streamSeconds: 1,
        wallSeconds: 2,
      },
      cwmEstTokens: 160000,
    })
    assert.equal(res.evaluated, false)
    assert.equal(res.degraded, false)
  })

  it('flags context_truncated immediately on its own', () => {
    const res = evaluateDegradeFingerprint({
      model: 'gemini-4-argon',
      effort: 'high',
      step: {
        inputTokens: 127997,
        outputTokens: 200,
        cachedReadTokens: 0,
        thoughtTokens: 100,
        textOutTokens: 100,
        ttftSeconds: 3,
        streamSeconds: 2,
        wallSeconds: 5,
      },
      cwmEstTokens: 185000,
    })
    assert.equal(res.evaluated, true)
    assert.equal(res.degraded, true)
    assert.ok(res.signals.some((s) => s.kind === 'context_truncated' && s.points === 5))
  })

  it('requires >= 2 distinct signals for non-truncation degradation (e.g. block_cache + shallow_thought)', () => {
    // Only block_cache -> not degraded alone
    const single = evaluateDegradeFingerprint({
      model: 'gemini-4-hydrogen',
      effort: 'low',
      step: {
        inputTokens: 1000,
        outputTokens: 200,
        cachedReadTokens: 16384, // 8 * 2048
        thoughtTokens: 0,
        textOutTokens: 200,
        ttftSeconds: 2,
        streamSeconds: 2,
        wallSeconds: 4,
      },
    })
    assert.equal(single.degraded, false)
    assert.equal(single.signals.length, 1)

    // block_cache + shallow_thought under xhigh -> degraded
    const combo = evaluateDegradeFingerprint({
      model: 'gemini-4-hydrogen',
      effort: 'xhigh',
      step: {
        inputTokens: 1000,
        outputTokens: 200,
        cachedReadTokens: 16384,
        thoughtTokens: 0,
        textOutTokens: 200,
        ttftSeconds: 2,
        streamSeconds: 2,
        wallSeconds: 4,
      },
      priorBlockAlignedCount: 1,
    })
    assert.equal(combo.degraded, true)
    assert.deepEqual(
      combo.signals.map((s) => s.kind).sort(),
      ['block_cache', 'shallow_thought'],
    )
  })
})
