import { existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename } from 'node:path';
import { evaluateDegradeFingerprint } from './degrade.js';
import { estimateCallCost, inferQuotaPoolKind } from './pricing.js';
import { decodeGenMetadataBlob, decodeStepMetadataBlob, normalizeModelIdentity } from './protobuf.js';
let cachedDbCtor;
function loadDatabaseSync() {
    if (cachedDbCtor !== undefined) return cachedDbCtor ?? undefined;
    try {
        const req = createRequire(import.meta.url);
        const mod = req('node:sqlite');
        cachedDbCtor = typeof mod.DatabaseSync === 'function' ? mod.DatabaseSync : null;
    } catch  {
        cachedDbCtor = null;
    }
    return cachedDbCtor ?? undefined;
}
export function statDbSignature(dbPath) {
    try {
        const st = statSync(dbPath);
        if (!st.isFile()) return undefined;
        const walPath = `${dbPath}-wal`;
        const shmPath = `${dbPath}-shm`;
        const hasWal = existsSync(walPath);
        const hasShm = existsSync(shmPath);
        let walSize = 0;
        let walMtimeMs = 0;
        if (hasWal) {
            try {
                const wst = statSync(walPath);
                walSize = wst.size;
                walMtimeMs = Math.trunc(wst.mtimeMs);
            } catch  {}
        }
        const sig = `${st.size}:${Math.trunc(st.mtimeMs)}:${walSize}:${walMtimeMs}`;
        if (st.size === 0) {
            return {
                sig,
                size: 0,
                mtimeMs: st.mtimeMs,
                mode: 'skip'
            };
        }
        if (!hasWal || walSize === 0) {
            return {
                sig,
                size: st.size,
                mtimeMs: st.mtimeMs,
                mode: 'immutable'
            };
        }
        if (hasWal && hasShm) {
            return {
                sig,
                size: st.size,
                mtimeMs: st.mtimeMs,
                mode: 'ro'
            };
        }
        return {
            sig,
            size: st.size,
            mtimeMs: st.mtimeMs,
            mode: 'skip'
        };
    } catch  {
        return undefined;
    }
}
function toSqliteUri(dbPath, mode) {
    const normalized = dbPath.replace(/\\/g, '/');
    const encoded = encodeURI(normalized).replace(/#/g, '%23').replace(/\?/g, '%3F');
    const prefix = encoded.startsWith('/') ? 'file:' : 'file:/';
    return mode === 'immutable' ? `${prefix}${encoded}?immutable=1` : `${prefix}${encoded}?mode=ro`;
}
export function withSafeReadOnlyDb(dbPath, fallback, reader) {
    const info = statDbSignature(dbPath);
    if (!info || info.mode === 'skip') return fallback;
    const DatabaseSync = loadDatabaseSync();
    if (!DatabaseSync) return fallback;
    const uri = toSqliteUri(dbPath, info.mode);
    try {
        const db = new DatabaseSync(uri, {
            readOnly: true,
            timeout: 100
        });
        try {
            return reader(db, info);
        } finally{
            db.close();
        }
    } catch  {
        return fallback;
    }
}
function iterateRows(stmt, ...params) {
    if (typeof stmt.iterate === 'function') {
        return stmt.iterate(...params);
    }
    return stmt.all(...params);
}
function asBytes(raw) {
    if (raw instanceof Uint8Array) return raw;
    if (ArrayBuffer.isView(raw)) return new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    return undefined;
}
function asInt(raw) {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (typeof raw === 'bigint') return Number(raw);
    return undefined;
}
function tableExists(db, name) {
    try {
        const row = db.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ? LIMIT 1").get(name);
        return row !== undefined;
    } catch  {
        return false;
    }
}
function readStepTimings(db, includeFallbackUsage) {
    const byIdx = new Map();
    const modelSteps = [];
    let toolMs = 0;
    let turns = 0;
    let firstTs = 0;
    let lastTs = 0;
    if (!tableExists(db, 'steps')) {
        return {
            byIdx,
            modelSteps,
            toolMs,
            turns: 1,
            firstTs,
            lastTs
        };
    }
    let stmt;
    try {
        stmt = db.prepare('SELECT idx, step_type, status, metadata FROM steps ORDER BY idx ASC');
    } catch  {
        return {
            byIdx,
            modelSteps,
            toolMs,
            turns: 1,
            firstTs,
            lastTs
        };
    }
    const nonModelDurations = [];
    let firstModelIdx = Number.POSITIVE_INFINITY;
    let lastModelIdx = -1;
    for (const row of iterateRows(stmt)){
        const idx = asInt(row['idx']);
        if (idx === undefined) continue;
        const stepType = asInt(row['step_type']) ?? 0;
        const status = asInt(row['status']) ?? 0;
        const bytes = asBytes(row['metadata']);
        const decoded = bytes ? decodeStepMetadataBlob(bytes, includeFallbackUsage && stepType === 15 && status === 3) : undefined;
        const startMs = decoded?.startSec !== undefined ? Math.round(decoded.startSec * 1000) : undefined;
        const firstMs = decoded?.firstSec !== undefined ? Math.round(decoded.firstSec * 1000) : undefined;
        const endMs = decoded?.endSec !== undefined ? Math.round(decoded.endSec * 1000) : undefined;
        if (startMs && startMs > 0) {
            if (firstTs === 0 || startMs < firstTs) firstTs = startMs;
            if (startMs > lastTs) lastTs = startMs;
        }
        if (endMs && endMs > lastTs) lastTs = endMs;
        const entry = {
            idx,
            stepType,
            status,
            ...startMs !== undefined ? {
                startMs
            } : {},
            ...firstMs !== undefined ? {
                firstMs
            } : {},
            ...endMs !== undefined ? {
                endMs
            } : {},
            ...decoded?.usage !== undefined ? {
                fallbackUsage: decoded.usage
            } : {}
        };
        byIdx.set(idx, entry);
        if (stepType === 15 && status === 3) {
            modelSteps.push(entry);
            if (idx < firstModelIdx) firstModelIdx = idx;
            if (idx > lastModelIdx) lastModelIdx = idx;
        } else if (stepType === 1 || stepType === 2 || stepType === 14 || stepType === 10) {
            if (stepType === 1 || stepType === 2 || stepType === 14) turns += 1;
        } else if (startMs !== undefined && endMs !== undefined && endMs > startMs) {
            const dur = endMs - startMs;
            if (dur > 0 && dur <= 600_000) {
                nonModelDurations.push({
                    idx,
                    stepType,
                    durMs: dur
                });
            }
        }
    }
    for (const item of nonModelDurations){
        if (lastModelIdx >= 0 && item.idx >= firstModelIdx && item.idx <= lastModelIdx) {
            toolMs += item.durMs;
        }
    }
    return {
        byIdx,
        modelSteps,
        toolMs,
        turns: turns > 0 ? turns : Math.max(1, modelSteps.length > 0 ? 1 : 0),
        firstTs,
        lastTs
    };
}
function billedTotal(u) {
    return u.inputTokens + u.outputTokens + u.cachedReadTokens + u.cachedWriteTokens + u.thoughtTokens;
}
function shortProjectName(projectPath) {
    const clean = projectPath.replace(/[\\/]+$/, '');
    if (!clean) return '(unknown)';
    return basename(clean) || clean;
}
function extractPathFromWorkspaceUris(raw) {
    if (!raw) return '';
    const m = /file:\/\/([^\s"',\]}]+)/i.exec(raw);
    if (m && m[1]) {
        try {
            return decodeURIComponent(m[1]);
        } catch  {
            return m[1];
        }
    }
    const abs = /(\/[^\s"',\]}]+)/.exec(raw);
    return abs && abs[1] ? abs[1] : '';
}
export function readAgySummariesDb(dbPath) {
    const map = new Map();
    return withSafeReadOnlyDb(dbPath, map, (db)=>{
        if (!tableExists(db, 'conversation_summaries')) return map;
        try {
            const stmt = db.prepare('SELECT conversation_id, title, preview, workspace_uris FROM conversation_summaries');
            for (const row of iterateRows(stmt)){
                const cid = typeof row['conversation_id'] === 'string' ? row['conversation_id'].trim().toLowerCase() : '';
                if (!cid) continue;
                const rawTitle = typeof row['title'] === 'string' ? row['title'].trim() : '';
                const rawPreview = typeof row['preview'] === 'string' ? row['preview'].trim() : '';
                const title = (rawTitle || rawPreview).replace(/\s+/g, ' ').slice(0, 80);
                const wsRaw = typeof row['workspace_uris'] === 'string' ? row['workspace_uris'] : '';
                const projectPath = extractPathFromWorkspaceUris(wsRaw);
                map.set(cid, {
                    title,
                    projectPath
                });
            }
        } catch  {}
        return map;
    });
}
export function readAgySessionDb(dbPath, meta) {
    return withSafeReadOnlyDb(dbPath, undefined, (db, fileInfo)=>{
        const hasGenTable = tableExists(db, 'gen_metadata');
        let genCount = 0;
        if (hasGenTable) {
            try {
                const cRow = db.prepare('SELECT COUNT(1) AS cnt FROM gen_metadata').get();
                genCount = asInt(cRow?.['cnt']) ?? 0;
            } catch  {
                genCount = 0;
            }
        }
        const useGen = hasGenTable && genCount > 0;
        const stepInfo = readStepTimings(db, !useGen);
        const sessionId = meta.dshSessionId ?? `acp:${meta.acpSessionId}`;
        const projectPath = meta.projectPath ?? '';
        const projectName = meta.projectName ?? (projectPath ? shortProjectName(projectPath) : meta.source === 'cli' ? 'agy CLI' : 'Antigravity');
        const sessionTitle = meta.sessionTitle || `Session ${meta.acpSessionId.slice(0, 8)}`;
        const fallbackCtxWindow = meta.defaultContextWindow && meta.defaultContextWindow > 0 ? meta.defaultContextWindow : 512_000;
        const calls = [];
        let prevCacheRead;
        let prevTotalInput;
        let prevContextUsed = 0;
        let priorBlockAlignedCount = 0;
        let compactionCount = 0;
        let latestModel = 'unknown';
        let latestModelLabel = 'Unknown';
        let latestEffort = '';
        let latestContextUsed = 0;
        let latestContextMax = fallbackCtxWindow;
        let latestContextGroups = [];
        let latestDegradeSignals = [];
        let degradedCalls = 0;
        let llmMs = 0;
        let ttftSumMs = 0;
        let ttftCount = 0;
        let streamTokens = 0;
        let streamSecondsSum = 0;
        let wallOutputTokens = 0;
        let wallSecondsSum = 0;
        let inputTokensSum = 0;
        let outputTokensSum = 0;
        let cachedReadSum = 0;
        let cachedWriteSum = 0;
        let thoughtSum = 0;
        let totalTokensSum = 0;
        let estCostSum = 0;
        let cacheSavingsSum = 0;
        let minCallTs = 0;
        let maxCallTs = 0;
        const recordOneCall = (params)=>{
            const { usage } = params;
            if (billedTotal(usage) <= 0) return;
            const ident = normalizeModelIdentity(params.rawModel, params.label, usage.modelEnum);
            const model = ident.model;
            const modelLabel = ident.modelLabel;
            const effort = ident.effort;
            const poolKind = inferQuotaPoolKind(model);
            const effectiveUsed = params.cwmUsed && params.cwmUsed > 0 ? params.cwmUsed : usage.inputTokens + usage.cachedReadTokens + usage.cachedWriteTokens;
            const effectiveMax = params.cwmMax && params.cwmMax > 0 ? params.cwmMax : fallbackCtxWindow;
            const compactedBefore = prevContextUsed >= 16_000 && effectiveUsed > 0 && effectiveUsed < prevContextUsed * 0.65;
            if (compactedBefore) compactionCount += 1;
            const fp = evaluateDegradeFingerprint({
                model,
                effort,
                step: {
                    inputTokens: usage.inputTokens,
                    outputTokens: usage.outputTokens,
                    cachedReadTokens: usage.cachedReadTokens,
                    thoughtTokens: usage.thoughtTokens,
                    textOutTokens: usage.textOutTokens,
                    ttftSeconds: params.ttftSeconds,
                    streamSeconds: params.streamSeconds,
                    wallSeconds: params.wallSeconds
                },
                ...params.cwmUsed !== undefined && params.cwmUsed > 0 ? {
                    cwmEstTokens: params.cwmUsed
                } : {},
                ...prevCacheRead !== undefined ? {
                    prevCacheRead
                } : {},
                ...prevTotalInput !== undefined ? {
                    prevTotalInput
                } : {},
                priorBlockAlignedCount
            });
            prevCacheRead = usage.cachedReadTokens;
            prevTotalInput = usage.inputTokens + usage.cachedReadTokens;
            if (effectiveUsed > 0) prevContextUsed = effectiveUsed;
            priorBlockAlignedCount = fp.blockAlignedCache ? priorBlockAlignedCount + 1 : 0;
            const cost = estimateCallCost({
                model,
                inputTokens: usage.inputTokens,
                cachedReadTokens: usage.cachedReadTokens,
                cachedWriteTokens: usage.cachedWriteTokens,
                outputTokens: usage.outputTokens,
                timestamp: params.timestamp
            });
            const totalTokens = usage.inputTokens + usage.cachedReadTokens + usage.cachedWriteTokens + usage.outputTokens;
            const rec = {
                id: `${meta.acpSessionId}:${params.rowIdx}`,
                sessionId,
                ...meta.dshSessionId !== undefined ? {
                    dshSessionId: meta.dshSessionId
                } : {},
                acpSessionId: meta.acpSessionId,
                sessionTitle,
                projectPath,
                projectName,
                source: meta.source,
                provider: 'antigravity',
                accountId: meta.accountId,
                accountLabel: meta.accountLabel,
                model,
                modelLabel,
                effort,
                poolKind,
                timestamp: params.timestamp,
                inputTokens: usage.inputTokens,
                outputTokens: usage.outputTokens,
                cachedReadTokens: usage.cachedReadTokens,
                cachedWriteTokens: usage.cachedWriteTokens,
                thoughtTokens: usage.thoughtTokens,
                textOutTokens: usage.textOutTokens,
                totalTokens,
                contextUsed: effectiveUsed,
                contextMax: effectiveMax,
                ttftSeconds: Math.round(params.ttftSeconds * 1000) / 1000,
                streamSeconds: Math.round(params.streamSeconds * 1000) / 1000,
                wallSeconds: Math.round(params.wallSeconds * 1000) / 1000,
                streamTps: fp.streamTps,
                wallTps: fp.wallTps,
                estCostUsd: cost.estCostUsd,
                cacheSavingsUsd: cost.cacheSavingsUsd,
                degraded: fp.degraded,
                degradeScore: fp.score,
                degradeSignals: fp.signals,
                ...compactedBefore ? {
                    compactedBefore: true
                } : {}
            };
            calls.push(rec);
            latestModel = model;
            latestModelLabel = modelLabel;
            latestEffort = effort;
            if (effectiveUsed > 0) latestContextUsed = effectiveUsed;
            if (effectiveMax > 0) latestContextMax = effectiveMax;
            if (params.groups && params.groups.length > 0) {
                latestContextGroups = params.groups.map((g)=>({
                        key: g.key,
                        label: g.label,
                        tokens: g.tokens
                    }));
            }
            if (fp.degraded) {
                degradedCalls += 1;
                latestDegradeSignals = fp.signals;
            }
            llmMs += Math.round(params.wallSeconds * 1000);
            if (params.ttftSeconds > 0) {
                ttftSumMs += Math.round(params.ttftSeconds * 1000);
                ttftCount += 1;
            }
            if (params.streamSeconds > 0.05 && usage.textOutTokens > 0) {
                streamTokens += usage.textOutTokens;
                streamSecondsSum += params.streamSeconds;
            }
            if (params.wallSeconds > 0.05 && usage.outputTokens > 0) {
                wallOutputTokens += usage.outputTokens;
                wallSecondsSum += params.wallSeconds;
            }
            inputTokensSum += usage.inputTokens;
            outputTokensSum += usage.outputTokens;
            cachedReadSum += usage.cachedReadTokens;
            cachedWriteSum += usage.cachedWriteTokens;
            thoughtSum += usage.thoughtTokens;
            totalTokensSum += totalTokens;
            estCostSum += cost.estCostUsd;
            cacheSavingsSum += cost.cacheSavingsUsd;
            if (params.timestamp > 0) {
                if (minCallTs === 0 || params.timestamp < minCallTs) minCallTs = params.timestamp;
                if (params.timestamp > maxCallTs) maxCallTs = params.timestamp;
            }
        };
        if (useGen) {
            const stmt = db.prepare('SELECT idx, data FROM gen_metadata ORDER BY idx ASC');
            let lastKnownTs = stepInfo.firstTs || Math.trunc(fileInfo.mtimeMs);
            for (const row of iterateRows(stmt)){
                const idx = asInt(row['idx']);
                const bytes = asBytes(row['data']);
                if (idx === undefined || !bytes) continue;
                const decoded = decodeGenMetadataBlob(bytes, {
                    includeBreakdownGroups: true,
                    includeBreakdownChildren: false
                });
                if (!decoded) continue;
                let ts = 0;
                for (const stepIdx of decoded.stepIndices){
                    const st = stepInfo.byIdx.get(stepIdx);
                    if (st?.startMs && st.startMs > 0) {
                        ts = st.startMs;
                        break;
                    }
                }
                if (ts <= 0) {
                    const byPos = stepInfo.modelSteps[calls.length];
                    ts = byPos?.startMs ?? lastKnownTs;
                }
                if (ts > lastKnownTs) lastKnownTs = ts;
                recordOneCall({
                    rowIdx: idx,
                    timestamp: ts,
                    rawModel: decoded.rawModel,
                    label: decoded.label,
                    usage: decoded.usage,
                    ttftSeconds: decoded.ttftSeconds,
                    streamSeconds: decoded.streamSeconds,
                    wallSeconds: decoded.wallSeconds,
                    ...decoded.context ? {
                        cwmUsed: decoded.context.usedTokens,
                        cwmMax: decoded.context.maxTokens,
                        groups: decoded.context.groups
                    } : {}
                });
            }
        } else {
            for (const st of stepInfo.modelSteps){
                if (!st.fallbackUsage) continue;
                const ts = st.startMs ?? Math.trunc(fileInfo.mtimeMs);
                const ttftSec = st.startMs && st.firstMs && st.firstMs >= st.startMs ? (st.firstMs - st.startMs) / 1000 : 0;
                const streamSec = st.firstMs && st.endMs && st.endMs >= st.firstMs ? (st.endMs - st.firstMs) / 1000 : 0;
                const wallSec = st.startMs && st.endMs && st.endMs >= st.startMs ? (st.endMs - st.startMs) / 1000 : ttftSec + streamSec;
                recordOneCall({
                    rowIdx: st.idx,
                    timestamp: ts,
                    rawModel: '',
                    label: '',
                    usage: st.fallbackUsage,
                    ttftSeconds: ttftSec,
                    streamSeconds: streamSec,
                    wallSeconds: wallSec
                });
            }
        }
        const createdAt = minCallTs || stepInfo.firstTs || Math.trunc(fileInfo.mtimeMs);
        const updatedAt = maxCallTs || stepInfo.lastTs || Math.trunc(fileInfo.mtimeMs);
        const session = {
            id: sessionId,
            ...meta.dshSessionId !== undefined ? {
                dshSessionId: meta.dshSessionId
            } : {},
            acpSessionId: meta.acpSessionId,
            dbPath,
            source: meta.source,
            provider: 'antigravity',
            title: sessionTitle,
            projectPath,
            projectName,
            accountId: meta.accountId,
            accountLabel: meta.accountLabel,
            model: latestModel,
            modelLabel: latestModelLabel,
            effort: latestEffort,
            createdAt,
            updatedAt,
            turns: Math.max(1, stepInfo.turns),
            calls: calls.length,
            llmMs,
            toolMs: stepInfo.toolMs,
            ttftSumMs,
            ttftCount,
            streamTokens,
            streamSeconds: Math.round(streamSecondsSum * 1000) / 1000,
            wallOutputTokens,
            wallSeconds: Math.round(wallSecondsSum * 1000) / 1000,
            inputTokens: inputTokensSum,
            outputTokens: outputTokensSum,
            cachedReadTokens: cachedReadSum,
            cachedWriteTokens: cachedWriteSum,
            thoughtTokens: thoughtSum,
            totalTokens: totalTokensSum,
            estCostUsd: Math.round(estCostSum * 1_000_000) / 1_000_000,
            cacheSavingsUsd: Math.round(cacheSavingsSum * 1_000_000) / 1_000_000,
            contextUsed: latestContextUsed,
            contextMax: latestContextMax,
            contextGroups: latestContextGroups,
            degradedCalls,
            lastDegradeSignals: latestDegradeSignals,
            compactionCount
        };
        return {
            sig: fileInfo.sig,
            session,
            calls
        };
    });
}
export function readAgySessionContextDetail(dbPath, meta) {
    return withSafeReadOnlyDb(dbPath, undefined, (db, fileInfo)=>{
        if (!tableExists(db, 'gen_metadata')) return undefined;
        const stepInfo = readStepTimings(db, false);
        const fallbackMax = meta.defaultContextWindow && meta.defaultContextWindow > 0 ? meta.defaultContextWindow : 512_000;
        const maxRow = db.prepare('SELECT MAX(idx) AS maxIdx FROM gen_metadata').get();
        const latestIdx = asInt(maxRow?.['maxIdx']) ?? -1;
        const timeline = [];
        let latestGroups = [];
        let latestUsed = 0;
        let latestMax = fallbackMax;
        let latestModel = '';
        let latestModelLabel = '';
        let latestEffort = '';
        let prevUsed = 0;
        let prevCacheRead;
        let prevTotalInput;
        let priorBlockAligned = 0;
        let lastTs = stepInfo.firstTs || Math.trunc(fileInfo.mtimeMs);
        let stepCounter = 0;
        const stmt = db.prepare('SELECT idx, data FROM gen_metadata ORDER BY idx ASC');
        for (const row of iterateRows(stmt)){
            const idx = asInt(row['idx']);
            const bytes = asBytes(row['data']);
            if (idx === undefined || !bytes) continue;
            const isLatest = idx === latestIdx;
            const decoded = decodeGenMetadataBlob(bytes, {
                includeBreakdownGroups: isLatest,
                includeBreakdownChildren: isLatest,
                maxGroups: 20,
                maxChildrenPerGroup: 120
            });
            if (!decoded) continue;
            const u = decoded.usage;
            const hasBilling = billedTotal(u) > 0;
            const ident = normalizeModelIdentity(decoded.rawModel, decoded.label, u.modelEnum);
            let ts = 0;
            for (const sIdx of decoded.stepIndices){
                const st = stepInfo.byIdx.get(sIdx);
                if (st?.startMs) {
                    ts = st.startMs;
                    break;
                }
            }
            if (ts <= 0) ts = lastTs;
            if (ts > lastTs) lastTs = ts;
            const used = decoded.context?.usedTokens && decoded.context.usedTokens > 0 ? decoded.context.usedTokens : u.inputTokens + u.cachedReadTokens + u.cachedWriteTokens;
            const maxWin = decoded.context?.maxTokens && decoded.context.maxTokens > 0 ? decoded.context.maxTokens : fallbackMax;
            if (isLatest) {
                latestModel = ident.model;
                latestModelLabel = ident.modelLabel;
                latestEffort = ident.effort;
                if (used > 0) latestUsed = used;
                if (maxWin > 0) latestMax = maxWin;
                if (decoded.context?.groups) latestGroups = decoded.context.groups;
            } else if (used > 0) {
                latestModel = ident.model;
                latestModelLabel = ident.modelLabel;
                latestEffort = ident.effort;
                latestUsed = used;
                if (maxWin > 0) latestMax = maxWin;
            }
            if (!hasBilling && used <= 0) continue;
            stepCounter += 1;
            const compacted = prevUsed >= 16_000 && used > 0 && used < prevUsed * 0.65;
            const fp = evaluateDegradeFingerprint({
                model: ident.model,
                effort: ident.effort,
                step: {
                    inputTokens: u.inputTokens,
                    outputTokens: u.outputTokens,
                    cachedReadTokens: u.cachedReadTokens,
                    thoughtTokens: u.thoughtTokens,
                    textOutTokens: u.textOutTokens,
                    ttftSeconds: decoded.ttftSeconds,
                    streamSeconds: decoded.streamSeconds,
                    wallSeconds: decoded.wallSeconds
                },
                ...decoded.context?.usedTokens ? {
                    cwmEstTokens: decoded.context.usedTokens
                } : {},
                ...prevCacheRead !== undefined ? {
                    prevCacheRead
                } : {},
                ...prevTotalInput !== undefined ? {
                    prevTotalInput
                } : {},
                priorBlockAlignedCount: priorBlockAligned
            });
            const promptDenom = u.inputTokens + u.cachedReadTokens + u.cachedWriteTokens;
            const cacheHitPct = promptDenom > 0 ? Math.round(u.cachedReadTokens / promptDenom * 1000) / 10 : 0;
            timeline.push({
                stepIndex: stepCounter,
                timestamp: ts,
                usedTokens: used,
                inputTokens: u.inputTokens,
                cacheReadTokens: u.cachedReadTokens,
                outputTokens: u.outputTokens,
                cacheHitPct,
                ...compacted ? {
                    compacted: true
                } : {},
                ...fp.degraded ? {
                    degraded: true,
                    degradeKinds: fp.signals.map((s)=>s.kind)
                } : {}
            });
            if (used > 0) prevUsed = used;
            if (hasBilling) {
                prevCacheRead = u.cachedReadTokens;
                prevTotalInput = u.inputTokens + u.cachedReadTokens;
                priorBlockAligned = fp.blockAlignedCache ? priorBlockAligned + 1 : 0;
            }
        }
        if (latestGroups.length === 0 && latestIdx >= 0) {
            const revStmt = db.prepare('SELECT idx, data FROM gen_metadata ORDER BY idx DESC LIMIT 8');
            for (const row of iterateRows(revStmt)){
                const bytes = asBytes(row['data']);
                if (!bytes) continue;
                const dec = decodeGenMetadataBlob(bytes, {
                    includeBreakdownGroups: true,
                    includeBreakdownChildren: true,
                    maxGroups: 20,
                    maxChildrenPerGroup: 120
                });
                if (dec?.context?.groups && dec.context.groups.length > 0) {
                    latestGroups = dec.context.groups;
                    if (dec.context.usedTokens > 0) latestUsed = dec.context.usedTokens;
                    if (dec.context.maxTokens > 0) latestMax = dec.context.maxTokens;
                    break;
                }
            }
        }
        const groupsSum = latestGroups.reduce((acc, g)=>acc + g.tokens, 0);
        const denom = latestUsed > 0 ? latestUsed : groupsSum;
        const groups = latestGroups.map((g)=>({
                key: g.key,
                label: g.label,
                tokens: g.tokens,
                pct: denom > 0 ? Math.round(g.tokens / denom * 1000) / 10 : 0,
                ...g.children ? {
                    children: g.children
                } : {}
            })).sort((a, b)=>b.tokens - a.tokens);
        const pct = latestMax > 0 ? Math.min(100, Math.round(latestUsed / latestMax * 1000) / 10) : 0;
        return {
            sessionId: meta.sessionId,
            acpSessionId: meta.acpSessionId,
            source: meta.source,
            ...latestModel ? {
                model: latestModel
            } : {},
            ...latestModelLabel ? {
                modelLabel: latestModelLabel
            } : {},
            ...latestEffort ? {
                effort: latestEffort
            } : {},
            ...meta.accountLabel ? {
                accountLabel: meta.accountLabel
            } : {},
            used: latestUsed,
            max: latestMax,
            pct,
            groups,
            timeline
        };
    });
}


//# sourceURL=agy-db.ts