function createContextPanel({ React, h, rpc, charts }) {
  const { t, fmtTokens, fmtExact, groupColor, sourceBadge } = rpc
  const { ContextTimelineChart } = charts

  function ContextInspectorTitle() {
    return h('span', null, t('Context Inspector', '上下文解剖'))
  }

  /**
   * Right-sidebar single-session deep context inspector (`G1` + `G3` simplified).
   * - G1: Official 7/8-group stacked bar + hover-linked legend + expandable child drilldown with search
   * - G3: Simplified responsive SVG context timeline (compaction & degrade markers, no zoom/pan state machine)
   * - Smooth fallback to DSH projections when no `agy` SQLite DB exists for this session.
   */
  function ContextInspectorTab(props) {
    const tabInfo = typeof props.useTabInfo === 'function' ? props.useTabInfo() : null
    const sessionId = props.sessionId || ''
    const nativePressure = typeof props.useProjection === 'function' ? props.useProjection('contextPressure') : undefined
    const nativeBreakdown = typeof props.useProjection === 'function' ? props.useProjection('contextBreakdown') : undefined

    const [detail, setDetail] = React.useState(null)
    const [loading, setLoading] = React.useState(false)
    const [error, setError] = React.useState('')
    const [hoverKey, setHoverKey] = React.useState(null)
    const [expandedKey, setExpandedKey] = React.useState(null)
    const [search, setSearch] = React.useState('')

    const load = React.useCallback(() => {
      if (!sessionId || !props.client) return
      setLoading(true)
      setError('')
      props.client
        .sessionContextDetail(sessionId)
        .then((res) => {
          setDetail(res)
          if (res && Array.isArray(res.groups) && res.groups.length > 0) {
            setExpandedKey((cur) => cur || res.groups[0].key)
          }
        })
        .catch((err) => setError(err instanceof Error ? err.message : String(err)))
        .finally(() => setLoading(false))
    }, [sessionId, props.client])

    React.useEffect(() => {
      load()
    }, [load])

    React.useEffect(() => {
      if (!tabInfo || !tabInfo.tab || !tabInfo.tab.actions || typeof tabInfo.tab.actions.bindCommands !== 'function') {
        return undefined
      }
      return tabInfo.tab.actions.bindCommands({ refresh: load })
    }, [tabInfo, load])

    // Merge fallback DSH projection when host returned empty fallback
    const effective = React.useMemo(() => {
      if (detail && (detail.groups.length > 0 || detail.timeline.length > 0 || detail.used > 0)) {
        return detail
      }
      if (nativePressure || nativeBreakdown) {
        const used = (nativePressure && (nativePressure.projectedTokens || nativePressure.usedTokens)) || 0
        const max = (nativePressure && nativePressure.contextWindow) || 128_000
        const groups = []
        if (nativeBreakdown) {
          const rows = [
            { key: 'system', label: t('System Prompt', '系统提示词'), tokens: nativeBreakdown.systemTokens || 0 },
            { key: 'tools', label: t('Tools', '工具定义'), tokens: nativeBreakdown.toolsTokens || 0 },
            { key: 'chat_messages', label: t('Chat Messages', '对话消息'), tokens: nativeBreakdown.messageTokens || 0 },
          ].filter((r) => r.tokens > 0)
          const sum = rows.reduce((a, b) => a + b.tokens, 0) || used || 1
          for (const r of rows) {
            groups.push({ ...r, pct: Math.round((r.tokens / sum) * 1000) / 10, children: [] })
          }
        }
        return {
          sessionId,
          source: 'fallback',
          used,
          max,
          pct: max > 0 ? Math.min(100, Math.round((used / max) * 1000) / 10) : 0,
          groups,
          timeline: [],
        }
      }
      return detail
    }, [detail, nativePressure, nativeBreakdown, sessionId])

    const searchLower = search.trim().toLowerCase()
    const badge = effective && effective.source !== 'fallback' ? sourceBadge(effective.source) : { text: 'DSH Fallback', cls: 'dsh-agu-badge' }
    const activeKey = hoverKey || expandedKey

    return h('div', { className: 'dsh-agu-side' },
      // Top header
      h('div', { className: 'dsh-agu-side-head' },
        h('div', { style: { minWidth: 0, flex: '1 1 160px' } },
          h('div', { style: { fontWeight: 600, fontSize: 14 } }, t('Context Inspector', '上下文构成解剖')),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 6px', marginTop: 3 } },
            h('span', { className: badge.cls }, badge.text),
            effective && effective.modelLabel ? h('span', { className: 'dsh-agu-pop-sub' }, effective.modelLabel) : null,
          ),
        ),
        h('div', { style: { display: 'flex', gap: 6, flexShrink: 0 } },
          h('button', { type: 'button', className: 'dsh-agu-btn dsh-agu-btn-sm', disabled: loading, onClick: load },
            loading ? '…' : t('Refresh', '刷新'),
          ),
          props.openUsageCenter
            ? h('button', { type: 'button', className: 'dsh-agu-btn dsh-agu-btn-sm', onClick: props.openUsageCenter },
                t('Center', '统计中心'),
              )
            : null,
        ),
      ),

      error ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ef4444)', fontSize: 12 } }, error) : null,

      // Summary card + G1 stacked bar
      effective
        ? h('div', { className: 'dsh-agu-card', style: { padding: '12px 14px' } },
            h('div', { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px 8px' } },
              h('span', { style: { fontSize: 18, fontWeight: 700, fontVariantNumeric: 'tabular-nums' } }, `${effective.pct}%`),
              h('span', { className: 'dsh-agu-pop-sub', style: { fontVariantNumeric: 'tabular-nums' } },
                `${fmtExact(effective.used)} / ${fmtTokens(effective.max)}`,
              ),
            ),
            h('div', { className: 'dsh-agu-stack-bar', style: { height: 10 } },
              effective.groups.length > 0
                ? effective.groups.map((g, idx) => {
                    const dimmed = activeKey && activeKey !== g.key
                    return h('div', {
                      key: g.key,
                      className: 'dsh-agu-stack-seg',
                      style: {
                        width: `${Math.max(1.5, (g.tokens / Math.max(effective.used, 1)) * Math.min(100, effective.pct || 100))}%`,
                        background: groupColor(g.key, idx),
                        opacity: dimmed ? 0.35 : 1,
                        cursor: 'pointer',
                      },
                      title: `${g.label}: ${fmtExact(g.tokens)} (${g.pct}%)`,
                      onPointerEnter: (e) => { if (e && e.pointerType === 'mouse') setHoverKey(g.key) },
                      onPointerLeave: (e) => { if (e && e.pointerType === 'mouse') setHoverKey(null) },
                      onClick: () => setExpandedKey((cur) => (cur === g.key ? null : g.key)),
                    })
                  })
                : h('div', { className: 'dsh-agu-stack-seg', style: { width: `${effective.pct}%`, background: '#3b82f6' } }),
            ),
            // Legend chips
            effective.groups.length > 0
              ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px 8px', fontSize: 11.5 } },
                  effective.groups.map((g, idx) =>
                    h('button', {
                      key: g.key,
                      type: 'button',
                      className: 'dsh-agu-legend-btn',
                      'aria-pressed': expandedKey === g.key,
                      style: {
                        fontWeight: expandedKey === g.key ? 600 : 400,
                        opacity: activeKey && activeKey !== g.key ? 0.45 : 1,
                      },
                      onPointerEnter: (e) => { if (e && e.pointerType === 'mouse') setHoverKey(g.key) },
                      onPointerLeave: (e) => { if (e && e.pointerType === 'mouse') setHoverKey(null) },
                      onClick: () => setExpandedKey((cur) => (cur === g.key ? null : g.key)),
                    },
                      h('span', { className: 'dsh-agu-swatch', style: { background: groupColor(g.key, idx) } }),
                      h('span', null, `${g.label} ${g.pct}%`),
                    ),
                  ),
                )
              : null,
          )
        : null,

      // G3 Simplified context timeline
      effective && effective.timeline && effective.timeline.length > 0
        ? h('div', { className: 'dsh-agu-card', style: { padding: '10px 12px' } },
            h('div', { className: 'dsh-agu-card-title', style: { marginBottom: 6, fontSize: 12.5 } },
              h('span', null, t('Context Timeline', '上下文变化时间线')),
              h('span', { className: 'dsh-agu-pop-sub' }, `${effective.timeline.length} ${t('steps', '步')}`),
            ),
            h(ContextTimelineChart, { timeline: effective.timeline, maxTokens: effective.max }),
          )
        : null,

      // G1 Group breakdown drilldown + keyword search
      effective && effective.groups.length > 0
        ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
            h('input', {
              type: 'search',
              className: 'dsh-agu-input',
              style: { width: '100%' },
              placeholder: t('Filter breakdown items…', '搜索分组或子项名称…'),
              value: search,
              onChange: (e) => setSearch(e.target.value),
            }),
            effective.groups.map((g, idx) => {
              const allChildren = Array.isArray(g.children) ? g.children : []
              const filteredChildren = searchLower
                ? allChildren.filter((c) => c.label.toLowerCase().includes(searchLower))
                : allChildren
              const groupMatches = !searchLower || g.label.toLowerCase().includes(searchLower) || filteredChildren.length > 0
              if (!groupMatches) return null
              const isOpen = Boolean(searchLower) || expandedKey === g.key
              const color = groupColor(g.key, idx)

              return h('div', {
                key: g.key,
                className: 'dsh-agu-side-group',
                onPointerEnter: (e) => { if (e && e.pointerType === 'mouse') setHoverKey(g.key) },
                onPointerLeave: (e) => { if (e && e.pointerType === 'mouse') setHoverKey(null) },
              },
                h('button', {
                  type: 'button',
                  className: 'dsh-agu-side-group-head',
                  'aria-expanded': isOpen,
                  onClick: () => setExpandedKey((cur) => (cur === g.key ? null : g.key)),
                },
                  h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 500, minWidth: 0, overflow: 'hidden' } },
                    h('span', { className: 'dsh-agu-swatch', style: { background: color } }),
                    h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, g.label),
                    allChildren.length > 0 ? h('span', { className: 'dsh-agu-pop-sub', style: { flexShrink: 0 } }, `(${allChildren.length})`) : null,
                  ),
                  h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontVariantNumeric: 'tabular-nums', fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap' } },
                    `${fmtTokens(g.tokens)} · ${g.pct}%`,
                    h('span', { className: 'dsh-agu-mcard-chevron', 'aria-hidden': true }, isOpen ? '▾' : '▸'),
                  ),
                ),
                isOpen
                  ? h('div', { className: 'dsh-agu-side-children' },
                      filteredChildren.length > 0
                        ? filteredChildren.map((ch, ci) => {
                            const chPct = g.tokens > 0 ? Math.min(100, Math.round((ch.tokens / g.tokens) * 1000) / 10) : 0
                            return h('div', { key: `${ch.label}-${ci}`, className: 'dsh-agu-child-row' },
                              h('div', { className: 'dsh-agu-child-top' },
                                h('span', { className: 'dsh-agu-child-label', title: ch.label }, ch.label),
                                h('span', { style: { fontVariantNumeric: 'tabular-nums', flexShrink: 0 } }, `${fmtExact(ch.tokens)} (${chPct}%)`),
                              ),
                              h('div', { className: 'dsh-agu-mini-bar-bg' },
                                h('div', { className: 'dsh-agu-mini-bar-fill', style: { width: `${Math.max(2, chPct)}%`, background: color } }),
                              ),
                            )
                          })
                        : h('div', { className: 'dsh-agu-pop-sub' },
                            searchLower ? t('No matching child items', '无匹配子项') : t('No child item details in this group', '该分组无更细粒度子项'),
                          ),
                    )
                  : null,
              )
            }),
          )
        : !loading
          ? h('div', { className: 'dsh-agu-empty' }, t('No context breakdown available for this session yet.', '当前会话暂无可解剖的上下文数据。'))
          : null,
    )
  }

  return { ContextInspectorTab, ContextInspectorTitle }
}
