/**
 * Built-in static reference API pricing table (USD / 1M tokens) and subscription ROI calculator.
 * Matches DESIGN.md §4.4 — no custom price editor or remote network fetch.
 */
import { CURRENCY_RATES_FROM_USD, SUBSCRIPTION_PLANS } from './storage.ts'
import type { QuotaPoolKind, UsageSettings } from './types.ts'

export interface PricingTierRule {
  effectiveFrom?: string
  effectiveTo?: string
  maxPromptTokens?: number
  minPromptTokens?: number
  inputPerMillion: number
  outputPerMillion: number
  cacheReadPerMillion: number
}

export const BUILTIN_PRICING_TABLE: Readonly<Record<string, readonly PricingTierRule[]>> = {
  'gemini-4-hydrogen': [
    { inputPerMillion: 1.5, outputPerMillion: 7.5, cacheReadPerMillion: 0.075 },
  ],
  'gemini-4-neon': [
    { inputPerMillion: 3.0, outputPerMillion: 15.0, cacheReadPerMillion: 0.15 },
  ],
  'gemini-4-carbon': [
    { effectiveTo: '2026-11-30', inputPerMillion: 2.0, outputPerMillion: 10.0, cacheReadPerMillion: 0.1 },
    { effectiveFrom: '2026-12-01', inputPerMillion: 4.0, outputPerMillion: 20.0, cacheReadPerMillion: 0.2 },
  ],
  'gemini-4-argon': [
    { effectiveTo: '2026-11-30', inputPerMillion: 2.0, outputPerMillion: 10.0, cacheReadPerMillion: 0.1 },
    { effectiveFrom: '2026-12-01', inputPerMillion: 4.0, outputPerMillion: 20.0, cacheReadPerMillion: 0.2 },
  ],
  'gemini-3.8-flash': [
    { effectiveTo: '2026-12-31', inputPerMillion: 0.75, outputPerMillion: 3.75, cacheReadPerMillion: 0.075 },
    { effectiveFrom: '2027-01-01', inputPerMillion: 1.5, outputPerMillion: 7.5, cacheReadPerMillion: 0.15 },
  ],
  'gemini-3.1-pro': [
    { maxPromptTokens: 200_000, inputPerMillion: 2.0, outputPerMillion: 12.0, cacheReadPerMillion: 0.2 },
    { minPromptTokens: 200_001, inputPerMillion: 4.0, outputPerMillion: 18.0, cacheReadPerMillion: 0.4 },
  ],
  'gemini-3.5-flash-lite': [
    { inputPerMillion: 0.3, outputPerMillion: 2.5, cacheReadPerMillion: 0.03 },
  ],
  'gemini-2.5-pro': [
    { maxPromptTokens: 200_000, inputPerMillion: 1.25, outputPerMillion: 10.0, cacheReadPerMillion: 0.125 },
    { minPromptTokens: 200_001, inputPerMillion: 2.5, outputPerMillion: 15.0, cacheReadPerMillion: 0.25 },
  ],
  'claude-opus-5-5': [
    { inputPerMillion: 4.0, outputPerMillion: 20.0, cacheReadPerMillion: 0.2 },
  ],
  'claude-opus-4-6': [
    { inputPerMillion: 4.0, outputPerMillion: 20.0, cacheReadPerMillion: 0.2 },
  ],
  'claude-sonnet-5-5': [
    { inputPerMillion: 2.0, outputPerMillion: 10.0, cacheReadPerMillion: 0.1 },
  ],
  'claude-sonnet-4-6': [
    { inputPerMillion: 2.0, outputPerMillion: 10.0, cacheReadPerMillion: 0.1 },
  ],
  'gpt-oss-120b': [
    { inputPerMillion: 0.3, outputPerMillion: 1.2, cacheReadPerMillion: 0.03 },
  ],
  deepseek: [
    { inputPerMillion: 0.27, outputPerMillion: 1.1, cacheReadPerMillion: 0.07 },
  ],
}

export function matchPricingKey(modelIdOrLabel: string): string {
  const s = String(modelIdOrLabel || '').toLowerCase()
  if (s.includes('hydrogen')) return 'gemini-4-hydrogen'
  if (s.includes('neon')) return 'gemini-4-neon'
  if (s.includes('carbon')) return 'gemini-4-carbon'
  if (s.includes('argon')) return 'gemini-4-argon'
  if (s.includes('3.8') && s.includes('flash')) return 'gemini-3.8-flash'
  if (s.includes('3.5') && s.includes('flash-lite')) return 'gemini-3.5-flash-lite'
  if (s.includes('flash-lite') || s.includes('flash lite')) return 'gemini-3.5-flash-lite'
  if (s.includes('3.1') && s.includes('pro')) return 'gemini-3.1-pro'
  if (s.includes('3-pro') || s.includes('3.0-pro')) return 'gemini-3.1-pro'
  if (s.includes('2.5') && s.includes('pro')) return 'gemini-2.5-pro'
  if (s.includes('claude') && s.includes('opus')) return s.includes('4-6') || s.includes('4.6') ? 'claude-opus-4-6' : 'claude-opus-5-5'
  if (s.includes('claude') && s.includes('sonnet')) return s.includes('4-6') || s.includes('4.6') ? 'claude-sonnet-4-6' : 'claude-sonnet-5-5'
  if (s.includes('claude')) return 'claude-sonnet-5-5'
  if (s.includes('gpt-oss') || s.includes('gpt_oss')) return 'gpt-oss-120b'
  if (s.includes('deepseek')) return 'deepseek'
  if (s.includes('flash')) return 'gemini-3.8-flash'
  if (s.includes('pro')) return 'gemini-3.1-pro'
  return 'gemini-3.8-flash'
}

export function inferQuotaPoolKind(modelIdOrLabel: string): QuotaPoolKind {
  const s = String(modelIdOrLabel || '').toLowerCase()
  if (s.includes('argon')) return 'argon'
  if (/claude|gpt|oss/.test(s)) return 'claude'
  return 'gemini'
}

function isoDateOf(timestampMs: number): string {
  const d = new Date(Number.isFinite(timestampMs) && timestampMs > 0 ? timestampMs : Date.now())
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function resolvePricingRule(
  modelIdOrLabel: string,
  promptTokens: number,
  timestampMs = Date.now(),
): PricingTierRule {
  const key = matchPricingKey(modelIdOrLabel)
  const rules = BUILTIN_PRICING_TABLE[key] ?? BUILTIN_PRICING_TABLE['gemini-3.8-flash']!
  const dateStr = isoDateOf(timestampMs)

  const dateMatches = rules.filter((r) => {
    if (r.effectiveFrom && dateStr < r.effectiveFrom) return false
    if (r.effectiveTo && dateStr > r.effectiveTo) return false
    return true
  })
  const pool = dateMatches.length > 0 ? dateMatches : rules

  const tierMatch = pool.find((r) => {
    if (r.maxPromptTokens !== undefined && promptTokens > r.maxPromptTokens) return false
    if (r.minPromptTokens !== undefined && promptTokens < r.minPromptTokens) return false
    return true
  })
  return tierMatch ?? pool[pool.length - 1]!
}

export interface CostBreakdown {
  estCostUsd: number
  cacheSavingsUsd: number
  pricingKey: string
  rule: PricingTierRule
}

export function estimateCallCost(input: {
  model: string
  inputTokens: number
  cachedReadTokens: number
  cachedWriteTokens: number
  outputTokens: number
  timestamp?: number
}): CostBreakdown {
  const inp = Math.max(0, input.inputTokens)
  const cacheRead = Math.max(0, input.cachedReadTokens)
  const cacheWrite = Math.max(0, input.cachedWriteTokens)
  const out = Math.max(0, input.outputTokens)
  const totalPrompt = inp + cacheRead + cacheWrite
  const pricingKey = matchPricingKey(input.model)
  const rule = resolvePricingRule(input.model, totalPrompt, input.timestamp ?? Date.now())

  const cost =
    (inp * rule.inputPerMillion +
      cacheRead * rule.cacheReadPerMillion +
      cacheWrite * rule.inputPerMillion +
      out * rule.outputPerMillion) /
    1_000_000
  const cacheSavings = (cacheRead * Math.max(0, rule.inputPerMillion - rule.cacheReadPerMillion)) / 1_000_000

  return {
    estCostUsd: Math.round(cost * 1_000_000) / 1_000_000,
    cacheSavingsUsd: Math.round(cacheSavings * 1_000_000) / 1_000_000,
    pricingKey,
    rule,
  }
}

export interface PlanRoiSummary {
  planId: UsageSettings['planId']
  planName: string
  currency: UsageSettings['currency']
  currencySymbol: string
  exchangeRate: number
  monthlySubscriptionUsd: number
  monthlySubscriptionLocal: number
  periodApiValueUsd: number
  periodApiValueLocal: number
  periodCacheSavingsUsd: number
  periodCacheSavingsLocal: number
  monthApiValueUsd: number
  monthApiValueLocal: number
  monthNetSavingsUsd: number
  monthNetSavingsLocal: number
  roiMultiplier: number | null
}

export function computePlanRoi(
  settings: UsageSettings,
  periodApiValueUsd: number,
  periodCacheSavingsUsd: number,
  monthApiValueUsd: number,
): PlanRoiSummary {
  const planMeta = SUBSCRIPTION_PLANS[settings.planId] ?? SUBSCRIPTION_PLANS.pro
  const monthlySubscriptionUsd =
    settings.planId === 'custom' ? Math.max(0, settings.customMonthlyPriceUsd) : planMeta.monthlyUsd
  const currencyMeta = CURRENCY_RATES_FROM_USD[settings.currency] ?? CURRENCY_RATES_FROM_USD.USD
  const rate =
    Number.isFinite(settings.exchangeRateToUsd) && settings.exchangeRateToUsd > 0
      ? settings.exchangeRateToUsd
      : currencyMeta.rate

  const r2 = (n: number) => Math.round(n * 100) / 100
  const monthNetSavingsUsd = monthApiValueUsd - monthlySubscriptionUsd
  const roiMultiplier =
    monthlySubscriptionUsd > 0 ? Math.round((monthApiValueUsd / monthlySubscriptionUsd) * 100) / 100 : null

  return {
    planId: settings.planId,
    planName: planMeta.name,
    currency: settings.currency,
    currencySymbol: currencyMeta.symbol,
    exchangeRate: rate,
    monthlySubscriptionUsd: r2(monthlySubscriptionUsd),
    monthlySubscriptionLocal: r2(monthlySubscriptionUsd * rate),
    periodApiValueUsd: r2(periodApiValueUsd),
    periodApiValueLocal: r2(periodApiValueUsd * rate),
    periodCacheSavingsUsd: r2(periodCacheSavingsUsd),
    periodCacheSavingsLocal: r2(periodCacheSavingsUsd * rate),
    monthApiValueUsd: r2(monthApiValueUsd),
    monthApiValueLocal: r2(monthApiValueUsd * rate),
    monthNetSavingsUsd: r2(monthNetSavingsUsd),
    monthNetSavingsLocal: r2(monthNetSavingsUsd * rate),
    roiMultiplier,
  }
}
