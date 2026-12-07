/**
 * Typert Remote service `antigravityUsage`: exposes overview analytics, quota
 * dashboard (with 5h/weekly token capacity estimates), model cost/ROI & speed
 * comparisons, request logs with degrade diagnostics, low-latency session dock,
 * on-demand context inspector, and settings persistence.
 */
import type { Context } from '@deepseek-ai/cordis'
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { InvocationDescriptor, TypertCodec } from '@deepseek-ai/dsh-typert-protocol'
import type { UsageIndexer } from './indexer.ts'
import type {
  ModelsSpeedQuery,
  OverviewQuery,
  RequestsQuery,
  UsageSettings,
} from './types.ts'

export const PACKAGE_NAME = 'dsh-antigravity-usage'
export const SERVICE_NAME = 'antigravityUsage'

declare module '@deepseek-ai/cordis' {
  interface Context {
    antigravityUsage: AntigravityUsageRemote
  }
}

function asOptionalObject(label: string) {
  return (value: unknown): Record<string, unknown> => {
    if (value === undefined || value === null) return {}
    if (typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`Invalid ${label}`)
    }
    return value as Record<string, unknown>
  }
}

function parseSessionRequest(value: unknown): { sessionId: string } {
  const rec = asOptionalObject('session request')(value)
  const sid = rec['sessionId']
  if (typeof sid !== 'string' || sid.trim().length === 0) {
    throw new TypeError('Invalid session request.sessionId')
  }
  return { sessionId: sid.trim() }
}

function parseQuotaRequest(value: unknown): { force?: boolean } {
  const rec = asOptionalObject('quota request')(value)
  if (rec['force'] !== undefined && typeof rec['force'] !== 'boolean') {
    throw new TypeError('Invalid quota request.force')
  }
  return rec['force'] === true ? { force: true } : {}
}

function parseSettingsPatch(value: unknown): Partial<UsageSettings> {
  const rec = asOptionalObject('settings patch')(value)
  const out: Partial<UsageSettings> = {}
  if (rec['mergeLocalAgyCli'] !== undefined) {
    if (typeof rec['mergeLocalAgyCli'] !== 'boolean') throw new TypeError('Invalid settings.mergeLocalAgyCli')
    out.mergeLocalAgyCli = rec['mergeLocalAgyCli']
  }
  if (rec['localAgyCliDir'] !== undefined) {
    if (typeof rec['localAgyCliDir'] !== 'string') throw new TypeError('Invalid settings.localAgyCliDir')
    out.localAgyCliDir = rec['localAgyCliDir'].trim()
  }
  if (rec['planId'] !== undefined) {
    const p = rec['planId']
    if (p !== 'free' && p !== 'pro' && p !== 'ultra' && p !== 'custom') throw new TypeError('Invalid settings.planId')
    out.planId = p
  }
  if (rec['customMonthlyPriceUsd'] !== undefined) {
    if (typeof rec['customMonthlyPriceUsd'] !== 'number' || !Number.isFinite(rec['customMonthlyPriceUsd']) || rec['customMonthlyPriceUsd'] < 0) {
      throw new TypeError('Invalid settings.customMonthlyPriceUsd')
    }
    out.customMonthlyPriceUsd = rec['customMonthlyPriceUsd']
  }
  if (rec['currency'] !== undefined) {
    if (typeof rec['currency'] !== 'string' || rec['currency'].trim().length === 0) throw new TypeError('Invalid settings.currency')
    out.currency = rec['currency'].trim().toUpperCase() as UsageSettings['currency']
  }
  if (rec['exchangeRateToUsd'] !== undefined) {
    if (typeof rec['exchangeRateToUsd'] !== 'number' || !Number.isFinite(rec['exchangeRateToUsd']) || rec['exchangeRateToUsd'] <= 0) {
      throw new TypeError('Invalid settings.exchangeRateToUsd')
    }
    out.exchangeRateToUsd = rec['exchangeRateToUsd']
  }
  return out
}

function parseObjectResult(label: string) {
  return (value: unknown): unknown => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`Invalid ${label}`)
    }
    return value
  }
}

function codec(typeSymbol: string, parse: (value: unknown) => unknown): TypertCodec {
  return { mode: 'strict', typeSymbol, create: () => ({ parse }) } as TypertCodec
}

const optObjCodec = (name: string) => codec(`${PACKAGE_NAME}#${name}`, asOptionalObject(name))
const objResultCodec = (name: string) => codec(`${PACKAGE_NAME}#${name}`, parseObjectResult(name))

export const INVOCATIONS: readonly InvocationDescriptor[] = [
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/overview`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'overview',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: optObjCodec('OverviewQuery') }],
    result: objResultCodec('OverviewResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/quota`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'quota',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec(`${PACKAGE_NAME}#QuotaRequest`, parseQuotaRequest) }],
    result: objResultCodec('QuotaResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/modelsAndSpeed`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'modelsAndSpeed',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: optObjCodec('ModelsSpeedQuery') }],
    result: objResultCodec('ModelsSpeedResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/requests`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'requests',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: optObjCodec('RequestsQuery') }],
    result: objResultCodec('RequestsResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/sessionDock`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'sessionDock',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec(`${PACKAGE_NAME}#SessionRequest`, parseSessionRequest) }],
    result: objResultCodec('SessionDockResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/sessionContextDetail`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'sessionContextDetail',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec(`${PACKAGE_NAME}#SessionRequest`, parseSessionRequest) }],
    result: objResultCodec('SessionContextDetailResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/getSettings`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'getSettings',
    invocation: { kind: 'direct' },
    parameters: [],
    result: objResultCodec('SettingsResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/saveSettings`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'saveSettings',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec(`${PACKAGE_NAME}#SettingsPatch`, parseSettingsPatch) }],
    result: objResultCodec('SettingsResponse'),
  },
  {
    id: `${PACKAGE_NAME}#${SERVICE_NAME}/rebuildIndex`,
    service: SERVICE_NAME,
    namespace: SERVICE_NAME,
    method: 'rebuildIndex',
    invocation: { kind: 'direct' },
    parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: optObjCodec('RebuildRequest') }],
    result: objResultCodec('RebuildResponse'),
  },
] as InvocationDescriptor[]

export class AntigravityUsageRemote extends TypertRemoteService {
  private readonly indexer: UsageIndexer

  constructor(ctx: Context, options: { indexer: UsageIndexer }) {
    super(ctx, SERVICE_NAME)
    this.indexer = options.indexer
  }

  overview(request?: OverviewQuery) {
    return this.indexer.getOverview(request ?? {})
  }

  quota(request?: { force?: boolean }) {
    return this.indexer.getQuotaReport(request?.force === true)
  }

  modelsAndSpeed(request?: ModelsSpeedQuery) {
    return this.indexer.getModelsAndSpeed(request ?? {})
  }

  requests(request?: RequestsQuery) {
    return this.indexer.getRequests(request ?? {})
  }

  sessionDock(request: { sessionId: string }) {
    const { sessionId } = parseSessionRequest(request)
    return this.indexer.getSessionDock(sessionId)
  }

  sessionContextDetail(request: { sessionId: string }) {
    const { sessionId } = parseSessionRequest(request)
    return this.indexer.getSessionContextDetail(sessionId)
  }

  getSettings() {
    return {
      settings: this.indexer.getSettings(),
      indexStats: this.indexer.getIndexStats(),
    }
  }

  saveSettings(request: Partial<UsageSettings>) {
    const patch = parseSettingsPatch(request)
    const settings = this.indexer.saveSettings(patch)
    return {
      settings,
      indexStats: this.indexer.getIndexStats(),
    }
  }

  rebuildIndex() {
    return this.indexer.rebuildIndex()
  }
}

interface TypertRegistrar {
  register(contribution: unknown): () => void | Promise<void>
}

export function registerUsageRemote(ctx: Context): void {
  ctx.inject(['typert'], (scope) => {
    scope.effect(() => {
      const registrar = scope.get('typert') as unknown as TypertRegistrar | undefined
      if (registrar === undefined || typeof registrar.register !== 'function') return () => undefined
      return registrar.register({
        package: PACKAGE_NAME,
        face: 'host',
        schemas: [],
        model: { services: [], events: [], objects: [] },
        invocations: INVOCATIONS,
      })
    }, 'antigravity-usage: remote descriptors')
  })
}
