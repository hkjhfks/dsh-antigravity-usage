/**
 * 5-dimensional shadow-degradation fingerprint evaluator for Gemini 4 flagships.
 * Kept 100% consistent with `dsh-llm-antigravity-acp/src/usage-db.ts`.
 */
import type { DegradeSignal } from './types.ts'

export const GEMINI4_FAMILIES = ['hydrogen', 'neon', 'carbon', 'argon'] as const
export type Gemini4Family = (typeof GEMINI4_FAMILIES)[number]
export type FastDecodeCeilings = Partial<Record<Gemini4Family, number>>

export const DEFAULT_FAST_DECODE_WALL_TPS: Readonly<Record<Gemini4Family, number>> = {
  hydrogen: 330,
  neon: 175,
  carbon: 130,
  argon: 120,
}

export interface DegradeStepMetrics {
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  thoughtTokens: number
  textOutTokens: number
  ttftSeconds: number
  streamSeconds: number
  wallSeconds: number
}

export interface DegradeFingerprintInput {
  model: string
  effort: string
  step: DegradeStepMetrics
  cwmEstTokens?: number
  isToolStep?: boolean
  prevCacheRead?: number
  prevTotalInput?: number
  priorBlockAlignedCount?: number
  fastDecodeWallTps?: FastDecodeCeilings
}

export interface DegradeFingerprintResult {
  evaluated: boolean
  degraded: boolean
  score: number
  signals: DegradeSignal[]
  streamTps: number
  wallTps: number
  ttftSeconds: number
  thoughtTokens: number
  contextTokens: number
  blockAlignedCache: boolean
  exactPrefixCache: boolean
}

export function gemini4Family(model: string): Gemini4Family | undefined {
  const match = /argon|carbon|hydrogen|neon/i.exec(model)
  return match === null ? undefined : (match[0].toLowerCase() as Gemini4Family)
}

export function isGemini4Flagship(model: string): boolean {
  return gemini4Family(model) !== undefined
}

export function evaluateDegradeFingerprint(input: DegradeFingerprintInput): DegradeFingerprintResult {
  const { step } = input
  const family = gemini4Family(input.model)
  const contextTokens = Math.max(0, step.inputTokens) + Math.max(0, step.cachedReadTokens)
  const rawStreamTps = step.streamSeconds > 0.05 && step.textOutTokens > 0 ? step.textOutTokens / step.streamSeconds : 0
  const rawWallTps = step.wallSeconds > 0.05 && step.outputTokens > 0 ? step.outputTokens / step.wallSeconds : 0
  const streamTps = Math.round(rawStreamTps * 10) / 10
  const wallTps = Math.round(rawWallTps * 10) / 10
  const ttftSeconds = Math.round(Math.max(0, step.ttftSeconds) * 100) / 100
  const blockAlignedCache = step.cachedReadTokens >= 4_096 && step.cachedReadTokens % 2048 === 0
  const exactPrefixCache = step.cachedReadTokens > 0 && step.cachedReadTokens % 2048 !== 0

  if (family === undefined || (contextTokens === 0 && step.outputTokens === 0)) {
    return {
      evaluated: false,
      degraded: false,
      score: 0,
      signals: [],
      streamTps,
      wallTps,
      ttftSeconds,
      thoughtTokens: step.thoughtTokens,
      contextTokens,
      blockAlignedCache: false,
      exactPrefixCache: false,
    }
  }

  let score = 0
  const signals: DegradeSignal[] = []

  // F1: Hard 128K truncation (+5, degrades on its own)
  const near128kCap = contextTokens >= 127_950 && contextTokens <= 128_000 && !exactPrefixCache
  if (
    near128kCap &&
    (
      (input.cwmEstTokens !== undefined && input.cwmEstTokens >= 140_000) ||
      (input.prevTotalInput !== undefined && input.prevTotalInput >= 140_000) ||
      blockAlignedCache
    )
  ) {
    score += 5
    const origin = input.cwmEstTokens ?? input.prevTotalInput ?? contextTokens
    signals.push({
      kind: 'context_truncated',
      points: 5,
      detail: `${Math.round(origin / 1000)}K→128K`,
      ...(input.cwmEstTokens !== undefined ? { cwmEstTokens: input.cwmEstTokens } : {}),
    })
  }

  // F2: Same-session KV cache cliff (+4)
  const uncompactedSession =
    input.cwmEstTokens !== undefined
      ? input.prevTotalInput !== undefined && input.cwmEstTokens >= input.prevTotalInput
      : input.prevTotalInput !== undefined && contextTokens >= input.prevTotalInput * 0.65
  if (
    contextTokens > 0 &&
    input.prevCacheRead !== undefined &&
    input.prevCacheRead >= 16_000 &&
    step.cachedReadTokens === 0 &&
    input.prevTotalInput !== undefined &&
    input.prevTotalInput - contextTokens >= 2_000 &&
    uncompactedSession
  ) {
    const dropped = input.prevTotalInput - contextTokens
    score += 4
    signals.push({
      kind: 'cache_cliff',
      points: 4,
      detail: `-${(dropped / 1000).toFixed(1)}K`,
      droppedTokens: dropped,
    })
  }

  // F3: Wall-clock decode speed above family ceiling (+2)
  const wallCeiling = input.fastDecodeWallTps?.[family] ?? DEFAULT_FAST_DECODE_WALL_TPS[family]
  if (wallCeiling > 0 && step.outputTokens >= 350 && rawWallTps >= wallCeiling) {
    score += 2
    signals.push({
      kind: 'fast_decode',
      points: 2,
      detail: `${Math.round(rawWallTps)} tok/s`,
      streamTps,
      wallTps,
    })
  }

  // F4: 2048-token block-aligned KV cache (+2 single, +3 consecutive)
  if (blockAlignedCache) {
    const consecutiveBlocks = (input.priorBlockAlignedCount ?? 0) + 1
    const pts = consecutiveBlocks >= 2 ? 3 : 2
    score += pts
    signals.push({
      kind: 'block_cache',
      points: pts,
      detail: String(step.cachedReadTokens),
      cachedReadTokens: step.cachedReadTokens,
      consecutiveBlocks,
    })
  }

  // F5: Zero thought tokens under High/XHigh/Max effort (+2/+3)
  const eff = input.effort.toLowerCase()
  if (eff === 'high' || eff === 'xhigh' || eff === 'max') {
    const nonTrivialZeroThought =
      step.thoughtTokens === 0 &&
      (step.outputTokens >= 60 || (input.isToolStep === true && step.outputTokens > 0))
    if (nonTrivialZeroThought) {
      const pts = (step.ttftSeconds > 0 && step.ttftSeconds < 15) || blockAlignedCache ? 3 : 2
      score += pts
      signals.push({
        kind: 'shallow_thought',
        points: pts,
        detail: '0 tok',
        thoughtTokens: 0,
        ttftSeconds,
      })
    }
  }

  const truncated = signals.some((s) => s.kind === 'context_truncated')
  return {
    evaluated: true,
    degraded: truncated || signals.length >= 2,
    score,
    signals,
    streamTps,
    wallTps,
    ttftSeconds,
    thoughtTokens: step.thoughtTokens,
    contextTokens,
    blockAlignedCache,
    exactPrefixCache,
  }
}
