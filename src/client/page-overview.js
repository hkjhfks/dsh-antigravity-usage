function createOverviewPage({ React, h, rpc, charts, useIsMobile }) {
  const { t, fmtTokens, fmtExact, fmtDuration, fmtMoney, fmtTime, sourceBadge, CURRENCY_META } = rpc
  const { HeatmapChart, TrendBarChart } = charts

  function OverviewTab({ client, filters, setFilters, settings, openSession }) {
    const [data, setData] = React.useState(null)
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState('')
    const [hmMetric, setHmMetric] = React.useState('tokens')
    const [trendMetric, setTrendMetric] = React.useState('tokens')
    const [selectedDate, setSelectedDate] = React.useState('')
    const [search, setSearch] = React.useState('')
    const [sortBy, setSortBy] = React.useState('updatedAt')
    const [page, setPage] = React.useState(1)
    const isMobile = typeof useIsMobile === 'function' ? useIsMobile(767) : false

    const currency = (settings && settings.currency) || 'USD'
    const cMeta = CURRENCY_META[currency] || CURRENCY_META.USD
    const rate = (settings && settings.exchangeRateToUsd) || cMeta.rate
    const sym = cMeta.symbol

    const load = React.useCallback(() => {
      setLoading(true)
      setError('')
      client
        .overview({
          range: filters.range,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          source: filters.source,
          accountId: filters.accountId,
          model: filters.model,
          selectedDate: selectedDate || undefined,
          search: search.trim() || undefined,
          sortBy,
          page,
          pageSize: 20,
        })
        .then((res) => setData(res))
        .catch((err) => setError(err instanceof Error ? err.message : String(err)))
        .finally(() => setLoading(false))
    }, [client, filters, selectedDate, search, sortBy, page])

    React.useEffect(() => {
      load()
    }, [load])

    // Auto-refresh quietly while initial background backfill is finishing
    React.useEffect(() => {
      if (!data || !data.backfillPending || data.backfillPending <= 0) return undefined
      const timer = setTimeout(() => load(), 4000)
      return () => clearTimeout(timer)
    }, [data, load])

    React.useEffect(() => {
      setPage(1)
    }, [filters.range, filters.source, filters.accountId, filters.model, selectedDate, search, sortBy])

    const kpis = data && data.kpis
    const tc = data && data.todayCompare
    const filtersMeta = (data && data.filtersMeta) || { accounts: [], models: [], sources: [] }

    const todaySubline = tc
      ? tc.deltaPct === null
        ? `${t('Yesterday', '昨日')} ${fmtTokens(tc.yesterdayTokens)} · ${tc.todayCalls} ${t('calls', '次')}`
        : `${t('vs Yesterday', '较昨日')} ${tc.deltaPct >= 0 ? '+' : ''}${tc.deltaPct}% (${t('Yest', '昨')} ${fmtTokens(tc.yesterdayTokens)})`
      : '—'

    const totalTok = (kpis && kpis.totalTokens) || 0
    const inpPct = totalTok > 0 ? ((kpis.inputTokens || 0) / totalTok) * 100 : 0
    const cachePct = totalTok > 0 ? ((kpis.cachedReadTokens || 0) / totalTok) * 100 : 0
    const outPct = totalTok > 0 ? ((kpis.outputTokens || 0) / totalTok) * 100 : 0

    const totalPages = data ? Math.max(1, Math.ceil((data.totalSessions || 0) / (data.pageSize || 20))) : 1

    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
      // B1 Filter bar
      h('div', { className: 'dsh-agu-filter-bar' },
        h('div', { className: 'dsh-agu-chip-group' },
          [
            ['today', t('Today', '今天')],
            ['7d', t('7D', '近7天')],
            ['30d', t('30D', '近30天')],
            ['month', t('Month', '本月')],
            ['year', t('Year', '今年')],
            ['all', t('All', '全部')],
            ['custom', t('Custom', '自定义')],
          ].map(([val, label]) =>
            h('button', {
              key: val,
              type: 'button',
              className: `dsh-agu-chip${filters.range === val ? ' dsh-agu-chip-active' : ''}`,
              onClick: () => {
                setSelectedDate('')
                setFilters((f) => ({ ...f, range: val }))
              },
            }, label),
          ),
        ),
        filters.range === 'custom'
          ? h('div', { className: 'dsh-agu-date-range' },
              h('input', {
                type: 'date',
                className: 'dsh-agu-input',
                value: filters.startDate,
                onChange: (e) => setFilters((f) => ({ ...f, startDate: e.target.value })),
              }),
              h('span', { className: 'dsh-agu-pop-sub' }, '→'),
              h('input', {
                type: 'date',
                className: 'dsh-agu-input',
                value: filters.endDate,
                onChange: (e) => setFilters((f) => ({ ...f, endDate: e.target.value })),
              }),
            )
          : null,
        h('select', {
          className: 'dsh-agu-select dsh-agu-filter-select',
          value: filters.source,
          onChange: (e) => setFilters((f) => ({ ...f, source: e.target.value })),
        },
          h('option', { value: 'all' }, t('All Sources', '全部来源')),
          h('option', { value: 'dsh-acp' }, 'DSH-Antigravity'),
          h('option', { value: 'dsh-other' }, t('DSH Other Models', 'DSH 其他模型')),
          h('option', { value: 'cli' }, t('Local agy CLI', '本机独立 agy CLI')),
        ),
        h('select', {
          className: 'dsh-agu-select dsh-agu-filter-select',
          value: filters.accountId,
          onChange: (e) => setFilters((f) => ({ ...f, accountId: e.target.value })),
        },
          h('option', { value: 'all' }, t('All Accounts', '全部账号')),
          filtersMeta.accounts.map((a) => h('option', { key: a.id, value: a.id }, a.label)),
        ),
        h('select', {
          className: 'dsh-agu-select dsh-agu-filter-select',
          value: filters.model,
          onChange: (e) => setFilters((f) => ({ ...f, model: e.target.value })),
        },
          h('option', { value: 'all' }, t('All Models', '全部模型')),
          filtersMeta.models.map((m) => h('option', { key: m.id, value: m.id }, m.label)),
        ),
        selectedDate
          ? h('button', {
              type: 'button',
              className: 'dsh-agu-btn dsh-agu-btn-sm',
              onClick: () => setSelectedDate(''),
            }, `${selectedDate} ✕`)
          : null,
        data && data.backfillPending > 0
          ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-acp' },
              t(`Indexing history (${data.backfillPending} left)…`, `后台增量索引历史会话中（剩余 ${data.backfillPending} 个）…`),
            )
          : null,
        h('button', {
          type: 'button',
          className: 'dsh-agu-btn dsh-agu-btn-sm',
          style: { marginLeft: 'auto' },
          disabled: loading,
          onClick: load,
        }, loading ? '…' : t('Refresh', '刷新')),
      ),

      error ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ef4444)', fontSize: 12.5 } }, error) : null,

      // B1 KPI Grid (with B8 simplified subline inside Today Token card)
      h('div', { className: 'dsh-agu-kpi-grid' },
        h('div', { className: 'dsh-agu-card' },
          h('div', { className: 'dsh-agu-kpi-label' }, t("Today's Tokens", '今日 Token')),
          h('div', { className: 'dsh-agu-kpi-val' }, tc ? fmtTokens(tc.todayTokens) : '—'),
          h('div', { className: 'dsh-agu-kpi-sub' }, todaySubline),
        ),
        h('div', { className: 'dsh-agu-card dsh-agu-kpi-wide' },
          h('div', { className: 'dsh-agu-kpi-label' }, t('Total Tokens', '筛选期总 Token')),
          h('div', { className: 'dsh-agu-kpi-val', title: kpis ? fmtExact(kpis.totalTokens) : '' }, kpis ? fmtTokens(kpis.totalTokens) : '—'),
          kpis
            ? h('div', { className: 'dsh-agu-stack-bar', style: { height: 5, margin: '6px 0 4px' } },
                inpPct > 0 ? h('div', { className: 'dsh-agu-stack-seg', style: { width: `${inpPct}%`, background: '#3b82f6' }, title: `${t('Input', '输入')}: ${fmtTokens(kpis.inputTokens)}` }) : null,
                cachePct > 0 ? h('div', { className: 'dsh-agu-stack-seg', style: { width: `${cachePct}%`, background: '#10b981' }, title: `${t('Cache', '缓存')}: ${fmtTokens(kpis.cachedReadTokens)}` }) : null,
                outPct > 0 ? h('div', { className: 'dsh-agu-stack-seg', style: { width: `${outPct}%`, background: '#f59e0b' }, title: `${t('Output', '输出')}: ${fmtTokens(kpis.outputTokens)}` }) : null,
              )
            : null,
          h('div', { className: 'dsh-agu-kpi-sub' },
            kpis ? `${t('In', '入')} ${fmtTokens(kpis.inputTokens)} · ${t('Cache', '缓')} ${fmtTokens(kpis.cachedReadTokens)} · ${t('Out', '出')} ${fmtTokens(kpis.outputTokens)}` : '—',
          ),
        ),
        h('div', { className: 'dsh-agu-card' },
          h('div', { className: 'dsh-agu-kpi-label' }, t('Cache Hit Rate', '缓存命中率')),
          h('div', { className: 'dsh-agu-kpi-val' }, kpis ? `${kpis.cacheHitPct}%` : '—'),
          h('div', { className: 'dsh-agu-kpi-sub' },
            kpis ? `${t('Saved', '缓存节省')} ${fmtMoney(kpis.cacheSavingsUsd, sym, rate)}` : '—',
          ),
        ),
        h('div', { className: 'dsh-agu-card' },
          h('div', { className: 'dsh-agu-kpi-label' }, t('Est. API Reference', 'API 等效参考费')),
          h('div', { className: 'dsh-agu-kpi-val' }, kpis ? fmtMoney(kpis.estCostUsd, sym, rate) : '—'),
          h('div', { className: 'dsh-agu-kpi-sub' }, t('Built-in ref pricing', '按内置公开费率估算')),
        ),
        h('div', { className: 'dsh-agu-card' },
          h('div', { className: 'dsh-agu-kpi-label' }, t('Sessions / Calls', '会话 / 调用次数')),
          h('div', { className: 'dsh-agu-kpi-val' }, kpis ? `${kpis.totalSessions} / ${kpis.totalCalls}` : '—'),
          h('div', { className: 'dsh-agu-kpi-sub' },
            kpis
              ? `${t('Active', '推理活跃')} ${fmtDuration(kpis.activeMs)}${kpis.degradedCalls > 0 ? ` · ${t('Degraded', '降级')} ${kpis.degradedCalls}` : ''}`
              : '—',
          ),
        ),
      ),

      // B2 Heatmap Card
      h('div', { className: 'dsh-agu-card' },
        h('div', { className: 'dsh-agu-card-title' },
          h('span', null, t('Activity Calendar (Past 52 Weeks)', '活跃度日历热力图（近一年）')),
          h('div', { className: 'dsh-agu-chip-group' },
            [
              ['tokens', 'Token'],
              ['sessions', t('Sessions', '会话')],
              ['calls', t('Calls', '调用')],
              ['costUsd', t('Cost', '费用')],
            ].map(([m, lbl]) =>
              h('button', {
                key: m,
                type: 'button',
                className: `dsh-agu-chip${hmMetric === m ? ' dsh-agu-chip-active' : ''}`,
                onClick: () => setHmMetric(m),
              }, lbl),
            ),
          ),
        ),
        h(HeatmapChart, {
          cells: (data && data.heatmap) || [],
          metric: hmMetric,
          selectedDate,
          onSelectDate: setSelectedDate,
        }),
      ),

      // B4 Adaptive Trend Chart + B6 Project Ranking ONLY
      h('div', { className: 'dsh-agu-grid-2' },
        h('div', { className: 'dsh-agu-card' },
          h('div', { className: 'dsh-agu-card-title' },
            h('span', null, t('Usage Trend', '用量趋势')),
            h('div', { className: 'dsh-agu-chip-group' },
              [
                ['tokens', 'Token'],
                ['costUsd', t('Cost', '费用')],
              ].map(([m, lbl]) =>
                h('button', {
                  key: m,
                  type: 'button',
                  className: `dsh-agu-chip${trendMetric === m ? ' dsh-agu-chip-active' : ''}`,
                  onClick: () => setTrendMetric(m),
                }, lbl),
              ),
            ),
          ),
          h(TrendBarChart, { points: (data && data.trend && data.trend.points) || [], metric: trendMetric, isMobile }),
        ),

        h('div', { className: 'dsh-agu-card' },
          h('div', { className: 'dsh-agu-card-title' },
            h('span', null, t('Project / Workspace Ranking', '项目 / 工作区消耗排行')),
            h('span', { className: 'dsh-agu-pop-sub' }, `${((data && data.projectRanking) || []).length} ${t('projects', '项')}`),
          ),
          data && data.projectRanking && data.projectRanking.length > 0
            ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 9 } },
                data.projectRanking.slice(0, 8).map((p, idx) =>
                  h('div', { key: `${p.projectPath || p.projectName}-${idx}`, className: 'dsh-agu-child-row' },
                    h('div', { className: 'dsh-agu-child-top' },
                      h('span', {
                        style: { fontWeight: 500, minWidth: 0, flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
                        title: p.projectPath || p.projectName,
                      }, `${idx + 1}. ${p.projectName}`),
                      h('span', { style: { fontVariantNumeric: 'tabular-nums', flexShrink: 0 } },
                        `${fmtTokens(p.tokens)} (${p.pct}%) · ${p.sessions}${t('s', '会话')}`,
                      ),
                    ),
                    h('div', { className: 'dsh-agu-mini-bar-bg' },
                      h('div', { className: 'dsh-agu-mini-bar-fill', style: { width: `${Math.max(2, p.pct)}%`, background: '#3b82f6' } }),
                    ),
                  ),
                ),
              )
            : h('div', { className: 'dsh-agu-empty' }, t('No project data in this range', '当前范围内暂无项目消耗记录')),
        ),
      ),

      // B7 Full Historical Session Archive Table (responsive mobile cards on <= 720px)
      h('div', { className: 'dsh-agu-card' },
        h('div', { className: 'dsh-agu-card-title' },
          h('span', null, `${t('Session Archive', '历史会话档案')} (${(data && data.totalSessions) || 0})`),
          h('div', { className: 'dsh-agu-card-controls' },
            h('input', {
              type: 'search',
              className: 'dsh-agu-input dsh-agu-filter-search',
              placeholder: t('Search title, project, model…', '搜索会话标题、项目、模型…'),
              value: search,
              onChange: (e) => setSearch(e.target.value),
            }),
            h('select', {
              className: 'dsh-agu-select',
              value: sortBy,
              onChange: (e) => setSortBy(e.target.value),
            },
              h('option', { value: 'updatedAt' }, t('Sort: Latest', '按最近更新')),
              h('option', { value: 'totalTokens' }, t('Sort: Tokens', '按 Token 总量')),
              h('option', { value: 'contextUsed' }, t('Sort: Context', '按当前上下文')),
              h('option', { value: 'estCostUsd' }, t('Sort: Est. Cost', '按参考费用')),
              h('option', { value: 'calls' }, t('Sort: Calls', '按调用次数')),
            ),
          ),
        ),
        data && data.sessions && data.sessions.length > 0
          ? isMobile
            ? h('div', { className: 'dsh-agu-mcard-list', 'data-agy-mobile-cards': 'sessions' },
                data.sessions.map((s) => {
                  const sb = sourceBadge(s.source)
                  const clickable = Boolean(s.dshSessionId && typeof openSession === 'function')
                  return h('div', {
                    key: s.id,
                    className: `dsh-agu-mcard${clickable ? ' dsh-agu-mcard-click' : ''}`,
                    role: clickable ? 'button' : undefined,
                    tabIndex: clickable ? 0 : undefined,
                    onClick: clickable ? () => openSession(s.dshSessionId) : undefined,
                    onKeyDown: clickable
                      ? (e) => {
                          if (e.target !== e.currentTarget) return
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            openSession(s.dshSessionId)
                          }
                        }
                      : undefined,
                  },
                    h('div', { className: 'dsh-agu-mcard-head' },
                      h('div', { className: 'dsh-agu-mcard-title' }, s.title),
                      h('div', { className: 'dsh-agu-mcard-badges' },
                        h('span', { className: sb.cls }, sb.text),
                        s.degradedCalls > 0
                          ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-danger' }, `${t('Deg', '降级')} ${s.degradedCalls}`)
                          : null,
                        clickable ? h('span', { className: 'dsh-agu-mcard-chevron', 'aria-hidden': true }, '›') : null,
                      ),
                    ),
                    h('div', { className: 'dsh-agu-mcard-meta' },
                      s.projectName ? h('span', null, s.projectName) : null,
                      h('span', null, s.modelLabel || s.model),
                      s.accountLabel ? h('span', null, s.accountLabel) : null,
                      h('span', { style: { marginLeft: 'auto' } }, fmtTime(s.updatedAt)),
                    ),
                    h('div', { className: 'dsh-agu-mcard-stats' },
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, 'Tokens'),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, fmtTokens(s.totalTokens)),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Context', '上下文')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, `${fmtTokens(s.contextUsed)} (${s.contextPct}%)`),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Cache / Calls', '命中率 / 调用')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, `${s.cacheHitPct}% · ${s.calls}${t(' calls', '次')}`),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Est. Cost', '参考费')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, fmtMoney(s.estCostUsd, sym, rate)),
                      ),
                    ),
                  )
                }),
              )
            : h('div', { className: 'dsh-agu-table-wrap' },
                h('table', { className: 'dsh-agu-table' },
                  h('thead', null,
                    h('tr', null,
                      h('th', null, t('Session', '会话标题')),
                      h('th', null, t('Project', '项目')),
                      h('th', null, t('Source', '来源')),
                      h('th', null, t('Model', '模型')),
                      h('th', null, t('Account', '账号')),
                      h('th', { className: 'dsh-agu-num' }, 'Tokens'),
                      h('th', { className: 'dsh-agu-num' }, t('Context', '上下文')),
                      h('th', { className: 'dsh-agu-num' }, t('Cache', '命中率')),
                      h('th', { className: 'dsh-agu-num' }, t('Calls', '调用')),
                      h('th', { className: 'dsh-agu-num' }, t('Est. Cost', '参考费')),
                      h('th', { className: 'dsh-agu-num' }, t('Updated', '更新时间')),
                    ),
                  ),
                  h('tbody', null,
                    data.sessions.map((s) => {
                      const sb = sourceBadge(s.source)
                      const clickable = Boolean(s.dshSessionId && typeof openSession === 'function')
                      return h('tr', {
                        key: s.id,
                        className: clickable ? 'dsh-agu-row-click' : undefined,
                        title: clickable ? t('Click to open conversation', '点击跳回该对话') : undefined,
                        onClick: clickable ? () => openSession(s.dshSessionId) : undefined,
                      },
                        h('td', { style: { maxWidth: 230, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 } },
                          s.title,
                          s.degradedCalls > 0
                            ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-danger', style: { marginLeft: 6 } }, `${t('Deg', '降级')} ${s.degradedCalls}`)
                            : null,
                        ),
                        h('td', { style: { maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: s.projectPath }, s.projectName),
                        h('td', null, h('span', { className: sb.cls }, sb.text)),
                        h('td', { style: { whiteSpace: 'nowrap' } }, s.modelLabel || s.model),
                        h('td', { style: { whiteSpace: 'nowrap' } }, s.accountLabel),
                        h('td', { className: 'dsh-agu-num', title: fmtExact(s.totalTokens) }, fmtTokens(s.totalTokens)),
                        h('td', { className: 'dsh-agu-num' }, `${fmtTokens(s.contextUsed)} (${s.contextPct}%)`),
                        h('td', { className: 'dsh-agu-num' }, `${s.cacheHitPct}%`),
                        h('td', { className: 'dsh-agu-num' }, s.calls),
                        h('td', { className: 'dsh-agu-num' }, fmtMoney(s.estCostUsd, sym, rate)),
                        h('td', { className: 'dsh-agu-num', style: { color: 'var(--dsw-alias-label-secondary, #9ca3af)' } }, fmtTime(s.updatedAt)),
                      )
                    }),
                  ),
                ),
              )
          : h('div', { className: 'dsh-agu-empty' }, loading ? t('Loading usage data…', '正在加载用量数据…') : t('No matching sessions found', '暂无匹配的历史会话')),
        data && data.totalSessions > (data.pageSize || 20)
          ? h('div', { className: 'dsh-agu-pager' },
              h('span', null, `${t('Page', '第')} ${page} / ${totalPages}`),
              h('div', { style: { display: 'flex', gap: 6 } },
                h('button', { type: 'button', className: 'dsh-agu-btn dsh-agu-btn-sm', disabled: page <= 1, onClick: () => setPage((p) => Math.max(1, p - 1)) }, t('Prev', '上一页')),
                h('button', { type: 'button', className: 'dsh-agu-btn dsh-agu-btn-sm', disabled: page >= totalPages, onClick: () => setPage((p) => Math.min(totalPages, p + 1)) }, t('Next', '下一页')),
              ),
            )
          : null,
      ),
    )
  }

  return { OverviewTab }
}
