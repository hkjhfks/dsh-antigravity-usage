function createUsageRpc() {
  const PACKAGE = 'dsh-antigravity-usage'
  const SERVICE = 'antigravityUsage'
  const PROVIDER = 'antigravity'

  const isZh = () => typeof navigator !== 'undefined' && /^zh/i.test(navigator.language || '')
  const t = (en, cn) => (isZh() ? cn : en)

  function codec(symbol, parse) {
    return { mode: 'strict', typeSymbol: `${PACKAGE}#${symbol}`, create: () => ({ parse }) }
  }
  const anyObject = (v) => {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new TypeError('Invalid usage payload')
    return v
  }
  const optionalObject = (v) => (v === undefined || v === null ? undefined : anyObject(v))

  const DESCRIPTORS = [
    { id: `${PACKAGE}#${SERVICE}/overview`, service: SERVICE, namespace: SERVICE, method: 'overview', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('OverviewQuery', optionalObject) }], result: codec('OverviewResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/quota`, service: SERVICE, namespace: SERVICE, method: 'quota', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('QuotaRequest', optionalObject) }], result: codec('QuotaResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/modelsAndSpeed`, service: SERVICE, namespace: SERVICE, method: 'modelsAndSpeed', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('ModelsSpeedQuery', optionalObject) }], result: codec('ModelsSpeedResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/requests`, service: SERVICE, namespace: SERVICE, method: 'requests', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('RequestsQuery', optionalObject) }], result: codec('RequestsResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/sessionDock`, service: SERVICE, namespace: SERVICE, method: 'sessionDock', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec('SessionRequest', anyObject) }], result: codec('SessionDockResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/sessionContextDetail`, service: SERVICE, namespace: SERVICE, method: 'sessionContextDetail', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec('SessionRequest', anyObject) }], result: codec('SessionContextDetailResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/getSettings`, service: SERVICE, namespace: SERVICE, method: 'getSettings', invocation: { kind: 'direct' }, parameters: [], result: codec('SettingsResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/saveSettings`, service: SERVICE, namespace: SERVICE, method: 'saveSettings', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec('SettingsPatch', anyObject) }], result: codec('SettingsResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/rebuildIndex`, service: SERVICE, namespace: SERVICE, method: 'rebuildIndex', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('RebuildRequest', optionalObject) }], result: codec('RebuildResponse', anyObject) },
  ]

  const isEnvelope = (res) =>
    res !== null &&
    typeof res === 'object' &&
    'ok' in res &&
    (res.ok === true ? 'value' in res : res.error !== null && typeof res.error === 'object')

  function unwrap(res) {
    if (isEnvelope(res)) {
      if (res.ok) return res.value
      throw new Error((res.error && res.error.message) || 'unknown error')
    }
    return res
  }

  function makeClient(scope, isStopped = () => false) {
    const call = async (method, ...args) => {
      const deadline = Date.now() + 20_000
      for (;;) {
        if (isStopped()) throw new Error('Usage client disposed')
        const svc = scope.get(`remote.${SERVICE}`)
        if (svc && typeof svc[method] === 'function') {
          return unwrap(await svc[method](...args))
        }
        if (Date.now() >= deadline) {
          throw new Error(t('Usage service is not ready', '用量统计服务尚未就绪'))
        }
        await new Promise((r) => setTimeout(r, 350))
      }
    }

    return {
      overview: (q) => call('overview', q || {}),
      quota: (force) => call('quota', force === true ? { force: true } : {}),
      modelsAndSpeed: (q) => call('modelsAndSpeed', q || {}),
      requests: (q) => call('requests', q || {}),
      sessionDock: (sessionId) => call('sessionDock', { sessionId }),
      sessionContextDetail: (sessionId) => call('sessionContextDetail', { sessionId }),
      getSettings: () => call('getSettings'),
      saveSettings: (patch) => call('saveSettings', patch),
      rebuildIndex: () => call('rebuildIndex', {}),
    }
  }

  // Formatting utilities
  const fmtTokens = (n) => {
    const v = Number(n) || 0
    if (v < 1000) return String(Math.round(v))
    if (v < 1_000_000) {
      const k = v / 1000
      return `${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}K`
    }
    if (v < 1_000_000_000) {
      const m = v / 1_000_000
      return `${m >= 100 ? Math.round(m) : Math.round(m * 10) / 10}M`
    }
    const b = v / 1_000_000_000
    return `${Math.round(b * 100) / 100}B`
  }

  const fmtExact = (n) => (Number(n) || 0).toLocaleString()

  const fmtDuration = (ms) => {
    const v = Math.max(0, Number(ms) || 0)
    if (v < 1000) return `${Math.round(v)}ms`
    const s = v / 1000
    if (s < 60) return `${Math.round(s * 10) / 10}s`
    const whole = Math.round(s)
    const m = Math.floor(whole / 60)
    const rem = whole % 60
    if (m < 60) return `${m}m${rem}s`
    const hr = Math.floor(m / 60)
    return `${hr}h${m % 60}m`
  }

  const fmtMoney = (usd, symbol = '$', rate = 1) => {
    const v = (Number(usd) || 0) * (Number(rate) || 1)
    if (Math.abs(v) < 0.01 && v !== 0) return `${symbol}${v.toFixed(4)}`
    return `${symbol}${v.toFixed(2)}`
  }

  const fmtTime = (ms) => {
    if (!ms) return '—'
    try {
      const d = new Date(ms)
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      const hh = String(d.getHours()).padStart(2, '0')
      const mi = String(d.getMinutes()).padStart(2, '0')
      return `${mm}-${dd} ${hh}:${mi}`
    } catch {
      return '—'
    }
  }

  const fmtCountdown = (iso) => {
    if (!iso) return ''
    const diff = Date.parse(iso) - Date.now()
    if (!Number.isFinite(diff)) return ''
    if (diff <= 0) return t('resetting', '即将重置')
    const mins = Math.max(1, Math.round(diff / 60_000))
    const hrs = Math.floor(mins / 60)
    const remM = mins % 60
    if (hrs >= 24) return t(`${Math.floor(hrs / 24)}d ${hrs % 24}h`, `${Math.floor(hrs / 24)}天${hrs % 24}小时`)
    return t(`${hrs}h ${remM}m`, `${hrs}小时${remM}分`)
  }

  const GROUP_COLORS = {
    system: '#6366f1',
    tools: '#f59e0b',
    mcp_tools: '#ec4899',
    subagents: '#14b8a6',
    skills: '#8b5cf6',
    chat_messages: '#3b82f6',
    user_messages: '#0ea5e9',
    unspecified: '#94a3b8',
  }

  const groupColor = (key, idx = 0) => {
    if (GROUP_COLORS[key]) return GROUP_COLORS[key]
    const palette = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b']
    return palette[idx % palette.length]
  }

  const DEGRADE_LABELS = {
    context_truncated: () => t('128K Truncated', '128K 截断'),
    cache_cliff: () => t('Cache Cliff', '缓存断崖'),
    fast_decode: () => t('Fast Decode', '解码过快'),
    block_cache: () => t('2048 Block Cache', '2048 块缓存'),
    shallow_thought: () => t('Zero Thought', '零思考'),
  }

  const degradeLabel = (kind) => (DEGRADE_LABELS[kind] ? DEGRADE_LABELS[kind]() : kind)

  const sourceBadge = (source) => {
    if (source === 'dsh-acp') return { text: 'DSH-Antigravity', cls: 'dsh-agu-badge dsh-agu-badge-acp' }
    if (source === 'dsh-other') return { text: t('DSH Other', 'DSH 其他'), cls: 'dsh-agu-badge dsh-agu-badge-other' }
    return { text: 'agy CLI', cls: 'dsh-agu-badge dsh-agu-badge-cli' }
  }

  const CURRENCY_META = {
    USD: { symbol: '$', rate: 1 },
    CNY: { symbol: '¥', rate: 7.25 },
    EUR: { symbol: '€', rate: 0.92 },
    JPY: { symbol: '¥', rate: 154 },
    GBP: { symbol: '£', rate: 0.79 },
    HKD: { symbol: 'HK$', rate: 7.78 },
    TWD: { symbol: 'NT$', rate: 32.5 },
  }

  function ensureStyles() {
    if (typeof document === 'undefined') return () => {}
    const id = 'dsh-antigravity-usage-styles'
    let el = document.getElementById(id)
    if (!el) {
      el = document.createElement('style')
      el.id = id
      el.textContent = CLIENT_CSS
      document.head.appendChild(el)
    }
    return () => {
      if (el && el.parentNode) el.parentNode.removeChild(el)
    }
  }

  function createUseIsMobile(React) {
    return function useIsMobile(maxWidth = 767) {
      const query = `(max-width: ${maxWidth}px)`
      const getMatches = () => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
        try {
          return Boolean(window.matchMedia(query).matches)
        } catch {
          return false
        }
      }
      const [isMobile, setIsMobile] = React.useState(getMatches)
      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        let mql
        try {
          mql = window.matchMedia(query)
        } catch {
          return undefined
        }
        setIsMobile(Boolean(mql.matches))
        const onChange = (e) => setIsMobile(Boolean(e && 'matches' in e ? e.matches : mql.matches))
        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', onChange)
          return () => mql.removeEventListener('change', onChange)
        }
        if (typeof mql.addListener === 'function') {
          mql.addListener(onChange)
          return () => mql.removeListener(onChange)
        }
        return undefined
      }, [query])
      return isMobile
    }
  }

  return {
    PACKAGE,
    SERVICE,
    PROVIDER,
    DESCRIPTORS,
    t,
    makeClient,
    fmtTokens,
    fmtExact,
    fmtDuration,
    fmtMoney,
    fmtTime,
    fmtCountdown,
    groupColor,
    degradeLabel,
    sourceBadge,
    CURRENCY_META,
    ensureStyles,
    createUseIsMobile,
  }
}
