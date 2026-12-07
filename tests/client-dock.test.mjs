import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadClientPlugin() {
  const code = readFileSync(join(root, 'lib', 'client.js'), 'utf8')
  let loadedDef = null

  // Minimal deterministic React stub sufficient to execute functional components synchronously
  const ReactStub = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      return { type, props: props || {}, children }
    },
    useState(init) {
      const val = typeof init === 'function' ? init() : init
      return [val, () => {}]
    },
    useEffect() {},
    useCallback(fn) { return fn },
    useMemo(fn) { return fn() },
    useRef(init) { return { current: init } },
  }

  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(def) {
          loadedDef = def
        },
      },
    },
    navigator: { language: 'zh-CN' },
    console,
    setTimeout,
    clearTimeout,
  }
  vm.runInNewContext(code, sandbox)
  assert.ok(loadedDef, 'window.__ModuleLoader__.load should be invoked')
  assert.equal(loadedDef.id, 'dsh-antigravity-usage')

  const plugin = loadedDef.factory((mod) => {
    if (mod === 'react') return ReactStub
    if (mod === 'react-dom') return { createPortal: (node) => node }
    return {}
  })
  return { plugin, ReactStub }
}

describe('client bundle & conditional bottom dock contract', () => {
  it('registers all required DSH slots, remote descriptors, and sidebar right tab cleanly', () => {
    const { plugin } = loadClientPlugin()
    assert.equal(plugin.name, 'dsh-antigravity-usage')
    assert.deepEqual([...plugin.inject], ['slots', 'remote'])

    const registeredSlots = []
    const registeredRightTabs = []
    let mountedRemote = null

    const slotsApi = {
      inject(_name, fn) { return fn() },
      register(opts, comp) {
        registeredSlots.push({ opts, comp })
        return () => {}
      },
    }
    const ctx = {
      slots: slotsApi,
      remote: {
        $mount(arg) {
          mountedRemote = arg
          return () => {}
        },
      },
      modelDirectories: {
        directoryFor: () => ({ store: { getState: () => ({ current: { provider: 'antigravity' } }), subscribe: () => () => {} } }),
      },
      sidebarRightTabs: {
        register(def) {
          registeredRightTabs.push(def)
          return () => {}
        },
      },
      effect(fn) { fn() },
      inject(_deps, cb) { cb(ctx) },
      get() { return undefined },
    }

    plugin.apply(ctx)

    assert.ok(mountedRemote)
    assert.equal(mountedRemote.package, 'dsh-antigravity-usage')
    assert.equal(mountedRemote.descriptors.length, 9)

    const slotNames = registeredSlots.map((s) => s.opts.name)
    assert.ok(slotNames.includes('main'))
    assert.ok(slotNames.includes('sidebar.panellist'))
    assert.ok(slotNames.includes('settings.section'))
    assert.ok(slotNames.includes('conversation.composer.dock'))
    assert.ok(slotNames.includes('sidebar.right.pane.tab'))
    assert.ok(slotNames.includes('sidebar.right.pane.tab.title'))
    // Must NEVER touch conversation.view (user explicitly cut top tab)
    assert.equal(slotNames.includes('conversation.view'), false)

    assert.equal(registeredRightTabs.length, 1)
    assert.equal(registeredRightTabs[0].kind, 'antigravity-context')
    assert.equal(registeredRightTabs[0].id, 'dsh-antigravity-usage')
  })

  it('STRICTLY returns null in composer dock when provider !== antigravity (e.g. my-cpa), and activates ONLY for antigravity', () => {
    const { plugin } = loadClientPlugin()
    const { AntigravityComposerDock } = plugin.__testExports

    // Case 1: External model provider 'my-cpa' (DeepSeek) using real DSH SnapshotStore.getSnapshot() -> MUST return null
    const externalStore = {
      getSnapshot: () => ({ current: { provider: 'my-cpa', model: 'cn:deepseek-v4.1-flash' } }),
      subscribe: () => () => {},
    }
    const outExternal = AntigravityComposerDock({
      store: externalStore,
      sessionId: 'sess-deepseek',
      client: { sessionDock: async () => ({ active: false }) },
    })
    assert.equal(outExternal, null, 'Non-antigravity provider must render null so native DSH bottom dock stays untouched')

    // Case 2: No model selected yet -> MUST return null
    const emptyStore = {
      getSnapshot: () => ({ current: null }),
      subscribe: () => () => {},
    }
    assert.equal(
      AntigravityComposerDock({ store: emptyStore, sessionId: 'sess-empty', client: { sessionDock: async () => ({ active: false }) } }),
      null,
    )

    // Case 3: Antigravity provider using real DSH SnapshotStore.getSnapshot() -> MUST render [data-agy-dock-active="true"] with A1/A2/A3 buttons
    const agyStore = {
      getSnapshot: () => ({ current: { provider: 'antigravity', model: 'gemini-4-hydrogen' } }),
      subscribe: () => () => {},
    }
    const outAgy = AntigravityComposerDock({
      store: agyStore,
      sessionId: 'sess-agy',
      client: { sessionDock: async () => ({ active: true }) },
    })
    assert.ok(outAgy)
    assert.equal(outAgy.props['data-agy-dock-active'], 'true')
    const statAttrs = outAgy.children.filter(Boolean).map((c) => c.props && c.props['data-agy-stat']).filter(Boolean)
    assert.deepEqual(statAttrs, ['activity', 'usage', 'context'])
  })

  it('includes CSS :has([data-agy-dock-active="true"]) replacement rules strictly scoped to active Antigravity dock', () => {
    const bundle = readFileSync(join(root, 'lib', 'client.js'), 'utf8')
    assert.ok(bundle.includes('[data-composer-dock]:has([data-agy-dock-active=\\"true\\"]) [data-composer-stat=\\"activity\\"]'))
    assert.ok(bundle.includes('[data-composer-dock]:has([data-agy-dock-active=\\"true\\"]) [data-composer-stat=\\"usage\\"]'))
    assert.ok(bundle.includes('[data-composer-dock]:has([data-agy-dock-active=\\"true\\"]) > span'))
  })

  it('renders UsageDashboardPage, ContextInspectorTab, and UsageSettingsSection without throwing', () => {
    const { plugin } = loadClientPlugin()
    const { UsageDashboardPage, ContextInspectorTab, UsageSettingsSection } = plugin.__testExports
    const dummyClient = {
      overview: async () => ({}),
      quota: async () => ({ accounts: [] }),
      modelsAndSpeed: async () => ({ models: [], speedRows: [] }),
      requests: async () => ({ rows: [], total: 0 }),
      sessionDock: async () => ({ active: false }),
      sessionContextDetail: async () => ({ sessionId: 's1', source: 'fallback', used: 0, max: 512000, pct: 0, groups: [], timeline: [] }),
      getSettings: async () => ({ settings: { planId: 'pro', currency: 'USD', mergeLocalAgyCli: false }, indexStats: {} }),
      saveSettings: async () => ({ settings: { planId: 'pro', currency: 'USD', mergeLocalAgyCli: false }, indexStats: {} }),
      rebuildIndex: async () => ({ ok: true, indexedDbs: 0, indexedDshSessions: 0, durationMs: 1 }),
    }
    const pageEl = UsageDashboardPage({ client: dummyClient, openSession: () => {} })
    assert.equal(pageEl.props['data-agy-usage-page'], 'true')

    const ctxEl = ContextInspectorTab({ client: dummyClient, sessionId: 's1', openUsageCenter: () => {} })
    assert.equal(ctxEl.props.className, 'dsh-agu-side')

    const setEl = UsageSettingsSection({ client: dummyClient, openUsageCenter: () => {}, close: () => {} })
    assert.ok(setEl)
  })

  it('renders QuotaTab with calibrated USD API quota estimates, collecting state, and paused state', () => {
    const code = readFileSync(join(root, 'lib', 'client.js'), 'utf8')
    let loadedDef = null
    const sampleReport = {
      acpAvailable: true,
      updatedAt: Date.now(),
      accounts: [
        {
          id: 'default',
          label: 'This Mac',
          email: 'test@example.com',
          subscriptionName: 'Google AI Pro',
          enabled: true,
          groups: [
            {
              kind: 'gemini',
              name: 'Gemini',
              buckets: [
                {
                  id: 'weekly',
                  name: 'Weekly',
                  window: 'weekly',
                  remainingFraction: 0.9,
                  resetTime: new Date(Date.now() + 86_400_000).toISOString(),
                  paused: false,
                  lowAlert: false,
                  pace: { available: true, tier: 1, tierKey: 'ample' },
                  tokenEstimate: {
                    estTotalTokens: 10_000_000,
                    estRemainingTokens: 9_000_000,
                    estTotalCostUsd: 25,
                    estRemainingCostUsd: 22.5,
                    cycleTokensUsed: 1_000_000,
                    cycleCostUsd: 2.5,
                    source: 'cycle',
                    isReliable: true,
                    sampleCount: 1,
                    hasFullCycleCoverage: true,
                    externalDivergence: false,
                  },
                },
                {
                  id: '5h',
                  name: '5h',
                  window: '5h',
                  remainingFraction: 0,
                  paused: true,
                  lowAlert: false,
                  pace: { available: false, reason: 'paused' },
                  tokenEstimate: {
                    estTotalTokens: 5_000_000,
                    estRemainingTokens: 0,
                    estTotalCostUsd: 12,
                    estRemainingCostUsd: 0,
                    cycleTokensUsed: 0,
                    cycleCostUsd: 0,
                    source: 'unavailable',
                    isReliable: false,
                    sampleCount: 1,
                    hasFullCycleCoverage: false,
                    externalDivergence: false,
                    reason: 'paused',
                  },
                },
              ],
            },
          ],
        },
      ],
    }

    let stateIdx = 0
    const ReactStub = {
      Fragment: Symbol('Fragment'),
      createElement(type, props, ...children) { return { type, props: props || {}, children } },
      useState(init) {
        const idx = stateIdx++
        if (idx === 0) return [sampleReport, () => {}]
        if (idx === 1) return [false, () => {}]
        return [typeof init === 'function' ? init() : init, () => {}]
      },
      useEffect() {},
      useCallback(fn) { return fn },
      useMemo(fn) { return fn() },
      useRef(init) { return { current: init } },
    }

    vm.runInNewContext(code, {
      window: { __ModuleLoader__: { load(def) { loadedDef = def } } },
      navigator: { language: 'zh-CN' },
      console,
      setTimeout,
      clearTimeout,
    })
    const plugin = loadedDef.factory((mod) => (mod === 'react' ? ReactStub : {}))
    const tree = plugin.__testExports.QuotaTab({ client: { quota: async () => sampleReport } })

    const collectText = (node) => {
      if (node == null || typeof node === 'boolean') return ''
      if (typeof node === 'string' || typeof node === 'number') return String(node)
      if (Array.isArray(node)) return node.map(collectText).join('')
      return (node.children || []).map(collectText).join('')
    }
    const text = collectText(tree)
    assert.ok(text.includes('API 预估额度'), `Expected API 预估额度 label in: ${text}`)
    assert.ok(text.includes('~$22.50'), `Expected ~$22.50 remaining USD in: ${text}`)
    assert.ok(text.includes('~$25.00'), `Expected ~$25.00 total USD in: ${text}`)
    assert.ok(text.includes('$2.50'), `Expected $2.50 cycle USD in: ${text}`)
    assert.ok(text.includes('窗口已暂停'), `Expected paused label in: ${text}`)
    assert.ok(text.includes('~$12.00'), `Expected paused ref USD in: ${text}`)
  })

  it('includes mobile responsive CSS rules, avoids drawer left-skew padding, and switches wide tables to mobile cards under <=720px', () => {
    const bundle = readFileSync(join(root, 'lib', 'client.js'), 'utf8')
    // Must NOT push full page right using --dsh-frame-leading-clearance (AppFrame already pads global panels vertically on mobile)
    assert.equal(bundle.includes('padding-left: max(24px, calc(var(--dsh-frame-leading-clearance'), false)
    assert.ok(bundle.includes('@media (max-width: 767px)'))
    assert.ok(bundle.includes('@media (max-width: 640px)'))
    assert.ok(bundle.includes('@media (pointer: coarse)'))
    assert.ok(bundle.includes('@media (hover: hover)'))
    assert.ok(bundle.includes('.dsh-agu-mcard-list'))

    const findByAttr = (node, attr, value) => {
      if (!node || typeof node !== 'object') return null
      if (Array.isArray(node)) {
        for (const item of node) {
          const hit = findByAttr(item, attr, value)
          if (hit) return hit
        }
        return null
      }
      if (node.props && node.props[attr] === value) return node
      return findByAttr(node.children || [], attr, value)
    }

    const loadWithViewport = (mobileMatches, stateOverrides = {}) => {
      let loadedDef = null
      let stateIdx = 0
      const ReactStub = {
        Fragment: Symbol('Fragment'),
        createElement(type, props, ...children) { return { type, props: props || {}, children } },
        useState(init) {
          const idx = stateIdx++
          if (idx in stateOverrides) return [stateOverrides[idx], () => {}]
          return [typeof init === 'function' ? init() : init, () => {}]
        },
        useEffect() {},
        useCallback(fn) { return fn },
        useMemo(fn) { return fn() },
        useRef(init) { return { current: init } },
      }
      vm.runInNewContext(bundle, {
        window: {
          __ModuleLoader__: { load(def) { loadedDef = def } },
          matchMedia: (query) => ({
            matches: mobileMatches && query.includes('max-width'),
            addEventListener() {},
            removeEventListener() {},
          }),
        },
        navigator: { language: 'zh-CN' },
        console,
        setTimeout,
        clearTimeout,
      })
      const plugin = loadedDef.factory((mod) => (mod === 'react' ? ReactStub : {}))
      return { plugin, resetState: () => { stateIdx = 0 } }
    }

    const baseFilters = { range: '30d', startDate: '', endDate: '', source: 'all', accountId: 'all', model: 'all' }
    const dummyClient = {
      overview: async () => ({}),
      modelsAndSpeed: async () => ({}),
      requests: async () => ({}),
      saveSettings: async () => ({}),
    }

    // 1. OverviewTab sessions: mobile cards vs desktop table
    const sampleOverview = {
      kpis: { totalTokens: 10000, inputTokens: 2000, cachedReadTokens: 7000, outputTokens: 1000, cacheHitPct: 78, estCostUsd: 0.5, cacheSavingsUsd: 0.2, totalSessions: 1, totalCalls: 3, activeMs: 12000, degradedCalls: 0 },
      todayCompare: { todayTokens: 5000, yesterdayTokens: 4000, deltaPct: 25, todayCalls: 2 },
      heatmap: [],
      trend: { points: [] },
      projectRanking: [],
      filtersMeta: { accounts: [], models: [], sources: [] },
      totalSessions: 1,
      pageSize: 20,
      sessions: [{ id: 's1', dshSessionId: 's1', title: 'Mobile check', projectName: 'proj', source: 'dsh-acp', model: 'gemini-4-neon', modelLabel: 'Gemini 4 Neon', accountLabel: 'acc', totalTokens: 10000, contextUsed: 4000, contextPct: 1, cacheHitPct: 78, calls: 3, estCostUsd: 0.5, updatedAt: Date.now(), degradedCalls: 0 }],
    }
    const mobileOv = loadWithViewport(true, { 0: sampleOverview, 1: false })
    const ovMobileTree = mobileOv.plugin.__testExports.OverviewTab({ client: dummyClient, filters: baseFilters, setFilters: () => {}, settings: { currency: 'USD' }, openSession: () => {} })
    assert.ok(findByAttr(ovMobileTree, 'data-agy-mobile-cards', 'sessions'), 'OverviewTab should render mobile session cards under <=720px')

    const desktopOv = loadWithViewport(false, { 0: sampleOverview, 1: false })
    const ovDesktopTree = desktopOv.plugin.__testExports.OverviewTab({ client: dummyClient, filters: baseFilters, setFilters: () => {}, settings: { currency: 'USD' }, openSession: () => {} })
    assert.equal(findByAttr(ovDesktopTree, 'data-agy-mobile-cards', 'sessions'), null, 'OverviewTab should keep desktop table above 720px')

    // 2. ModelsSpeedTab: mobile model + speed cards
    const sampleModels = {
      roi: { currencySymbol: '$', exchangeRate: 1, monthApiValueLocal: 40, periodApiValueLocal: 30, monthlySubscriptionLocal: 19.99, monthlySubscriptionUsd: 19.99, planName: 'Pro', roiMultiplier: 2, monthNetSavingsLocal: 20.01, periodCacheSavingsLocal: 5 },
      models: [{ model: 'gemini-4-neon', modelLabel: 'Gemini 4 Neon', calls: 5, inputTokens: 1000, cachedReadTokens: 8000, outputTokens: 2000, thoughtTokens: 500, cacheHitPct: 89, estCostUsd: 0.4, cacheSavingsUsd: 0.2, degradedCalls: 0 }],
      speedRows: [{ key: 'neon:high', modelLabel: 'Gemini 4 Neon', effort: 'high', streamTps: 120, wallTps: 90, ttftP50: 1.2, ttftMean: 1.4, ttftP90: 2.1, sampleCount: 5 }],
      totalSamples: 5,
    }
    const mobileMs = loadWithViewport(true, { 0: sampleModels, 1: false })
    const msMobileTree = mobileMs.plugin.__testExports.ModelsSpeedTab({ client: dummyClient, filters: baseFilters, settings: { planId: 'pro', currency: 'USD' } })
    assert.ok(findByAttr(msMobileTree, 'data-agy-mobile-cards', 'models'), 'ModelsSpeedTab should render mobile model cards under <=720px')
    assert.ok(findByAttr(msMobileTree, 'data-agy-mobile-cards', 'speed'), 'ModelsSpeedTab should render mobile speed cards under <=720px')

    // 3. RequestsTab: mobile request cards (no nested <a> inside <button>, real aria-expanded toggle)
    const sampleReqs = {
      total: 1,
      pageSize: 50,
      degradedCount: 0,
      rows: [{ id: 'r1', timestamp: Date.now(), dshSessionId: 's1', sessionTitle: 'Mobile check', source: 'dsh-acp', model: 'gemini-4-neon', modelLabel: 'Gemini 4 Neon', accountLabel: 'acc', projectName: 'proj', projectPath: '/root/proj', inputTokens: 500, cachedReadTokens: 3000, cachedWriteTokens: 0, outputTokens: 800, thoughtTokens: 200, cacheHitPct: 86, estCostUsd: 0.12, cacheSavingsUsd: 0.08, contextUsed: 3500, contextMax: 512000, ttftSeconds: 1.1, streamTps: 110, wallTps: 85, wallSeconds: 5.2, degraded: false, degradeScore: 0, degradeSignals: [] }],
    }
    const mobileReq = loadWithViewport(true, { 0: sampleReqs, 1: false })
    const reqMobileTree = mobileReq.plugin.__testExports.RequestsTab({ client: dummyClient, filters: baseFilters, settings: { currency: 'USD' }, openSession: () => {} })
    const reqCards = findByAttr(reqMobileTree, 'data-agy-mobile-cards', 'requests')
    assert.ok(reqCards, 'RequestsTab should render mobile request cards under <=767px')
    const toggleBtn = findByAttr(reqCards, 'className', 'dsh-agu-mcard-toggle')
    assert.ok(toggleBtn && toggleBtn.type === 'button', 'Request card should use a native <button> toggle')
    const hasNestedAnchor = (node) => {
      if (!node || typeof node !== 'object') return false
      if (Array.isArray(node)) return node.some(hasNestedAnchor)
      if (node.type === 'a') return true
      return hasNestedAnchor(node.children || [])
    }
    assert.equal(hasNestedAnchor(toggleBtn), false, 'Session <a> link must not be nested inside the card toggle <button>')
    assert.equal(hasNestedAnchor(reqCards), true, 'Session <a> link should still be rendered outside the toggle <button>')
  })
})
