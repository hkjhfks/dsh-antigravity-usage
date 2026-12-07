function createQuotaPage({ React, h, rpc }) {
  const { t, fmtTokens, fmtMoney, fmtDuration, fmtCountdown, fmtTime } = rpc
  const fmtUsd = (n) => fmtMoney(n, '$', 1)

  function stepBarColor(bucket) {
    if (bucket.paused) return '#64748b'
    const frac = bucket.remainingFraction
    if (frac <= 0.1 || (bucket.pace && bucket.pace.tier === 4)) return '#ef4444'
    if (frac <= 0.25 || (bucket.pace && bucket.pace.tier === 3)) return '#f59e0b'
    if (frac <= 0.6) return '#3b82f6'
    return '#10b981'
  }

  function paceBadge(pace) {
    if (!pace || !pace.available) return null
    if (pace.tierKey === 'critical') return { text: t('Critical Pace', '消耗过快'), cls: 'dsh-agu-badge dsh-agu-badge-danger' }
    if (pace.tierKey === 'fast') return { text: t('Fast Pace', '偏快'), cls: 'dsh-agu-badge dsh-agu-badge-warn' }
    if (pace.tierKey === 'balanced') return { text: t('Balanced', '均衡'), cls: 'dsh-agu-badge dsh-agu-badge-acp' }
    return { text: t('Ample', '充裕'), cls: 'dsh-agu-badge dsh-agu-badge-ok' }
  }

  function windowTitle(bucket) {
    if (bucket.window === 'weekly') return t('Weekly Window', '每周额度')
    if (bucket.window === '5h') return t('5h Rolling Window', '5 小时额度')
    return bucket.name
  }

  /** C1: Multi-account × all model pools quota dashboard with 5h/weekly token capacity estimation & pace */
  function QuotaTab({ client }) {
    const [report, setReport] = React.useState(null)
    const [loading, setLoading] = React.useState(true)
    const [refreshing, setRefreshing] = React.useState(false)
    const [error, setError] = React.useState('')

    const load = React.useCallback((force = false) => {
      if (force) setRefreshing(true)
      else setLoading(true)
      setError('')
      client
        .quota(force)
        .then((res) => setReport(res))
        .catch((err) => setError(err instanceof Error ? err.message : String(err)))
        .finally(() => {
          setLoading(false)
          setRefreshing(false)
        })
    }, [client])

    React.useEffect(() => {
      load(false)
    }, [load])

    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 } },
        h('div', { className: 'dsh-agu-pop-sub' },
          report && report.updatedAt
            ? `${t('Last synced', '最近同步')}: ${fmtTime(report.updatedAt)} · ${t('Reuses ACP cache (no extra agy spawns) · Est. API quota in USD', '复用 ACP 单飞缓存，不额外拉起 agy 进程 · API 预估额度按美元计算')}`
            : t('Querying Antigravity quota pools…', '正在读取 Antigravity 额度池…'),
        ),
        h('button', {
          type: 'button',
          className: 'dsh-agu-btn dsh-agu-btn-primary dsh-agu-btn-sm',
          disabled: loading || refreshing,
          onClick: () => load(true),
        }, refreshing ? t('Refreshing…', '刷新中…') : t('Refresh Quota', '刷新额度')),
      ),

      error ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ef4444)', fontSize: 12.5 } }, error) : null,

      report && report.acpAvailable === false
        ? h('div', { className: 'dsh-agu-card dsh-agu-empty' },
            t('dsh-llm-antigravity-acp is not active in this DSH host. Install/enable it to view live quota pools.', '当前 DSH 宿主未检测到运行中的 dsh-llm-antigravity-acp 插件，启用后即可查看多账号实时额度看板。'),
          )
        : null,

      report && report.acpAvailable && (!report.accounts || report.accounts.length === 0)
        ? h('div', { className: 'dsh-agu-card dsh-agu-empty' },
            t('No configured Antigravity accounts found.', '未找到已配置的 Antigravity 账号。'),
          )
        : null,

      report && Array.isArray(report.accounts)
        ? report.accounts.map((acc) =>
            h('div', { key: acc.id, className: 'dsh-agu-card', style: { display: 'flex', flexDirection: 'column', gap: 12 } },
              // Account header
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 } },
                h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 } },
                  h('span', { style: { fontWeight: 600, fontSize: 15 } }, acc.label),
                  acc.email ? h('span', { className: 'dsh-agu-pop-sub' }, acc.email) : null,
                  acc.subscriptionName || acc.subscriptionTier
                    ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-acp' }, acc.subscriptionName || acc.subscriptionTier)
                    : null,
                  acc.enabled === false ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-warn' }, t('Disabled', '已停用')) : null,
                ),
                acc.state ? h('span', { className: 'dsh-agu-badge' }, acc.state) : null,
              ),

              acc.error
                ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ef4444)', fontSize: 12 } }, acc.error)
                : null,

              acc.groups && acc.groups.length > 0
                ? h('div', { className: 'dsh-agu-quota-pool-grid' },
                    acc.groups.map((grp) =>
                      h('div', {
                        key: `${acc.id}-${grp.kind}-${grp.name}`,
                        style: {
                          padding: '12px 14px',
                          borderRadius: 9,
                          border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.18))',
                          background: 'var(--dsw-alias-bg-layer-1, rgba(0,0,0,0.04))',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 12,
                        },
                      },
                        h('div', { style: { fontWeight: 600, fontSize: 13.5 } }, grp.name),
                        grp.buckets.map((b) => {
                          const pctNum = Math.round(b.remainingFraction * 100)
                          const filledSteps = b.paused ? 0 : Math.round(b.remainingFraction * 10)
                          const barColor = stepBarColor(b)
                          const pb = paceBadge(b.pace)
                          const est = b.tokenEstimate
                          const countdown = b.resetTime ? fmtCountdown(b.resetTime) : ''

                          return h('div', { key: b.id, style: { display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 } },
                            h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px 6px' } },
                              h('span', { style: { fontWeight: 500, fontSize: 12.5 } }, windowTitle(b)),
                              h('div', { style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 5 } },
                                b.paused
                                  ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-warn' }, t('Paused (Weekly Exhausted)', '周额度耗尽已暂停'))
                                  : h('span', {
                                      className: b.lowAlert ? 'dsh-agu-text-danger' : undefined,
                                      style: {
                                        fontWeight: 700,
                                        fontSize: 13.5,
                                        fontVariantNumeric: 'tabular-nums',
                                      },
                                    }, `${pctNum}%`),
                                b.lowAlert ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-danger' }, t('Low ≤10%', '低额度告警')) : null,
                                pb ? h('span', { className: pb.cls }, pb.text) : null,
                              ),
                            ),

                            // 10-step dynamic semantic bar
                            h('div', { className: 'dsh-agu-quota-steps', 'aria-hidden': true },
                              Array.from({ length: 10 }, (_, idx) =>
                                h('div', {
                                  key: idx,
                                  className: 'dsh-agu-quota-step',
                                  style: idx < filledSteps ? { background: barColor } : undefined,
                                }),
                              ),
                            ),

                            // Reset countdown + Pace runout
                            h('div', { style: { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 11.5, color: 'var(--dsw-alias-label-secondary, #9ca3af)' } },
                              h('span', null,
                                countdown
                                  ? `${t('Resets in', '重置倒计时')}: ${countdown}`
                                  : b.paused
                                    ? t('Waiting for weekly reset', '等待每周额度重置')
                                    : t('No reset scheduled', '未开始计时'),
                              ),
                              b.pace && b.pace.available && b.pace.estRunoutMs
                                ? h('span', { className: 'dsh-agu-text-warn' }, `${t('Est. runout', '按当前速率预计耗尽')}: ${fmtDuration(b.pace.estRunoutMs)}`)
                                : null,
                            ),

                            // 5h & Weekly Token Capacity + API USD Quota Estimate
                            est
                              ? h('div', {
                                  style: {
                                    marginTop: 2,
                                    padding: '6px 8px',
                                    borderRadius: 6,
                                    background: 'var(--dsw-alias-bg-layer-2, rgba(128,128,128,0.08))',
                                    fontSize: 11.5,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 4,
                                    fontVariantNumeric: 'tabular-nums',
                                  },
                                },
                                  est.reason === 'paused'
                                    ? h('div', { style: { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 } },
                                        h('span', { className: 'dsh-agu-pop-sub' }, t('Bucket paused', '窗口已暂停')),
                                        est.estTotalTokens != null || est.estTotalCostUsd != null
                                          ? h('span', { className: 'dsh-agu-pop-sub' },
                                              `${t('Ref cycle', '参考总额')}: ${est.estTotalTokens != null ? `~${fmtTokens(est.estTotalTokens)} tok` : ''}${est.estTotalTokens != null && est.estTotalCostUsd != null ? ' · ' : ''}${est.estTotalCostUsd != null ? `~${fmtUsd(est.estTotalCostUsd)}` : ''}`,
                                            )
                                          : null,
                                      )
                                    : est.estRemainingTokens != null && est.estTotalTokens != null
                                      ? h(React.Fragment, null,
                                          h('div', { style: { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 } },
                                            h('span', null,
                                              `${t('Est. Remaining', '估算可用')}: `,
                                              h('strong', null, `~${fmtTokens(est.estRemainingTokens)}`),
                                              ` / ~${fmtTokens(est.estTotalTokens)} tok`,
                                            ),
                                            h('span', { className: 'dsh-agu-pop-sub' },
                                              `${t('Cycle used', '本周期本机')}: ${fmtTokens(est.cycleTokensUsed)}`,
                                            ),
                                          ),
                                          h('div', {
                                            style: {
                                              display: 'flex',
                                              justifyContent: 'space-between',
                                              flexWrap: 'wrap',
                                              gap: 6,
                                              paddingTop: 4,
                                              borderTop: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.14))',
                                            },
                                            title: t('Estimated equivalent API quota in USD based on built-in model API pricing and local calibrated usage', '按内置各模型当前 API 单价（美元）结合本机实测消耗校准估算'),
                                          },
                                            est.estRemainingCostUsd != null && est.estTotalCostUsd != null
                                              ? h('span', null,
                                                  `${t('Est. API Quota', 'API 预估额度')}: `,
                                                  h('strong', { className: b.lowAlert ? 'dsh-agu-text-danger' : undefined }, `~${fmtUsd(est.estRemainingCostUsd)}`),
                                                  ` / ~${fmtUsd(est.estTotalCostUsd)}`,
                                                )
                                              : h('span', { className: 'dsh-agu-pop-sub' }, `${t('Est. API Quota', 'API 预估额度')}: —`),
                                            h('span', { className: 'dsh-agu-pop-sub' },
                                              `${t('Cycle API', '本周期计费')}: ${fmtUsd(est.cycleCostUsd || 0)}`,
                                            ),
                                          ),
                                        )
                                      : h('div', { style: { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 } },
                                          h('span', { className: 'dsh-agu-pop-sub' },
                                            t('Calibrating (auto-estimates tokens & USD at ≥2% usage)', '样本积累中（消耗 ≥2% 自动估算 Token 与美元额度）'),
                                          ),
                                          est.cycleTokensUsed > 0 || (est.cycleCostUsd || 0) > 0
                                            ? h('span', { className: 'dsh-agu-pop-sub' },
                                                `${t('Local cycle', '本周期本机')}: ${fmtTokens(est.cycleTokensUsed)}${(est.cycleCostUsd || 0) > 0 ? ` · ${fmtUsd(est.cycleCostUsd)}` : ''}`,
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
                : h('div', { className: 'dsh-agu-pop-sub' }, t('No quota groups reported for this account.', '该账号暂无可显示的额度池数据。')),
            ),
          )
        : null,
    )
  }

  return { QuotaTab }
}
