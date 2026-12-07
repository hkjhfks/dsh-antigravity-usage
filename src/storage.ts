/**
 * Atomic JSON storage under `$DSH_HOME/data/dsh-antigravity-usage/`.
 * Never relies on DSH's whitelisted third-party settings writeback.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import type {
  ArchiveFileV1,
  CurrencyCode,
  QuotaCalibrationFile,
  SubscriptionPlanId,
  UsageSettings,
} from './types.ts'

export const CURRENCY_RATES_FROM_USD: Readonly<Record<CurrencyCode, { symbol: string; rate: number; label: string }>> = {
  USD: { symbol: '$', rate: 1, label: 'USD ($)' },
  CNY: { symbol: '¥', rate: 7.25, label: 'CNY (¥)' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR (€)' },
  JPY: { symbol: '¥', rate: 154, label: 'JPY (¥)' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP (£)' },
  HKD: { symbol: 'HK$', rate: 7.78, label: 'HKD (HK$)' },
  TWD: { symbol: 'NT$', rate: 32.5, label: 'TWD (NT$)' },
}

export const SUBSCRIPTION_PLANS: Readonly<Record<SubscriptionPlanId, { name: string; monthlyUsd: number }>> = {
  free: { name: 'Free', monthlyUsd: 0 },
  pro: { name: 'Google AI Pro', monthlyUsd: 19.99 },
  ultra: { name: 'Google AI Ultra', monthlyUsd: 249.99 },
  custom: { name: 'Custom', monthlyUsd: 20 },
}

export function resolveDshHome(override?: string): string {
  if (override && override.trim().length > 0) return override.trim()
  if (process.env['DSH_HOME'] && process.env['DSH_HOME']!.trim().length > 0) {
    return process.env['DSH_HOME']!.trim()
  }
  return join(homedir(), '.dsh')
}

export function resolvePluginDataDir(dshHome?: string): string {
  return join(resolveDshHome(dshHome), 'data', 'dsh-antigravity-usage')
}

export function defaultSettings(): UsageSettings {
  return {
    mergeLocalAgyCli: false,
    localAgyCliDir: join(homedir(), '.gemini', 'antigravity-cli'),
    planId: 'pro',
    customMonthlyPriceUsd: 20,
    currency: 'USD',
    exchangeRateToUsd: 1,
  }
}

export function normalizeSettings(raw: unknown): UsageSettings {
  const base = defaultSettings()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base
  const rec = raw as Record<string, unknown>
  const planIdRaw = typeof rec['planId'] === 'string' ? rec['planId'] : base.planId
  const planId: SubscriptionPlanId =
    planIdRaw === 'free' || planIdRaw === 'pro' || planIdRaw === 'ultra' || planIdRaw === 'custom'
      ? planIdRaw
      : base.planId

  const currencyRaw = typeof rec['currency'] === 'string' ? rec['currency'].toUpperCase() : base.currency
  const currency: CurrencyCode =
    currencyRaw in CURRENCY_RATES_FROM_USD ? (currencyRaw as CurrencyCode) : base.currency

  const customMonthlyPriceUsd =
    typeof rec['customMonthlyPriceUsd'] === 'number' && Number.isFinite(rec['customMonthlyPriceUsd']) && rec['customMonthlyPriceUsd'] >= 0
      ? Math.min(100_000, Math.round(rec['customMonthlyPriceUsd'] * 100) / 100)
      : base.customMonthlyPriceUsd

  const defaultRate = CURRENCY_RATES_FROM_USD[currency].rate
  const exchangeRateToUsd =
    typeof rec['exchangeRateToUsd'] === 'number' && Number.isFinite(rec['exchangeRateToUsd']) && rec['exchangeRateToUsd'] > 0
      ? Math.min(10_000, rec['exchangeRateToUsd'])
      : defaultRate

  return {
    mergeLocalAgyCli: typeof rec['mergeLocalAgyCli'] === 'boolean' ? rec['mergeLocalAgyCli'] : base.mergeLocalAgyCli,
    localAgyCliDir:
      typeof rec['localAgyCliDir'] === 'string' && rec['localAgyCliDir'].trim().length > 0
        ? rec['localAgyCliDir'].trim()
        : base.localAgyCliDir,
    planId,
    customMonthlyPriceUsd,
    currency,
    exchangeRateToUsd,
  }
}

export function readJsonSafe<T>(filePath: string, fallback: T): T {
  try {
    if (!existsSync(filePath)) return fallback
    const raw = readFileSync(filePath, 'utf8')
    if (!raw.trim()) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJsonAtomic(filePath: string, data: unknown): void {
  const dir = dirname(filePath)
  mkdirSync(dir, { recursive: true })
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`
  try {
    writeFileSync(tmpPath, JSON.stringify(data), 'utf8')
    renameSync(tmpPath, filePath)
  } catch (err) {
    try {
      if (existsSync(tmpPath)) unlinkSync(tmpPath)
    } catch {
      // ignore cleanup error
    }
    throw err
  }
}

export function fileSizeSafe(filePath: string): number {
  try {
    return statSync(filePath).size
  } catch {
    return 0
  }
}

export class UsageStorage {
  readonly dataDir: string
  readonly archivePath: string
  readonly calibrationPath: string
  readonly settingsPath: string

  constructor(dataDir?: string) {
    this.dataDir = dataDir ?? resolvePluginDataDir()
    this.archivePath = join(this.dataDir, 'archive-v1.json')
    this.calibrationPath = join(this.dataDir, 'quota-calibration.json')
    this.settingsPath = join(this.dataDir, 'settings.json')
  }

  loadSettings(): UsageSettings {
    return normalizeSettings(readJsonSafe<unknown>(this.settingsPath, null))
  }

  saveSettings(patch: Partial<UsageSettings>): UsageSettings {
    const current = this.loadSettings()
    const mergedRaw: Record<string, unknown> = { ...current, ...patch }
    if (patch.currency && patch.currency !== current.currency && patch.exchangeRateToUsd === undefined) {
      const code = patch.currency.toUpperCase() as CurrencyCode
      if (code in CURRENCY_RATES_FROM_USD) {
        mergedRaw['exchangeRateToUsd'] = CURRENCY_RATES_FROM_USD[code].rate
      }
    }
    const next = normalizeSettings(mergedRaw)
    writeJsonAtomic(this.settingsPath, next)
    return next
  }

  loadArchive(): ArchiveFileV1 {
    const empty: ArchiveFileV1 = { version: 1, updatedAt: 0, agyDbs: {}, dshSessions: {} }
    const parsed = readJsonSafe<Partial<ArchiveFileV1> | null>(this.archivePath, null)
    if (!parsed || parsed.version !== 1) return empty
    return {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      agyDbs: parsed.agyDbs && typeof parsed.agyDbs === 'object' ? parsed.agyDbs : {},
      dshSessions: parsed.dshSessions && typeof parsed.dshSessions === 'object' ? parsed.dshSessions : {},
    }
  }

  saveArchive(archive: ArchiveFileV1): void {
    archive.updatedAt = Date.now()
    writeJsonAtomic(this.archivePath, archive)
  }

  loadCalibration(): QuotaCalibrationFile {
    const empty: QuotaCalibrationFile = { version: 2, updatedAt: 0, entries: {} }
    const parsed = readJsonSafe<Partial<QuotaCalibrationFile> | null>(this.calibrationPath, null)
    if (!parsed || parsed.version !== 2) return empty
    return {
      version: 2,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      entries: parsed.entries && typeof parsed.entries === 'object' ? parsed.entries : {},
    }
  }

  saveCalibration(cal: QuotaCalibrationFile): void {
    cal.updatedAt = Date.now()
    writeJsonAtomic(this.calibrationPath, cal)
  }

  archiveBytes(): number {
    return fileSizeSafe(this.archivePath)
  }
}
