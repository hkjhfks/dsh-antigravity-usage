/**
 * Zero-dependency, low-memory Protobuf wire decoder for `agy` SQLite tables:
 * - `gen_metadata.data` (ModelUsageStats, context_window_metadata breakdown, durations, rawModel, label, stepIndices)
 * - `steps.metadata` (timestamps f1/f6/f7 and fallback ModelUsageStats f9)
 */

const textDecoder = new TextDecoder('utf-8', { fatal: false })

export interface DecodedModelUsage {
  modelEnum?: number
  inputTokens: number
  outputTokens: number
  cachedWriteTokens: number
  cachedReadTokens: number
  thoughtTokens: number
  textOutTokens: number
  responseId?: string
}

export interface DecodedBreakdownChild {
  label: string
  tokens: number
}

export interface DecodedBreakdownGroup {
  key: string
  label: string
  tokens: number
  children?: DecodedBreakdownChild[]
}

export interface DecodedContextMetadata {
  usedTokens: number
  maxTokens: number
  groups: DecodedBreakdownGroup[]
}

export interface DecodedGenMetadata {
  stepIndices: number[]
  chatModelEnum?: number
  usage: DecodedModelUsage
  hasUsage: boolean
  context?: DecodedContextMetadata
  ttftSeconds: number
  streamSeconds: number
  wallSeconds: number
  rawModel: string
  label: string
}

export interface DecodedStepTiming {
  startSec?: number
  firstSec?: number
  endSec?: number
  usage?: DecodedModelUsage
}

export interface DecodeGenOptions {
  /** Include group summary labels + token totals (cheap). Defaults to true. */
  includeBreakdownGroups?: boolean
  /** Include per-group child items (only needed for single-session detail panel). Defaults to false. */
  includeBreakdownChildren?: boolean
  maxGroups?: number
  maxChildrenPerGroup?: number
}

type ProtoVisit = 'next' | 'stop' | 'invalid'

type ProtoField =
  | { field: number; wire: 0; value: bigint }
  | { field: number; wire: 2; bytes: Uint8Array }
  | { field: number; wire: 1 | 5 }

function readVarint(buf: Uint8Array, offset: number): { value: bigint; next: number } | undefined {
  let value = 0n
  let shift = 0n
  for (let i = 0; i < 10; i++) {
    const byte = buf[offset + i]
    if (byte === undefined) return undefined
    value |= BigInt(byte & 0x7f) << shift
    if ((byte & 0x80) === 0) return { value, next: offset + i + 1 }
    shift += 7n
  }
  return undefined
}

function toNonNegativeCount(raw: bigint): number {
  const signed = BigInt.asIntN(64, raw)
  if (signed <= 0n) return 0
  if (signed > BigInt(Number.MAX_SAFE_INTEGER)) return Number.MAX_SAFE_INTEGER
  return Number(signed)
}

function decodeUtf8(bytes: Uint8Array, maxChars = 180): string {
  const slice = bytes.byteLength > maxChars * 4 ? bytes.subarray(0, maxChars * 4) : bytes
  const str = textDecoder.decode(slice).trim()
  return str.length > maxChars ? `${str.slice(0, maxChars - 1)}…` : str
}

export function walkProtoFields(buf: Uint8Array, visit: (entry: ProtoField) => ProtoVisit): boolean {
  let pos = 0
  while (pos < buf.length) {
    const tag = readVarint(buf, pos)
    if (tag === undefined) return false
    pos = tag.next
    const field = Number(tag.value >> 3n)
    const wire = Number(tag.value & 7n)
    if (field <= 0) return false
    let outcome: ProtoVisit
    if (wire === 0) {
      const val = readVarint(buf, pos)
      if (val === undefined) return false
      pos = val.next
      outcome = visit({ field, wire: 0, value: val.value })
    } else if (wire === 2) {
      const len = readVarint(buf, pos)
      if (len === undefined) return false
      const byteLen = Number(len.value)
      if (len.value < 0n || !Number.isSafeInteger(byteLen) || len.next + byteLen > buf.length) return false
      const bytes = buf.subarray(len.next, len.next + byteLen)
      pos = len.next + byteLen
      outcome = visit({ field, wire: 2, bytes })
    } else if (wire === 1 || wire === 5) {
      const width = wire === 1 ? 8 : 4
      if (pos + width > buf.length) return false
      pos += width
      outcome = visit({ field, wire })
    } else {
      return false
    }
    if (outcome === 'stop') return true
    if (outcome === 'invalid') return false
  }
  return true
}

function parseSecondsAndNanos(buf: Uint8Array, requirePositiveSeconds: boolean): number | undefined {
  let seconds = 0
  let nanos = 0
  let sawSeconds = false
  let sawAny = false
  const ok = walkProtoFields(buf, (entry) => {
    if (entry.wire !== 0) return 'next'
    const num = toNonNegativeCount(entry.value)
    if (entry.field === 1) {
      seconds = num
      sawSeconds = true
      sawAny = true
    } else if (entry.field === 2) {
      nanos = num
      sawAny = true
    }
    return 'next'
  })
  if (!ok) return undefined
  if (requirePositiveSeconds) {
    return sawSeconds && seconds > 0 ? seconds + nanos / 1_000_000_000 : undefined
  }
  return sawAny ? seconds + nanos / 1_000_000_000 : 0
}

function parseModelUsage(buf: Uint8Array): DecodedModelUsage | undefined {
  const usage: DecodedModelUsage = {
    inputTokens: 0,
    outputTokens: 0,
    cachedWriteTokens: 0,
    cachedReadTokens: 0,
    thoughtTokens: 0,
    textOutTokens: 0,
  }
  const ok = walkProtoFields(buf, (entry) => {
    if (entry.wire === 0) {
      const count = toNonNegativeCount(entry.value)
      if (entry.field === 1) usage.modelEnum = count
      else if (entry.field === 2) usage.inputTokens = count
      else if (entry.field === 3) usage.outputTokens = count
      else if (entry.field === 4) usage.cachedWriteTokens = count
      else if (entry.field === 5) usage.cachedReadTokens = count
      else if (entry.field === 9) usage.thoughtTokens = count
      else if (entry.field === 10) usage.textOutTokens = count
    } else if (entry.wire === 2 && entry.field === 7) {
      usage.responseId = decodeUtf8(entry.bytes, 120)
    }
    return 'next'
  })
  return ok ? usage : undefined
}

export function normalizeGroupKey(label: string): string {
  const lower = label.trim().toLowerCase()
  if (lower.includes('system')) return 'system'
  if (lower.includes('mcp')) return 'mcp_tools'
  if (lower.includes('subagent')) return 'subagents'
  if (lower.includes('skill')) return 'skills'
  if (lower.includes('tool')) return 'tools'
  if (lower.includes('chat') || lower.includes('message') || lower.includes('conversation')) return 'chat_messages'
  if (lower.includes('user')) return 'user_messages'
  if (lower.includes('unspecified') || lower.includes('other')) return 'unspecified'
  return lower.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'other'
}

function parseBreakdownChild(buf: Uint8Array): DecodedBreakdownChild | undefined {
  let label = ''
  let f3 = 0
  let f4 = 0
  const ok = walkProtoFields(buf, (entry) => {
    if (entry.wire === 2 && entry.field === 1) {
      label = decodeUtf8(entry.bytes, 160)
    } else if (entry.wire === 0) {
      const n = toNonNegativeCount(entry.value)
      if (entry.field === 3) f3 = n
      else if (entry.field === 4) f4 = n
    }
    return 'next'
  })
  if (!ok) return undefined
  const tokens = f3 > 0 ? f3 : f4
  if (!label && tokens <= 0) return undefined
  return { label: label || '(unnamed)', tokens }
}

function parseBreakdownGroup(
  buf: Uint8Array,
  includeChildren: boolean,
  maxChildren: number,
): DecodedBreakdownGroup | undefined {
  let label = ''
  let f3 = 0
  let f4 = 0
  let hasF4 = false
  const children: DecodedBreakdownChild[] = []
  const ok = walkProtoFields(buf, (entry) => {
    if (entry.wire === 2 && entry.field === 1) {
      label = decodeUtf8(entry.bytes, 120)
    } else if (entry.wire === 0) {
      const n = toNonNegativeCount(entry.value)
      if (entry.field === 3) f3 = n
      else if (entry.field === 4) {
        f4 = n
        hasF4 = true
      }
    } else if (entry.wire === 2 && entry.field === 5 && includeChildren && children.length < maxChildren) {
      const child = parseBreakdownChild(entry.bytes)
      if (child) children.push(child)
    }
    return 'next'
  })
  if (!ok) return undefined
  // In agy 1.5+, group f3 is a boolean/enum flag (e.g. 1) while f4 holds exact group tokens.
  const tokens = hasF4 ? f4 : f3
  if (!label && tokens <= 0) return undefined
  const cleanLabel = label || 'Other'
  if (includeChildren && children.length > 1) {
    children.sort((a, b) => b.tokens - a.tokens)
  }
  return {
    key: normalizeGroupKey(cleanLabel),
    label: cleanLabel,
    tokens,
    ...(includeChildren ? { children } : {}),
  }
}

function parseContextWindowMetadata(
  buf: Uint8Array,
  opts: Required<DecodeGenOptions>,
): DecodedContextMetadata | undefined {
  let usedTokens = 0
  let f2 = 0
  let f4 = 0
  const groups: DecodedBreakdownGroup[] = []
  const ok = walkProtoFields(buf, (entry) => {
    if (entry.wire === 0) {
      const n = toNonNegativeCount(entry.value)
      if (entry.field === 1) usedTokens = n
      else if (entry.field === 2) f2 = n
      else if (entry.field === 4) f4 = n
    } else if (entry.wire === 2 && entry.field === 3 && opts.includeBreakdownGroups) {
      walkProtoFields(entry.bytes, (bEntry) => {
        if (bEntry.wire === 2 && bEntry.field === 1 && groups.length < opts.maxGroups) {
          const grp = parseBreakdownGroup(bEntry.bytes, opts.includeBreakdownChildren, opts.maxChildrenPerGroup)
          if (grp) groups.push(grp)
        }
        return 'next'
      })
    }
    return 'next'
  })
  if (!ok) return undefined
  const maxTokens = f2 > 0 ? f2 : f4
  if (usedTokens === 0 && maxTokens === 0 && groups.length === 0) return undefined
  return { usedTokens, maxTokens, groups }
}

function parseChatStart(buf: Uint8Array, opts: Required<DecodeGenOptions>): DecodedContextMetadata | undefined {
  let ctxMeta: DecodedContextMetadata | undefined
  const ok = walkProtoFields(buf, (entry) => {
    if (entry.wire === 2 && entry.field === 10) {
      const parsed = parseContextWindowMetadata(entry.bytes, opts)
      if (parsed) {
        ctxMeta = parsed
        return 'stop'
      }
    }
    return 'next'
  })
  return ok ? ctxMeta : undefined
}

function parsePackedVarints(buf: Uint8Array, out: number[]): boolean {
  let pos = 0
  while (pos < buf.length) {
    const val = readVarint(buf, pos)
    if (val === undefined) return false
    pos = val.next
    out.push(toNonNegativeCount(val.value))
  }
  return true
}

/**
 * Decode one `gen_metadata.data` Protobuf blob.
 */
export function decodeGenMetadataBlob(
  data: Uint8Array,
  options?: DecodeGenOptions,
): DecodedGenMetadata | undefined {
  const opts: Required<DecodeGenOptions> = {
    includeBreakdownGroups: options?.includeBreakdownGroups ?? true,
    includeBreakdownChildren: options?.includeBreakdownChildren ?? false,
    maxGroups: options?.maxGroups ?? 20,
    maxChildrenPerGroup: options?.maxChildrenPerGroup ?? 120,
  }

  const stepIndices: number[] = []
  let chatPayload: Uint8Array | undefined
  const topOk = walkProtoFields(data, (entry) => {
    if (entry.field === 1 && entry.wire === 2) {
      chatPayload = entry.bytes
    } else if (entry.field === 2 && entry.wire === 0) {
      stepIndices.push(toNonNegativeCount(entry.value))
    } else if (entry.field === 2 && entry.wire === 2) {
      parsePackedVarints(entry.bytes, stepIndices)
    }
    return 'next'
  })
  if (!topOk || chatPayload === undefined) return undefined

  let chatModelEnum: number | undefined
  let usage: DecodedModelUsage = {
    inputTokens: 0,
    outputTokens: 0,
    cachedWriteTokens: 0,
    cachedReadTokens: 0,
    thoughtTokens: 0,
    textOutTokens: 0,
  }
  let hasUsage = false
  let context: DecodedContextMetadata | undefined
  let ttftSeconds = 0
  let streamSeconds = 0
  let rawModel = ''
  let label = ''

  const ok = walkProtoFields(chatPayload, (entry) => {
    if (entry.wire === 0) {
      if (entry.field === 3) chatModelEnum = toNonNegativeCount(entry.value)
      return 'next'
    }
    if (entry.wire !== 2) return 'next'
    const { field, bytes } = entry
    if (field === 4) {
      const parsed = parseModelUsage(bytes)
      if (!parsed) return 'invalid'
      usage = parsed
      hasUsage = true
    } else if (field === 9) {
      const parsed = parseChatStart(bytes, opts)
      if (parsed) context = parsed
    } else if (field === 11) {
      const dur = parseSecondsAndNanos(bytes, false)
      if (dur !== undefined) ttftSeconds = dur
    } else if (field === 12) {
      const dur = parseSecondsAndNanos(bytes, false)
      if (dur !== undefined) streamSeconds = dur
    } else if (field === 19) {
      rawModel = decodeUtf8(bytes, 120)
    } else if (field === 21) {
      label = decodeUtf8(bytes, 140)
    }
    return 'next'
  })

  if (!ok) return undefined
  if (!hasUsage && context === undefined) return undefined
  if (usage.modelEnum === undefined && chatModelEnum !== undefined) {
    usage.modelEnum = chatModelEnum
  }

  return {
    stepIndices,
    ...(chatModelEnum !== undefined ? { chatModelEnum } : {}),
    usage,
    hasUsage,
    ...(context !== undefined ? { context } : {}),
    ttftSeconds,
    streamSeconds,
    wallSeconds: ttftSeconds + streamSeconds,
    rawModel,
    label,
  }
}

/**
 * Decode timestamps (`f1`, `f6`, `f7`) and optional fallback `ModelUsageStats` (`f9`) from `steps.metadata`.
 */
export function decodeStepMetadataBlob(data: Uint8Array, includeUsage = false): DecodedStepTiming | undefined {
  let startSec: number | undefined
  let firstSec: number | undefined
  let endSec: number | undefined
  let usage: DecodedModelUsage | undefined

  const ok = walkProtoFields(data, (entry) => {
    if (entry.wire !== 2) return 'next'
    if (entry.field === 1) startSec = parseSecondsAndNanos(entry.bytes, true)
    else if (entry.field === 6) firstSec = parseSecondsAndNanos(entry.bytes, true)
    else if (entry.field === 7) endSec = parseSecondsAndNanos(entry.bytes, true)
    else if (entry.field === 9 && includeUsage) {
      const parsed = parseModelUsage(entry.bytes)
      if (!parsed) return 'invalid'
      usage = parsed
    }
    return 'next'
  })
  if (!ok) return undefined
  if (startSec === undefined && firstSec === undefined && endSec === undefined && usage === undefined) {
    return undefined
  }
  return {
    ...(startSec !== undefined ? { startSec } : {}),
    ...(firstSec !== undefined ? { firstSec } : {}),
    ...(endSec !== undefined ? { endSec } : {}),
    ...(usage !== undefined ? { usage } : {}),
  }
}

/**
 * Extract normalized effort level from a display label like "Gemini 4 Hydrogen (XHigh)".
 */
export function parseEffortFromLabel(label: string, fallback = ''): string {
  const m = /\((xhigh|high|medium|low|max|minimal|none)\)/i.exec(label)
  if (m && m[1]) return m[1].toLowerCase()
  const lower = label.toLowerCase()
  if (lower.includes('xhigh')) return 'xhigh'
  if (lower.includes('(high)') || /\bhigh\b/.test(lower)) return 'high'
  if (lower.includes('(medium)') || /\bmedium\b/.test(lower)) return 'medium'
  if (lower.includes('(low)') || /\blow\b/.test(lower)) return 'low'
  if (lower.includes('(max)') || /\bmax\b/.test(lower)) return 'max'
  return fallback
}

/**
 * Derive a clean canonical model ID from rawModel / label / modelEnum.
 */
export function normalizeModelIdentity(rawModel: string, label: string, modelEnum?: number): {
  model: string
  modelLabel: string
  effort: string
} {
  const cleanRaw = rawModel.trim()
  const cleanLabel = label.trim()
  const effort = parseEffortFromLabel(cleanLabel)
  if (cleanRaw.length > 0) {
    const id = cleanRaw.replace(/^models\//i, '').replace(/^model_/i, '').toLowerCase()
    return {
      model: id,
      modelLabel: cleanLabel || cleanRaw,
      effort,
    }
  }
  if (cleanLabel.length > 0) {
    const base = cleanLabel.replace(/\s*\([^)]*\)\s*$/g, '').trim()
    const slug = base.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '')
    return {
      model: slug || 'unknown',
      modelLabel: cleanLabel,
      effort,
    }
  }
  if (modelEnum !== undefined && modelEnum > 0) {
    return {
      model: `model-enum-${modelEnum}`,
      modelLabel: `Model #${modelEnum}`,
      effort,
    }
  }
  return {
    model: 'unknown',
    modelLabel: 'Unknown',
    effort,
  }
}
