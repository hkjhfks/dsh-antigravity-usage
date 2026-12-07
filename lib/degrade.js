export const GEMINI4_FAMILIES = [
    'hydrogen',
    'neon',
    'carbon',
    'argon'
];
export const DEFAULT_FAST_DECODE_WALL_TPS = {
    hydrogen: 330,
    neon: 175,
    carbon: 130,
    argon: 120
};
export function gemini4Family(model) {
    const match = /argon|carbon|hydrogen|neon/i.exec(model);
    return match === null ? undefined : match[0].toLowerCase();
}
export function isGemini4Flagship(model) {
    return gemini4Family(model) !== undefined;
}
export function evaluateDegradeFingerprint(input) {
    const { step } = input;
    const family = gemini4Family(input.model);
    const contextTokens = Math.max(0, step.inputTokens) + Math.max(0, step.cachedReadTokens);
    const rawStreamTps = step.streamSeconds > 0.05 && step.textOutTokens > 0 ? step.textOutTokens / step.streamSeconds : 0;
    const rawWallTps = step.wallSeconds > 0.05 && step.outputTokens > 0 ? step.outputTokens / step.wallSeconds : 0;
    const streamTps = Math.round(rawStreamTps * 10) / 10;
    const wallTps = Math.round(rawWallTps * 10) / 10;
    const ttftSeconds = Math.round(Math.max(0, step.ttftSeconds) * 100) / 100;
    const blockAlignedCache = step.cachedReadTokens >= 4_096 && step.cachedReadTokens % 2048 === 0;
    const exactPrefixCache = step.cachedReadTokens > 0 && step.cachedReadTokens % 2048 !== 0;
    if (family === undefined || contextTokens === 0 && step.outputTokens === 0) {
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
            exactPrefixCache: false
        };
    }
    let score = 0;
    const signals = [];
    const near128kCap = contextTokens >= 127_950 && contextTokens <= 128_000 && !exactPrefixCache;
    if (near128kCap && (input.cwmEstTokens !== undefined && input.cwmEstTokens >= 140_000 || input.prevTotalInput !== undefined && input.prevTotalInput >= 140_000 || blockAlignedCache)) {
        score += 5;
        const origin = input.cwmEstTokens ?? input.prevTotalInput ?? contextTokens;
        signals.push({
            kind: 'context_truncated',
            points: 5,
            detail: `${Math.round(origin / 1000)}K→128K`,
            ...input.cwmEstTokens !== undefined ? {
                cwmEstTokens: input.cwmEstTokens
            } : {}
        });
    }
    const uncompactedSession = input.cwmEstTokens !== undefined ? input.prevTotalInput !== undefined && input.cwmEstTokens >= input.prevTotalInput : input.prevTotalInput !== undefined && contextTokens >= input.prevTotalInput * 0.65;
    if (contextTokens > 0 && input.prevCacheRead !== undefined && input.prevCacheRead >= 16_000 && step.cachedReadTokens === 0 && input.prevTotalInput !== undefined && input.prevTotalInput - contextTokens >= 2_000 && uncompactedSession) {
        const dropped = input.prevTotalInput - contextTokens;
        score += 4;
        signals.push({
            kind: 'cache_cliff',
            points: 4,
            detail: `-${(dropped / 1000).toFixed(1)}K`,
            droppedTokens: dropped
        });
    }
    const wallCeiling = input.fastDecodeWallTps?.[family] ?? DEFAULT_FAST_DECODE_WALL_TPS[family];
    if (wallCeiling > 0 && step.outputTokens >= 350 && rawWallTps >= wallCeiling) {
        score += 2;
        signals.push({
            kind: 'fast_decode',
            points: 2,
            detail: `${Math.round(rawWallTps)} tok/s`,
            streamTps,
            wallTps
        });
    }
    if (blockAlignedCache) {
        const consecutiveBlocks = (input.priorBlockAlignedCount ?? 0) + 1;
        const pts = consecutiveBlocks >= 2 ? 3 : 2;
        score += pts;
        signals.push({
            kind: 'block_cache',
            points: pts,
            detail: String(step.cachedReadTokens),
            cachedReadTokens: step.cachedReadTokens,
            consecutiveBlocks
        });
    }
    const eff = input.effort.toLowerCase();
    if (eff === 'high' || eff === 'xhigh' || eff === 'max') {
        const nonTrivialZeroThought = step.thoughtTokens === 0 && (step.outputTokens >= 60 || input.isToolStep === true && step.outputTokens > 0);
        if (nonTrivialZeroThought) {
            const pts = step.ttftSeconds > 0 && step.ttftSeconds < 15 || blockAlignedCache ? 3 : 2;
            score += pts;
            signals.push({
                kind: 'shallow_thought',
                points: pts,
                detail: '0 tok',
                thoughtTokens: 0,
                ttftSeconds
            });
        }
    }
    const truncated = signals.some((s)=>s.kind === 'context_truncated');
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
        exactPrefixCache
    };
}


//# sourceURL=degrade.ts