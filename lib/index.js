import { UsageIndexer } from './indexer.js';
import { AntigravityUsageRemote, registerUsageRemote } from './remote.js';
export const name = 'antigravity-usage';
export function apply(ctx) {
    const indexer = new UsageIndexer({
        getAcpRemote: ()=>ctx.get('antigravityAcp'),
        getSessionPersistence: ()=>ctx.get('sessionPersistence'),
        log: {
            info: (msg)=>ctx.logger.info(msg),
            warn: (msg)=>ctx.logger.warn(msg)
        }
    });
    registerUsageRemote(ctx);
    ctx.effect(function*() {
        yield ()=>indexer.dispose();
        const remoteFiber = ctx.plugin(AntigravityUsageRemote, {
            indexer
        });
        if (typeof remoteFiber?.dispose === 'function') {
            yield ()=>remoteFiber.dispose();
        }
    }, 'antigravity-usage: remote service');
    ctx.inject([
        'settings'
    ], (settingsCtx)=>{
        const settings = settingsCtx.get('settings');
        if (typeof settings?.configure === 'function') {
            settingsCtx.effect(()=>settings.configure({
                    auto: false
                }, ctx.fiber), 'antigravity-usage: custom settings section');
        }
    });
    ctx.logger.info(`dsh-antigravity-usage: initialized (dataDir=${indexer.storage.dataDir})`);
}


//# sourceURL=index.ts