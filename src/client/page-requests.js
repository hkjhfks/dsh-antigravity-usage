function createRequestsPage({ React, h, rpc, useIsMobile }) {
  const { t, fmtTokens, fmtExact, fmtMoney, fmtTime, sourceBadge, degradeLabel, CURRENCY_META } = rpc

  /** E1 (Paginated/Filterable/Sortable Request Table) + E2 (ACP 5-Dim Degrade Badges) */
  function RequestsTab({ client, filters, settings, openSession }) {
    const [data, setData] = React.useState(null)
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState('')
    const [search, setSearch] = React.useState('')
    const [degradedOnly, setDegradedOnly] = React.useState(false)
    const [sortBy, setSortBy] = React.useState('timestamp')
    const [page, setPage] = React.useState(1)
    const [expandedId, setExpandedId] = React.useState(null)
    const isMobile = typeof useIsMobile === 'function' ? useIsMobile(767) : false

    const currency = (settings && settings.currency) || 'USD'
    const cMeta = CURRENCY_META[currency] || CURRENCY_META.USD
    const rate = (settings && settings.exchangeRateToUsd) || cMeta.rate
    const sym = cMeta.symbol

    const load = React.useCallback(() => {
      setLoading(true)
      setError('')
      client
        .requests({
          range: filters.range,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          source: filters.source,
          accountId: filters.accountId,
          model: filters.model,
          search: search.trim() || undefined,
          degradedOnly,
          sortBy,
          page,
          pageSize: 50,
        })
        .then((res) => setData(res))
        .catch((err) => setError(err instanceof Error ? err.message : String(err)))
        .finally(() => setLoading(false))
    }, [client, filters, search, degradedOnly, sortBy, page])

    React.useEffect(() => {
      load()
    }, [load])

    React.useEffect(() => {
      setPage(1)
    }, [filters, search, degradedOnly, sortBy])

    const totalPages = data ? Math.max(1, Math.ceil((data.total || 0) / (data.pageSize || 50))) : 1

    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
      h('div', { className: 'dsh-agu-filter-bar' },
        h('input', {
          type: 'search',
          className: 'dsh-agu-input dsh-agu-filter-search',
          placeholder: t('Filter session, model, project…', '搜索会话、模型、项目、账号…'),
          value: search,
          onChange: (e) => setSearch(e.target.value),
        }),
        h('label', { className: 'dsh-agu-check-label' },
          h('input', {
            type: 'checkbox',
            checked: degradedOnly,
            onChange: (e) => setDegradedOnly(e.target.checked),
          }),
          h('span', null, `${t('Degraded only', '仅看降级线路')}${data ? ` (${data.degradedCount || 0})` : ''}`),
        ),
        h('select', {
          className: 'dsh-agu-select dsh-agu-filter-select',
          value: sortBy,
          onChange: (e) => setSortBy(e.target.value),
        },
          h('option', { value: 'timestamp' }, t('Sort: Time', '按调用时间')),
          h('option', { value: 'totalTokens' }, t('Sort: Tokens', '按 Token 总量')),
          h('option', { value: 'estCostUsd' }, t('Sort: Est. Cost', '按参考费用')),
          h('option', { value: 'ttftSeconds' }, t('Sort: TTFT', '按首字延迟')),
          h('option', { value: 'streamTps' }, t('Sort: Stream Speed', '按流式速度')),
          h('option', { value: 'wallSeconds' }, t('Sort: Wall Time', '按总耗时')),
        ),
        h('button', {
          type: 'button',
          className: 'dsh-agu-btn dsh-agu-btn-sm',
          style: { marginLeft: 'auto' },
          disabled: loading,
          onClick: load,
        }, loading ? '…' : t('Refresh', '刷新')),
      ),

      error ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ef4444)', fontSize: 12.5 } }, error) : null,

      h('div', { className: 'dsh-agu-card' },
        h('div', { className: 'dsh-agu-card-title' },
          h('span', null, `${t('Model Requests', '逐条模型请求明细')} (${(data && data.total) || 0})`),
          h('span', { className: 'dsh-agu-pop-sub' }, t('Tap row to expand diagnostics', '点击条目展开完整指标与降级诊断')),
        ),
        data && data.rows && data.rows.length > 0
          ? isMobile
            ? h('div', { className: 'dsh-agu-mcard-list', 'data-agy-mobile-cards': 'requests' },
                data.rows.map((r) => {
                  const isOpen = expandedId === r.id
                  const sb = sourceBadge(r.source)
                  const speedVal = r.streamTps > 0 ? `${r.streamTps} t/s` : r.wallTps > 0 ? `${r.wallTps} t/s` : '—'
                  return h('div', { key: r.id, className: 'dsh-agu-mcard' },
                    h('button', {
                      type: 'button',
                      className: 'dsh-agu-mcard-toggle',
                      'aria-expanded': isOpen,
                      onClick: () => setExpandedId((cur) => (cur === r.id ? null : r.id)),
                    },
                      h('div', { className: 'dsh-agu-mcard-head' },
                        h('div', { className: 'dsh-agu-mcard-title' }, r.modelLabel || r.model),
                        h('div', { className: 'dsh-agu-mcard-badges' },
                          r.degraded
                            ? (r.degradeSignals || []).map((sig, i) =>
                                h('span', { key: i, className: 'dsh-agu-badge dsh-agu-badge-danger' }, degradeLabel(sig.kind)),
                              )
                            : h('span', { className: 'dsh-agu-badge dsh-agu-badge-ok' }, t('Normal', '正常')),
                          h('span', { className: 'dsh-agu-mcard-chevron', 'aria-hidden': true }, isOpen ? '▾' : '▸'),
                        ),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stats' },
                        h('div', { className: 'dsh-agu-mcard-stat' },
                          h('span', { className: 'dsh-agu-mcard-stat-k' }, t('In / Cache / Out', '入 / 缓 / 出')),
                          h('span', { className: 'dsh-agu-mcard-stat-v' }, `${fmtTokens(r.inputTokens)} / ${fmtTokens(r.cachedReadTokens)} / ${fmtTokens(r.outputTokens)}`),
                        ),
                        h('div', { className: 'dsh-agu-mcard-stat' },
                          h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Hit / Cost', '命中 / 参考费')),
                          h('span', { className: 'dsh-agu-mcard-stat-v' }, `${r.cacheHitPct}% · ${fmtMoney(r.estCostUsd, sym, rate)}`),
                        ),
                        h('div', { className: 'dsh-agu-mcard-stat' },
                          h('span', { className: 'dsh-agu-mcard-stat-k' }, 'TTFT'),
                          h('span', { className: 'dsh-agu-mcard-stat-v' }, r.ttftSeconds > 0 ? `${r.ttftSeconds.toFixed(1)}s` : '—'),
                        ),
                        h('div', { className: 'dsh-agu-mcard-stat' },
                          h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Speed', '速度')),
                          h('span', { className: 'dsh-agu-mcard-stat-v' }, speedVal),
                        ),
                      ),
                    ),
                    h('div', { className: 'dsh-agu-mcard-meta dsh-agu-mcard-footer-meta' },
                      h('span', null, fmtTime(r.timestamp)),
                      r.accountLabel ? h('span', null, r.accountLabel) : null,
                      r.dshSessionId && openSession
                        ? h('a', {
                            href: '#',
                            className: 'dsh-agu-mcard-link',
                            onClick: (e) => {
                              e.preventDefault()
                              openSession(r.dshSessionId)
                            },
                          }, r.sessionTitle)
                        : h('span', null, r.sessionTitle),
                    ),
                    isOpen
                      ? h('div', { className: 'dsh-agu-mcard-detail' },
                          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '5px 12px' } },
                            h('span', { className: sb.cls }, sb.text),
                            h('span', null, `${t('Project', '项目')}: ${r.projectPath || r.projectName}`),
                            h('span', null, `${t('New In', '新增输入')}: ${fmtExact(r.inputTokens)}`),
                            h('span', null, `${t('Cache Read', '缓存读')}: ${fmtExact(r.cachedReadTokens)}`),
                            h('span', null, `${t('Cache Write', '缓存写')}: ${fmtExact(r.cachedWriteTokens)}`),
                            h('span', null, `${t('Output', '输出')}: ${fmtExact(r.outputTokens)} (${t('Thought', '思考')} ${fmtExact(r.thoughtTokens)})`),
                            h('span', null, `${t('Context', '上下文')}: ${fmtExact(r.contextUsed)} / ${fmtTokens(r.contextMax)}`),
                            h('span', null, `${t('Wall', '总耗时')}: ${r.wallSeconds.toFixed(2)}s (${t('Wall t/s', '端到端')} ${r.wallTps})`),
                            h('span', null, `${t('Cache Saved', '缓存节省')}: ${fmtMoney(r.cacheSavingsUsd, sym, rate)}`),
                          ),
                          r.degradeSignals && r.degradeSignals.length > 0
                            ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 5, alignItems: 'center' } },
                                h('strong', { style: { fontSize: 11 } }, `${t('5-Dim Fingerprint', '5 维降级信号')} (score=${r.degradeScore}):`),
                                r.degradeSignals.map((sig, i) =>
                                  h('span', { key: i, className: r.degraded ? 'dsh-agu-badge dsh-agu-badge-danger' : 'dsh-agu-badge dsh-agu-badge-warn' },
                                    `${degradeLabel(sig.kind)} · ${sig.detail} (+${sig.points})`,
                                  ),
                                ),
                              )
                            : null,
                        )
                      : null,
                  )
                }),
              )
            : h('div', { className: 'dsh-agu-table-wrap' },
                h('table', { className: 'dsh-agu-table' },
                  h('thead', null,
                    h('tr', null,
                      h('th', null, t('Time', '时间')),
                      h('th', null, t('Session', '所属会话')),
                      h('th', null, t('Model', '模型')),
                      h('th', null, t('Account', '账号')),
                      h('th', { className: 'dsh-agu-num' }, t('In / Cache / Out', '入 / 缓 / 出')),
                      h('th', { className: 'dsh-agu-num' }, t('Hit', '命中')),
                      h('th', { className: 'dsh-agu-num' }, t('Cost', '参考费')),
                      h('th', { className: 'dsh-agu-num' }, 'TTFT'),
                      h('th', { className: 'dsh-agu-num' }, t('Speed', '速度')),
                      h('th', null, t('Route Health', '线路诊断')),
                    ),
                  ),
                  h('tbody', null,
                    data.rows.map((r) => {
                      const isOpen = expandedId === r.id
                      const sb = sourceBadge(r.source)
                      return h(React.Fragment, { key: r.id },
                        h('tr', {
                          className: 'dsh-agu-row-click',
                          onClick: () => setExpandedId((cur) => (cur === r.id ? null : r.id)),
                        },
                          h('td', { style: { whiteSpace: 'nowrap', color: 'var(--dsw-alias-label-secondary, #9ca3af)' } }, fmtTime(r.timestamp)),
                          h('td', { style: { maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                            r.dshSessionId && openSession
                              ? h('a', {
                                  href: '#',
                                  style: { color: 'var(--dsw-alias-state-business-primary, #60a5fa)', textDecoration: 'none' },
                                  onClick: (e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    openSession(r.dshSessionId)
                                  },
                                }, r.sessionTitle)
                              : r.sessionTitle,
                          ),
                          h('td', { style: { whiteSpace: 'nowrap' } },
                            r.modelLabel || r.model,
                          ),
                          h('td', { style: { whiteSpace: 'nowrap' } }, r.accountLabel),
                          h('td', { className: 'dsh-agu-num' }, `${fmtTokens(r.inputTokens)} / ${fmtTokens(r.cachedReadTokens)} / ${fmtTokens(r.outputTokens)}`),
                          h('td', { className: 'dsh-agu-num' }, `${r.cacheHitPct}%`),
                          h('td', { className: 'dsh-agu-num' }, fmtMoney(r.estCostUsd, sym, rate)),
                          h('td', { className: 'dsh-agu-num' }, r.ttftSeconds > 0 ? `${r.ttftSeconds.toFixed(1)}s` : '—'),
                          h('td', { className: 'dsh-agu-num' }, r.streamTps > 0 ? `${r.streamTps} t/s` : r.wallTps > 0 ? `${r.wallTps} t/s` : '—'),
                          h('td', null,
                            r.degraded
                              ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
                                  (r.degradeSignals || []).map((sig, i) =>
                                    h('span', { key: i, className: 'dsh-agu-badge dsh-agu-badge-danger', title: `${sig.kind}: ${sig.detail} (+${sig.points})` },
                                      `${degradeLabel(sig.kind)}`,
                                    ),
                                  ),
                                )
                              : h('span', { className: 'dsh-agu-badge dsh-agu-badge-ok' }, t('Normal', '正常')),
                          ),
                        ),
                        isOpen
                          ? h('tr', null,
                              h('td', { colSpan: 10, style: { background: 'var(--dsw-alias-bg-layer-1, rgba(0,0,0,0.08))', padding: '10px 14px' } },
                                h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px 20px', fontSize: 12, overflowWrap: 'anywhere' } },
                                  h('span', null, h('span', { className: sb.cls }, sb.text)),
                                  h('span', null, `${t('Project', '项目')}: ${r.projectPath || r.projectName}`),
                                  h('span', null, `${t('New In', '新增输入')}: ${fmtExact(r.inputTokens)}`),
                                  h('span', null, `${t('Cache Read', '缓存读')}: ${fmtExact(r.cachedReadTokens)}`),
                                  h('span', null, `${t('Cache Write', '缓存写')}: ${fmtExact(r.cachedWriteTokens)}`),
                                  h('span', null, `${t('Output', '输出')}: ${fmtExact(r.outputTokens)} (${t('Thought', '思考')} ${fmtExact(r.thoughtTokens)})`),
                                  h('span', null, `${t('Context', '上下文')}: ${fmtExact(r.contextUsed)} / ${fmtTokens(r.contextMax)}`),
                                  h('span', null, `${t('Wall', '总耗时')}: ${r.wallSeconds.toFixed(2)}s (${t('Wall t/s', '端到端')} ${r.wallTps})`),
                                  h('span', null, `${t('Cache Saved', '缓存节省')}: ${fmtMoney(r.cacheSavingsUsd, sym, rate)}`),
                                ),
                                r.degradeSignals && r.degradeSignals.length > 0
                                  ? h('div', { style: { marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' } },
                                      h('strong', { style: { fontSize: 11.5 } }, `${t('5-Dim Fingerprint', '5 维降级信号')} (score=${r.degradeScore}):`),
                                      r.degradeSignals.map((sig, i) =>
                                        h('span', { key: i, className: r.degraded ? 'dsh-agu-badge dsh-agu-badge-danger' : 'dsh-agu-badge dsh-agu-badge-warn' },
                                          `${degradeLabel(sig.kind)} · ${sig.detail} (+${sig.points})`,
                                        ),
                                      ),
                                    )
                                  : null,
                              ),
                            )
                          : null,
                      )
                    }),
                  ),
                ),
              )
          : h('div', { className: 'dsh-agu-empty' }, loading ? t('Loading requests…', '正在加载请求明细…') : t('No matching requests', '暂无匹配的模型请求记录')),

        data && data.total > (data.pageSize || 50)
          ? h('div', { className: 'dsh-agu-pager' },
              h('span', null, `${t('Page', '第')} ${page} / ${totalPages} · ${data.total} ${t('records', '条')}`),
              h('div', { style: { display: 'flex', gap: 6 } },
                h('button', { type: 'button', className: 'dsh-agu-btn dsh-agu-btn-sm', disabled: page <= 1, onClick: () => setPage((p) => Math.max(1, p - 1)) }, t('Prev', '上一页')),
                h('button', { type: 'button', className: 'dsh-agu-btn dsh-agu-btn-sm', disabled: page >= totalPages, onClick: () => setPage((p) => Math.min(totalPages, p + 1)) }, t('Next', '下一页')),
              ),
            )
          : null,
      ),
    )
  }

  return { RequestsTab }
}
