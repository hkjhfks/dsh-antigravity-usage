/**
 * 5h & weekly quota pace evaluation (`evaluateQuotaPace`) and local Token capacity
 * estimation with cross-cycle calibration (`computeBucketTokenEstimate`).
 * Zero extra `agy` CLI process spawns — pure local computation over archived call logs.
 */
import type {
  QuotaCalibrationEntry,
  QuotaPaceResult,
  QuotaPoolKind,
  QuotaTokenEstimateResult,
  QuotaWindowKind,
} from './types.ts'

export const WINDOW_DURATION_MS: Readonly<Record<'5h' | 'weekly', number>> = {
  '5h': 5 * 3600_000,
  weekly: 7 * 86_400_000,
}

const CALIBRATION_TTL_MS: Readonly<Record<'5h' | 'weekly', number>> = {
  '5h': 7 * 86_400_000,
  weekly: 21 * 86_400_000,
}

const MIN_TOTAL_COST_USD = 0.001
const MAX_TOTAL_COST_USD = 1_000_000

function roundUsd(value: number): number {
  return Math.round(value * 10_000) / 10_000
}

export interface QuotaBucketInput {
  id: string
  name: string
  window?: string
  remainingFraction: number
  resetTime?: string
  disabled?: boolean
}

export interface QuotaUsageEvent {
  accountId: string
  poolKind: QuotaPoolKind
  timestamp: number
  inputTokens: number
  cachedReadTokens: number
  outputTokens: number
  estCostUsd?: number
}

export function classifyQuotaWindow(bucket: Pick<QuotaBucketInput, 'id' | 'name' | 'window'>): QuotaWindowKind {
  const w = String(bucket.window || '').toLowerCase()
  if (w === '5h') return '5h'
  if (w === 'weekly') return 'weekly'
  const text = `${bucket.id || ''} ${bucket.name || ''}`
  if (/\b5\s*h\b|five[-_\s]*hour|5\s*小时/i.test(text)) return '5h'
  if (/week|7\s*d|每周/i.test(text)) return 'weekly'
  return 'other'
}

export function isQuotaBucketPaused(bucket: Pick<QuotaBucketInput, 'id' | 'name' | 'window' | 'resetTime' | 'disabled'>): boolean {
  if (bucket.disabled === true) return true
  const win = classifyQuotaWindow(bucket)
  return win === '5h' && (!bucket.resetTime || bucket.resetTime.trim().length === 0)
}

export function evaluateQuotaPace(
  bucket: QuotaBucketInput,
  nowMs = Date.now(),
): QuotaPaceResult {
  if (isQuotaBucketPaused(bucket)) {
    return { available: false, reason: 'paused' }
  }
  const win = classifyQuotaWindow(bucket)
  if (win !== '5h' && win !== 'weekly') {
    return { available: false, reason: 'unknown_window' }
  }
  const windowMs = WINDOW_DURATION_MS[win]
  if (!Number.isFinite(bucket.remainingFraction)) {
    return { available: false, reason: 'missing_fraction' }
  }
  const resetAtMs = bucket.resetTime ? Date.parse(bucket.resetTime) : NaN
  if (!Number.isFinite(resetAtMs)) {
    return { available: false, reason: 'missing_reset_time' }
  }
  if (resetAtMs <= nowMs) {
    return { available: false, reason: 'reset_passed' }
  }

  const quotaRemaining = Math.max(0, Math.min(1, bucket.remainingFraction))
  const remainingTimeMs = Math.max(0, resetAtMs - nowMs)
  const timeRemaining = Math.max(0, Math.min(1, remainingTimeMs / windowMs))
  const delta = Math.max(-1, Math.min(1, quotaRemaining - timeRemaining))
  const EPS = 1e-9

  const isExhausted = quotaRemaining <= 0
  let tier: 1 | 2 | 3 | 4 = 1
  let tierKey: QuotaPaceResult['tierKey'] = 'ample'
  if (isExhausted || delta < -0.4 - EPS || (quotaRemaining < 0.25 - EPS && delta < -0.2 - EPS)) {
    tier = 4
    tierKey = 'critical'
  } else if (delta < -0.05 - EPS) {
    tier = 3
    tierKey = 'fast'
  } else if (delta < 0.1 - EPS) {
    tier = 2
    tierKey = 'balanced'
  } else {
    tier = 1
    tierKey = 'ample'
  }

  const elapsedFrac = 1 - timeRemaining
  const usedFrac = 1 - quotaRemaining
  let estRunoutMs: number | null = null
  if (!isExhausted && elapsedFrac >= 0.05 && usedFrac > 0 && quotaRemaining > 0) {
    const projected = Math.round((quotaRemaining / usedFrac) * elapsedFrac * windowMs)
    if (Number.isFinite(projected) && projected > 0 && projected < remainingTimeMs) {
      estRunoutMs = projected
    }
  }

  return {
    available: true,
    tier,
    tierKey,
    quotaPct: Math.round(quotaRemaining * 1000) / 10,
    timePct: Math.round(timeRemaining * 100),
    deltaPct: Math.abs(delta * 100) < 0.05 ? 0 : Math.round(delta * 100),
    estRunoutMs,
  }
}

export interface ComputeBucketEstimateOptions {
  accountId: string
  poolKind: QuotaPoolKind
  argonSharedWithGemini?: boolean
  mergeLocalAgyCli?: boolean
  bucket: QuotaBucketInput
  usageEvents: readonly QuotaUsageEvent[]
  historyCoverageStartMs?: number | null
  calibrationEntry?: QuotaCalibrationEntry | null
  nowMs?: number
}

export function calibrationKeyOf(accountId: string, poolKind: QuotaPoolKind, window: '5h' | 'weekly'): string {
  return `${accountId}:${poolKind}:${window}`
}

export function computeBucketTokenEstimate(options: ComputeBucketEstimateOptions): {
  estimate: QuotaTokenEstimateResult
  nextCalibration: QuotaCalibrationEntry | null
} {
  const nowMs = Number.isFinite(options.nowMs) ? options.nowMs! : Date.now()
  const { accountId, poolKind, bucket } = options
  const win = classifyQuotaWindow(bucket)
  const scopeChanged =
    options.calibrationEntry != null &&
    options.mergeLocalAgyCli !== undefined &&
    options.calibrationEntry.mergeLocalAgyCli !== options.mergeLocalAgyCli
  const prev = scopeChanged ? null : (options.calibrationEntry ?? null)

  if (win !== '5h' && win !== 'weekly') {
    return {
      estimate: {
        estTotalTokens: null,
        estRemainingTokens: null,
        estTotalCostUsd: null,
        estRemainingCostUsd: null,
        cycleTokensUsed: 0,
        cycleCostUsd: 0,
        cycleInputTokens: 0,
        cycleCacheTokens: 0,
        cycleOutputTokens: 0,
        source: 'unavailable',
        isReliable: false,
        sampleCount: prev?.sampleCount ?? 0,
        hasFullCycleCoverage: false,
        externalDivergence: false,
        reason: 'unsupported_window',
      },
      nextCalibration: prev,
    }
  }

  if (isQuotaBucketPaused(bucket)) {
    const prevCost =
      prev?.calibratedTotalCostUsd !== undefined &&
      prev.calibratedTotalCostUsd !== null &&
      Number.isFinite(prev.calibratedTotalCostUsd)
        ? roundUsd(prev.calibratedTotalCostUsd)
        : null
    return {
      estimate: {
        estTotalTokens: prev?.calibratedTotalTokens ?? null,
        estRemainingTokens: 0,
        estTotalCostUsd: prevCost,
        estRemainingCostUsd: 0,
        cycleTokensUsed: 0,
        cycleCostUsd: 0,
        cycleInputTokens: 0,
        cycleCacheTokens: 0,
        cycleOutputTokens: 0,
        source: 'unavailable',
        isReliable: false,
        sampleCount: prev?.sampleCount ?? 0,
        hasFullCycleCoverage: false,
        externalDivergence: false,
        reason: 'paused',
      },
      nextCalibration: prev,
    }
  }

  const key = calibrationKeyOf(accountId, poolKind, win)
  const windowMs = WINDOW_DURATION_MS[win]
  const maxCalAgeMs = CALIBRATION_TTL_MS[win]
  const frac = Math.max(0, Math.min(1, Number(bucket.remainingFraction)))
  const resetAtMsRaw = bucket.resetTime ? Date.parse(bucket.resetTime) : NaN
  const resetAtMs = Number.isFinite(resetAtMsRaw) ? resetAtMsRaw : null
  const isResetPassed = resetAtMs !== null && resetAtMs <= nowMs
  const prevResetMs = prev?.lastResetAtMs ?? null

  const resetShiftedForward = resetAtMs !== null && prevResetMs !== null && resetAtMs - prevResetMs > 600_000
  const jumpedUp = prev !== null && prev.lastFraction !== null && frac - prev.lastFraction >= 0.04
  const isNewCycle = resetShiftedForward || jumpedUp

  let resetObservedAt = prev?.lastResetObservedAt ?? 0
  if (isNewCycle) resetObservedAt = nowMs

  let cycleStartMs: number | null = null
  if (resetAtMs !== null && !isResetPassed && resetAtMs - nowMs <= windowMs + 300_000) {
    cycleStartMs = resetAtMs - windowMs
  }

  const prevObservedFullSameCycle =
    !isNewCycle &&
    prev?.observedCycleFromStart === true &&
    (resetAtMs === null || prev.fullStartCycleResetMs === resetAtMs)
  const currentObservedFull =
    cycleStartMs !== null &&
    ((isNewCycle && resetAtMs !== null) || (prev === null && frac >= 0.98) || prevObservedFullSameCycle)
  const observedCycleFromStart = prevObservedFullSameCycle || currentObservedFull
  const fullStartCycleResetMs = observedCycleFromStart ? (resetAtMs ?? prev?.fullStartCycleResetMs ?? null) : null

  const coverageStart =
    options.historyCoverageStartMs !== undefined &&
    options.historyCoverageStartMs !== null &&
    Number.isFinite(options.historyCoverageStartMs) &&
    options.historyCoverageStartMs > 0
      ? options.historyCoverageStartMs
      : null
  const withinRetention = cycleStartMs !== null && nowMs - cycleStartMs <= 8 * 86_400_000 + 300_000
  const hasCollectorCoverage =
    cycleStartMs !== null && withinRetention && coverageStart !== null && coverageStart <= cycleStartMs + 300_000
  const hasFullCycleCoverage = cycleStartMs !== null && (observedCycleFromStart || hasCollectorCoverage)

  const effectiveStartMs =
    cycleStartMs !== null
      ? Math.max(cycleStartMs, resetObservedAt > 0 ? resetObservedAt - 60_000 : 0)
      : resetObservedAt > 0
        ? resetObservedAt - 60_000
        : nowMs - windowMs

  let cycleTokensUsed = 0
  let cycleCostUsd = 0
  let cycleInputTokens = 0
  let cycleCacheTokens = 0
  let cycleOutputTokens = 0
  let poolAllTimeTokens = 0
  let poolAllTimeCostUsd = 0

  for (const ev of options.usageEvents) {
    if (ev.accountId && accountId && ev.accountId !== accountId) continue
    const poolMatches =
      ev.poolKind === poolKind ||
      (options.argonSharedWithGemini === true && poolKind === 'gemini' && ev.poolKind === 'argon')
    if (!poolMatches) continue
    const inp = Math.max(0, ev.inputTokens)
    const cache = Math.max(0, ev.cachedReadTokens)
    const out = Math.max(0, ev.outputTokens)
    const total = inp + cache + out
    const cost =
      typeof ev.estCostUsd === 'number' && Number.isFinite(ev.estCostUsd) && ev.estCostUsd > 0
        ? ev.estCostUsd
        : 0
    if (total <= 0 && cost <= 0) continue
    poolAllTimeTokens += total
    poolAllTimeCostUsd += cost
    if (!Number.isFinite(ev.timestamp) || ev.timestamp < effectiveStartMs || ev.timestamp > nowMs + 60_000) continue
    cycleTokensUsed += total
    cycleCostUsd += cost
    cycleInputTokens += inp
    cycleCacheTokens += cache
    cycleOutputTokens += out
  }

  const rawPriorTotal =
    prev &&
    prev.calibratedTotalTokens !== null &&
    Number.isFinite(prev.calibratedTotalTokens) &&
    prev.calibratedTotalTokens >= 15_000 &&
    prev.calibratedTotalTokens <= 1e11
      ? prev.calibratedTotalTokens
      : null
  const rawPriorCost =
    prev &&
    prev.calibratedTotalCostUsd !== undefined &&
    prev.calibratedTotalCostUsd !== null &&
    Number.isFinite(prev.calibratedTotalCostUsd) &&
    prev.calibratedTotalCostUsd >= MIN_TOTAL_COST_USD &&
    prev.calibratedTotalCostUsd <= MAX_TOTAL_COST_USD
      ? prev.calibratedTotalCostUsd
      : null
  const rawCalAt = prev?.calibratedAt ?? null
  const isExpired = rawPriorTotal !== null && (rawCalAt === null || nowMs - rawCalAt > maxCalAgeMs)

  let calibratedTotal = !isExpired && rawPriorTotal !== null ? rawPriorTotal : null
  let calibratedTotalCost = !isExpired && rawPriorCost !== null ? rawPriorCost : null
  let calibratedAt = calibratedTotal !== null ? rawCalAt : null
  let calibratedResetAtMs = calibratedTotal !== null ? (prev?.calibratedResetAtMs ?? null) : null
  let sampleCount = calibratedTotal !== null ? (prev?.sampleCount ?? 0) : 0
  let calSource: 'delta' | 'cycle' | null = calibratedTotal !== null ? (prev?.source ?? null) : null

  let externalDivergence = false
  let divergenceInCycle = isNewCycle ? false : Boolean(prev?.externalDivergenceInCycle)
  let invalidationReason: string | null = isNewCycle ? null : (prev?.cycleInvalidationReason ?? null)
  let calibratedThisStep = false

  let anchorFraction = !isNewCycle && prev && prev.anchorFraction !== null ? prev.anchorFraction : frac
  let anchorCycleTokens = !isNewCycle && prev ? prev.anchorCycleTokens : cycleTokensUsed
  let anchorCycleCostUsd: number
  if (isNewCycle || !prev) {
    anchorCycleCostUsd = cycleCostUsd
  } else if (typeof prev.anchorCycleCostUsd === 'number' && Number.isFinite(prev.anchorCycleCostUsd)) {
    anchorCycleCostUsd = prev.anchorCycleCostUsd
  } else if (prev.anchorCycleTokens <= 0) {
    anchorCycleCostUsd = 0
  } else if (cycleTokensUsed > 0 && prev.anchorCycleTokens < cycleTokensUsed) {
    anchorCycleCostUsd = cycleCostUsd * (prev.anchorCycleTokens / cycleTokensUsed)
  } else {
    anchorCycleCostUsd = cycleCostUsd
  }

  if (frac > anchorFraction && frac - anchorFraction < 0.04 && !resetShiftedForward) {
    anchorFraction = frac
    anchorCycleTokens = cycleTokensUsed
    anchorCycleCostUsd = cycleCostUsd
  }

  // Self-heal race condition where quota dropped before local DB flushed
  if (
    !isNewCycle &&
    divergenceInCycle &&
    invalidationReason === 'external_divergence' &&
    prev &&
    prev.lastFraction !== null &&
    frac >= prev.lastFraction - 0.005 &&
    anchorFraction - frac >= 0.02 &&
    cycleTokensUsed - anchorCycleTokens >= 2_000
  ) {
    const recoverTotal = (cycleTokensUsed - anchorCycleTokens) / (anchorFraction - frac)
    if (
      Number.isFinite(recoverTotal) &&
      recoverTotal >= 15_000 &&
      recoverTotal <= 1e11 &&
      (calibratedTotal === null || recoverTotal >= calibratedTotal * 0.25)
    ) {
      divergenceInCycle = false
      invalidationReason = null
    }
  }

  const deltaF = anchorFraction - frac
  const deltaTok = cycleTokensUsed - anchorCycleTokens
  const usedFrac = 1 - frac
  const fullCycleTotalRef =
    hasFullCycleCoverage && usedFrac >= 0.05 && cycleTokensUsed >= 3_000 ? cycleTokensUsed / usedFrac : null
  const fullCycleCostRef =
    hasFullCycleCoverage && usedFrac >= 0.05 && cycleCostUsd > 0 ? cycleCostUsd / usedFrac : null

  if (!divergenceInCycle) {
    // Method A: Delta calibration (>= 2% quota drop & >= 2,000 local tokens)
    if (deltaF >= 0.02 && deltaTok >= 2_000) {
      const sampleTotal = deltaTok / deltaF
      const deltaCost = cycleCostUsd - anchorCycleCostUsd
      const sampleTotalCost = deltaCost > 0 ? deltaCost / deltaF : null
      const outOfBounds = !Number.isFinite(sampleTotal) || sampleTotal < 15_000 || sampleTotal > 1e11
      const tooLowVsPrior = calibratedTotal !== null && sampleTotal < calibratedTotal * 0.25
      const extremeHigh = calibratedTotal !== null && sampleTotal > calibratedTotal * 12
      // Guard against retroactive DB flush / merge backlog inflating a narrow delta slice
      const isNarrowSlice = deltaF < usedFrac * 0.5
      const backfillSpikeTok = isNarrowSlice && fullCycleTotalRef !== null && sampleTotal > fullCycleTotalRef * 2.5
      const backfillSpikeCost =
        isNarrowSlice &&
        fullCycleCostRef !== null &&
        sampleTotalCost !== null &&
        sampleTotalCost > fullCycleCostRef * 2.5

      const backfillSpike = backfillSpikeTok || backfillSpikeCost

      if (!outOfBounds && !tooLowVsPrior && !extremeHigh && !backfillSpike) {
        if (calibratedTotal !== null && sampleCount >= 1) {
          const clamped = Math.max(calibratedTotal * 0.35, Math.min(calibratedTotal * 3, sampleTotal))
          calibratedTotal =
            sampleCount >= 2 ? calibratedTotal * 0.6 + clamped * 0.4 : calibratedTotal * 0.4 + clamped * 0.6
        } else {
          calibratedTotal = sampleTotal
        }
        if (sampleTotalCost !== null) {
          const costValid =
            Number.isFinite(sampleTotalCost) &&
            sampleTotalCost >= MIN_TOTAL_COST_USD &&
            sampleTotalCost <= MAX_TOTAL_COST_USD
          const costTooLow = calibratedTotalCost !== null && sampleTotalCost < calibratedTotalCost * 0.2
          const costExtremeHigh = calibratedTotalCost !== null && sampleTotalCost > calibratedTotalCost * 12
          if (costValid && !costTooLow && !costExtremeHigh) {
            if (calibratedTotalCost !== null && sampleCount >= 1) {
              const clampedCost = Math.max(calibratedTotalCost * 0.35, Math.min(calibratedTotalCost * 3, sampleTotalCost))
              calibratedTotalCost =
                sampleCount >= 2
                  ? calibratedTotalCost * 0.6 + clampedCost * 0.4
                  : calibratedTotalCost * 0.4 + clampedCost * 0.6
            } else {
              calibratedTotalCost = sampleTotalCost
            }
          }
        }
        sampleCount += 1
        calSource = 'delta'
        calibratedAt = nowMs
        calibratedResetAtMs = resetAtMs
        calibratedThisStep = true
        invalidationReason = null
        anchorFraction = frac
        anchorCycleTokens = cycleTokensUsed
        anchorCycleCostUsd = cycleCostUsd
      } else if (extremeHigh || backfillSpike) {
        anchorFraction = frac
        anchorCycleTokens = cycleTokensUsed
        anchorCycleCostUsd = cycleCostUsd
      } else {
        externalDivergence = true
        divergenceInCycle = true
        invalidationReason = tooLowVsPrior ? 'external_divergence' : 'delta_out_of_bounds'
      }
    } else if ((deltaF >= 0.03 && deltaTok < 500) || (deltaF >= 0.15 && deltaTok < 2_000)) {
      externalDivergence = true
      divergenceInCycle = true
      invalidationReason = 'external_divergence'
    }

    // Method B: Full-cycle calibration (>= 2% used & >= 3,000 local tokens & full cycle coverage)
    if (usedFrac >= 0.02 && !externalDivergence && !divergenceInCycle && !calibratedThisStep && hasFullCycleCoverage) {
      if (cycleTokensUsed >= 3_000) {
        const cycleTotal = cycleTokensUsed / usedFrac
        const outOfBounds = !Number.isFinite(cycleTotal) || cycleTotal < 15_000 || cycleTotal > 1e11
        const tooLowVsPrior = calibratedTotal !== null && cycleTotal < calibratedTotal * 0.25
        if (!outOfBounds && !tooLowVsPrior) {
          const sameCycle = resetAtMs !== null && calibratedResetAtMs === resetAtMs
          if (calibratedTotal === null || (sameCycle && calSource !== 'delta')) {
            // Exact integral over the observed full cycle so far — no artificial lag against earlier polls of the same cycle
            calibratedTotal = cycleTotal
          } else if (calSource === 'delta') {
            const w = Math.min(0.75, Math.max(0.25, usedFrac))
            const clamped = Math.max(calibratedTotal * 0.5, Math.min(calibratedTotal * 2, cycleTotal))
            calibratedTotal = calibratedTotal * (1 - w) + clamped * w
          } else {
            const w = Math.min(0.85, Math.max(0.25, usedFrac))
            const clamped = Math.max(calibratedTotal * 0.4, Math.min(calibratedTotal * 2.5, cycleTotal))
            calibratedTotal = calibratedTotal * (1 - w) + clamped * w
          }
          if (cycleCostUsd > 0) {
            const cycleTotalCost = cycleCostUsd / usedFrac
            if (
              Number.isFinite(cycleTotalCost) &&
              cycleTotalCost >= MIN_TOTAL_COST_USD &&
              cycleTotalCost <= MAX_TOTAL_COST_USD
            ) {
              if (calibratedTotalCost === null || (sameCycle && calSource !== 'delta')) {
                calibratedTotalCost = cycleTotalCost
              } else if (calSource === 'delta') {
                const w = Math.min(0.75, Math.max(0.25, usedFrac))
                const clampedCost = Math.max(calibratedTotalCost * 0.5, Math.min(calibratedTotalCost * 2, cycleTotalCost))
                calibratedTotalCost = calibratedTotalCost * (1 - w) + clampedCost * w
              } else {
                const w = Math.min(0.85, Math.max(0.25, usedFrac))
                const clampedCost = Math.max(calibratedTotalCost * 0.4, Math.min(calibratedTotalCost * 2.5, cycleTotalCost))
                calibratedTotalCost = calibratedTotalCost * (1 - w) + clampedCost * w
              }
            }
          }
          sampleCount = Math.max(1, sampleCount)
          calSource = calSource ?? 'cycle'
          calibratedAt = nowMs
          calibratedResetAtMs = resetAtMs
          calibratedThisStep = true
          invalidationReason = null
        }
      }
    }
  }

  const nextCalibration: QuotaCalibrationEntry = {
    schemaVersion: 2,
    key,
    accountId,
    poolKind,
    window: win,
    ...(options.mergeLocalAgyCli !== undefined ? { mergeLocalAgyCli: options.mergeLocalAgyCli } : {}),
    calibratedTotalTokens: calibratedTotal !== null ? Math.round(calibratedTotal) : null,
    calibratedTotalCostUsd: calibratedTotalCost !== null ? roundUsd(calibratedTotalCost) : null,
    calibratedAt,
    calibratedResetAtMs,
    sampleCount,
    source: calSource,
    anchorFraction,
    anchorCycleTokens: Math.round(anchorCycleTokens),
    anchorCycleCostUsd: roundUsd(anchorCycleCostUsd),
    lastFraction: frac,
    lastResetAtMs: resetAtMs,
    lastResetObservedAt: resetObservedAt,
    observedCycleFromStart,
    fullStartCycleResetMs,
    externalDivergenceInCycle: divergenceInCycle,
    cycleInvalidationReason: invalidationReason,
    updatedAt: nowMs,
  }

  if (calibratedTotal !== null) {
    const estTotal = Math.round(calibratedTotal)
    const estRemaining = Math.round(estTotal * frac)
    let effectiveTotalCost = calibratedTotalCost
    if (effectiveTotalCost === null) {
      if (cycleTokensUsed > 0 && cycleCostUsd > 0) {
        effectiveTotalCost = calibratedTotal * (cycleCostUsd / cycleTokensUsed)
      } else if (poolAllTimeTokens > 0 && poolAllTimeCostUsd > 0) {
        effectiveTotalCost = calibratedTotal * (poolAllTimeCostUsd / poolAllTimeTokens)
      }
    }
    const estTotalCostUsd = effectiveTotalCost !== null ? roundUsd(effectiveTotalCost) : null
    const estRemainingCostUsd = effectiveTotalCost !== null ? roundUsd(effectiveTotalCost * frac) : null
    const source: QuotaTokenEstimateResult['source'] = calibratedThisStep
      ? calSource ?? 'cycle'
      : 'cached'
    return {
      estimate: {
        estTotalTokens: estTotal,
        estRemainingTokens: estRemaining,
        estTotalCostUsd,
        estRemainingCostUsd,
        cycleTokensUsed: Math.round(cycleTokensUsed),
        cycleCostUsd: roundUsd(cycleCostUsd),
        cycleInputTokens: Math.round(cycleInputTokens),
        cycleCacheTokens: Math.round(cycleCacheTokens),
        cycleOutputTokens: Math.round(cycleOutputTokens),
        source,
        isReliable: !divergenceInCycle && (sampleCount >= 1 || hasFullCycleCoverage),
        sampleCount,
        hasFullCycleCoverage,
        externalDivergence: divergenceInCycle,
        reason: invalidationReason,
      },
      nextCalibration,
    }
  }

  return {
    estimate: {
      estTotalTokens: null,
      estRemainingTokens: null,
      estTotalCostUsd: null,
      estRemainingCostUsd: null,
      cycleTokensUsed: Math.round(cycleTokensUsed),
      cycleCostUsd: roundUsd(cycleCostUsd),
      cycleInputTokens: Math.round(cycleInputTokens),
      cycleCacheTokens: Math.round(cycleCacheTokens),
      cycleOutputTokens: Math.round(cycleOutputTokens),
      source: 'collecting',
      isReliable: false,
      sampleCount,
      hasFullCycleCoverage,
      externalDivergence: divergenceInCycle,
      reason: invalidationReason ?? 'need_2pct_sample',
    },
    nextCalibration,
  }
}
