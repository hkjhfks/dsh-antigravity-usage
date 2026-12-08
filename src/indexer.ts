/**
 * Low-memory incremental indexing engine (`H1`) fusing:
 * 1. DSH Antigravity ACP SQLite DBs (`<geminiDir>/agy/conversations/*.db` + `session-index.json`)
 * 2. DSH native `ctx.sessionPersistence` logs (titles, workspaces, non-Antigravity models)
 * 3. Optional standalone local `agy` CLI history (`~/.gemini/antigravity-cli/agy/conversations/*.db`)
 *
 * Also drives fast single-session dock & context detail reads and enriched quota reports
 * with persistent 5h/weekly Token capacity calibration.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { readAgySessionContextDetail, readAgySessionDb, readAgySummariesDb, statDbSignature, type AgySummaryMeta } from './agy-db.ts'
import {
  queryModelsAndSpeed,
  queryOverview,
  queryRequests,
  type ModelsSpeedResponse,
  type OverviewResponse,
  type RequestsResponse,
} from './aggregator.ts'
import {
  readOneDshSession,
  type DshSessionPersistenceLike,
} from './dsh-sessions.ts'
import {
  calibrationKeyOf,
  classifyQuotaWindow,
  computeBucketTokenEstimate,
  evaluateQuotaPace,
  isQuotaBucketPaused,
  type QuotaUsageEvent,
} from './quota-estimate.ts'
import { resolveDshHome, UsageStorage } from './storage.ts'
import type {
  AccountQuotaReport,
  ArchiveFileV1,
  ArchivedAgyDbEntry,
  EnrichedQuotaBucket,
  EnrichedQuotaGroup,
  IndexedCallRecord,
  IndexedSessionSummary,
  ModelsSpeedQuery,
  OverviewQuery,
  QuotaCalibrationFile,
  QuotaPoolKind,
  RequestsQuery,
  SessionContextDetailResponse,
  SessionDockResponse,
  UsageSettings,
} from './types.ts'

export interface AcpAccountStatusLike {
  id: string
  label?: string
  email?: string
  system?: boolean
  enabled?: boolean
  state?: string
  homeDir?: string
  geminiDir?: string
  subscriptionTier?: string
  subscriptionName?: string
  cooldowns?: Record<string, unknown>
  contextWindow?: number
}

export interface AcpQuotaSnapshotLike {
  groups?: Array<{
    kind?: string
    name?: string
    buckets?: Array<{
      id?: string
      name?: string
      window?: string
      remainingFraction?: number
      resetTime?: string
      disabled?: boolean
    }>
  }>
  argonSharedWithGemini?: boolean
  subscriptionTier?: string
  subscriptionName?: string
  error?: string
}

export interface AcpRuntimeStatusLike {
  home?: string
  contextWindow?: number
  configuredContextWindow?: number
  engineMode?: string
  quotaSource?: string
  accounts?: AcpAccountStatusLike[]
  sessionHealth?: Record<string, unknown>
}

export interface AntigravityAcpRemoteLike {
  status(): AcpRuntimeStatusLike | Promise<AcpRuntimeStatusLike>
  accounts(): Promise<AcpAccountStatusLike[]> | AcpAccountStatusLike[]
  quota(request?: { force?: boolean; accountId?: string; model?: string; sessionId?: string }): Promise<AcpQuotaSnapshotLike>
}

interface SessionIndexEntry {
  acpSessionId: string
  accountId?: string
  engineMode?: string
  sessionCwd?: string
  updatedAt?: number
}

interface DiscoveredDb {
  dbPath: string
  acpSessionId: string
  accountId: string
  accountLabel: string
  source: 'dsh-acp' | 'cli'
  contextWindow?: number
}

export interface UsageIndexerOptions {
  dshHome?: string
  dataDir?: string
  getAcpRemote?: () => AntigravityAcpRemoteLike | undefined
  getSessionPersistence?: () => DshSessionPersistenceLike | undefined
  now?: () => number
  log?: { info?(msg: string): void; warn?(msg: string): void }
}

const MIN_AGY_SCAN_INTERVAL_MS = 5_000
const MIN_DSH_SCAN_INTERVAL_MS = 30_000

/**
 * DSH's JSONL persistence appends a global corpus SHA-256 (`:<64-hex>`) to
 * legacy (<v4) session revisions (`dev:ino:size:mtimeNs:ctimeNs:<corpusHash>`),
 * which changes whenever any active session writes an event. Normalize away that
 * corpus hash so cache invalidation depends only on the session's own file state.
 */
export function normalizeDshSessionRevision(raw: unknown): string {
  const rev = String(raw ?? '')
  const match = /^(\d+:\d+:\d+:\d+:\d+):[0-9a-f]{64}$/i.exec(rev)
  return match ? `${match[1]}:legacy` : rev
}

export class UsageIndexer {
  readonly storage: UsageStorage
  private readonly dshHome: string
  private readonly getAcpRemote: () => AntigravityAcpRemoteLike | undefined
  private readonly getSessionPersistence: () => DshSessionPersistenceLike | undefined
  private readonly now: () => number
  private readonly log: { info?(msg: string): void; warn?(msg: string): void }

  private archive: ArchiveFileV1
  private calibration: QuotaCalibrationFile
  private settings: UsageSettings

  private lastScanAt = 0
  private lastAgyScanAt = 0
  private lastDshScanAt = 0
  private scanInFlight: Promise<void> | undefined
  private agyScanInFlight: Promise<void> | undefined
  private backfillTimer: ReturnType<typeof setTimeout> | undefined
  private backfillRunning = false
  private backfillPending = 0
  private disposed = false
  private sessionIndexCache: { path: string; mtimeMs: number; map: Record<string, SessionIndexEntry> } | undefined

  constructor(options: UsageIndexerOptions = {}) {
    this.dshHome = resolveDshHome(options.dshHome)
    this.storage = new UsageStorage(options.dataDir ?? join(this.dshHome, 'data', 'dsh-antigravity-usage'))
    this.getAcpRemote = options.getAcpRemote ?? (() => undefined)
    this.getSessionPersistence = options.getSessionPersistence ?? (() => undefined)
    this.now = options.now ?? (() => Date.now())
    this.log = options.log ?? {}

    this.settings = this.storage.loadSettings()
    this.archive = this.storage.loadArchive()
    this.calibration = this.storage.loadCalibration()
  }

  getSettings(): UsageSettings {
    return { ...this.settings }
  }

  private resetCalibration(): void {
    this.calibration = { version: 2, updatedAt: Date.now(), entries: {} }
    try {
      this.storage.saveCalibration(this.calibration)
    } catch (err) {
      this.log.warn?.(`dsh-antigravity-usage: failed to reset quota calibration: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  saveSettings(patch: Partial<UsageSettings>): UsageSettings {
    const prevMerge = this.settings.mergeLocalAgyCli
    const prevCliDir = this.settings.localAgyCliDir
    this.settings = this.storage.saveSettings(patch)
    if (prevMerge !== this.settings.mergeLocalAgyCli || prevCliDir !== this.settings.localAgyCliDir) {
      this.lastScanAt = 0
      this.lastAgyScanAt = 0
      this.resetCalibration()
    }
    return { ...this.settings }
  }

  dispose(): void {
    this.disposed = true
    if (this.backfillTimer !== undefined) {
      clearTimeout(this.backfillTimer)
      this.backfillTimer = undefined
    }
  }

  getIndexStats(): {
    indexedAgyDbs: number
    indexedDshSessions: number
    archiveBytes: number
    lastIndexedAt: number
    backfillPending: number
    dataDir: string
  } {
    return {
      indexedAgyDbs: Object.keys(this.archive.agyDbs).length,
      indexedDshSessions: Object.keys(this.archive.dshSessions).length,
      archiveBytes: this.storage.archiveBytes(),
      lastIndexedAt: this.lastScanAt || this.lastAgyScanAt || this.archive.updatedAt,
      backfillPending: this.backfillPending,
      dataDir: this.storage.dataDir,
    }
  }

  private async safeAcpStatus(): Promise<AcpRuntimeStatusLike | undefined> {
    const remote = this.getAcpRemote()
    if (!remote || typeof remote.status !== 'function') return undefined
    try {
      return await Promise.resolve(remote.status())
    } catch {
      return undefined
    }
  }

  private resolveAcpHome(status?: AcpRuntimeStatusLike): string {
    if (status?.home && status.home.trim().length > 0) return status.home.trim()
    return join(this.dshHome, 'cache', 'antigravity-acp')
  }

  private loadSessionIndex(acpHome: string): Record<string, SessionIndexEntry> {
    const idxPath = join(acpHome, 'session-index.json')
    try {
      if (!existsSync(idxPath)) return {}
      const mtimeMs = Math.trunc(statSync(idxPath).mtimeMs)
      if (this.sessionIndexCache && this.sessionIndexCache.path === idxPath && this.sessionIndexCache.mtimeMs === mtimeMs) {
        return this.sessionIndexCache.map
      }
      const raw = JSON.parse(readFileSync(idxPath, 'utf8')) as unknown
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
      const map: Record<string, SessionIndexEntry> = {}
      for (const [dshId, val] of Object.entries(raw as Record<string, unknown>)) {
        if (!val || typeof val !== 'object' || Array.isArray(val)) continue
        const rec = val as Record<string, unknown>
        if (typeof rec['acpSessionId'] !== 'string' || !rec['acpSessionId'].trim()) continue
        map[dshId] = {
          acpSessionId: rec['acpSessionId'].trim(),
          ...(typeof rec['accountId'] === 'string' ? { accountId: rec['accountId'] } : {}),
          ...(typeof rec['engineMode'] === 'string' ? { engineMode: rec['engineMode'] } : {}),
          ...(typeof rec['sessionCwd'] === 'string' ? { sessionCwd: rec['sessionCwd'] } : {}),
          ...(typeof rec['updatedAt'] === 'number' ? { updatedAt: rec['updatedAt'] } : {}),
        }
      }
      this.sessionIndexCache = { path: idxPath, mtimeMs, map }
      return map
    } catch {
      return {}
    }
  }

  private discoverAgyDbs(status?: AcpRuntimeStatusLike): DiscoveredDb[] {
    const found: DiscoveredDb[] = []
    const seenUuids = new Set<string>()
    const acpHome = this.resolveAcpHome(status)
    const defaultCtx = status?.contextWindow || status?.configuredContextWindow || 512_000

    const scanConvDir = (
      convDir: string,
      accountId: string,
      accountLabel: string,
      source: 'dsh-acp' | 'cli',
      ctxWindow?: number,
    ): void => {
      try {
        if (!existsSync(convDir)) return
        const entries = readdirSync(convDir, { withFileTypes: true })
        for (const ent of entries) {
          if (!ent.isFile() || !ent.name.endsWith('.db')) continue
          const uuid = ent.name.slice(0, -3)
          if (!uuid || seenUuids.has(uuid)) continue
          seenUuids.add(uuid)
          found.push({
            dbPath: join(convDir, ent.name),
            acpSessionId: uuid,
            accountId,
            accountLabel,
            source,
            contextWindow: ctxWindow || defaultCtx,
          })
        }
      } catch {
        // directory unreadable
      }
    }

    // 1. Registered ACP accounts from live plugin status
    if (Array.isArray(status?.accounts)) {
      for (const acc of status.accounts) {
        if (!acc?.geminiDir) continue
        scanConvDir(
          join(acc.geminiDir, 'agy', 'conversations'),
          acc.id || 'default',
          acc.label || acc.email || acc.id || 'default',
          'dsh-acp',
          acc.contextWindow || defaultCtx,
        )
      }
    }

    // 2. Fallback scan under `$DSH_HOME/cache/antigravity-acp`
    scanConvDir(join(acpHome, 'agy', 'conversations'), 'default', 'default', 'dsh-acp', defaultCtx)
    const accountsDir = join(acpHome, 'accounts')
    try {
      if (existsSync(accountsDir)) {
        for (const ent of readdirSync(accountsDir, { withFileTypes: true })) {
          if (!ent.isDirectory()) continue
          scanConvDir(
            join(accountsDir, ent.name, 'gemini', 'agy', 'conversations'),
            ent.name,
            ent.name,
            'dsh-acp',
            defaultCtx,
          )
        }
      }
    } catch {
      // ignore
    }

    // 3. Optional standalone local agy CLI history (deduplicated by UUID).
    // Official `agy` CLI stores DBs directly under `<localAgyCliDir>/conversations/*.db`;
    // also probe `<localAgyCliDir>/agy/conversations/*.db` for sandboxed CLI layouts.
    if (this.settings.mergeLocalAgyCli && this.settings.localAgyCliDir) {
      scanConvDir(
        join(this.settings.localAgyCliDir, 'conversations'),
        'local-cli',
        'Local agy CLI',
        'cli',
        defaultCtx,
      )
      scanConvDir(
        join(this.settings.localAgyCliDir, 'agy', 'conversations'),
        'local-cli',
        'Local agy CLI',
        'cli',
        defaultCtx,
      )
    }

    return found
  }

  async ensureAgyFresh(force = false): Promise<void> {
    const now = this.now()
    if (!force && this.lastAgyScanAt > 0 && now - this.lastAgyScanAt < MIN_AGY_SCAN_INTERVAL_MS) {
      return
    }
    if (this.agyScanInFlight) {
      await this.agyScanInFlight
      return
    }
    this.agyScanInFlight = this.runAgyDbScan(force).finally(() => {
      this.agyScanInFlight = undefined
    })
    await this.agyScanInFlight
  }

  async ensureFresh(force = false): Promise<void> {
    const now = this.now()
    if (!force && this.lastScanAt > 0 && now - this.lastScanAt < MIN_AGY_SCAN_INTERVAL_MS) {
      return
    }
    if (this.scanInFlight) {
      await this.scanInFlight
      return
    }
    this.scanInFlight = this.runIncrementalScan(force).finally(() => {
      this.scanInFlight = undefined
    })
    await this.scanInFlight
  }

  async rebuildIndex(): Promise<{ ok: true; indexedDbs: number; indexedDshSessions: number; backfillPending: number; durationMs: number }> {
    const started = Date.now()
    this.archive = { version: 1, updatedAt: 0, agyDbs: {}, dshSessions: {} }
    this.lastScanAt = 0
    this.lastAgyScanAt = 0
    this.lastDshScanAt = 0
    this.backfillPending = 0
    this.resetCalibration()
    await this.ensureFresh(true)
    return {
      ok: true,
      indexedDbs: Object.keys(this.archive.agyDbs).length,
      indexedDshSessions: Object.keys(this.archive.dshSessions).length,
      backfillPending: this.backfillPending,
      durationMs: Date.now() - started,
    }
  }

  private persistArchiveSafe(): void {
    try {
      this.storage.saveArchive(this.archive)
    } catch (err) {
      this.log.warn?.(`dsh-antigravity-usage: failed to persist archive: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  private enrichAgyEntryFromDsh(
    entry: ArchivedAgyDbEntry,
    dshId: string | undefined,
    projectPath: string,
    projectName: string,
    sessionTitle: string,
    accountLabel: string,
  ): boolean {
    let changed = false
    if (sessionTitle && entry.session.title !== sessionTitle) {
      entry.session.title = sessionTitle
      for (const c of entry.calls) c.sessionTitle = sessionTitle
      changed = true
    }
    if (projectPath && entry.session.projectPath !== projectPath) {
      entry.session.projectPath = projectPath
      entry.session.projectName = projectName
      for (const c of entry.calls) {
        c.projectPath = projectPath
        c.projectName = projectName
      }
      changed = true
    }
    if (dshId && entry.session.dshSessionId !== dshId) {
      entry.session.id = dshId
      entry.session.dshSessionId = dshId
      for (const c of entry.calls) {
        c.sessionId = dshId
        c.dshSessionId = dshId
      }
      changed = true
    }
    if (accountLabel && entry.accountLabel !== accountLabel) {
      entry.accountLabel = accountLabel
      entry.session.accountLabel = accountLabel
      for (const c of entry.calls) c.accountLabel = accountLabel
      changed = true
    }
    return changed
  }

  private async runAgyDbScan(force: boolean): Promise<boolean> {
    let dirty = false
    const acpStatus = await this.safeAcpStatus()
    const acpHome = this.resolveAcpHome(acpStatus)
    const sessionIndex = this.loadSessionIndex(acpHome)

    const acpToDsh = new Map<string, { dshSessionId: string; entry: SessionIndexEntry }>()
    for (const [dshId, entry] of Object.entries(sessionIndex)) {
      acpToDsh.set(entry.acpSessionId, { dshSessionId: dshId, entry })
    }

    const cliSummaries: Map<string, AgySummaryMeta> =
      this.settings.mergeLocalAgyCli && this.settings.localAgyCliDir
        ? readAgySummariesDb(join(this.settings.localAgyCliDir, 'conversation_summaries.db'))
        : new Map()

    const discovered = this.discoverAgyDbs(acpStatus)
    for (const dbItem of discovered) {
      const stat = statDbSignature(dbItem.dbPath)
      if (!stat || stat.mode === 'skip') continue

      const link = acpToDsh.get(dbItem.acpSessionId)
      const dshId = link?.dshSessionId
      const dshMeta = dshId ? this.archive.dshSessions[dshId] : undefined
      const cliMeta = dbItem.source === 'cli' ? cliSummaries.get(dbItem.acpSessionId.toLowerCase()) : undefined
      const projectPath = dshMeta?.projectPath || link?.entry.sessionCwd || cliMeta?.projectPath || ''
      const projectName = dshMeta?.projectName || (projectPath ? basename(projectPath.replace(/[\\/]+$/, '')) : dbItem.source === 'cli' ? 'agy CLI' : 'Antigravity')
      const sessionTitle = dshMeta?.title || cliMeta?.title || `Session ${dbItem.acpSessionId.slice(0, 8)}`

      const existing = this.archive.agyDbs[dbItem.acpSessionId]
      if (!force && existing && existing.sig === stat.sig) {
        if (this.enrichAgyEntryFromDsh(existing, dshId, projectPath, projectName, sessionTitle, dbItem.accountLabel)) {
          dirty = true
        }
        continue
      }

      const decoded = readAgySessionDb(dbItem.dbPath, {
        acpSessionId: dbItem.acpSessionId,
        ...(dshId !== undefined ? { dshSessionId: dshId } : {}),
        source: dbItem.source,
        accountId: link?.entry.accountId || dbItem.accountId,
        accountLabel: dbItem.accountLabel,
        sessionTitle,
        projectPath,
        projectName,
        ...(dbItem.contextWindow !== undefined ? { defaultContextWindow: dbItem.contextWindow } : {}),
      })
      if (!decoded) continue

      const entry: ArchivedAgyDbEntry = {
        sig: decoded.sig,
        dbPath: dbItem.dbPath,
        acpSessionId: dbItem.acpSessionId,
        accountId: link?.entry.accountId || dbItem.accountId,
        accountLabel: dbItem.accountLabel,
        source: dbItem.source,
        updatedAt: decoded.session.updatedAt,
        session: decoded.session,
        calls: decoded.calls,
      }
      this.archive.agyDbs[dbItem.acpSessionId] = entry
      dirty = true
    }

    this.lastAgyScanAt = this.now()
    if (dirty) this.persistArchiveSafe()
    return dirty
  }

  private async runDshSessionBatch(
    force: boolean,
    opts: { maxSessions: number; timeBudgetMs: number },
  ): Promise<{ dirty: boolean; remaining: number }> {
    const persistence = this.getSessionPersistence()
    if (!persistence) {
      this.backfillPending = 0
      return { dirty: false, remaining: 0 }
    }

    let snapshots
    try {
      snapshots = await persistence.list()
    } catch (err) {
      this.log.warn?.(`dsh-antigravity-usage: sessionPersistence.list failed: ${err instanceof Error ? err.message : String(err)}`)
      return { dirty: false, remaining: 0 }
    }

    const acpStatus = await this.safeAcpStatus()
    const sessionIndex = this.loadSessionIndex(this.resolveAcpHome(acpStatus))

    const pending = snapshots.filter((snap) => {
      const sid = String(snap.header.id)
      const rev = normalizeDshSessionRevision(snap.revision)
      const cached = this.archive.dshSessions[sid]
      return force || !cached || (rev.length > 0 && normalizeDshSessionRevision(cached.revision) !== rev)
    })

    // Prioritize ACP-linked sessions first (for fast title enrichment), then newest sessions first
    pending.sort((a, b) => {
      const aLinked = sessionIndex[String(a.header.id)] ? 1 : 0
      const bLinked = sessionIndex[String(b.header.id)] ? 1 : 0
      if (aLinked !== bLinked) return bLinked - aLinked
      return (Number(b.header.createdAt) || 0) - (Number(a.header.createdAt) || 0)
    })

    const started = Date.now()
    let processed = 0
    let dirty = false

    for (const snap of pending) {
      if (this.disposed) break
      if (processed >= opts.maxSessions) break
      if (processed > 0 && Date.now() - started >= opts.timeBudgetMs) break

      const sid = String(snap.header.id)
      try {
        const parsed = await readOneDshSession(persistence, snap)
        this.archive.dshSessions[sid] = parsed
        dirty = true
        // Immediately propagate freshly read title/project to any linked ACP DB entry
        const link = sessionIndex[sid]
        if (link) {
          const agyEntry = this.archive.agyDbs[link.acpSessionId]
          if (agyEntry) {
            this.enrichAgyEntryFromDsh(
              agyEntry,
              sid,
              parsed.projectPath || link.sessionCwd || '',
              parsed.projectName,
              parsed.title,
              agyEntry.accountLabel,
            )
          }
        }
      } catch (err) {
        this.log.warn?.(`dsh-antigravity-usage: failed to read DSH session ${sid}: ${err instanceof Error ? err.message : String(err)}`)
        // Record tombstone so a permanently unreadable legacy session doesn't block future scans
        this.archive.dshSessions[sid] = {
          revision: String(snap.revision ?? ''),
          sessionId: sid,
          title: `Session ${sid.slice(0, 8)}`,
          projectPath: typeof snap.header.cwd === 'string' ? snap.header.cwd : '',
          projectName: typeof snap.header.cwd === 'string' && snap.header.cwd ? basename(snap.header.cwd.replace(/[\\/]+$/, '')) : 'DSH',
          createdAt: typeof snap.header.createdAt === 'number' ? snap.header.createdAt : Date.now(),
          updatedAt: typeof snap.header.createdAt === 'number' ? snap.header.createdAt : Date.now(),
          hasAcpCalls: false,
          hasOtherCalls: false,
          compactionTimestamps: [],
          otherCalls: [],
        }
        dirty = true
      }
      processed += 1
    }

    const remaining = Math.max(0, pending.length - processed)
    this.backfillPending = remaining
    if (dirty) this.persistArchiveSafe()
    return { dirty, remaining }
  }

  private scheduleBackgroundDshBackfill(): void {
    if (this.disposed || this.backfillRunning || this.backfillTimer !== undefined || this.backfillPending <= 0) {
      return
    }
    this.backfillTimer = setTimeout(() => {
      this.backfillTimer = undefined
      if (this.disposed || this.backfillRunning) return
      this.backfillRunning = true
      this.runDshSessionBatch(false, { maxSessions: 5, timeBudgetMs: 350 })
        .catch(() => { /* logged inside */ })
        .finally(() => {
          this.backfillRunning = false
          if (!this.disposed && this.backfillPending > 0) {
            this.scheduleBackgroundDshBackfill()
          }
        })
    }, 150)
    // Don't keep Node process alive during tests or clean shutdown
    if (typeof (this.backfillTimer as unknown as { unref?: () => void }).unref === 'function') {
      (this.backfillTimer as unknown as { unref: () => void }).unref()
    }
  }

  private async runIncrementalScan(force: boolean): Promise<void> {
    const now = this.now()
    // Step 1: Fast agy SQLite DB scan first (<200ms) so ACP analytics are ready immediately
    await this.ensureAgyFresh(force)

    // Step 2: Bounded foreground DSH session scan ONLY when cold, forced, or past 30s interval
    // AND not already being backfilled smoothly in the background.
    const shouldScanDshNow =
      force ||
      this.lastDshScanAt === 0 ||
      (!this.backfillRunning && this.backfillPending === 0 && now - this.lastDshScanAt >= MIN_DSH_SCAN_INTERVAL_MS)

    if (shouldScanDshNow) {
      const { remaining } = await this.runDshSessionBatch(force, { maxSessions: 6, timeBudgetMs: 350 })
      this.lastDshScanAt = this.now()
      if (remaining > 0) {
        this.scheduleBackgroundDshBackfill()
      }
    } else if (this.backfillPending > 0) {
      this.scheduleBackgroundDshBackfill()
    }

    this.lastScanAt = this.now()
  }

  private collectActiveDataset(): {
    sessions: IndexedSessionSummary[]
    calls: IndexedCallRecord[]
  } {
    const sessions: IndexedSessionSummary[] = []
    const calls: IndexedCallRecord[] = []

    for (const entry of Object.values(this.archive.agyDbs)) {
      if (entry.source === 'cli' && !this.settings.mergeLocalAgyCli) continue
      if (entry.calls.length === 0) continue
      sessions.push(entry.session)
      for (const c of entry.calls) calls.push(c)
    }

    for (const dsh of Object.values(this.archive.dshSessions)) {
      if (dsh.otherSession && dsh.otherCalls.length > 0) {
        sessions.push(dsh.otherSession)
        for (const c of dsh.otherCalls) calls.push(c)
      }
    }

    return { sessions, calls }
  }

  async getOverview(query: OverviewQuery = {}): Promise<OverviewResponse & { backfillPending: number }> {
    await this.ensureFresh(false)
    const { sessions, calls } = this.collectActiveDataset()
    return {
      ...queryOverview(sessions, calls, query, this.lastScanAt || this.lastAgyScanAt || this.archive.updatedAt),
      backfillPending: this.backfillPending,
    }
  }

  async getModelsAndSpeed(query: ModelsSpeedQuery = {}): Promise<ModelsSpeedResponse> {
    await this.ensureFresh(false)
    const { calls } = this.collectActiveDataset()
    return queryModelsAndSpeed(calls, query, this.settings)
  }

  async getRequests(query: RequestsQuery = {}): Promise<RequestsResponse> {
    await this.ensureFresh(false)
    const { calls } = this.collectActiveDataset()
    return queryRequests(calls, query)
  }

  private async resolveAcpDbForSession(sessionId: string): Promise<{
    acpSessionId: string
    dbPath: string
    accountId: string
    accountLabel: string
    contextWindow: number
  } | undefined> {
    const status = await this.safeAcpStatus()
    const acpHome = this.resolveAcpHome(status)
    const idxMap = this.loadSessionIndex(acpHome)
    const link = idxMap[sessionId]
    const defaultCtx = status?.contextWindow || status?.configuredContextWindow || 512_000

    let acpSessionId = link?.acpSessionId
    if (!acpSessionId && sessionId.startsWith('acp:')) {
      acpSessionId = sessionId.slice(4)
    }
    if (!acpSessionId) {
      // Check archived entries referencing this dshSessionId
      for (const ent of Object.values(this.archive.agyDbs)) {
        if (ent.session.dshSessionId === sessionId) {
          return {
            acpSessionId: ent.acpSessionId,
            dbPath: ent.dbPath,
            accountId: ent.accountId,
            accountLabel: ent.accountLabel,
            contextWindow: ent.session.contextMax || defaultCtx,
          }
        }
      }
      return undefined
    }

    const accountId = link?.accountId || 'default'
    let accountLabel = accountId
    let contextWindow = defaultCtx
    const candidateDirs: string[] = []

    if (Array.isArray(status?.accounts)) {
      const matched = status.accounts.find((a) => a.id === accountId)
      if (matched) {
        accountLabel = matched.label || matched.email || matched.id
        if (matched.contextWindow && matched.contextWindow > 0) contextWindow = matched.contextWindow
        if (matched.geminiDir) candidateDirs.push(join(matched.geminiDir, 'agy', 'conversations'))
      }
      for (const acc of status.accounts) {
        if (acc.geminiDir) candidateDirs.push(join(acc.geminiDir, 'agy', 'conversations'))
      }
    }
    candidateDirs.push(join(acpHome, 'agy', 'conversations'))
    candidateDirs.push(join(acpHome, 'accounts', accountId, 'gemini', 'agy', 'conversations'))

    for (const dir of candidateDirs) {
      const p = join(dir, `${acpSessionId}.db`)
      if (existsSync(p)) {
        return { acpSessionId, dbPath: p, accountId, accountLabel, contextWindow }
      }
    }
    // Check archived path fallback
    const archived = this.archive.agyDbs[acpSessionId]
    if (archived && existsSync(archived.dbPath)) {
      return {
        acpSessionId,
        dbPath: archived.dbPath,
        accountId: archived.accountId,
        accountLabel: archived.accountLabel,
        contextWindow: archived.session.contextMax || defaultCtx,
      }
    }
    return undefined
  }

  /**
   * Low-latency single-session dock snapshot (`A1`/`A2`/`A3`).
   * Only re-reads the single targeted `.db` file if its signature changed.
   */
  async getSessionDock(sessionId: string): Promise<SessionDockResponse> {
    const empty: SessionDockResponse = {
      active: false,
      sessionId,
      turns: 0,
      calls: 0,
      llmMs: 0,
      toolMs: 0,
      ttftAvgMs: 0,
      streamTps: 0,
      wallTps: 0,
      usage: {
        input: 0,
        cacheRead: 0,
        cacheWrite: 0,
        output: 0,
        thought: 0,
        total: 0,
        cacheHitPct: 0,
        estCostUsd: 0,
        cacheSavingsUsd: 0,
      },
      context: { used: 0, max: 512_000, pct: 0, groups: [] },
      degradedCalls: 0,
      degradedSignals: [],
    }
    if (!sessionId) return empty

    const resolved = await this.resolveAcpDbForSession(sessionId)
    if (!resolved) return empty

    const stat = statDbSignature(resolved.dbPath)
    let entry = this.archive.agyDbs[resolved.acpSessionId]

    if (stat && stat.mode !== 'skip' && (!entry || entry.sig !== stat.sig)) {
      const dshMeta = this.archive.dshSessions[sessionId]
      const decoded = readAgySessionDb(resolved.dbPath, {
        acpSessionId: resolved.acpSessionId,
        dshSessionId: sessionId,
        source: 'dsh-acp',
        accountId: resolved.accountId,
        accountLabel: resolved.accountLabel,
        ...(dshMeta?.title ? { sessionTitle: dshMeta.title } : {}),
        ...(dshMeta?.projectPath ? { projectPath: dshMeta.projectPath, projectName: dshMeta.projectName } : {}),
        defaultContextWindow: resolved.contextWindow,
      })
      if (decoded) {
        entry = {
          sig: decoded.sig,
          dbPath: resolved.dbPath,
          acpSessionId: resolved.acpSessionId,
          accountId: resolved.accountId,
          accountLabel: resolved.accountLabel,
          source: 'dsh-acp',
          updatedAt: decoded.session.updatedAt,
          session: decoded.session,
          calls: decoded.calls,
        }
        this.archive.agyDbs[resolved.acpSessionId] = entry
      }
    }

    if (!entry) return empty
    const s = entry.session
    const promptDenom = s.inputTokens + s.cachedReadTokens + s.cachedWriteTokens
    const cacheHitPct = promptDenom > 0 ? Math.round((s.cachedReadTokens / promptDenom) * 1000) / 10 : 0
    const ctxMax = s.contextMax > 0 ? s.contextMax : resolved.contextWindow
    const ctxPct = ctxMax > 0 ? Math.min(100, Math.round((s.contextUsed / ctxMax) * 1000) / 10) : 0
    const streamTps = s.streamSeconds > 0 ? Math.round((s.streamTokens / s.streamSeconds) * 10) / 10 : 0
    const wallTps = s.wallSeconds > 0 ? Math.round((s.wallOutputTokens / s.wallSeconds) * 10) / 10 : 0
    const ttftAvgMs = s.ttftCount > 0 ? Math.round(s.ttftSumMs / s.ttftCount) : 0

    return {
      active: true,
      sessionId,
      acpSessionId: resolved.acpSessionId,
      accountLabel: s.accountLabel,
      model: s.model,
      modelLabel: s.modelLabel,
      effort: s.effort,
      turns: s.turns,
      calls: s.calls,
      llmMs: s.llmMs,
      toolMs: s.toolMs,
      ttftAvgMs,
      streamTps,
      wallTps,
      usage: {
        input: s.inputTokens,
        cacheRead: s.cachedReadTokens,
        cacheWrite: s.cachedWriteTokens,
        output: s.outputTokens,
        thought: s.thoughtTokens,
        total: s.totalTokens,
        cacheHitPct,
        estCostUsd: Math.round(s.estCostUsd * 10_000) / 10_000,
        cacheSavingsUsd: Math.round(s.cacheSavingsUsd * 10_000) / 10_000,
      },
      context: {
        used: s.contextUsed,
        max: ctxMax,
        pct: ctxPct,
        groups: s.contextGroups,
      },
      degradedCalls: s.degradedCalls,
      degradedSignals: s.lastDegradeSignals,
    }
  }

  /**
   * On-demand right-sidebar context inspector (`G1`/`G3`).
   */
  async getSessionContextDetail(sessionId: string): Promise<SessionContextDetailResponse> {
    const resolved = await this.resolveAcpDbForSession(sessionId)
    if (resolved) {
      const detail = readAgySessionContextDetail(resolved.dbPath, {
        sessionId,
        acpSessionId: resolved.acpSessionId,
        source: 'dsh-acp',
        accountLabel: resolved.accountLabel,
        defaultContextWindow: resolved.contextWindow,
      })
      if (detail) return detail
    }

    // Smooth fallback for non-ACP sessions or brand-new sessions without DB yet
    await this.ensureFresh(false)
    const dsh = this.archive.dshSessions[sessionId]
    if (dsh?.otherSession && dsh.otherCalls.length > 0) {
      const s = dsh.otherSession
      const pct = s.contextMax > 0 ? Math.min(100, Math.round((s.contextUsed / s.contextMax) * 1000) / 10) : 0
      return {
        sessionId,
        source: 'dsh-other',
        model: s.model,
        modelLabel: s.modelLabel,
        effort: s.effort,
        accountLabel: s.accountLabel,
        used: s.contextUsed,
        max: s.contextMax,
        pct,
        groups: s.contextUsed > 0 ? [{ key: 'chat_messages', label: 'Conversation Context', tokens: s.contextUsed, pct: 100 }] : [],
        timeline: dsh.otherCalls.map((c, i) => {
          const denom = c.inputTokens + c.cachedReadTokens + c.cachedWriteTokens
          return {
            stepIndex: i + 1,
            timestamp: c.timestamp,
            usedTokens: c.contextUsed,
            inputTokens: c.inputTokens,
            cacheReadTokens: c.cachedReadTokens,
            outputTokens: c.outputTokens,
            cacheHitPct: denom > 0 ? Math.round((c.cachedReadTokens / denom) * 1000) / 10 : 0,
          }
        }),
      }
    }

    return {
      sessionId,
      source: 'fallback',
      used: 0,
      max: 512_000,
      pct: 0,
      groups: [],
      timeline: [],
    }
  }

  /**
   * Multi-account × all model pools quota dashboard (`C1`) with 5h & weekly token
   * capacity estimation and pace evaluation. Always reuses `ctx.antigravityAcp.quota()`.
   */
  async getQuotaReport(force = false): Promise<{ accounts: AccountQuotaReport[]; acpAvailable: boolean; updatedAt: number }> {
    await this.ensureAgyFresh(false)
    const nowMs = Date.now()
    const remote = this.getAcpRemote()
    if (!remote) {
      return { accounts: [], acpAvailable: false, updatedAt: nowMs }
    }

    let accountList: AcpAccountStatusLike[] = []
    try {
      accountList = await Promise.resolve(remote.accounts())
    } catch {
      const status = await this.safeAcpStatus()
      accountList = status?.accounts ?? []
    }

    if (accountList.length === 0) {
      return { accounts: [], acpAvailable: true, updatedAt: nowMs }
    }

    // Collect local ACP (and optionally merged local agy CLI) usage events for 5h/weekly token calibration.
    // Standalone `agy` CLI shares the machine's system account quota (`system: true` or `'default'`),
    // so attribute `'cli'` events to that account when `mergeLocalAgyCli` is enabled.
    const systemAccountId = accountList.find((a) => a.system === true)?.id || accountList.find((a) => a.id === 'default')?.id || accountList[0]?.id || 'default'
    const usageEvents: QuotaUsageEvent[] = []
    let earliestEventMs: number | null = null
    for (const entry of Object.values(this.archive.agyDbs)) {
      if (entry.source === 'cli' && !this.settings.mergeLocalAgyCli) continue
      for (const c of entry.calls) {
        if (c.timestamp > 0 && (earliestEventMs === null || c.timestamp < earliestEventMs)) {
          earliestEventMs = c.timestamp
        }
        usageEvents.push({
          accountId: entry.source === 'cli' ? systemAccountId : c.accountId,
          poolKind: c.poolKind,
          timestamp: c.timestamp,
          inputTokens: c.inputTokens,
          cachedReadTokens: c.cachedReadTokens,
          outputTokens: c.outputTokens,
          estCostUsd: c.estCostUsd,
        })
      }
    }

    let calDirty = false
    const reports: AccountQuotaReport[] = []

    for (const acc of accountList) {
      const accId = acc.id || 'default'
      const accLabel = acc.label || acc.email || accId
      let snap: AcpQuotaSnapshotLike | undefined
      let errMsg: string | undefined
      try {
        snap = await remote.quota({ accountId: accId, force })
        if (snap?.error) errMsg = snap.error
      } catch (err) {
        errMsg = err instanceof Error ? err.message : String(err)
      }

      const rawGroups = Array.isArray(snap?.groups) ? snap!.groups : []
      const argonShared = snap?.argonSharedWithGemini === true || acc.subscriptionTier === 'ULTRA' || acc.subscriptionTier === 'ENTERPRISE'

      const enrichedGroups: EnrichedQuotaGroup[] = rawGroups.map((g) => {
        const rawKind = String(g.kind || '').toLowerCase()
        const gName = String(g.name || '')
        const kind: QuotaPoolKind =
          rawKind === 'argon' || /\bargon\b/i.test(gName)
            ? 'argon'
            : rawKind === 'claude' || (/claude|gpt|oss/i.test(gName) && !/gemini/i.test(gName))
              ? 'claude'
              : 'gemini'

        const rawBuckets = Array.isArray(g.buckets) ? g.buckets : []
        const buckets: EnrichedQuotaBucket[] = rawBuckets.map((b) => {
          const bInput = {
            id: String(b.id || b.name || 'bucket'),
            name: String(b.name || b.id || 'Quota'),
            ...(b.window !== undefined ? { window: b.window } : {}),
            remainingFraction: typeof b.remainingFraction === 'number' && Number.isFinite(b.remainingFraction)
              ? Math.max(0, Math.min(1, b.remainingFraction))
              : 0,
            ...(b.resetTime !== undefined ? { resetTime: b.resetTime } : {}),
            ...(b.disabled !== undefined ? { disabled: b.disabled } : {}),
          }
          const win = classifyQuotaWindow(bInput)
          const paused = isQuotaBucketPaused(bInput)
          const lowAlert = !paused && bInput.remainingFraction <= 0.1
          const pace = evaluateQuotaPace(bInput, nowMs)

          const calKey = win === '5h' || win === 'weekly' ? calibrationKeyOf(accId, kind, win) : undefined
          const prevCal = calKey ? this.calibration.entries[calKey] ?? null : null
          const { estimate, nextCalibration } = computeBucketTokenEstimate({
            accountId: accId,
            poolKind: kind,
            argonSharedWithGemini: argonShared,
            mergeLocalAgyCli: this.settings.mergeLocalAgyCli,
            bucket: bInput,
            usageEvents,
            historyCoverageStartMs: earliestEventMs,
            calibrationEntry: prevCal,
            nowMs,
          })
          if (calKey && nextCalibration) {
            this.calibration.entries[calKey] = nextCalibration
            calDirty = true
          }

          return {
            id: bInput.id,
            name: bInput.name,
            window: win,
            remainingFraction: bInput.remainingFraction,
            ...(bInput.resetTime !== undefined ? { resetTime: bInput.resetTime } : {}),
            ...(bInput.disabled !== undefined ? { disabled: bInput.disabled } : {}),
            paused,
            lowAlert,
            pace,
            tokenEstimate: estimate,
          }
        })

        // Order weekly first, then 5h, matching ACP convention
        buckets.sort((a, b) => {
          const rank = (w: string) => (w === 'weekly' ? 0 : w === '5h' ? 1 : 2)
          return rank(a.window) - rank(b.window)
        })

        return {
          kind,
          name: gName || (kind === 'argon' ? 'Argon' : kind === 'claude' ? 'Claude & GPT' : 'Gemini'),
          buckets,
        }
      })

      reports.push({
        id: accId,
        label: accLabel,
        ...(acc.email ? { email: acc.email } : {}),
        ...(acc.subscriptionTier || snap?.subscriptionTier ? { subscriptionTier: acc.subscriptionTier || snap?.subscriptionTier } : {}),
        ...(acc.subscriptionName || snap?.subscriptionName ? { subscriptionName: acc.subscriptionName || snap?.subscriptionName } : {}),
        ...(acc.state ? { state: acc.state } : {}),
        enabled: acc.enabled !== false,
        ...(acc.cooldowns ? { cooldowns: acc.cooldowns } : {}),
        groups: enrichedGroups,
        updatedAt: nowMs,
        ...(errMsg ? { error: errMsg } : {}),
      })
    }

    if (calDirty) {
      try {
        this.storage.saveCalibration(this.calibration)
      } catch (err) {
        this.log.warn?.(`dsh-antigravity-usage: failed to persist quota calibration: ${err instanceof Error ? err.message : String(err)}`)
      }
    }

    return { accounts: reports, acpAvailable: true, updatedAt: nowMs }
  }
}
