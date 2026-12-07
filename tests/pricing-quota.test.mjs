import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { computePlanRoi, estimateCallCost, resolvePricingRule } from '../lib/pricing.js'
import {
  computeBucketTokenEstimate,
  evaluateQuotaPace,
  isQuotaBucketPaused,
} from '../lib/quota-estimate.js'
import { defaultSettings } from '../lib/storage.js'

describe('pricing & ROI', () => {
  it('applies date-effective pricing for Gemini 4 Carbon/Argon and 200K tiers for 3.1 Pro', () => {
    const novTs = Date.UTC(2026, 10, 20)
    const decTs = Date.UTC(2026, 11, 5)
    assert.equal(resolvePricingRule('gemini-4-carbon', 50_000, novTs).inputPerMillion, 2.0)
    assert.equal(resolvePricingRule('gemini-4-carbon', 50_000, decTs).inputPerMillion, 4.0)

    assert.equal(resolvePricingRule('gemini-3.1-pro', 150_000, decTs).inputPerMillion, 2.0)
    assert.equal(resolvePricingRule('gemini-3.1-pro', 250_000, decTs).inputPerMillion, 4.0)

    const ds = estimateCallCost({
      model: 'cn:deepseek-v4.1-flash',
      inputTokens: 1_000_000,
      cachedReadTokens: 1_000_000,
      cachedWriteTokens: 0,
      outputTokens: 1_000_000,
      timestamp: decTs,
    })
    assert.equal(ds.estCostUsd, 1.44) // 0.27 + 0.07 + 1.10
    assert.equal(ds.cacheSavingsUsd, 0.2) // 0.27 - 0.07
  })

  it('computes subscription ROI and currency conversion cleanly', () => {
    const settings = { ...defaultSettings(), planId: 'pro', currency: 'CNY', exchangeRateToUsd: 7.25 }
    const roi = computePlanRoi(settings, 80, 40, 100)
    assert.equal(roi.monthlySubscriptionUsd, 19.99)
    assert.equal(roi.roiMultiplier, 5)
    assert.equal(roi.currencySymbol, '¥')
    assert.equal(roi.monthApiValueLocal, 725)
  })
})

describe('quota pace & 5h/weekly token capacity estimation', () => {
  it('detects paused 5h bucket when resetTime is missing or disabled', () => {
    assert.equal(isQuotaBucketPaused({ id: '5h', name: '5h', window: '5h', resetTime: '' }), true)
    assert.equal(isQuotaBucketPaused({ id: 'weekly', name: 'Weekly', window: 'weekly', resetTime: '' }), false)
    assert.equal(isQuotaBucketPaused({ id: 'weekly', name: 'Weekly', window: 'weekly', disabled: true }), true)
  })

  it('evaluates quota pace tiers accurately', () => {
    const now = Date.UTC(2026, 11, 7, 10, 0, 0)
    const fiveHoursMs = 5 * 3600_000
    // 50% time remaining, 80% quota remaining -> ample (tier 1)
    const ample = evaluateQuotaPace(
      { id: '5h', name: '5h', window: '5h', remainingFraction: 0.8, resetTime: new Date(now + fiveHoursMs * 0.5).toISOString() },
      now,
    )
    assert.equal(ample.available, true)
    assert.equal(ample.tierKey, 'ample')

    // 80% time remaining, 20% quota remaining -> critical (tier 4) with estRunoutMs
    const crit = evaluateQuotaPace(
      { id: '5h', name: '5h', window: '5h', remainingFraction: 0.2, resetTime: new Date(now + fiveHoursMs * 0.8).toISOString() },
      now,
    )
    assert.equal(crit.available, true)
    assert.equal(crit.tierKey, 'critical')
    assert.ok(crit.estRunoutMs > 0)
  })

  it('calibrates 5h and weekly total/remaining token & USD API estimates across polls, legacy cache, and paused state', () => {
    const now = Date.UTC(2026, 11, 7, 10, 0, 0)
    const reset5h = new Date(now + 3 * 3600_000).toISOString()
    const cycleStart5h = Date.parse(reset5h) - 5 * 3600_000

    const events = [
      { accountId: 'acc1', poolKind: 'gemini', timestamp: cycleStart5h + 600_000, inputTokens: 100_000, cachedReadTokens: 800_000, outputTokens: 100_000, estCostUsd: 2.5 },
    ]

    // Poll 1: full cycle coverage, 10% used (0.90 remaining), 1M tokens / $2.50 consumed -> ~10M total / $25 total, ~9M / $22.50 remaining
    const r1 = computeBucketTokenEstimate({
      accountId: 'acc1',
      poolKind: 'gemini',
      bucket: { id: '5h', name: '5h', window: '5h', remainingFraction: 0.9, resetTime: reset5h },
      usageEvents: events,
      historyCoverageStartMs: cycleStart5h - 10_000,
      calibrationEntry: null,
      nowMs: now,
    })
    assert.equal(r1.estimate.estTotalTokens, 10_000_000)
    assert.equal(r1.estimate.estRemainingTokens, 9_000_000)
    assert.equal(r1.estimate.estTotalCostUsd, 25)
    assert.equal(r1.estimate.estRemainingCostUsd, 22.5)
    assert.equal(r1.estimate.cycleCostUsd, 2.5)
    assert.equal(r1.estimate.source, 'cycle')
    assert.equal(r1.estimate.isReliable, true)

    // Poll 2: another 1M tokens / $2.50 consumed, quota drops 0.90 -> 0.80 (deltaF = 0.10, deltaTok = 1M, deltaCost = $2.50) -> delta calibration
    const events2 = [
      ...events,
      { accountId: 'acc1', poolKind: 'gemini', timestamp: now + 60_000, inputTokens: 200_000, cachedReadTokens: 700_000, outputTokens: 100_000, estCostUsd: 2.5 },
    ]
    const r2 = computeBucketTokenEstimate({
      accountId: 'acc1',
      poolKind: 'gemini',
      bucket: { id: '5h', name: '5h', window: '5h', remainingFraction: 0.8, resetTime: reset5h },
      usageEvents: events2,
      historyCoverageStartMs: cycleStart5h - 10_000,
      calibrationEntry: r1.nextCalibration,
      nowMs: now + 120_000,
    })
    assert.equal(r2.estimate.source, 'delta')
    assert.equal(r2.estimate.estTotalTokens, 10_000_000)
    assert.equal(r2.estimate.estRemainingTokens, 8_000_000)
    assert.equal(r2.estimate.estTotalCostUsd, 25)
    assert.equal(r2.estimate.estRemainingCostUsd, 20)
    assert.equal(r2.estimate.cycleCostUsd, 5)

    // Legacy calibration entry (no calibratedTotalCostUsd / anchorCycleCostUsd) on fresh cycle at 100% -> derives USD from pool historical rate
    const legacyEntry = { ...r2.nextCalibration }
    delete legacyEntry.calibratedTotalCostUsd
    delete legacyEntry.anchorCycleCostUsd
    const nextReset5h = new Date(Date.parse(reset5h) + 5 * 3600_000).toISOString()
    const rLegacy = computeBucketTokenEstimate({
      accountId: 'acc1',
      poolKind: 'gemini',
      bucket: { id: '5h', name: '5h', window: '5h', remainingFraction: 1.0, resetTime: nextReset5h },
      usageEvents: events2,
      historyCoverageStartMs: cycleStart5h - 10_000,
      calibrationEntry: legacyEntry,
      nowMs: Date.parse(reset5h) + 60_000,
    })
    assert.equal(rLegacy.estimate.source, 'cached')
    assert.equal(rLegacy.estimate.estTotalTokens, 10_000_000)
    assert.equal(rLegacy.estimate.estTotalCostUsd, 25)
    assert.equal(rLegacy.estimate.estRemainingCostUsd, 25)
    assert.equal(rLegacy.estimate.cycleCostUsd, 0)

    // Paused bucket preserves prior reference USD total and reports 0 remaining
    const rPaused = computeBucketTokenEstimate({
      accountId: 'acc1',
      poolKind: 'gemini',
      bucket: { id: '5h', name: '5h', window: '5h', remainingFraction: 0, resetTime: '' },
      usageEvents: events2,
      calibrationEntry: r2.nextCalibration,
      nowMs: now + 180_000,
    })
    assert.equal(rPaused.estimate.reason, 'paused')
    assert.equal(rPaused.estimate.estTotalCostUsd, 25)
    assert.equal(rPaused.estimate.estRemainingCostUsd, 0)
  })

  it('auto-resets calibration when mergeLocalAgyCli scope changes and guards against retroactive backfill delta spikes', () => {
    const now = Date.UTC(2026, 11, 7, 12, 35, 0)
    const resetWeekly = new Date(now + 5 * 86_400_000).toISOString()
    const cycleStartWeekly = Date.parse(resetWeekly) - 7 * 86_400_000

    // Reproduce live scenario: first calibrated with mergeLocalAgyCli=false ($11.22 DSH only at 26.3% used)
    const dshOnly = [
      { accountId: 'default', poolKind: 'gemini', timestamp: cycleStartWeekly + 3600_000, inputTokens: 3_046_019, cachedReadTokens: 37_349_610, outputTokens: 267_996, estCostUsd: 11.22 },
    ]
    const beforeToggle = computeBucketTokenEstimate({
      accountId: 'default',
      poolKind: 'gemini',
      mergeLocalAgyCli: false,
      bucket: { id: 'weekly', name: 'Weekly', window: 'weekly', remainingFraction: 0.76, resetTime: resetWeekly },
      usageEvents: dshOnly,
      historyCoverageStartMs: cycleStartWeekly - 86_400_000,
      calibrationEntry: null,
      nowMs: now - 300_000,
    })
    assert.ok(Math.abs(beforeToggle.estimate.estTotalCostUsd - 46.75) < 0.2)

    // Now user enables mergeLocalAgyCli=true: +$18.57 CLI backlog appears while quota only moved 0.76 -> 0.737
    const mergedEvents = [
      ...dshOnly,
      { accountId: 'default', poolKind: 'gemini', timestamp: now - 1800_000, inputTokens: 1_302_000, cachedReadTokens: 62_694_349, outputTokens: 350_468, estCostUsd: 18.57 },
    ]
    const afterToggle = computeBucketTokenEstimate({
      accountId: 'default',
      poolKind: 'gemini',
      mergeLocalAgyCli: true,
      bucket: { id: 'weekly', name: 'Weekly', window: 'weekly', remainingFraction: 0.737, resetTime: resetWeekly },
      usageEvents: mergedEvents,
      historyCoverageStartMs: cycleStartWeekly - 86_400_000,
      calibrationEntry: beforeToggle.nextCalibration,
      nowMs: now,
    })
    // Must calibrate cleanly from full cycle ($29.79 / 0.263 ≈ $113.27), NOT spike to ~$169!
    assert.equal(afterToggle.estimate.source, 'cycle')
    assert.ok(Math.abs(afterToggle.estimate.estTotalCostUsd - 113.27) < 0.5, `got ${afterToggle.estimate.estTotalCostUsd}`)
    assert.ok(Math.abs(afterToggle.estimate.estRemainingCostUsd - 83.48) < 0.5, `got ${afterToggle.estimate.estRemainingCostUsd}`)

    // Even WITHOUT a scope toggle, a retroactive DB flush dumping +$18 into a tiny 2.5% delta slice must NOT poison calibration
    const poisonedPrev = {
      ...beforeToggle.nextCalibration,
      mergeLocalAgyCli: true, // pretend scope didn't change
      calibratedTotalTokens: 170_000_000,
      calibratedTotalCostUsd: 46.75,
      anchorFraction: 0.76,
      anchorCycleTokens: 40_663_625,
      anchorCycleCostUsd: 11.22,
    }
    const spikeGuarded = computeBucketTokenEstimate({
      accountId: 'default',
      poolKind: 'gemini',
      mergeLocalAgyCli: true,
      bucket: { id: 'weekly', name: 'Weekly', window: 'weekly', remainingFraction: 0.737, resetTime: resetWeekly },
      usageEvents: mergedEvents,
      historyCoverageStartMs: cycleStartWeekly - 86_400_000,
      calibrationEntry: poisonedPrev,
      nowMs: now,
    })
    assert.ok(spikeGuarded.estimate.estTotalCostUsd < 120, `backfill spike should be rejected, got ${spikeGuarded.estimate.estTotalCostUsd}`)
  })
})
