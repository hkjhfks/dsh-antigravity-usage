function createDockComponents({ React, ReactDOM, h, rpc }) {
  const { PROVIDER, t, fmtTokens, fmtExact, fmtDuration, fmtMoney, groupColor, degradeLabel } = rpc

  const RING_RADIUS = 5.5
  const RING_CIRC = 2 * Math.PI * RING_RADIUS

  const NOOP_SUB = () => () => {}

  function useModelDirectoryStore(store) {
    const read = () => {
      if (!store) return undefined
      if (typeof store.getSnapshot === 'function') return store.getSnapshot()
      if (typeof store.getState === 'function') return store.getState()
      return undefined
    }
    if (typeof React.useSyncExternalStore === 'function') {
      const sub = store && typeof store.subscribe === 'function' ? store.subscribe : NOOP_SUB
      return React.useSyncExternalStore(sub, read, read)
    }
    const [state, setState] = React.useState(read)
    React.useEffect(() => {
      setState(read())
      if (!store || typeof store.subscribe !== 'function') return undefined
      return store.subscribe(() => setState(read()))
    }, [store])
    return state
  }

  const useIsoLayoutEffect =
    typeof window !== 'undefined' && typeof React.useLayoutEffect === 'function'
      ? React.useLayoutEffect
      : React.useEffect

  function calcPopoverStyle(anchorEl, popWidth = 310) {
    if (!anchorEl || typeof window === 'undefined') {
      return { bottom: 56, left: 16 }
    }
    const docEl = typeof document !== 'undefined' ? document.documentElement : null
    const layoutW = (docEl && docEl.clientWidth) || window.innerWidth || 360
    const layoutH = (docEl && docEl.clientHeight) || window.innerHeight || 640
    const vv = window.visualViewport
    const visLeft = vv ? vv.offsetLeft : 0
    const visTop = vv ? vv.offsetTop : 0
    const visW = vv && vv.width ? vv.width : layoutW
    const visH = vv && vv.height ? vv.height : layoutH
    const visRight = visLeft + visW
    const visBottom = visTop + visH

    const margin = 10
    const topSafe = 12
    const effectiveWidth = Math.min(popWidth, Math.max(200, Math.floor(visW - margin * 2)))
    const rect = anchorEl.getBoundingClientRect()
    const minLeft = visLeft + margin
    const maxLeft = Math.max(minLeft, visRight - effectiveWidth - margin)
    const left = Math.max(minLeft, Math.min(maxLeft, rect.left + rect.width / 2 - effectiveWidth / 2))

    const spaceAbove = rect.top - (visTop + topSafe) - 8
    const spaceBelow = visBottom - rect.bottom - margin - 8

    if (spaceAbove < 180 && spaceBelow > spaceAbove) {
      return {
        left: Math.round(left),
        top: Math.max(Math.round(visTop + topSafe), Math.round(rect.bottom + 8)),
        width: effectiveWidth,
        maxHeight: Math.max(80, Math.floor(spaceBelow)),
      }
    }
    const bottom = Math.max(layoutH - visBottom + margin, layoutH - rect.top + 8)
    return {
      left: Math.round(left),
      bottom: Math.round(bottom),
      width: effectiveWidth,
      maxHeight: Math.max(80, Math.floor(spaceAbove)),
    }
  }

  function samePos(a, b) {
    if (!a || !b) return false
    return a.left === b.left && a.top === b.top && a.bottom === b.bottom && a.width === b.width && a.maxHeight === b.maxHeight
  }

  function DockPopover({ open, anchorRef, onClose, title, subtitle, children }) {
    const popRef = React.useRef(null)
    const [pos, setPos] = React.useState(() => calcPopoverStyle(anchorRef.current))

    useIsoLayoutEffect(() => {
      if (!open) return undefined
      const syncPos = () => {
        const next = calcPopoverStyle(anchorRef.current)
        setPos((prev) => (samePos(prev, next) ? prev : next))
      }
      syncPos()
      const onPointerDown = (e) => {
        if (popRef.current && popRef.current.contains(e.target)) return
        if (anchorRef.current && anchorRef.current.contains(e.target)) return
        onClose()
      }
      const onKeyDown = (e) => {
        if (e.key === 'Escape') onClose()
      }
      const onScroll = (e) => {
        if (popRef.current && e && e.target && popRef.current.contains(e.target)) return
        syncPos()
      }
      document.addEventListener('pointerdown', onPointerDown, true)
      document.addEventListener('keydown', onKeyDown, true)
      window.addEventListener('resize', syncPos)
      window.addEventListener('scroll', onScroll, true)
      const vv = typeof window !== 'undefined' ? window.visualViewport : null
      if (vv && typeof vv.addEventListener === 'function') {
        vv.addEventListener('resize', syncPos)
        vv.addEventListener('scroll', syncPos)
      }
      return () => {
        document.removeEventListener('pointerdown', onPointerDown, true)
        document.removeEventListener('keydown', onKeyDown, true)
        window.removeEventListener('resize', syncPos)
        window.removeEventListener('scroll', onScroll, true)
        if (vv && typeof vv.removeEventListener === 'function') {
          vv.removeEventListener('resize', syncPos)
          vv.removeEventListener('scroll', syncPos)
        }
      }
    }, [open, anchorRef, onClose])

    if (!open) return null
    const body = h('div', {
      ref: popRef,
      className: 'dsh-agu-popover',
      style: pos,
      role: 'dialog',
      'aria-label': title,
    },
      h('div', { className: 'dsh-agu-pop-head' },
        h('span', null, title),
        subtitle ? h('span', { className: 'dsh-agu-pop-sub' }, subtitle) : null,
      ),
      children,
    )
    if (ReactDOM && typeof ReactDOM.createPortal === 'function' && typeof document !== 'undefined' && document.body) {
      return ReactDOM.createPortal(body, document.body)
    }
    return body
  }

  function GaugeIcon() {
    return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, 'aria-hidden': true },
      h('path', { d: 'M2.5 11.5A6 6 0 1 1 13.5 11.5', strokeLinecap: 'round' }),
      h('path', { d: 'M8 9.5L11 6', strokeLinecap: 'round' }),
      h('circle', { cx: 8, cy: 9.5, r: 1, fill: 'currentColor' }),
    )
  }

  function DatabaseIcon() {
    return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, 'aria-hidden': true },
      h('ellipse', { cx: 8, cy: 3.5, rx: 5, ry: 2 }),
      h('path', { d: 'M3 3.5v4.5c0 1.1 2.2 2 5 2s5-.9 5-2V3.5' }),
      h('path', { d: 'M3 8v4.5c0 1.1 2.2 2 5 2s5-.9 5-2V8' }),
    )
  }

  /**
   * Conditional bottom composer dock replacement (`A1` / `A2` / `A3`).
   * STRICT RULE: Renders `null` whenever `selection?.provider !== 'antigravity'`,
   * leaving DSH's native ActivityPill, UsagePill, and ContextMeter 100% untouched.
   */
  function AntigravityComposerDock(props) {
    const dirState = useModelDirectoryStore(props.store)
    const selection = dirState && dirState.current
    const isAntigravity = !!selection && selection.provider === PROVIDER

    // Subscribe to native session projections only to detect when a step settles (zero background polling)
    const projectedUsage = typeof props.useProjection === 'function' ? props.useProjection('tokenUsage') : undefined
    const projectedPressure = typeof props.useProjection === 'function' ? props.useProjection('contextPressure') : undefined
    const sessionSnap = typeof props.useSession === 'function' ? props.useSession((s) => s && (s.running ? 'run' : 'idle')) : undefined

    const triggerKey = [
      props.sessionId || '',
      projectedUsage ? `${projectedUsage.uncachedInputTokens || projectedUsage.inputTokens || 0}:${projectedUsage.outputTokens || 0}:${projectedUsage.cacheReadTokens || 0}` : '',
      projectedPressure ? `${projectedPressure.usedTokens || projectedPressure.projectedTokens || 0}` : '',
      sessionSnap || '',
    ].join('|')

    const [data, setData] = React.useState(null)
    const [openPop, setOpenPop] = React.useState(null) // 'activity' | 'usage' | 'context' | null
    const actRef = React.useRef(null)
    const useRefEl = React.useRef(null)
    const ctxRef = React.useRef(null)

    React.useEffect(() => {
      if (!isAntigravity || !props.sessionId) {
        setOpenPop(null)
        return undefined
      }
      let alive = true
      const timer = setTimeout(() => {
        props.client
          .sessionDock(props.sessionId)
          .then((res) => { if (alive && res) setData(res) })
          .catch(() => { /* keep previous snapshot */ })
      }, data ? 380 : 30)
      return () => {
        alive = false
        clearTimeout(timer)
      }
    }, [isAntigravity, props.sessionId, triggerKey, props.client])

    // STRICT: non-Antigravity model -> render NOTHING so native DSH bottom dock stays 100% untouched
    if (!isAntigravity) return null

    const d = data && data.sessionId === props.sessionId ? data : null
    const hasStats = !!(d && d.active && d.calls > 0)
    const totalMs = hasStats ? d.llmMs + d.toolMs : 0
    const speedText = hasStats && d.streamTps > 0 ? `${d.streamTps} tok/s` : hasStats && d.wallTps > 0 ? `${d.wallTps} tok/s` : ''
    const speedCompact = hasStats && d.streamTps > 0 ? `${d.streamTps} t/s` : hasStats && d.wallTps > 0 ? `${d.wallTps} t/s` : ''
    const actNode = hasStats
      ? h('span', { className: 'dsh-agu-pill-text' },
          `${d.calls}${t(' steps', '步')}`,
          totalMs > 0
            ? speedText
              ? h('span', { className: 'dsh-agu-pill-extra' }, ` · ${fmtDuration(totalMs)}`)
              : ` · ${fmtDuration(totalMs)}`
            : null,
          speedCompact ? ` · ${speedCompact}` : null,
        )
      : h('span', { className: 'dsh-agu-pill-text' },
          'Antigravity',
          h('span', { className: 'dsh-agu-pill-extra' }, t(' ready', ' 就绪')),
        )

    const usageNode = hasStats
      ? h('span', { className: 'dsh-agu-pill-text' },
          `${fmtTokens(d.usage.total)} · `,
          h('span', { className: 'dsh-agu-pill-extra' }, `${t('Hit', '缓存')} `),
          `${d.usage.cacheHitPct}%`,
        )
      : h('span', { className: 'dsh-agu-pill-text' }, '0 tok')

    const ctxPct = hasStats ? Math.min(100, Math.max(0, d.context.pct || 0)) : 0
    const ctxPctDisplay = `${Math.round(ctxPct)}%`
    const ringStroke = ctxPct >= 85 ? '#ef4444' : ctxPct >= 65 ? '#f59e0b' : 'var(--dsw-alias-state-business-primary, #3b82f6)'
    const groups = hasStats && Array.isArray(d.context.groups) ? d.context.groups : []
    const grpSum = groups.reduce((acc, g) => acc + (g.tokens || 0), 0)

    const toggle = (name) => setOpenPop((cur) => (cur === name ? null : name))

    return h('span', { className: 'dsh-agu-dock-wrap', 'data-agy-dock-active': 'true' },
      // A1: Real activity / latency / speed pill
      h('button', {
        ref: actRef,
        type: 'button',
        className: 'dsh-agu-pill-btn',
        'data-agy-stat': 'activity',
        'aria-haspopup': 'dialog',
        'aria-expanded': openPop === 'activity',
        onClick: () => toggle('activity'),
        title: hasStats
          ? `${d.calls}${t(' steps', '步')}${totalMs > 0 ? ` · ${fmtDuration(totalMs)}` : ''}${speedText ? ` · ${speedText}` : ''}`
          : t('Antigravity real step activity & speed', 'Antigravity 真实步数、耗时与速度'),
      },
        h(GaugeIcon),
        actNode,
      ),
      h(DockPopover, {
        open: openPop === 'activity',
        anchorRef: actRef,
        onClose: () => setOpenPop(null),
        title: t('Real Activity & Speed', '真实活动与耗时'),
        subtitle: hasStats ? (d.modelLabel || d.model) : undefined,
      },
        hasStats
          ? h('dl', { className: 'dsh-agu-dl' },
              h('dt', null, t('Turns / Model Calls', '轮次 / 内部模型调用')),
              h('dd', null, `${d.turns} / ${d.calls}`),
              h('dt', null, t('Model Inference (LLM)', '真实模型推理耗时')),
              h('dd', null, fmtDuration(d.llmMs)),
              h('dt', null, t('Internal Tools', '内部工具执行耗时')),
              h('dd', null, fmtDuration(d.toolMs)),
              h('dt', null, t('Avg TTFT', '平均首字延迟 (TTFT)')),
              h('dd', null, d.ttftAvgMs > 0 ? fmtDuration(d.ttftAvgMs) : '—'),
              h('dt', null, t('Stream Speed', '纯流式输出速度')),
              h('dd', null, d.streamTps > 0 ? `${d.streamTps} tok/s` : '—'),
              h('dt', null, t('End-to-End Speed', '端到端输出速度')),
              h('dd', null, d.wallTps > 0 ? `${d.wallTps} tok/s` : '—'),
            )
          : h('div', { className: 'dsh-agu-pop-sub' }, t('Send a message with Antigravity to see real gen_metadata timing.', '发送一条消息后即可显示来自 agy SQLite 的真实耗时与速度。')),
      ),

      // A2: Real Token / cache hit pill
      h('button', {
        ref: useRefEl,
        type: 'button',
        className: 'dsh-agu-pill-btn',
        'data-agy-stat': 'usage',
        'aria-haspopup': 'dialog',
        'aria-expanded': openPop === 'usage',
        onClick: () => toggle('usage'),
        title: hasStats
          ? `${fmtTokens(d.usage.total)} · ${t('Hit', '缓存')} ${d.usage.cacheHitPct}%`
          : t('Antigravity real token billing & cache hit', 'Antigravity 真实 Token 消耗与缓存命中率'),
      },
        h(DatabaseIcon),
        usageNode,
        hasStats && d.degradedCalls > 0
          ? h('span', { className: 'dsh-agu-dot-alert', title: t('Degraded route signal detected', '检测到 ACP 降级线路信号') })
          : null,
      ),
      h(DockPopover, {
        open: openPop === 'usage',
        anchorRef: useRefEl,
        onClose: () => setOpenPop(null),
        title: t('Session Token Billing', '本会话真实 Token 账单'),
        subtitle: hasStats && d.accountLabel ? d.accountLabel : undefined,
      },
        hasStats
          ? h(React.Fragment, null,
              h('dl', { className: 'dsh-agu-dl' },
                h('dt', null, t('New Input', '新增输入')),
                h('dd', null, fmtExact(d.usage.input)),
                h('dt', null, t('Cache Read', '缓存读取')),
                h('dd', null, `${fmtExact(d.usage.cacheRead)} (${d.usage.cacheHitPct}%)`),
                d.usage.cacheWrite > 0 ? h('dt', null, t('Cache Write', '缓存写入')) : null,
                d.usage.cacheWrite > 0 ? h('dd', null, fmtExact(d.usage.cacheWrite)) : null,
                h('dt', null, t('Output (incl. Thought)', '输出（含思考）')),
                h('dd', null, `${fmtExact(d.usage.output)}${d.usage.thought > 0 ? ` (${fmtTokens(d.usage.thought)})` : ''}`),
                h('dt', null, t('Total Billed', '总计 Token')),
                h('dd', null, fmtExact(d.usage.total)),
                h('dt', null, t('Est. API Value', '等效 API 参考费')),
                h('dd', null, `${fmtMoney(d.usage.estCostUsd)} (${t('saved', '省')} ${fmtMoney(d.usage.cacheSavingsUsd)})`),
              ),
              d.degradedCalls > 0
                ? h('div', { style: { marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.16))' } },
                    h('span', { className: 'dsh-agu-badge dsh-agu-badge-danger' },
                      `${t('Degraded signals', '检测到降级信号')}: ${d.degradedCalls} ${t('calls', '次')}`,
                    ),
                    d.degradedSignals && d.degradedSignals.length > 0
                      ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 5 } },
                          d.degradedSignals.map((sig, i) =>
                            h('span', { key: i, className: 'dsh-agu-badge dsh-agu-badge-warn' }, `${degradeLabel(sig.kind)} (${sig.detail})`),
                          ),
                        )
                      : null,
                  )
                : null,
            )
          : h('div', { className: 'dsh-agu-pop-sub' }, t('No billed Antigravity calls yet in this session.', '当前会话暂无 Antigravity 计费记录。')),
      ),

      // A3: Real Context Circle replacing native ContextMeter
      h('button', {
        ref: ctxRef,
        type: 'button',
        className: 'dsh-agu-pill-btn dsh-agu-pill-ctx',
        'data-agy-stat': 'context',
        'aria-haspopup': 'dialog',
        'aria-expanded': openPop === 'context',
        onClick: () => toggle('context'),
        title: hasStats
          ? `${t('Real context', '真实上下文')}: ${fmtTokens(d.context.used)} / ${fmtTokens(d.context.max)} (${ctxPctDisplay})`
          : t('Antigravity Context Inspector', 'Antigravity 真实上下文检查器'),
      },
        h('svg', { viewBox: '0 0 14 14', width: 14, height: 14, 'aria-hidden': true },
          h('circle', {
            cx: 7, cy: 7, r: RING_RADIUS,
            fill: 'none', stroke: 'var(--dsw-alias-border-l1, rgba(128,128,128,0.28))', strokeWidth: 2,
          }),
          h('circle', {
            cx: 7, cy: 7, r: RING_RADIUS,
            fill: 'none', stroke: ringStroke, strokeWidth: 2, strokeLinecap: 'round',
            strokeDasharray: `${(RING_CIRC * ctxPct) / 100} ${RING_CIRC}`,
            transform: 'rotate(-90 7 7)',
          }),
        ),
        h('span', null, ctxPctDisplay),
      ),
      h(DockPopover, {
        open: openPop === 'context',
        anchorRef: ctxRef,
        onClose: () => setOpenPop(null),
        title: `${t('Context Used', '真实上下文占用')} ${ctxPctDisplay}`,
        subtitle: hasStats ? `${fmtTokens(d.context.used)} / ${fmtTokens(d.context.max)}` : undefined,
      },
        hasStats
          ? h(React.Fragment, null,
              h('div', { className: 'dsh-agu-stack-bar' },
                groups.length > 0 && grpSum > 0
                  ? groups.map((g, idx) =>
                      h('div', {
                        key: g.key || idx,
                        className: 'dsh-agu-stack-seg',
                        style: {
                          width: `${Math.max(1, (g.tokens / Math.max(d.context.max, grpSum)) * 100)}%`,
                          background: groupColor(g.key, idx),
                        },
                        title: `${g.label}: ${fmtExact(g.tokens)}`,
                      }),
                    )
                  : h('div', { className: 'dsh-agu-stack-seg', style: { width: `${ctxPct}%`, background: ringStroke } }),
              ),
              groups.length > 0
                ? h('dl', { className: 'dsh-agu-dl' },
                    groups.slice(0, 8).map((g, idx) =>
                      h(React.Fragment, { key: g.key || idx },
                        h('dt', null,
                          h('span', { className: 'dsh-agu-swatch', style: { background: groupColor(g.key, idx) } }),
                          g.label,
                        ),
                        h('dd', null, fmtTokens(g.tokens)),
                      ),
                    ),
                  )
                : h('div', { className: 'dsh-agu-pop-sub' }, t('Breakdown groups will appear after the next generation.', '下一次模型生成后将展示详细分组构成。')),
            )
          : h('div', { className: 'dsh-agu-pop-sub' }, t('Waiting for Antigravity generation metadata.', '等待 Antigravity 生成上下文数据。')),
        h('div', { className: 'dsh-agu-pop-actions' },
          h('button', {
            type: 'button',
            className: 'dsh-agu-btn dsh-agu-btn-primary dsh-agu-btn-sm',
            style: { flex: '1 1 130px' },
            onClick: () => {
              setOpenPop(null)
              if (typeof props.openContextInspector === 'function') props.openContextInspector()
            },
          }, t('Inspect in Sidebar', '在右侧边栏展开详情')),
          h('button', {
            type: 'button',
            className: 'dsh-agu-btn dsh-agu-btn-sm',
            style: { flex: '1 1 110px' },
            onClick: () => {
              setOpenPop(null)
              if (typeof props.openUsageCenter === 'function') props.openUsageCenter()
            },
          }, t('Usage Center', '用量统计中心')),
        ),
      ),
    )
  }

  return { AntigravityComposerDock, useModelDirectoryStore }
}
