/**
 * Shared Host/Client data contracts for dsh-antigravity-usage.
 * Matches DESIGN.md §4 and §5.2.
 */

export type UsageSource = 'dsh-acp' | 'dsh-other' | 'cli'

export type QuotaPoolKind = 'gemini' | 'argon' | 'claude'

export type QuotaWindowKind = '5h' | 'weekly' | 'other'

export type DegradeSignalKind =
  | 'context_truncated'
  | 'cache_cliff'
  | 'fast_decode'
  | 'block_cache'
  | 'shallow_thought'

export interface DegradeSignal {
  kind: DegradeSignalKind
  points: number
  detail: string
  cwmEstTokens?: number
  droppedTokens?: number
  streamTps?: number
  wallTps?: number
  cachedReadTokens?: number
  consecutiveBlocks?: number
  thoughtTokens?: number
  ttftSeconds?: number
}

export interface ContextBreakdownChild {
  label: string
  tokens: number
}

export interface ContextBreakdownGroup {
  key: string
  label: string
  tokens: number
  pct: number
  children?: ContextBreakdownChild[]
}

export interface IndexedCallRecord {
  id: string
  sessionId: string
  dshSessionId?: string
  acpSessionId?: string
  sessionTitle: string
  projectPath: string
  projectName: string
  source: UsageSource
  provider: string
  accountId: string
  accountLabel: string
  model: string
  modelLabel: string
  effort: string
  poolKind: QuotaPoolKind
  timestamp: number
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  cachedWriteTokens: number
  thoughtTokens: number
  textOutTokens: number
  totalTokens: number
  contextUsed: number
  contextMax: number
  ttftSeconds: number
  streamSeconds: number
  wallSeconds: number
  streamTps: number
  wallTps: number
  estCostUsd: number
  cacheSavingsUsd: number
  degraded: boolean
  degradeScore: number
  degradeSignals: DegradeSignal[]
  compactedBefore?: boolean
}

export interface IndexedSessionSummary {
  id: string
  dshSessionId?: string
  acpSessionId?: string
  dbPath?: string
  source: UsageSource
  provider: string
  title: string
  projectPath: string
  projectName: string
  accountId: string
  accountLabel: string
  model: string
  modelLabel: string
  effort: string
  createdAt: number
  updatedAt: number
  turns: number
  calls: number
  llmMs: number
  toolMs: number
  ttftSumMs: number
  ttftCount: number
  streamTokens: number
  streamSeconds: number
  wallOutputTokens: number
  wallSeconds: number
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  cachedWriteTokens: number
  thoughtTokens: number
  totalTokens: number
  estCostUsd: number
  cacheSavingsUsd: number
  contextUsed: number
  contextMax: number
  contextGroups: Array<{ key: string; label: string; tokens: number }>
  degradedCalls: number
  lastDegradeSignals: DegradeSignal[]
  compactionCount: number
}

export interface ArchivedAgyDbEntry {
  sig: string
  dbPath: string
  acpSessionId: string
  accountId: string
  accountLabel: string
  source: 'dsh-acp' | 'cli'
  updatedAt: number
  session: IndexedSessionSummary
  calls: IndexedCallRecord[]
}

export interface ArchivedDshSessionEntry {
  revision: string
  sessionId: string
  title: string
  projectPath: string
  projectName: string
  createdAt: number
  updatedAt: number
  hasAcpCalls: boolean
  hasOtherCalls: boolean
  compactionTimestamps: number[]
  otherSession?: IndexedSessionSummary
  otherCalls: IndexedCallRecord[]
}

export interface ArchiveFileV1 {
  version: 1
  updatedAt: number
  agyDbs: Record<string, ArchivedAgyDbEntry>
  dshSessions: Record<string, ArchivedDshSessionEntry>
}

export type SubscriptionPlanId = 'free' | 'pro' | 'ultra' | 'custom'

export type CurrencyCode = 'USD' | 'CNY' | 'EUR' | 'JPY' | 'GBP' | 'HKD' | 'TWD'

export interface UsageSettings {
  mergeLocalAgyCli: boolean
  localAgyCliDir: string
  planId: SubscriptionPlanId
  customMonthlyPriceUsd: number
  currency: CurrencyCode
  exchangeRateToUsd: number
}

export interface QuotaCalibrationEntry {
  schemaVersion: 2
  key: string
  accountId: string
  poolKind: QuotaPoolKind
  window: '5h' | 'weekly'
  mergeLocalAgyCli?: boolean
  calibratedTotalTokens: number | null
  calibratedTotalCostUsd?: number | null
  calibratedAt: number | null
  calibratedResetAtMs: number | null
  sampleCount: number
  source: 'delta' | 'cycle' | null
  anchorFraction: number | null
  anchorCycleTokens: number
  anchorCycleCostUsd?: number
  lastFraction: number | null
  lastResetAtMs: number | null
  lastResetObservedAt: number
  observedCycleFromStart: boolean
  fullStartCycleResetMs: number | null
  externalDivergenceInCycle: boolean
  cycleInvalidationReason: string | null
  updatedAt: number
}

export interface QuotaCalibrationFile {
  version: 2
  updatedAt: number
  entries: Record<string, QuotaCalibrationEntry>
}

export interface QuotaPaceResult {
  available: boolean
  reason?: string
  tier?: 1 | 2 | 3 | 4
  tierKey?: 'ample' | 'balanced' | 'fast' | 'critical'
  quotaPct?: number
  timePct?: number
  deltaPct?: number
  estRunoutMs?: number | null
}

export interface QuotaTokenEstimateResult {
  estTotalTokens: number | null
  estRemainingTokens: number | null
  estTotalCostUsd: number | null
  estRemainingCostUsd: number | null
  cycleTokensUsed: number
  cycleCostUsd: number
  cycleInputTokens: number
  cycleCacheTokens: number
  cycleOutputTokens: number
  source: 'delta' | 'cycle' | 'cached' | 'collecting' | 'unavailable'
  isReliable: boolean
  sampleCount: number
  hasFullCycleCoverage: boolean
  externalDivergence: boolean
  reason?: string | null
}

export interface EnrichedQuotaBucket {
  id: string
  name: string
  window: QuotaWindowKind
  remainingFraction: number
  resetTime?: string
  disabled?: boolean
  paused: boolean
  lowAlert: boolean
  pace: QuotaPaceResult
  tokenEstimate: QuotaTokenEstimateResult
}

export interface EnrichedQuotaGroup {
  kind: QuotaPoolKind
  name: string
  buckets: EnrichedQuotaBucket[]
}

export interface AccountQuotaReport {
  id: string
  label: string
  email?: string
  subscriptionTier?: string
  subscriptionName?: string
  state?: string
  enabled: boolean
  cooldowns?: Record<string, unknown>
  groups: EnrichedQuotaGroup[]
  updatedAt: number
  error?: string
}

export interface OverviewQuery {
  range?: 'today' | '7d' | '30d' | 'month' | 'year' | 'all' | 'custom'
  startDate?: string
  endDate?: string
  source?: 'all' | UsageSource
  accountId?: string
  model?: string
  search?: string
  sortBy?: 'updatedAt' | 'totalTokens' | 'contextUsed' | 'estCostUsd' | 'calls'
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
  selectedDate?: string
}

export interface ModelsSpeedQuery {
  range?: OverviewQuery['range']
  startDate?: string
  endDate?: string
  source?: OverviewQuery['source']
  accountId?: string
}

export interface RequestsQuery {
  range?: OverviewQuery['range']
  startDate?: string
  endDate?: string
  source?: OverviewQuery['source']
  accountId?: string
  model?: string
  search?: string
  degradedOnly?: boolean
  sortBy?: 'timestamp' | 'totalTokens' | 'estCostUsd' | 'ttftSeconds' | 'streamTps' | 'wallSeconds'
  sortDir?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface SessionDockResponse {
  active: boolean
  sessionId: string
  acpSessionId?: string
  accountLabel?: string
  model?: string
  modelLabel?: string
  effort?: string
  turns: number
  calls: number
  llmMs: number
  toolMs: number
  ttftAvgMs: number
  streamTps: number
  wallTps: number
  usage: {
    input: number
    cacheRead: number
    cacheWrite: number
    output: number
    thought: number
    total: number
    cacheHitPct: number
    estCostUsd: number
    cacheSavingsUsd: number
  }
  context: {
    used: number
    max: number
    pct: number
    groups: Array<{ key: string; label: string; tokens: number }>
  }
  degradedCalls: number
  degradedSignals: DegradeSignal[]
}

export interface SessionContextDetailResponse {
  sessionId: string
  acpSessionId?: string
  source: UsageSource | 'fallback'
  model?: string
  modelLabel?: string
  effort?: string
  accountLabel?: string
  used: number
  max: number
  pct: number
  groups: ContextBreakdownGroup[]
  timeline: Array<{
    stepIndex: number
    timestamp: number
    usedTokens: number
    inputTokens: number
    cacheReadTokens: number
    outputTokens: number
    cacheHitPct: number
    compacted?: boolean
    degraded?: boolean
    degradeKinds?: DegradeSignalKind[]
  }>
}
