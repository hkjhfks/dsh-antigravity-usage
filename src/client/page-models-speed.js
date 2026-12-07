function createModelsSpeedPage({ React, h, rpc, useIsMobile }) {
  const { t, fmtTokens, fmtExact, fmtMoney, CURRENCY_META } = rpc

  /** D1 (Per-model Tokens & Cache Savings) + D2 (Subscription Plan ROI) + F1 (Local Speed Comparison) */
  function ModelsSpeedTab({ client, filters, settings, onSettingsSaved }) {
    const [data, setData] = React.useState(null)
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState('')
    const [speedSort, setSpeedSort] = React.useState('streamTps') // 'streamTps' | 'ttftP50' | 'sampleCount'
    const [copied, setCopied] = React.useState(false)
    const [savingPlan, setSavingPlan] = React.useState(false)
    const isMobile = typeof useIsMobile === 'function' ? useIsMobile(767) : false

    const load = React.useCallback(() => {
      setLoading(true)
      setError('')
      client
        .modelsAndSpeed({
          range: filters.range,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          source: filters.source,
          accountId: filters.accountId,
        })
        .then((res) => setData(res))
        .catch((err) => setError(err instanceof Error ? err.message : String(err)))
        .finally(() => setLoading(false))
    }, [client, filters.range, filters.startDate, filters.endDate, filters.source, filters.accountId])

    React.useEffect(() => {
      load()
    }, [load])

    const updatePlanSetting = (patch) => {
      setSavingPlan(true)
      client
        .saveSettings(patch)
        .then((res) => {
          if (res && res.settings && onSettingsSaved) onSettingsSaved(res.settings)
          load()
        })
        .catch(() => { /* ignore */ })
        .finally(() => setSavingPlan(false))
    }

    const roi = data && data.roi
    const sym = (roi && roi.currencySymbol) || '$'
    const rate = (roi && roi.exchangeRate) || 1

    const sortedSpeed = React.useMemo(() => {
      const rows = (data && data.speedRows) ? [...data.speedRows] : []
      if (speedSort === 'ttftP50') {
        rows.sort((a, b) => (a.ttftP50 || 9999) - (b.ttftP50 || 9999))
      } else if (speedSort === 'sampleCount') {
        rows.sort((a, b) => b.sampleCount - a.sampleCount)
      } else {
        rows.sort((a, b) => b.streamTps - a.streamTps)
      }
      return rows
    }, [data, speedSort])

    const maxTps = Math.max(...sortedSpeed.map((r) => Math.max(r.streamTps, r.wallTps)), 1)

    const copyMarkdown = () => {
      const lines = [
        '| Model | Effort | Stream tok/s | Wall tok/s | TTFT P50 | TTFT Mean | TTFT P90 | Samples |',
        '|---|---|---:|---:|---:|---:|---:|---:|',
        ...sortedSpeed.map(
          (r) =>
            `| ${r.modelLabel} | ${r.effort} | ${r.streamTps} | ${r.wallTps} | ${r.ttftP50}s | ${r.ttftMean}s | ${r.ttftP90}s | ${r.sampleCount} |`,
        ),
      ]
      const text = lines.join('\n')
      const markCopied = () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      }
      const fallbackCopy = () => {
        if (typeof document === 'undefined' || !document.body) return
        try {
          const ta = document.createElement('textarea')
          ta.value = text
          ta.setAttribute('readonly', '')
          ta.style.position = 'fixed'
          ta.style.opacity = '0'
          document.body.appendChild(ta)
          ta.select()
          const ok = document.execCommand && document.execCommand('copy')
          document.body.removeChild(ta)
          if (ok) markCopied()
        } catch {
          // ignore
        }
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied).catch(fallbackCopy)
      } else {
        fallbackCopy()
      }
    }

    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
      error ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ef4444)', fontSize: 12.5 } }, error) : null,

      // D2 Subscription ROI Card
      h('div', { className: 'dsh-agu-card' },
        h('div', { className: 'dsh-agu-card-title' },
          h('span', null, t('Subscription Plan & ROI Reconciliation', '订阅套餐成本与回本倍率 (ROI)')),
          h('div', { className: 'dsh-agu-card-controls' },
            h('select', {
              className: 'dsh-agu-select',
              disabled: savingPlan,
              value: (settings && settings.planId) || 'pro',
              onChange: (e) => updatePlanSetting({ planId: e.target.value }),
            },
              h('option', { value: 'free' }, 'Free ($0/mo)'),
              h('option', { value: 'pro' }, 'Google AI Pro ($19.99/mo)'),
              h('option', { value: 'ultra' }, 'Google AI Ultra ($249.99/mo)'),
              h('option', { value: 'custom' }, t('Custom Plan', '自定义月费')),
            ),
            settings && settings.planId === 'custom'
              ? h('input', {
                  type: 'number',
                  inputMode: 'decimal',
                  min: 0,
                  step: 1,
                  placeholder: 'USD/mo',
                  'aria-label': t('Custom monthly price (USD)', '自定义月费（美元）'),
                  className: 'dsh-agu-input dsh-agu-input-num',
                  defaultValue: settings.customMonthlyPriceUsd || 20,
                  onBlur: (e) => {
                    const num = Number(e.target.value)
                    if (Number.isFinite(num) && num >= 0) updatePlanSetting({ customMonthlyPriceUsd: num })
                  },
                  title: 'USD / month',
                })
              : null,
            h('select', {
              className: 'dsh-agu-select',
              disabled: savingPlan,
              value: (settings && settings.currency) || 'USD',
              onChange: (e) => updatePlanSetting({ currency: e.target.value }),
            },
              Object.keys(CURRENCY_META).map((code) => h('option', { key: code, value: code }, `${code} (${CURRENCY_META[code].symbol})`)),
            ),
          ),
        ),
        roi
          ? h('div', { className: 'dsh-agu-kpi-grid' },
              h('div', { className: 'dsh-agu-subcard' },
                h('div', { className: 'dsh-agu-kpi-label' }, t("This Month's API Value", '本月 API 等效价值')),
                h('div', { className: 'dsh-agu-kpi-val dsh-agu-kpi-val-md' }, `${sym}${roi.monthApiValueLocal.toFixed(2)}`),
                h('div', { className: 'dsh-agu-kpi-sub' }, `${t('Selected range', '当前筛选期')}: ${sym}${roi.periodApiValueLocal.toFixed(2)}`),
              ),
              h('div', { className: 'dsh-agu-subcard' },
                h('div', { className: 'dsh-agu-kpi-label' }, t('Monthly Subscription', '订阅月费')),
                h('div', { className: 'dsh-agu-kpi-val dsh-agu-kpi-val-md' }, `${sym}${roi.monthlySubscriptionLocal.toFixed(2)}`),
                h('div', { className: 'dsh-agu-kpi-sub' }, `${roi.planName} ($${roi.monthlySubscriptionUsd.toFixed(2)})`),
              ),
              h('div', { className: 'dsh-agu-subcard' },
                h('div', { className: 'dsh-agu-kpi-label' }, t('ROI Multiplier', '本月回本倍率')),
                h('div', {
                  className: `dsh-agu-kpi-val dsh-agu-kpi-val-md${roi.roiMultiplier !== null && roi.roiMultiplier >= 1 ? ' dsh-agu-text-ok' : ''}`,
                }, roi.roiMultiplier !== null ? `${roi.roiMultiplier}x` : '∞'),
                h('div', { className: 'dsh-agu-kpi-sub' },
                  `${roi.monthNetSavingsLocal >= 0 ? t('Net saved', '净省') : t('Gap', '差额')}: ${sym}${Math.abs(roi.monthNetSavingsLocal).toFixed(2)}`,
                ),
              ),
              h('div', { className: 'dsh-agu-subcard' },
                h('div', { className: 'dsh-agu-kpi-label' }, t('Cache Savings (Range)', '筛选期缓存省钱额')),
                h('div', { className: 'dsh-agu-kpi-val dsh-agu-kpi-val-md dsh-agu-text-accent' }, `${sym}${roi.periodCacheSavingsLocal.toFixed(2)}`),
                h('div', { className: 'dsh-agu-kpi-sub' }, t('Built-in public API ref rates', '按内置公开 API 参考价估算')),
              ),
            )
          : h('div', { className: 'dsh-agu-empty' }, loading ? t('Calculating ROI…', '计算中…') : '—'),
      ),

      // D1 Per-Model Token & Cost Table (mobile cards on <= 720px)
      h('div', { className: 'dsh-agu-card' },
        h('div', { className: 'dsh-agu-card-title' },
          h('span', null, t('Per-Model Token Breakdown & Cache Savings', '按模型 Token 构成与缓存省钱收益')),
          h('span', { className: 'dsh-agu-pop-sub' }, `${((data && data.models) || []).length} ${t('models', '个模型')}`),
        ),
        data && data.models && data.models.length > 0
          ? isMobile
            ? h('div', { className: 'dsh-agu-mcard-list', 'data-agy-mobile-cards': 'models' },
                data.models.map((m) =>
                  h('div', { key: m.model, className: 'dsh-agu-mcard' },
                    h('div', { className: 'dsh-agu-mcard-head' },
                      h('div', { className: 'dsh-agu-mcard-title' }, m.modelLabel),
                      h('div', { className: 'dsh-agu-mcard-badges' },
                        m.degradedCalls > 0
                          ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-danger' }, `${t('Deg', '降级')} ${m.degradedCalls}`)
                          : null,
                        h('span', { className: 'dsh-agu-badge' }, `${m.calls} ${t('calls', '次')}`),
                      ),
                    ),
                    h('div', { className: 'dsh-agu-mcard-stats dsh-agu-mcard-stats-3' },
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('New Input', '新增输入')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, fmtTokens(m.inputTokens)),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Cache Read', '缓存读')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, fmtTokens(m.cachedReadTokens)),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Out / Thought', '输出 / 思考')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, `${fmtTokens(m.outputTokens)}${m.thoughtTokens > 0 ? ` / ${fmtTokens(m.thoughtTokens)}` : ''}`),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Hit %', '命中率')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, `${m.cacheHitPct}%`),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Est. Cost', '参考费')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, fmtMoney(m.estCostUsd, sym, rate)),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Saved', '缓存省钱')),
                        h('span', { className: 'dsh-agu-mcard-stat-v dsh-agu-text-ok' }, fmtMoney(m.cacheSavingsUsd, sym, rate)),
                      ),
                    ),
                  ),
                ),
              )
            : h('div', { className: 'dsh-agu-table-wrap' },
                h('table', { className: 'dsh-agu-table' },
                  h('thead', null,
                    h('tr', null,
                      h('th', null, t('Model', '模型')),
                      h('th', { className: 'dsh-agu-num' }, t('Calls', '调用')),
                      h('th', { className: 'dsh-agu-num' }, t('New Input', '新增输入')),
                      h('th', { className: 'dsh-agu-num' }, t('Cache Read', '缓存读')),
                      h('th', { className: 'dsh-agu-num' }, t('Output', '输出')),
                      h('th', { className: 'dsh-agu-num' }, t('Thought', '思考')),
                      h('th', { className: 'dsh-agu-num' }, t('Hit %', '命中率')),
                      h('th', { className: 'dsh-agu-num' }, t('Est. Cost', '参考费')),
                      h('th', { className: 'dsh-agu-num' }, t('Saved', '缓存省钱')),
                    ),
                  ),
                  h('tbody', null,
                    data.models.map((m) =>
                      h('tr', { key: m.model },
                        h('td', { style: { fontWeight: 500, whiteSpace: 'nowrap' } },
                          m.modelLabel,
                          m.degradedCalls > 0
                            ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-danger', style: { marginLeft: 6 } }, `${t('Deg', '降级')} ${m.degradedCalls}`)
                            : null,
                        ),
                        h('td', { className: 'dsh-agu-num' }, m.calls),
                        h('td', { className: 'dsh-agu-num', title: fmtExact(m.inputTokens) }, fmtTokens(m.inputTokens)),
                        h('td', { className: 'dsh-agu-num', title: fmtExact(m.cachedReadTokens) }, fmtTokens(m.cachedReadTokens)),
                        h('td', { className: 'dsh-agu-num', title: fmtExact(m.outputTokens) }, fmtTokens(m.outputTokens)),
                        h('td', { className: 'dsh-agu-num', title: fmtExact(m.thoughtTokens) }, fmtTokens(m.thoughtTokens)),
                        h('td', { className: 'dsh-agu-num' }, `${m.cacheHitPct}%`),
                        h('td', { className: 'dsh-agu-num' }, fmtMoney(m.estCostUsd, sym, rate)),
                        h('td', { className: 'dsh-agu-num dsh-agu-text-ok' }, fmtMoney(m.cacheSavingsUsd, sym, rate)),
                      ),
                    ),
                  ),
                ),
              )
          : h('div', { className: 'dsh-agu-empty' }, t('No model calls in selected range', '当前范围内暂无模型调用数据')),
      ),

      // F1 Local Measured Speed Overview (mobile cards on <= 720px)
      h('div', { className: 'dsh-agu-card' },
        h('div', { className: 'dsh-agu-card-title' },
          h('span', null, `${t('Local Measured Speed Comparison', '本机实测速度速览')} (${(data && data.totalSamples) || 0} ${t('samples', '有效样本')})`),
          h('div', { className: 'dsh-agu-card-controls' },
            h('div', { className: 'dsh-agu-chip-group' },
              [
                ['streamTps', t('Fastest Stream', '出字最快')],
                ['ttftP50', t('Lowest TTFT', '首字最快')],
                ['sampleCount', t('Most Calls', '调用最多')],
              ].map(([k, lbl]) =>
                h('button', {
                  key: k,
                  type: 'button',
                  className: `dsh-agu-chip${speedSort === k ? ' dsh-agu-chip-active' : ''}`,
                  onClick: () => setSpeedSort(k),
                }, lbl),
              ),
            ),
            h('button', {
              type: 'button',
              className: 'dsh-agu-btn dsh-agu-btn-sm',
              disabled: sortedSpeed.length === 0,
              onClick: copyMarkdown,
            }, copied ? t('Copied ✓', '已复制 ✓') : t('Copy Markdown', '复制 Markdown')),
          ),
        ),
        sortedSpeed.length > 0
          ? isMobile
            ? h('div', { className: 'dsh-agu-mcard-list', 'data-agy-mobile-cards': 'speed' },
                sortedSpeed.map((r) => {
                  const pct = Math.min(100, Math.round((r.streamTps / maxTps) * 100))
                  return h('div', { key: r.key, className: 'dsh-agu-mcard' },
                    h('div', { className: 'dsh-agu-mcard-head' },
                      h('div', { className: 'dsh-agu-mcard-title' }, r.modelLabel),
                      h('div', { className: 'dsh-agu-mcard-badges' },
                        r.effort && r.effort !== 'default'
                          ? h('span', { className: 'dsh-agu-badge', style: { textTransform: 'uppercase' } }, r.effort)
                          : null,
                        h('span', { className: 'dsh-agu-badge' }, `${r.sampleCount} ${t('samples', '样本')}`),
                      ),
                    ),
                    h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                      h('div', { className: 'dsh-agu-mini-bar-bg', style: { flex: 1, height: 6 } },
                        h('div', { className: 'dsh-agu-mini-bar-fill', style: { width: `${Math.max(4, pct)}%`, background: '#3b82f6' } }),
                      ),
                      h('span', { style: { fontWeight: 700, fontSize: 12.5, fontVariantNumeric: 'tabular-nums', flexShrink: 0 } }, `${r.streamTps} t/s`),
                    ),
                    h('div', { className: 'dsh-agu-mcard-stats dsh-agu-mcard-stats-3' },
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Wall tok/s', '端到端')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, `${r.wallTps} t/s`),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, 'TTFT P50'),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, `${r.ttftP50}s`),
                      ),
                      h('div', { className: 'dsh-agu-mcard-stat' },
                        h('span', { className: 'dsh-agu-mcard-stat-k' }, t('Mean / P90', '均值 / P90')),
                        h('span', { className: 'dsh-agu-mcard-stat-v' }, `${r.ttftMean}s / ${r.ttftP90}s`),
                      ),
                    ),
                  )
                }),
              )
            : h('div', { className: 'dsh-agu-table-wrap' },
                h('table', { className: 'dsh-agu-table' },
                  h('thead', null,
                    h('tr', null,
                      h('th', null, t('Model & Effort', '模型与思考档位')),
                      h('th', { style: { minWidth: 160 } }, t('Stream Speed', '纯流式速度')),
                      h('th', { className: 'dsh-agu-num' }, t('Wall tok/s', '端到端')),
                      h('th', { className: 'dsh-agu-num' }, 'TTFT P50'),
                      h('th', { className: 'dsh-agu-num' }, t('TTFT Mean', '均值')),
                      h('th', { className: 'dsh-agu-num' }, 'TTFT P90'),
                      h('th', { className: 'dsh-agu-num' }, t('Samples', '样本数')),
                    ),
                  ),
                  h('tbody', null,
                    sortedSpeed.map((r) => {
                      const pct = Math.min(100, Math.round((r.streamTps / maxTps) * 100))
                      return h('tr', { key: r.key },
                        h('td', { style: { whiteSpace: 'nowrap', fontWeight: 500 } },
                          r.modelLabel,
                          r.effort && r.effort !== 'default'
                            ? h('span', { className: 'dsh-agu-badge', style: { marginLeft: 6, textTransform: 'uppercase' } }, r.effort)
                            : null,
                        ),
                        h('td', null,
                          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
                            h('div', { className: 'dsh-agu-mini-bar-bg', style: { flex: 1, height: 6 } },
                              h('div', { className: 'dsh-agu-mini-bar-fill', style: { width: `${Math.max(4, pct)}%`, background: '#3b82f6' } }),
                            ),
                            h('span', { style: { minWidth: 68, textAlign: 'right', fontWeight: 600 } }, `${r.streamTps} t/s`),
                          ),
                        ),
                        h('td', { className: 'dsh-agu-num' }, `${r.wallTps} t/s`),
                        h('td', { className: 'dsh-agu-num' }, `${r.ttftP50}s`),
                        h('td', { className: 'dsh-agu-num' }, `${r.ttftMean}s`),
                        h('td', { className: 'dsh-agu-num' }, `${r.ttftP90}s`),
                        h('td', { className: 'dsh-agu-num' }, r.sampleCount),
                      )
                    }),
                  ),
                ),
              )
          : h('div', { className: 'dsh-agu-empty' }, t('No timed speed samples recorded yet', '暂无包含流式计时数据的调用样本')),
      ),
    )
  }

  return { ModelsSpeedTab }
}
