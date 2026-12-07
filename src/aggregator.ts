/**
 * Pure aggregation queries backing the 4 Usage Center tabs:
 * - Overview (`B1`/`B2`/`B4`/`B6`-projects/`B7`/`B8`-today-compare)
 * - Models & Speed (`D1`/`D2`/`F1`)
 * - Requests (`E1`/`E2`)
 */
import { computePlanRoi, type PlanRoiSummary } from './pricing.ts'
import type {
  IndexedCallRecord,
  IndexedSessionSummary,
  ModelsSpeedQuery,
  OverviewQuery,
  RequestsQuery,
  UsageSettings,
  UsageSource,
} from './types.ts'

export interface ResolvedDateWindow {
  startMs: number
  endMs: number
  spanDays: number
}

function startOfLocalDay(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

function endOfLocalDay(ms: number): number {
  const d = new Date(ms)
  d.setHours(23, 59, 59, 999)
  return d.getTime()
}

export function localDateKey(ms: number): string {
  const d = new Date(ms)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function parseLocalDate(dateStr: string | undefined, endOfDay: boolean): number | undefined {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return undefined
  const [y, m, d] = dateStr.trim().split('-').map(Number)
  if (!y || !m || !d) return undefined
  const dt = new Date(y, m - 1, d, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0)
  return Number.isFinite(dt.getTime()) ? dt.getTime() : undefined
}

export function resolveDateWindow(
  range: OverviewQuery['range'] = '30d',
  startDate?: string,
  endDate?: string,
  nowMs = Date.now(),
): ResolvedDateWindow {
  const todayStart = startOfLocalDay(nowMs)
  const todayEnd = endOfLocalDay(nowMs)

  if (range === 'today') {
    return { startMs: todayStart, endMs: todayEnd, spanDays: 1 }
  }
  if (range === '7d') {
    return { startMs: todayStart - 6 * 86_400_000, endMs: todayEnd, spanDays: 7 }
  }
  if (range === '30d') {
    return { startMs: todayStart - 29 * 86_400_000, endMs: todayEnd, spanDays: 30 }
  }
  if (range === 'month') {
    const d = new Date(nowMs)
    const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0).getTime()
    return { startMs: start, endMs: todayEnd, spanDays: Math.max(1, Math.ceil((todayEnd - start) / 86_400_000)) }
  }
  if (range === 'year') {
    const d = new Date(nowMs)
    const start = new Date(d.getFullYear(), 0, 1, 0, 0, 0, 0).getTime()
    return { startMs: start, endMs: todayEnd, spanDays: Math.max(1, Math.ceil((todayEnd - start) / 86_400_000)) }
  }
  if (range === 'custom') {
    const s = parseLocalDate(startDate, false) ?? todayStart - 29 * 86_400_000
    const e = parseLocalDate(endDate, true) ?? todayEnd
    const startMs = Math.min(s, e)
    const endMs = Math.max(s, e)
    return { startMs, endMs, spanDays: Math.max(1, Math.ceil((endMs - startMs) / 86_400_000)) }
  }
  // 'all'
  return { startMs: 0, endMs: todayEnd, spanDays: 365 }
}

function matchesCommonFilters(
  item: { source: UsageSource; accountId: string; model: string },
  filters: { source?: string; accountId?: string; model?: string },
): boolean {
  if (filters.source && filters.source !== 'all' && item.source !== filters.source) return false
  if (filters.accountId && filters.accountId !== 'all' && item.accountId !== filters.accountId) return false
  if (filters.model && filters.model !== 'all' && item.model !== filters.model) return false
  return true
}

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)))
  return sorted[idx] ?? 0
}

export interface OverviewResponse {
  kpis: {
    totalSessions: number
    totalCalls: number
    totalTokens: number
    inputTokens: number
    cachedReadTokens: number
    cachedWriteTokens: number
    outputTokens: number
    thoughtTokens: number
    cacheHitPct: number
    estCostUsd: number
    cacheSavingsUsd: number
    activeMs: number
    degradedCalls: number
  }
  todayCompare: {
    todayTokens: number
    yesterdayTokens: number
    deltaPct: number | null
    todayCalls: number
    yesterdayCalls: number
    todayCostUsd: number
  }
  heatmap: Array<{
    date: string
    weekday: number
    tokens: number
    sessions: number
    calls: number
    costUsd: number
    level: 0 | 1 | 2 | 3 | 4
  }>
  trend: {
    granularity: 'hour' | 'day' | 'week' | 'month'
    points: Array<{
      key: string
      label: string
      tokens: number
      inputTokens: number
      cachedReadTokens: number
      outputTokens: number
      costUsd: number
      calls: number
    }>
  }
  projectRanking: Array<{
    projectPath: string
    projectName: string
    tokens: number
    sessions: number
    calls: number
    costUsd: number
    pct: number
  }>
  sessions: Array<
    IndexedSessionSummary & {
      cacheHitPct: number
      contextPct: number
    }
  >
  totalSessions: number
  page: number
  pageSize: number
  filtersMeta: {
    accounts: Array<{ id: string; label: string }>
    models: Array<{ id: string; label: string }>
    sources: UsageSource[]
  }
  lastIndexedAt: number
}

export function queryOverview(
  allSessions: readonly IndexedSessionSummary[],
  allCalls: readonly IndexedCallRecord[],
  query: OverviewQuery,
  lastIndexedAt: number,
  nowMs = Date.now(),
): OverviewResponse {
  const window = resolveDateWindow(query.range ?? '30d', query.startDate, query.endDate, nowMs)
  const selectedDayStart = query.selectedDate ? parseLocalDate(query.selectedDate, false) : undefined
  const selectedDayEnd = query.selectedDate ? parseLocalDate(query.selectedDate, true) : undefined

  // Build filtersMeta from all available data
  const accountMap = new Map<string, string>()
  const modelMap = new Map<string, string>()
  const sourceSet = new Set<UsageSource>()
  for (const c of allCalls) {
    sourceSet.add(c.source)
    if (!accountMap.has(c.accountId)) accountMap.set(c.accountId, c.accountLabel || c.accountId)
    if (!modelMap.has(c.model)) modelMap.set(c.model, c.modelLabel || c.model)
  }

  // Calls filtered by source/account/model only (used for 365d heatmap & today-vs-yesterday)
  const dimCalls = allCalls.filter((c) => matchesCommonFilters(c, query))

  // Today vs Yesterday (B8 simplified subline under Today Token KPI)
  const todayStart = startOfLocalDay(nowMs)
  const yesterdayStart = todayStart - 86_400_000
  let todayTokens = 0
  let yesterdayTokens = 0
  let todayCalls = 0
  let yesterdayCalls = 0
  let todayCostUsd = 0

  for (const c of dimCalls) {
    if (c.timestamp >= todayStart && c.timestamp <= nowMs + 60_000) {
      todayTokens += c.totalTokens
      todayCalls += 1
      todayCostUsd += c.estCostUsd
    } else if (c.timestamp >= yesterdayStart && c.timestamp < todayStart) {
      yesterdayTokens += c.totalTokens
      yesterdayCalls += 1
    }
  }
  const deltaPct =
    yesterdayTokens > 0
      ? Math.round(((todayTokens - yesterdayTokens) / yesterdayTokens) * 100)
      : todayTokens > 0
        ? null
        : 0

  // 364-day (52 weeks) GitHub-style calendar heatmap (B2)
  const endDay = new Date(todayStart)
  const heatmapDays = 52 * 7
  const heatmapStartMs = endDay.getTime() - (heatmapDays - 1) * 86_400_000
  const dayBuckets = new Map<string, { tokens: number; calls: number; costUsd: number; sessions: Set<string> }>()
  for (const c of dimCalls) {
    if (c.timestamp < heatmapStartMs) continue
    const key = localDateKey(c.timestamp)
    let b = dayBuckets.get(key)
    if (!b) {
      b = { tokens: 0, calls: 0, costUsd: 0, sessions: new Set<string>() }
      dayBuckets.set(key, b)
    }
    b.tokens += c.totalTokens
    b.calls += 1
    b.costUsd += c.estCostUsd
    b.sessions.add(c.sessionId)
  }

  const rawHeatmap: Array<{ date: string; weekday: number; tokens: number; sessions: number; calls: number; costUsd: number }> = []
  let maxDayTokens = 0
  for (let i = 0; i < heatmapDays; i++) {
    const ts = heatmapStartMs + i * 86_400_000
    const d = new Date(ts)
    const key = localDateKey(ts)
    const b = dayBuckets.get(key)
    const tokens = b?.tokens ?? 0
    if (tokens > maxDayTokens) maxDayTokens = tokens
    rawHeatmap.push({
      date: key,
      weekday: d.getDay(),
      tokens,
      sessions: b?.sessions.size ?? 0,
      calls: b?.calls ?? 0,
      costUsd: Math.round((b?.costUsd ?? 0) * 10_000) / 10_000,
    })
  }
  const heatmap = rawHeatmap.map((cell) => {
    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (cell.tokens > 0 && maxDayTokens > 0) {
      const ratio = cell.tokens / maxDayTokens
      if (ratio >= 0.75) level = 4
      else if (ratio >= 0.45) level = 3
      else if (ratio >= 0.2) level = 2
      else level = 1
    }
    return { ...cell, level }
  })

  // Apply range window (+ optional clicked heatmap selectedDate)
  const effectiveStart = selectedDayStart ?? window.startMs
  const effectiveEnd = selectedDayEnd ?? window.endMs
  const rangeCalls = dimCalls.filter((c) => c.timestamp >= effectiveStart && c.timestamp <= effectiveEnd)

  // KPI aggregation (B1)
  let inputTokens = 0
  let cachedReadTokens = 0
  let cachedWriteTokens = 0
  let outputTokens = 0
  let thoughtTokens = 0
  let totalTokens = 0
  let estCostUsd = 0
  let cacheSavingsUsd = 0
  let activeMs = 0
  let degradedCalls = 0
  const activeSessionIds = new Set<string>()

  // Project ranking aggregation (B6 - Projects ONLY)
  const projectMap = new Map<
    string,
    { projectPath: string; projectName: string; tokens: number; calls: number; costUsd: number; sessions: Set<string> }
  >()

  // Per-session filtered stats map for B7
  const sessionAggMap = new Map<
    string,
    {
      calls: number
      inputTokens: number
      cachedReadTokens: number
      cachedWriteTokens: number
      outputTokens: number
      thoughtTokens: number
      totalTokens: number
      estCostUsd: number
      cacheSavingsUsd: number
      degradedCalls: number
      updatedAt: number
    }
  >()

  for (const c of rangeCalls) {
    activeSessionIds.add(c.sessionId)
    inputTokens += c.inputTokens
    cachedReadTokens += c.cachedReadTokens
    cachedWriteTokens += c.cachedWriteTokens
    outputTokens += c.outputTokens
    thoughtTokens += c.thoughtTokens
    totalTokens += c.totalTokens
    estCostUsd += c.estCostUsd
    cacheSavingsUsd += c.cacheSavingsUsd
    activeMs += Math.round(c.wallSeconds * 1000)
    if (c.degraded) degradedCalls += 1

    const pKey = c.projectPath || c.projectName || 'Default'
    let proj = projectMap.get(pKey)
    if (!proj) {
      proj = {
        projectPath: c.projectPath,
        projectName: c.projectName || 'Default',
        tokens: 0,
        calls: 0,
        costUsd: 0,
        sessions: new Set<string>(),
      }
      projectMap.set(pKey, proj)
    }
    proj.tokens += c.totalTokens
    proj.calls += 1
    proj.costUsd += c.estCostUsd
    proj.sessions.add(c.sessionId)

    let sAgg = sessionAggMap.get(c.sessionId)
    if (!sAgg) {
      sAgg = {
        calls: 0,
        inputTokens: 0,
        cachedReadTokens: 0,
        cachedWriteTokens: 0,
        outputTokens: 0,
        thoughtTokens: 0,
        totalTokens: 0,
        estCostUsd: 0,
        cacheSavingsUsd: 0,
        degradedCalls: 0,
        updatedAt: c.timestamp,
      }
      sessionAggMap.set(c.sessionId, sAgg)
    }
    sAgg.calls += 1
    sAgg.inputTokens += c.inputTokens
    sAgg.cachedReadTokens += c.cachedReadTokens
    sAgg.cachedWriteTokens += c.cachedWriteTokens
    sAgg.outputTokens += c.outputTokens
    sAgg.thoughtTokens += c.thoughtTokens
    sAgg.totalTokens += c.totalTokens
    sAgg.estCostUsd += c.estCostUsd
    sAgg.cacheSavingsUsd += c.cacheSavingsUsd
    if (c.degraded) sAgg.degradedCalls += 1
    if (c.timestamp > sAgg.updatedAt) sAgg.updatedAt = c.timestamp
  }

  const promptDenom = inputTokens + cachedReadTokens + cachedWriteTokens
  const cacheHitPct = promptDenom > 0 ? Math.round((cachedReadTokens / promptDenom) * 1000) / 10 : 0

  // Adaptive trend chart (B4 simplified)
  const effectiveSpanDays = selectedDayStart !== undefined
    ? 1
    : window.startMs === 0 && rangeCalls.length > 0
      ? Math.max(1, Math.ceil((Math.max(...rangeCalls.map((c) => c.timestamp)) - Math.min(...rangeCalls.map((c) => c.timestamp))) / 86_400_000))
      : window.spanDays

  const granularity: 'hour' | 'day' | 'week' | 'month' =
    effectiveSpanDays <= 1 ? 'hour' : effectiveSpanDays <= 45 ? 'day' : effectiveSpanDays <= 180 ? 'week' : 'month'

  const trendMap = new Map<
    string,
    { key: string; label: string; tokens: number; inputTokens: number; cachedReadTokens: number; outputTokens: number; costUsd: number; calls: number }
  >()

  // Pre-seed zero buckets for crisp continuous bars when granularity is hour or day (<= 35 days)
  if (granularity === 'hour') {
    const baseDay = selectedDayStart ?? todayStart
    for (let h = 0; h < 24; h++) {
      const k = String(h).padStart(2, '0')
      trendMap.set(k, { key: k, label: `${k}:00`, tokens: 0, inputTokens: 0, cachedReadTokens: 0, outputTokens: 0, costUsd: 0, calls: 0 })
    }
    void baseDay
  } else if (granularity === 'day' && window.startMs > 0 && effectiveSpanDays <= 35) {
    const startD = startOfLocalDay(effectiveStart)
    const endD = startOfLocalDay(effectiveEnd)
    for (let t = startD; t <= endD; t += 86_400_000) {
      const k = localDateKey(t)
      trendMap.set(k, { key: k, label: k.slice(5), tokens: 0, inputTokens: 0, cachedReadTokens: 0, outputTokens: 0, costUsd: 0, calls: 0 })
    }
  }

  for (const c of rangeCalls) {
    const d = new Date(c.timestamp)
    let key: string
    let label: string
    if (granularity === 'hour') {
      key = String(d.getHours()).padStart(2, '0')
      label = `${key}:00`
    } else if (granularity === 'day') {
      key = localDateKey(c.timestamp)
      label = key.slice(5)
    } else if (granularity === 'week') {
      const dayOfWeek = (d.getDay() + 6) % 7 // Monday = 0
      const mondayMs = startOfLocalDay(c.timestamp) - dayOfWeek * 86_400_000
      key = localDateKey(mondayMs)
      label = key.slice(5)
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      label = key
    }
    let pt = trendMap.get(key)
    if (!pt) {
      pt = { key, label, tokens: 0, inputTokens: 0, cachedReadTokens: 0, outputTokens: 0, costUsd: 0, calls: 0 }
      trendMap.set(key, pt)
    }
    pt.tokens += c.totalTokens
    pt.inputTokens += c.inputTokens
    pt.cachedReadTokens += c.cachedReadTokens
    pt.outputTokens += c.outputTokens
    pt.costUsd += c.estCostUsd
    pt.calls += 1
  }

  const trendPoints = Array.from(trendMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((pt) => ({ ...pt, costUsd: Math.round(pt.costUsd * 10_000) / 10_000 }))

  // Project ranking sorted descending (B6)
  const projectRanking = Array.from(projectMap.values())
    .map((p) => ({
      projectPath: p.projectPath,
      projectName: p.projectName,
      tokens: p.tokens,
      sessions: p.sessions.size,
      calls: p.calls,
      costUsd: Math.round(p.costUsd * 10_000) / 10_000,
      pct: totalTokens > 0 ? Math.round((p.tokens / totalTokens) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, 20)

  // Session table (B7)
  const searchLower = (query.search ?? '').trim().toLowerCase()
  const filteredSessions = allSessions
    .filter((s) => sessionAggMap.has(s.id))
    .map((s) => {
      const agg = sessionAggMap.get(s.id)!
      const pDenom = agg.inputTokens + agg.cachedReadTokens + agg.cachedWriteTokens
      const sCacheHit = pDenom > 0 ? Math.round((agg.cachedReadTokens / pDenom) * 1000) / 10 : 0
      const ctxPct = s.contextMax > 0 ? Math.min(100, Math.round((s.contextUsed / s.contextMax) * 1000) / 10) : 0
      return {
        ...s,
        calls: agg.calls,
        inputTokens: agg.inputTokens,
        cachedReadTokens: agg.cachedReadTokens,
        cachedWriteTokens: agg.cachedWriteTokens,
        outputTokens: agg.outputTokens,
        thoughtTokens: agg.thoughtTokens,
        totalTokens: agg.totalTokens,
        estCostUsd: Math.round(agg.estCostUsd * 10_000) / 10_000,
        cacheSavingsUsd: Math.round(agg.cacheSavingsUsd * 10_000) / 10_000,
        degradedCalls: agg.degradedCalls,
        updatedAt: agg.updatedAt,
        cacheHitPct: sCacheHit,
        contextPct: ctxPct,
      }
    })
    .filter((s) => {
      if (!searchLower) return true
      return (
        s.title.toLowerCase().includes(searchLower) ||
        s.projectName.toLowerCase().includes(searchLower) ||
        s.modelLabel.toLowerCase().includes(searchLower) ||
        s.accountLabel.toLowerCase().includes(searchLower) ||
        s.id.toLowerCase().includes(searchLower)
      )
    })

  const sortBy = query.sortBy ?? 'updatedAt'
  const dir = query.sortDir === 'asc' ? 1 : -1
  filteredSessions.sort((a, b) => {
    const va = a[sortBy] ?? 0
    const vb = b[sortBy] ?? 0
    return (Number(va) - Number(vb)) * dir
  })

  const pageSize = Math.min(100, Math.max(5, Math.trunc(query.pageSize ?? 20)))
  const page = Math.max(1, Math.trunc(query.page ?? 1))
  const startIdx = (page - 1) * pageSize
  const pagedSessions = filteredSessions.slice(startIdx, startIdx + pageSize)

  return {
    kpis: {
      totalSessions: activeSessionIds.size,
      totalCalls: rangeCalls.length,
      totalTokens,
      inputTokens,
      cachedReadTokens,
      cachedWriteTokens,
      outputTokens,
      thoughtTokens,
      cacheHitPct,
      estCostUsd: Math.round(estCostUsd * 10_000) / 10_000,
      cacheSavingsUsd: Math.round(cacheSavingsUsd * 10_000) / 10_000,
      activeMs,
      degradedCalls,
    },
    todayCompare: {
      todayTokens,
      yesterdayTokens,
      deltaPct,
      todayCalls,
      yesterdayCalls,
      todayCostUsd: Math.round(todayCostUsd * 10_000) / 10_000,
    },
    heatmap,
    trend: {
      granularity,
      points: trendPoints,
    },
    projectRanking,
    sessions: pagedSessions,
    totalSessions: filteredSessions.length,
    page,
    pageSize,
    filtersMeta: {
      accounts: Array.from(accountMap.entries()).map(([id, label]) => ({ id, label })),
      models: Array.from(modelMap.entries()).map(([id, label]) => ({ id, label })),
      sources: Array.from(sourceSet.values()),
    },
    lastIndexedAt,
  }
}

export interface ModelStatsRow {
  model: string
  modelLabel: string
  provider: string
  calls: number
  inputTokens: number
  cachedReadTokens: number
  cachedWriteTokens: number
  outputTokens: number
  thoughtTokens: number
  totalTokens: number
  cacheHitPct: number
  estCostUsd: number
  cacheSavingsUsd: number
  degradedCalls: number
}

export interface ModelSpeedRow {
  key: string
  model: string
  modelLabel: string
  effort: string
  sampleCount: number
  streamTps: number
  wallTps: number
  ttftP50: number
  ttftMean: number
  ttftP90: number
  totalOutputTokens: number
  avgOutputTokens: number
}

export interface ModelsSpeedResponse {
  models: ModelStatsRow[]
  roi: PlanRoiSummary
  speedRows: ModelSpeedRow[]
  totalSamples: number
}

export function queryModelsAndSpeed(
  allCalls: readonly IndexedCallRecord[],
  query: ModelsSpeedQuery,
  settings: UsageSettings,
  nowMs = Date.now(),
): ModelsSpeedResponse {
  const window = resolveDateWindow(query.range ?? '30d', query.startDate, query.endDate, nowMs)
  const dimCalls = allCalls.filter((c) => matchesCommonFilters(c, query))
  const rangeCalls = dimCalls.filter((c) => c.timestamp >= window.startMs && c.timestamp <= window.endMs)

  // Current calendar month API value for ROI (D2)
  const nowDate = new Date(nowMs)
  const monthStartMs = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1, 0, 0, 0, 0).getTime()
  let monthApiValueUsd = 0
  for (const c of dimCalls) {
    if (c.timestamp >= monthStartMs && c.timestamp <= nowMs + 60_000) {
      monthApiValueUsd += c.estCostUsd
    }
  }

  // Per-model breakdown (D1)
  const modelMap = new Map<string, ModelStatsRow>()
  // Speed comparison by (model, effort) (F1)
  const speedMap = new Map<
    string,
    {
      model: string
      modelLabel: string
      effort: string
      streamTok: number
      streamSec: number
      wallTok: number
      wallSec: number
      ttfts: number[]
      totalOut: number
      samples: number
    }
  >()

  let periodCostUsd = 0
  let periodSavingsUsd = 0
  let totalSamples = 0

  for (const c of rangeCalls) {
    periodCostUsd += c.estCostUsd
    periodSavingsUsd += c.cacheSavingsUsd

    let row = modelMap.get(c.model)
    if (!row) {
      row = {
        model: c.model,
        modelLabel: c.modelLabel.replace(/\s*\([^)]*\)\s*$/, '').trim() || c.model,
        provider: c.provider,
        calls: 0,
        inputTokens: 0,
        cachedReadTokens: 0,
        cachedWriteTokens: 0,
        outputTokens: 0,
        thoughtTokens: 0,
        totalTokens: 0,
        cacheHitPct: 0,
        estCostUsd: 0,
        cacheSavingsUsd: 0,
        degradedCalls: 0,
      }
      modelMap.set(c.model, row)
    }
    row.calls += 1
    row.inputTokens += c.inputTokens
    row.cachedReadTokens += c.cachedReadTokens
    row.cachedWriteTokens += c.cachedWriteTokens
    row.outputTokens += c.outputTokens
    row.thoughtTokens += c.thoughtTokens
    row.totalTokens += c.totalTokens
    row.estCostUsd += c.estCostUsd
    row.cacheSavingsUsd += c.cacheSavingsUsd
    if (c.degraded) row.degradedCalls += 1

    // Valid speed sample
    const hasSpeed = (c.streamSeconds > 0.05 && c.textOutTokens > 0) || (c.wallSeconds > 0.05 && c.outputTokens > 0)
    if (hasSpeed) {
      totalSamples += 1
      const effortKey = c.effort || 'default'
      const sKey = `${c.model}::${effortKey}`
      let sp = speedMap.get(sKey)
      if (!sp) {
        sp = {
          model: c.model,
          modelLabel: row.modelLabel,
          effort: effortKey,
          streamTok: 0,
          streamSec: 0,
          wallTok: 0,
          wallSec: 0,
          ttfts: [],
          totalOut: 0,
          samples: 0,
        }
        speedMap.set(sKey, sp)
      }
      sp.samples += 1
      sp.totalOut += c.outputTokens
      if (c.streamSeconds > 0.05 && c.textOutTokens > 0) {
        sp.streamTok += c.textOutTokens
        sp.streamSec += c.streamSeconds
      }
      if (c.wallSeconds > 0.05 && c.outputTokens > 0) {
        sp.wallTok += c.outputTokens
        sp.wallSec += c.wallSeconds
      }
      if (c.ttftSeconds > 0) {
        sp.ttfts.push(c.ttftSeconds)
      }
    }
  }

  const models = Array.from(modelMap.values())
    .map((r) => {
      const denom = r.inputTokens + r.cachedReadTokens + r.cachedWriteTokens
      return {
        ...r,
        cacheHitPct: denom > 0 ? Math.round((r.cachedReadTokens / denom) * 1000) / 10 : 0,
        estCostUsd: Math.round(r.estCostUsd * 10_000) / 10_000,
        cacheSavingsUsd: Math.round(r.cacheSavingsUsd * 10_000) / 10_000,
      }
    })
    .sort((a, b) => b.totalTokens - a.totalTokens)

  const speedRows: ModelSpeedRow[] = Array.from(speedMap.entries())
    .map(([key, sp]) => {
      const sortedTtft = [...sp.ttfts].sort((a, b) => a - b)
      const ttftMean = sortedTtft.length > 0 ? sortedTtft.reduce((a, b) => a + b, 0) / sortedTtft.length : 0
      return {
        key,
        model: sp.model,
        modelLabel: sp.modelLabel,
        effort: sp.effort,
        sampleCount: sp.samples,
        streamTps: sp.streamSec > 0 ? Math.round((sp.streamTok / sp.streamSec) * 10) / 10 : 0,
        wallTps: sp.wallSec > 0 ? Math.round((sp.wallTok / sp.wallSec) * 10) / 10 : 0,
        ttftP50: Math.round(percentile(sortedTtft, 0.5) * 100) / 100,
        ttftMean: Math.round(ttftMean * 100) / 100,
        ttftP90: Math.round(percentile(sortedTtft, 0.9) * 100) / 100,
        totalOutputTokens: sp.totalOut,
        avgOutputTokens: sp.samples > 0 ? Math.round(sp.totalOut / sp.samples) : 0,
      }
    })
    .sort((a, b) => b.streamTps - a.streamTps)

  const roi = computePlanRoi(settings, periodCostUsd, periodSavingsUsd, monthApiValueUsd)
  return { models, roi, speedRows, totalSamples }
}

export interface RequestsResponse {
  rows: Array<IndexedCallRecord & { cacheHitPct: number }>
  total: number
  degradedCount: number
  page: number
  pageSize: number
}

export function queryRequests(
  allCalls: readonly IndexedCallRecord[],
  query: RequestsQuery,
  nowMs = Date.now(),
): RequestsResponse {
  const window = resolveDateWindow(query.range ?? '30d', query.startDate, query.endDate, nowMs)
  const searchLower = (query.search ?? '').trim().toLowerCase()

  const matched: IndexedCallRecord[] = []
  let degradedCount = 0

  for (const c of allCalls) {
    if (c.timestamp < window.startMs || c.timestamp > window.endMs) continue
    if (!matchesCommonFilters(c, query)) continue
    if (searchLower) {
      const hit =
        c.sessionTitle.toLowerCase().includes(searchLower) ||
        c.modelLabel.toLowerCase().includes(searchLower) ||
        c.projectName.toLowerCase().includes(searchLower) ||
        c.accountLabel.toLowerCase().includes(searchLower)
      if (!hit) continue
    }
    if (c.degraded) degradedCount += 1
    if (query.degradedOnly && !c.degraded) continue
    matched.push(c)
  }

  const sortBy = query.sortBy ?? 'timestamp'
  const dir = query.sortDir === 'asc' ? 1 : -1
  matched.sort((a, b) => {
    const va = a[sortBy] ?? 0
    const vb = b[sortBy] ?? 0
    return (Number(va) - Number(vb)) * dir
  })

  const pageSize = Math.min(200, Math.max(10, Math.trunc(query.pageSize ?? 50)))
  const page = Math.max(1, Math.trunc(query.page ?? 1))
  const startIdx = (page - 1) * pageSize
  const rows = matched.slice(startIdx, startIdx + pageSize).map((c) => {
    const denom = c.inputTokens + c.cachedReadTokens + c.cachedWriteTokens
    return {
      ...c,
      cacheHitPct: denom > 0 ? Math.round((c.cachedReadTokens / denom) * 1000) / 10 : 0,
    }
  })

  return {
    rows,
    total: matched.length,
    degradedCount,
    page,
    pageSize,
  }
}
