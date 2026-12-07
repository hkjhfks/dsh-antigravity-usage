window.__ModuleLoader__.load({
  id: 'dsh-antigravity-usage',
  factory: (require) => {
    const React = require('react')
    let ReactDOM = null
    try {
      ReactDOM = require('react-dom')
    } catch {
      ReactDOM = null
    }
    const h = React.createElement
    const rpc = createUsageRpc()
    const { PACKAGE, DESCRIPTORS, t, makeClient, ensureStyles, createUseIsMobile } = rpc
    const useIsMobile = createUseIsMobile(React)

    const charts = createUsageCharts({ React, h, rpc })
    const dockMod = createDockComponents({ React, ReactDOM, h, rpc })
    const ctxPanelMod = createContextPanel({ React, h, rpc, charts })
    const overviewMod = createOverviewPage({ React, h, rpc, charts, useIsMobile })
    const quotaMod = createQuotaPage({ React, h, rpc })
    const modelsSpeedMod = createModelsSpeedPage({ React, h, rpc, useIsMobile })
    const requestsMod = createRequestsPage({ React, h, rpc, useIsMobile })
    const settingsMod = createSettingsSection({ React, h, rpc })

    const PANEL_ID = 'antigravity-usage'
    const CONTEXT_TAB_KIND = 'antigravity-context'

    function UsageNavIcon(props) {
      const size = (props && props.size) || 18
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('rect', { x: 3, y: 13, width: 4, height: 8, rx: 1 }),
        h('rect', { x: 10, y: 8, width: 4, height: 13, rx: 1 }),
        h('rect', { x: 17, y: 4, width: 4, height: 17, rx: 1 }),
        h('path', { d: 'M3 9l6-4 5 2 7-4' }),
      )
    }

    function UsageDashboardPage(props) {
      const [activeTab, setActiveTab] = React.useState('overview') // 'overview' | 'quota' | 'models' | 'requests'
      const [settings, setSettings] = React.useState(null)
      const [filters, setFilters] = React.useState({
        range: '30d',
        startDate: '',
        endDate: '',
        source: 'all',
        accountId: 'all',
        model: 'all',
      })

      React.useEffect(() => {
        let alive = true
        props.client
          .getSettings()
          .then((res) => { if (alive && res && res.settings) setSettings(res.settings) })
          .catch(() => {})
        return () => { alive = false }
      }, [props.client])

      const tabs = [
        ['overview', t('Overview', '总览')],
        ['quota', t('Quota', '额度看板')],
        ['models', t('Models & Speed', '模型与速度')],
        ['requests', t('Requests', '请求明细')],
      ]

      return h('div', { className: 'dsh-agu-page', 'data-agy-usage-page': 'true' },
        h('div', { className: 'dsh-agu-page-inner' },
          h('div', { className: 'dsh-agu-header' },
            h('div', { className: 'dsh-agu-header-copy' },
              h('h1', { className: 'dsh-agu-title' }, t('Usage Analytics', '用量统计中心')),
              h('p', { className: 'dsh-agu-subtitle' },
                t('Antigravity ACP deep ledger · Multi-account quota & 5h/weekly token estimates · Compatible with all DSH models', 'Antigravity (ACP) 深度账本 · 多账号 5h/周额度 Token 估算 · 兼容 DSH 全模型统计'),
              ),
            ),
            h('div', { className: 'dsh-agu-tabs', role: 'tablist' },
              tabs.map(([id, label]) =>
                h('button', {
                  key: id,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': activeTab === id,
                  className: `dsh-agu-tab${activeTab === id ? ' dsh-agu-tab-active' : ''}`,
                  onClick: () => setActiveTab(id),
                }, label),
              ),
            ),
          ),

          activeTab === 'overview'
            ? h(overviewMod.OverviewTab, { client: props.client, filters, setFilters, settings, openSession: props.openSession })
            : activeTab === 'quota'
              ? h(quotaMod.QuotaTab, { client: props.client })
              : activeTab === 'models'
                ? h(modelsSpeedMod.ModelsSpeedTab, { client: props.client, filters, settings, onSettingsSaved: setSettings })
                : h(requestsMod.RequestsTab, { client: props.client, filters, settings, openSession: props.openSession }),
        ),
      )
    }

    return {
      name: PACKAGE,
      inject: ['slots', 'remote'],
      // Exported for unit test contract verification
      __testExports: {
        AntigravityComposerDock: dockMod.AntigravityComposerDock,
        ContextInspectorTab: ctxPanelMod.ContextInspectorTab,
        OverviewTab: overviewMod.OverviewTab,
        QuotaTab: quotaMod.QuotaTab,
        ModelsSpeedTab: modelsSpeedMod.ModelsSpeedTab,
        RequestsTab: requestsMod.RequestsTab,
        UsageDashboardPage,
        UsageSettingsSection: settingsMod.UsageSettingsSection,
        rpc,
      },
      apply(ctx) {
        let stopped = false
        try {
          const mounted = ctx.remote.$mount({ package: PACKAGE, descriptors: DESCRIPTORS })
          if (typeof mounted === 'function') ctx.effect(() => mounted, 'antigravity-usage: mount remote')
        } catch (error) {
          console.error('[dsh-antigravity-usage] remote mount failed:', error)
        }

        const client = makeClient(ctx, () => stopped)

        ctx.effect(() => {
          const removeStyles = ensureStyles()
          return () => {
            stopped = true
            removeStyles()
          }
        }, 'antigravity-usage: styles')

        const openUsageCenter = () => {
          const layout = ctx.get('layout')
          if (layout && typeof layout.selectPanel === 'function') {
            layout.selectPanel(PANEL_ID)
          }
        }

        const openSession = (sessionId) => {
          if (!sessionId) return
          try {
            const sessions = ctx.get('sessions')
            const listSnap = sessions && sessions.list && typeof sessions.list.getSnapshot === 'function'
              ? sessions.list.getSnapshot()
              : null
            if (listSnap && Array.isArray(listSnap.items) && listSnap.phase === 'ready') {
              const exists = listSnap.items.some((entry) => entry && entry.id === sessionId)
              if (!exists) {
                console.warn('[dsh-antigravity-usage] session is not in active session list (archived/subagent):', sessionId)
                return
              }
            }
            const uiWorkspace = ctx.get('uiWorkspace')
            if (uiWorkspace && typeof uiWorkspace.openSession === 'function') {
              uiWorkspace.openSession(sessionId)
              return
            }
            if (sessions && typeof sessions.select === 'function') sessions.select(sessionId)
            const layout = ctx.get('layout')
            if (layout && typeof layout.selectPanel === 'function') layout.selectPanel(null)
          } catch (err) {
            console.warn('[dsh-antigravity-usage] openSession failed:', err)
          }
        }

        const openContextInspector = () => {
          const sidebarRight = ctx.get('sidebarRight')
          if (sidebarRight && typeof sidebarRight.openTab === 'function') {
            try {
              sidebarRight.openTab(CONTEXT_TAB_KIND)
            } catch (err) {
              console.warn('[dsh-antigravity-usage] openTab failed:', err)
            }
          }
        }

        // 1. Left sidebar nav icon + central full-screen Usage Center panel
        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          inject: () => ({ client, openSession }),
        }, UsageDashboardPage)), 'antigravity-usage: main panel')

        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 25,
          label: () => t('Usage', '用量统计'),
        }, UsageNavIcon)), 'antigravity-usage: sidebar nav icon')

        // 2. Settings section (H2)
        ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: PANEL_ID,
          order: 42,
          label: () => t('Usage Stats', '用量统计'),
          inject: () => ({ client, openUsageCenter }),
        }, settingsMod.UsageSettingsSection)), 'antigravity-usage: settings section')

        // 3. Bottom composer dock conditional replacement (A1 / A2 / A3 — ONLY when provider === 'antigravity')
        ctx.inject(['slots', 'modelDirectories'], (scope) => {
          scope.effect(() => scope.slots.inject('conversation.composer.dock', () => scope.slots.register({
            name: 'conversation.composer.dock',
            id: 'antigravity-usage-dock',
            order: 10,
            inject: (sessionId) => ({
              store: scope.modelDirectories.directoryFor(sessionId).store,
              client,
              sessionId,
              openContextInspector,
              openUsageCenter,
            }),
          }, dockMod.AntigravityComposerDock)), 'antigravity-usage: composer dock')
        })

        // 4. Right sidebar single-session Context Inspector panel (G1 / G3)
        ctx.inject(['slots', 'sidebarRightTabs'], (scope) => {
          scope.effect(() => scope.sidebarRightTabs.register({
            id: PACKAGE,
            kind: CONTEXT_TAB_KIND,
            priority: 'extension',
            title: () => t('Context Inspector', '上下文解剖'),
          }), 'antigravity-usage: sidebar right tab type')

          scope.effect(() => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
            name: 'sidebar.right.pane.tab',
            key: PACKAGE,
            inject: () => ({ client, openUsageCenter }),
          }, ctxPanelMod.ContextInspectorTab)), 'antigravity-usage: sidebar right tab body')

          scope.effect(() => scope.slots.inject('sidebar.right.pane.tab.title', () => scope.slots.register({
            name: 'sidebar.right.pane.tab.title',
            key: PACKAGE,
          }, ctxPanelMod.ContextInspectorTitle)), 'antigravity-usage: sidebar right tab title')
        })
      },
    }
  },
})
