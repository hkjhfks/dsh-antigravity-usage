import { basename } from 'node:path';
import { estimateCallCost, inferQuotaPoolKind } from './pricing.js';
function asRecord(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v) ? v : undefined;
}
function extractTextSnippet(content, maxLen = 64) {
    if (typeof content === 'string') {
        const clean = content.replace(/\s+/g, ' ').trim();
        return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
    }
    if (Array.isArray(content)) {
        for (const block of content){
            const rec = asRecord(block);
            if (rec && rec['type'] === 'text' && typeof rec['text'] === 'string') {
                const snip = extractTextSnippet(rec['text'], maxLen);
                if (snip) return snip;
            }
        }
    }
    return '';
}
function shortProjectName(cwd) {
    const clean = cwd.replace(/[\\/]+$/, '');
    if (!clean) return 'DSH';
    return basename(clean) || clean;
}
function readNum(rec, key) {
    const v = rec?.[key];
    return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
}
function extractStreamTiming(stream, stepStartTime, completedTime) {
    const wallMs = stepStartTime !== undefined && completedTime >= stepStartTime ? completedTime - stepStartTime : 0;
    let firstDeltaTime;
    let lastDeltaTime;
    if (Array.isArray(stream)) {
        for (const item of stream){
            const rec = asRecord(item);
            if (!rec) continue;
            const ts = typeof rec['time'] === 'number' ? rec['time'] : typeof rec['at'] === 'number' ? rec['at'] : undefined;
            if (ts !== undefined && Number.isFinite(ts) && ts > 0) {
                if (firstDeltaTime === undefined || ts < firstDeltaTime) firstDeltaTime = ts;
                if (lastDeltaTime === undefined || ts > lastDeltaTime) lastDeltaTime = ts;
            }
        }
    }
    let ttftMs = 0;
    let streamMs = 0;
    if (stepStartTime !== undefined && firstDeltaTime !== undefined && firstDeltaTime >= stepStartTime) {
        ttftMs = firstDeltaTime - stepStartTime;
        if (lastDeltaTime !== undefined && lastDeltaTime >= firstDeltaTime) {
            streamMs = lastDeltaTime - firstDeltaTime;
        } else if (completedTime >= firstDeltaTime) {
            streamMs = completedTime - firstDeltaTime;
        }
    } else if (wallMs > 0) {
        streamMs = wallMs;
    }
    return {
        ttftSeconds: Math.round(ttftMs / 1000 * 1000) / 1000,
        streamSeconds: Math.round(streamMs / 1000 * 1000) / 1000,
        wallSeconds: Math.round((wallMs > 0 ? wallMs : ttftMs + streamMs) / 1000 * 1000) / 1000
    };
}
export async function readOneDshSession(persistence, snapshot) {
    const sessionId = String(snapshot.header.id);
    const revision = String(snapshot.revision ?? '');
    const createdAt = typeof snapshot.header.createdAt === 'number' ? snapshot.header.createdAt : Date.now();
    const projectPath = typeof snapshot.header.cwd === 'string' ? snapshot.header.cwd : '';
    const projectName = shortProjectName(projectPath);
    let title = '';
    let fallbackTitle = '';
    let updatedAt = createdAt;
    let hasAcpCalls = false;
    let hasOtherCalls = false;
    const compactionTimestamps = [];
    let currentProvider = '';
    let currentModel = 'unknown';
    let currentEffort = '';
    let currentContextWindow = 128_000;
    const stepStartTimes = new Map();
    const toolCallTimes = new Map();
    const otherTurns = new Set();
    const otherCalls = [];
    let otherToolMs = 0;
    let otherLlmMs = 0;
    let otherTtftSumMs = 0;
    let otherTtftCount = 0;
    let otherStreamTokens = 0;
    let otherStreamSec = 0;
    let otherWallOutTokens = 0;
    let otherWallSec = 0;
    let otherInputSum = 0;
    let otherOutputSum = 0;
    let otherCacheReadSum = 0;
    let otherCacheWriteSum = 0;
    let otherThoughtSum = 0;
    let otherTotalSum = 0;
    let otherCostSum = 0;
    let otherSavingsSum = 0;
    let otherLastCtxUsed = 0;
    let otherLastCtxMax = 128_000;
    let otherLastModel = 'unknown';
    let otherLastProvider = '';
    let otherLastEffort = '';
    const handle = await persistence.open(sessionId, 'read');
    try {
        let offset = 0;
        const pageSize = 500;
        for(;;){
            const slice = await handle.read(offset, pageSize);
            const events = slice.events;
            if (!events || events.length === 0) break;
            for (const ev of events){
                if (typeof ev.time === 'number' && ev.time > updatedAt) {
                    updatedAt = ev.time;
                }
                const data = asRecord(ev.data);
                if (ev.type === 'session/title' && typeof data?.['title'] === 'string' && data['title'].trim()) {
                    title = data['title'].trim();
                } else if (ev.type === 'user/message' && !fallbackTitle && data) {
                    const source = asRecord(data['source']);
                    const isHuman = !source || source['kind'] === 'user';
                    if (isHuman) {
                        const snip = extractTextSnippet(data['content']);
                        if (snip) fallbackTitle = snip;
                    }
                } else if (ev.type === 'request/header' && data) {
                    const header = asRecord(data['header']);
                    const cfg = asRecord(header?.['config']);
                    if (cfg) {
                        if (typeof cfg['provider'] === 'string' && cfg['provider'].trim()) {
                            currentProvider = cfg['provider'].trim();
                        }
                        if (typeof cfg['model'] === 'string' && cfg['model'].trim()) {
                            currentModel = cfg['model'].trim();
                        }
                        if (typeof cfg['reasoningEffort'] === 'string') {
                            currentEffort = cfg['reasoningEffort'].trim().toLowerCase();
                        }
                    }
                } else if (ev.type === 'request/context' && data) {
                    if (typeof data['provider'] === 'string' && data['provider'].trim()) {
                        currentProvider = data['provider'].trim();
                    }
                    if (typeof data['model'] === 'string' && data['model'].trim()) {
                        currentModel = data['model'].trim();
                    }
                    const win = readNum(data, 'contextWindow');
                    if (win > 0) currentContextWindow = win;
                } else if (ev.type === 'step/start' && data) {
                    const key = `${String(data['turn'] ?? 0)}:${String(data['step'] ?? 0)}`;
                    stepStartTimes.set(key, ev.time);
                } else if (ev.type === 'tool/call' && data) {
                    if (currentProvider !== 'antigravity' && typeof data['callId'] === 'string') {
                        toolCallTimes.set(data['callId'], ev.time);
                    }
                } else if (ev.type === 'tool/result' && data) {
                    if (currentProvider !== 'antigravity') {
                        const msg = asRecord(data['message']);
                        const callId = typeof msg?.['toolCallId'] === 'string' ? msg['toolCallId'] : typeof msg?.['callId'] === 'string' ? msg['callId'] : undefined;
                        if (callId && toolCallTimes.has(callId)) {
                            const started = toolCallTimes.get(callId);
                            toolCallTimes.delete(callId);
                            if (ev.time >= started && ev.time - started <= 600_000) {
                                otherToolMs += ev.time - started;
                            }
                        }
                    }
                } else if (ev.type === 'compaction/end' || ev.type === 'compaction' || asRecord(ev.surfaceOp)?.['op'] === 'replace') {
                    compactionTimestamps.push(ev.time);
                } else if (ev.type === 'assistant/message' && data) {
                    const isAcp = currentProvider.toLowerCase() === 'antigravity';
                    if (isAcp) {
                        hasAcpCalls = true;
                        continue;
                    }
                    const usage = asRecord(data['usage']);
                    if (!usage) continue;
                    const inp = readNum(usage, 'inputTokens');
                    const out = readNum(usage, 'outputTokens');
                    const cacheRead = readNum(usage, 'cacheReadTokens');
                    const cacheWrite = readNum(usage, 'cacheWriteTokens');
                    const thought = readNum(usage, 'reasoningTokens');
                    const total = readNum(usage, 'totalTokens') || inp + cacheRead + cacheWrite + out;
                    if (total <= 0) continue;
                    hasOtherCalls = true;
                    const turn = typeof data['turn'] === 'number' ? data['turn'] : 0;
                    const step = typeof data['step'] === 'number' ? data['step'] : 0;
                    otherTurns.add(turn);
                    const startKey = `${turn}:${step}`;
                    const startTs = stepStartTimes.get(startKey);
                    const timing = extractStreamTiming(data['stream'], startTs, ev.time);
                    const textOut = Math.max(0, out - thought);
                    const streamTps = timing.streamSeconds > 0.05 && textOut > 0 ? Math.round(textOut / timing.streamSeconds * 10) / 10 : 0;
                    const wallTps = timing.wallSeconds > 0.05 && out > 0 ? Math.round(out / timing.wallSeconds * 10) / 10 : 0;
                    const model = currentModel || 'unknown';
                    const provider = currentProvider || 'external';
                    const cost = estimateCallCost({
                        model,
                        inputTokens: inp,
                        cachedReadTokens: cacheRead,
                        cachedWriteTokens: cacheWrite,
                        outputTokens: out,
                        timestamp: ev.time
                    });
                    const ctxUsed = inp + cacheRead + cacheWrite;
                    otherCalls.push({
                        id: `dsh:${sessionId}:${ev.seq}`,
                        sessionId,
                        dshSessionId: sessionId,
                        sessionTitle: title || fallbackTitle || `Session ${sessionId.slice(0, 8)}`,
                        projectPath,
                        projectName,
                        source: 'dsh-other',
                        provider,
                        accountId: provider,
                        accountLabel: provider,
                        model,
                        modelLabel: model,
                        effort: currentEffort,
                        poolKind: inferQuotaPoolKind(model),
                        timestamp: ev.time,
                        inputTokens: inp,
                        outputTokens: out,
                        cachedReadTokens: cacheRead,
                        cachedWriteTokens: cacheWrite,
                        thoughtTokens: thought,
                        textOutTokens: textOut,
                        totalTokens: total,
                        contextUsed: ctxUsed,
                        contextMax: currentContextWindow,
                        ttftSeconds: timing.ttftSeconds,
                        streamSeconds: timing.streamSeconds,
                        wallSeconds: timing.wallSeconds,
                        streamTps,
                        wallTps,
                        estCostUsd: cost.estCostUsd,
                        cacheSavingsUsd: cost.cacheSavingsUsd,
                        degraded: false,
                        degradeScore: 0,
                        degradeSignals: []
                    });
                    otherLlmMs += Math.round(timing.wallSeconds * 1000);
                    if (timing.ttftSeconds > 0) {
                        otherTtftSumMs += Math.round(timing.ttftSeconds * 1000);
                        otherTtftCount += 1;
                    }
                    if (timing.streamSeconds > 0.05 && textOut > 0) {
                        otherStreamTokens += textOut;
                        otherStreamSec += timing.streamSeconds;
                    }
                    if (timing.wallSeconds > 0.05 && out > 0) {
                        otherWallOutTokens += out;
                        otherWallSec += timing.wallSeconds;
                    }
                    otherInputSum += inp;
                    otherOutputSum += out;
                    otherCacheReadSum += cacheRead;
                    otherCacheWriteSum += cacheWrite;
                    otherThoughtSum += thought;
                    otherTotalSum += total;
                    otherCostSum += cost.estCostUsd;
                    otherSavingsSum += cost.cacheSavingsUsd;
                    otherLastCtxUsed = ctxUsed;
                    otherLastCtxMax = currentContextWindow;
                    otherLastModel = model;
                    otherLastProvider = provider;
                    otherLastEffort = currentEffort;
                }
            }
            offset += events.length;
            if (events.length < pageSize) break;
        }
    } finally{
        await handle.close();
    }
    const finalTitle = title || fallbackTitle || `Session ${sessionId.slice(0, 8)}`;
    for (const c of otherCalls){
        c.sessionTitle = finalTitle;
    }
    let otherSession;
    if (hasOtherCalls && otherCalls.length > 0) {
        otherSession = {
            id: hasAcpCalls ? `${sessionId}:other` : sessionId,
            dshSessionId: sessionId,
            source: 'dsh-other',
            provider: otherLastProvider || 'external',
            title: finalTitle,
            projectPath,
            projectName,
            accountId: otherLastProvider || 'external',
            accountLabel: otherLastProvider || 'external',
            model: otherLastModel,
            modelLabel: otherLastModel,
            effort: otherLastEffort,
            createdAt,
            updatedAt,
            turns: Math.max(1, otherTurns.size),
            calls: otherCalls.length,
            llmMs: otherLlmMs,
            toolMs: otherToolMs,
            ttftSumMs: otherTtftSumMs,
            ttftCount: otherTtftCount,
            streamTokens: otherStreamTokens,
            streamSeconds: Math.round(otherStreamSec * 1000) / 1000,
            wallOutputTokens: otherWallOutTokens,
            wallSeconds: Math.round(otherWallSec * 1000) / 1000,
            inputTokens: otherInputSum,
            outputTokens: otherOutputSum,
            cachedReadTokens: otherCacheReadSum,
            cachedWriteTokens: otherCacheWriteSum,
            thoughtTokens: otherThoughtSum,
            totalTokens: otherTotalSum,
            estCostUsd: Math.round(otherCostSum * 1_000_000) / 1_000_000,
            cacheSavingsUsd: Math.round(otherSavingsSum * 1_000_000) / 1_000_000,
            contextUsed: otherLastCtxUsed,
            contextMax: otherLastCtxMax,
            contextGroups: [],
            degradedCalls: 0,
            lastDegradeSignals: [],
            compactionCount: compactionTimestamps.length
        };
    }
    return {
        revision,
        sessionId,
        title: finalTitle,
        projectPath,
        projectName,
        createdAt,
        updatedAt,
        hasAcpCalls,
        hasOtherCalls,
        compactionTimestamps,
        ...otherSession !== undefined ? {
            otherSession
        } : {},
        otherCalls
    };
}


//# sourceURL=dsh-sessions.ts