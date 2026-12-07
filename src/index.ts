/**
 * DeepSeek Harness Host plugin entry for `dsh-antigravity-usage`.
 *
 * Completely decoupled from `dsh-llm-antigravity-acp`: optionally consumes
 * `ctx.antigravityAcp` and `ctx.sessionPersistence` when present, persists
 * compact incremental archives under `$DSH_HOME/data/dsh-antigravity-usage/`,
 * and exposes the `antigravityUsage` Typert Remote service to the Web client.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { DshSessionPersistenceLike } from './dsh-sessions.ts'
import { UsageIndexer, type AntigravityAcpRemoteLike } from './indexer.ts'
import { AntigravityUsageRemote, registerUsageRemote } from './remote.ts'

export const name = 'antigravity-usage'

export function apply(ctx: Context): void {
  const indexer = new UsageIndexer({
    getAcpRemote: () => ctx.get('antigravityAcp') as AntigravityAcpRemoteLike | undefined,
    getSessionPersistence: () => ctx.get('sessionPersistence') as DshSessionPersistenceLike | undefined,
    log: {
      info: (msg) => ctx.logger.info(msg),
      warn: (msg) => ctx.logger.warn(msg),
    },
  })

  registerUsageRemote(ctx)

  ctx.effect(function* () {
    yield () => indexer.dispose()
    const remoteFiber = ctx.plugin(AntigravityUsageRemote, { indexer })
    if (typeof remoteFiber?.dispose === 'function') {
      yield () => remoteFiber.dispose()
    }
  }, 'antigravity-usage: remote service')

  // Avoid auto-generating a redundant schema settings panel; we ship a custom settings.section
  ctx.inject(['settings'], (settingsCtx) => {
    const settings = settingsCtx.get('settings') as
      | { configure?: (opts: { auto: boolean }, fiber: unknown) => () => void }
      | undefined
    if (typeof settings?.configure === 'function') {
      settingsCtx.effect(
        () => settings.configure!({ auto: false }, ctx.fiber),
        'antigravity-usage: custom settings section',
      )
    }
  })

  ctx.logger.info(`dsh-antigravity-usage: initialized (dataDir=${indexer.storage.dataDir})`)
}
