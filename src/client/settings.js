function createSettingsSection({ React, h, rpc }) {
  const { t, fmtTime, CURRENCY_META } = rpc

  function fmtBytes(n) {
    const v = Number(n) || 0
    if (v < 1024) return `${v} B`
    if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`
    return `${(v / (1024 * 1024)).toFixed(2)} MB`
  }

  /** H2: Standalone DSH settings.section for Usage Stats */
  function UsageSettingsSection(props) {
    const [settings, setSettings] = React.useState(null)
    const [stats, setStats] = React.useState(null)
    const [loading, setLoading] = React.useState(true)
    const [busy, setBusy] = React.useState(false)
    const [msg, setMsg] = React.useState('')
    const [err, setErr] = React.useState('')

    const load = React.useCallback(() => {
      setLoading(true)
      setErr('')
      props.client
        .getSettings()
        .then((res) => {
          if (res) {
            setSettings(res.settings)
            setStats(res.indexStats)
          }
        })
        .catch((e) => setErr(e instanceof Error ? e.message : String(e)))
        .finally(() => setLoading(false))
    }, [props.client])

    React.useEffect(() => {
      load()
    }, [load])

    const save = (patch) => {
      setBusy(true)
      setErr('')
      setMsg('')
      props.client
        .saveSettings(patch)
        .then((res) => {
          if (res) {
            setSettings(res.settings)
            setStats(res.indexStats)
          }
          setMsg(t('Saved', '已保存'))
        })
        .catch((e) => setErr(e instanceof Error ? e.message : String(e)))
        .finally(() => setBusy(false))
    }

    const rebuild = () => {
      setBusy(true)
      setErr('')
      setMsg('')
      props.client
        .rebuildIndex()
        .then((res) => {
          setMsg(t(`Rebuilt index (${res.indexedDbs} DBs, ${res.indexedDshSessions} DSH sessions in ${res.durationMs}ms)`, `已重建缓存（${res.indexedDbs} 个 agy 库、${res.indexedDshSessions} 个 DSH 会话，耗时 ${res.durationMs}ms）`))
          load()
        })
        .catch((e) => setErr(e instanceof Error ? e.message : String(e)))
        .finally(() => setBusy(false))
    }

    if (loading && !settings) {
      return h('div', { className: 'dsh-agu-empty' }, t('Loading settings…', '正在加载配置…'))
    }

    return h('div', { className: 'dsh-agu-settings' },
      h('div', { className: 'dsh-agu-settings-head' },
        h('div', { className: 'dsh-agu-form-copy' },
          h('div', { style: { fontWeight: 600, fontSize: 15 } }, t('Antigravity Usage & Analytics', 'Antigravity 用量统计')),
          h('div', { className: 'dsh-agu-pop-sub' }, t('Standalone disk-backed analytics for DSH Antigravity ACP & other DSH models', '独立磁盘归档账本，精准统计 DSH Antigravity (ACP) 与其他模型用量')),
        ),
        props.openUsageCenter
          ? h('button', {
              type: 'button',
              className: 'dsh-agu-btn dsh-agu-btn-primary dsh-agu-btn-sm',
              style: { flexShrink: 0 },
              onClick: () => {
                if (typeof props.close === 'function') props.close()
                props.openUsageCenter()
              },
            }, t('Open Usage Center', '打开用量统计中心'))
          : null,
      ),

      settings
        ? h('div', { className: 'dsh-agu-card' },
            h('label', { className: 'dsh-agu-form-row dsh-agu-form-row-toggle', style: { cursor: 'pointer' } },
              h('div', { className: 'dsh-agu-form-copy' },
                h('div', { style: { fontWeight: 500 } }, t('Merge standalone local agy CLI history', '合并本机独立 agy CLI 历史')),
                h('div', { className: 'dsh-agu-pop-sub' }, t('Include conversations under ~/.gemini/antigravity-cli (deduplicated by session UUID)', '额外读取 ~/.gemini/antigravity-cli 下的对话记录（按 UUID 自动去重）')),
              ),
              h('input', {
                type: 'checkbox',
                style: { flexShrink: 0 },
                checked: Boolean(settings.mergeLocalAgyCli),
                disabled: busy,
                onChange: (e) => save({ mergeLocalAgyCli: e.target.checked }),
              }),
            ),
            settings.mergeLocalAgyCli
              ? h('div', { className: 'dsh-agu-form-row' },
                  h('div', { className: 'dsh-agu-form-copy', style: { fontWeight: 500 } }, t('Local agy CLI directory', '独立 agy CLI 目录')),
                  h('input', {
                    type: 'text',
                    className: 'dsh-agu-input dsh-agu-input-path',
                    defaultValue: settings.localAgyCliDir || '',
                    disabled: busy,
                    onBlur: (e) => {
                      const val = e.target.value.trim()
                      if (val && val !== settings.localAgyCliDir) save({ localAgyCliDir: val })
                    },
                  }),
                )
              : null,
            h('div', { className: 'dsh-agu-form-row' },
              h('div', { className: 'dsh-agu-form-copy' },
                h('div', { style: { fontWeight: 500 } }, t('Subscription Plan (ROI)', '订阅套餐（用于 ROI 对账）')),
                h('div', { className: 'dsh-agu-pop-sub' }, t('Used to compute monthly API value multiplier', '用于计算本月等效 API 价值与回本倍率')),
              ),
              h('div', { className: 'dsh-agu-form-controls' },
                h('select', {
                  className: 'dsh-agu-select',
                  disabled: busy,
                  value: settings.planId,
                  onChange: (e) => save({ planId: e.target.value }),
                },
                  h('option', { value: 'free' }, 'Free ($0/mo)'),
                  h('option', { value: 'pro' }, 'Google AI Pro ($19.99/mo)'),
                  h('option', { value: 'ultra' }, 'Google AI Ultra ($249.99/mo)'),
                  h('option', { value: 'custom' }, t('Custom', '自定义')),
                ),
                settings.planId === 'custom'
                  ? h('input', {
                      type: 'number',
                      inputMode: 'decimal',
                      min: 0,
                      placeholder: 'USD/mo',
                      'aria-label': t('Custom monthly price (USD)', '自定义月费（美元）'),
                      className: 'dsh-agu-input dsh-agu-input-num',
                      defaultValue: settings.customMonthlyPriceUsd,
                      disabled: busy,
                      onBlur: (e) => {
                        const n = Number(e.target.value)
                        if (Number.isFinite(n) && n >= 0) save({ customMonthlyPriceUsd: n })
                      },
                    })
                  : null,
              ),
            ),
            h('div', { className: 'dsh-agu-form-row' },
              h('div', { className: 'dsh-agu-form-copy' },
                h('div', { style: { fontWeight: 500 } }, t('Display Currency', '展示币种')),
                h('div', { className: 'dsh-agu-pop-sub' }, t('Converts USD reference API rates for display', '将内置美元公开参考费率换算展示')),
              ),
              h('select', {
                className: 'dsh-agu-select',
                disabled: busy,
                value: settings.currency,
                onChange: (e) => save({ currency: e.target.value }),
              },
                Object.keys(CURRENCY_META).map((c) => h('option', { key: c, value: c }, `${c} (${CURRENCY_META[c].symbol})`)),
              ),
            ),
          )
        : null,

      // Index ledger stats + Rebuild button
      stats
        ? h('div', { className: 'dsh-agu-card' },
            h('div', { className: 'dsh-agu-card-title' },
              h('span', null, t('Local Archive Ledger', '本地增量归档账本')),
              h('button', {
                type: 'button',
                className: 'dsh-agu-btn dsh-agu-btn-sm',
                disabled: busy,
                onClick: rebuild,
              }, busy ? '…' : t('Rebuild Cache', '强制重建缓存')),
            ),
            h('dl', { className: 'dsh-agu-dl' },
              h('dt', null, t('Indexed agy SQLite DBs', '已索引 agy 会话库')),
              h('dd', null, String(stats.indexedAgyDbs)),
              h('dt', null, t('Indexed DSH Sessions', '已索引 DSH 会话')),
              h('dd', null, String(stats.indexedDshSessions)),
              h('dt', null, t('Archive Disk Size', '归档文件大小')),
              h('dd', null, fmtBytes(stats.archiveBytes)),
              h('dt', null, t('Last Scan Time', '最近扫描时间')),
              h('dd', null, fmtTime(stats.lastIndexedAt)),
              h('dt', null, t('Storage Path', '数据目录')),
              h('dd', { style: { fontSize: 11, wordBreak: 'break-all' } }, stats.dataDir),
            ),
          )
        : null,

      msg ? h('div', { className: 'dsh-agu-text-ok', style: { fontSize: 12 } }, msg) : null,
      err ? h('div', { style: { color: 'var(--dsw-alias-state-error-primary, #ef4444)', fontSize: 12 } }, err) : null,
    )
  }

  return { UsageSettingsSection }
}
