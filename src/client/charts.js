function createUsageCharts({ React, h, rpc }) {
  const { t, fmtTokens, fmtMoney, fmtTime } = rpc

  /** B2: 7×52 GitHub-style activity calendar heatmap */
  function HeatmapChart({ cells, metric, selectedDate, onSelectDate }) {
    const [hover, setHover] = React.useState(null)
    const scrollRef = React.useRef(null)

    React.useEffect(() => {
      const el = scrollRef.current
      if (!el || typeof el.scrollWidth !== 'number') return
      if (el.scrollWidth > el.clientWidth) {
        el.scrollLeft = el.scrollWidth
      }
    }, [Array.isArray(cells) ? cells.length : 0])

    if (!Array.isArray(cells) || cells.length === 0) {
      return h('div', { className: 'dsh-agu-empty' }, t('No activity recorded yet', '暂无活跃记录'))
    }

    const metricVal = (c) => {
      if (metric === 'sessions') return c.sessions
      if (metric === 'calls') return c.calls
      if (metric === 'costUsd') return c.costUsd
      return c.tokens
    }
    let maxV = 0
    for (const c of cells) {
      const v = metricVal(c)
      if (v > maxV) maxV = v
    }
    const levelOf = (v) => {
      if (v <= 0 || maxV <= 0) return 0
      const r = v / maxV
      if (r >= 0.75) return 4
      if (r >= 0.45) return 3
      if (r >= 0.2) return 2
      return 1
    }

    const cellSize = 11
    const gap = 3
    const pitch = cellSize + gap
    const leftPad = 24
    const topPad = 18

    // Organize cells into columns (weeks) aligned by weekday (0=Sun..6=Sat)
    const firstWeekday = cells[0].weekday
    const totalSlots = firstWeekday + cells.length
    const weeks = Math.ceil(totalSlots / 7)
    const width = leftPad + weeks * pitch + 8
    const height = topPad + 7 * pitch + 4

    const monthLabels = []
    let lastMonth = ''
    cells.forEach((c, idx) => {
      const m = c.date.slice(0, 7)
      if (m !== lastMonth) {
        lastMonth = m
        const col = Math.floor((firstWeekday + idx) / 7)
        if (monthLabels.length === 0 || col - monthLabels[monthLabels.length - 1].col >= 3) {
          monthLabels.push({ col, label: c.date.slice(5, 7) + t('', '月') })
        }
      }
    })

    const formatMetric = (c) => {
      if (metric === 'sessions') return `${c.sessions} ${t('sessions', '会话')}`
      if (metric === 'calls') return `${c.calls} ${t('calls', '次调用')}`
      if (metric === 'costUsd') return fmtMoney(c.costUsd)
      return `${fmtTokens(c.tokens)} tok`
    }

    const selectedCell = selectedDate ? cells.find((c) => c.date === selectedDate) || null : null

    return h('div', { style: { position: 'relative' } },
      h('div', { ref: scrollRef, className: 'dsh-agu-heatmap-scroll' },
        h('svg', {
          viewBox: `0 0 ${width} ${height}`,
          style: { width: '100%', minWidth: width, height: 'auto', display: 'block' },
        },
          monthLabels.map((ml) =>
            h('text', {
              key: ml.col,
              x: leftPad + ml.col * pitch,
              y: 11,
              fontSize: 10,
              fill: 'var(--dsw-alias-label-tertiary, #9ca3af)',
            }, ml.label),
          ),
          [
            { row: 1, label: t('Mon', '一') },
            { row: 3, label: t('Wed', '三') },
            { row: 5, label: t('Fri', '五') },
          ].map((d) =>
            h('text', {
              key: d.row,
              x: 0,
              y: topPad + d.row * pitch + 9,
              fontSize: 9.5,
              fill: 'var(--dsw-alias-label-tertiary, #9ca3af)',
            }, d.label),
          ),
          cells.map((c, idx) => {
            const slot = firstWeekday + idx
            const col = Math.floor(slot / 7)
            const row = slot % 7
            const lvl = levelOf(metricVal(c))
            const isSel = selectedDate === c.date
            return h('rect', {
              key: c.date,
              x: leftPad + col * pitch,
              y: topPad + row * pitch,
              width: cellSize,
              height: cellSize,
              rx: 2.2,
              className: `dsh-agu-hm-${lvl}`,
              style: {
                cursor: 'pointer',
                stroke: isSel ? 'var(--dsw-alias-state-warn-primary, #f59e0b)' : undefined,
                strokeWidth: isSel ? 1.8 : undefined,
              },
              onPointerEnter: (e) => { if (e && e.pointerType === 'mouse') setHover(c) },
              onPointerLeave: (e) => { if (e && e.pointerType === 'mouse') setHover((prev) => (prev && prev.date === c.date ? null : prev)) },
              onClick: () => {
                setHover(null)
                if (onSelectDate) onSelectDate(selectedDate === c.date ? '' : c.date)
              },
            })
          }),
        ),
      ),
      h('div', { className: 'dsh-agu-chart-footer' },
        h('span', { style: { minWidth: 0, overflowWrap: 'anywhere' } },
          hover
            ? `${hover.date} · ${formatMetric(hover)} (${hover.sessions} ${t('sess', '会话')} / ${hover.calls} ${t('calls', '次')})`
            : selectedCell
              ? `${selectedCell.date} · ${formatMetric(selectedCell)} (${selectedCell.sessions} ${t('sess', '会话')} / ${selectedCell.calls} ${t('calls', '次')}) · ${t('tap again to clear', '再点取消')}`
              : selectedDate
                ? t(`Filtered by ${selectedDate} (tap again to clear)`, `已按 ${selectedDate} 筛选（再次点击取消）`)
                : t('Tap any day to filter details', '点击任意日期可查看当日数据并筛选下方明细'),
        ),
        h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 3, flexShrink: 0 } },
          t('Less', '少'),
          [0, 1, 2, 3, 4].map((lv) =>
            h('svg', { key: lv, width: 10, height: 10 },
              h('rect', { width: 10, height: 10, rx: 2, className: `dsh-agu-hm-${lv}` }),
            ),
          ),
          t('More', '多'),
        ),
      ),
    )
  }

  /** B4 (simplified): Adaptive single bar trend chart (Tokens or Cost) */
  function TrendBarChart({ points, metric, isMobile }) {
    const [hoverIdx, setHoverIdx] = React.useState(null)
    const [pinnedIdx, setPinnedIdx] = React.useState(null)
    const pointsKey = Array.isArray(points) && points.length > 0
      ? `${points.length}:${points[0].key}:${points[points.length - 1].key}:${metric}`
      : `empty:${metric}`

    React.useEffect(() => {
      setHoverIdx(null)
      setPinnedIdx(null)
    }, [pointsKey])

    if (!Array.isArray(points) || points.length === 0) {
      return h('div', { className: 'dsh-agu-empty' }, t('No data in selected range', '当前时间范围内无数据'))
    }
    const vals = points.map((p) => (metric === 'costUsd' ? p.costUsd : p.tokens))
    const maxV = Math.max(...vals, 1e-9)
    const width = isMobile ? 360 : 560
    const height = 175
    const padL = 52
    const padR = 10
    const padT = 12
    const padB = 28
    const plotW = width - padL - padR
    const plotH = height - padT - padB
    const step = plotW / points.length
    const barW = Math.max(3, Math.min(26, step * 0.68))
    const axisFont = isMobile ? 11.5 : 10.5

    const labelEvery = Math.max(1, Math.ceil(points.length / (isMobile ? 5 : 7)))
    const activeIdx = hoverIdx !== null && hoverIdx < points.length
      ? hoverIdx
      : pinnedIdx !== null && pinnedIdx < points.length
        ? pinnedIdx
        : null
    const active = activeIdx !== null ? points[activeIdx] : null

    return h('div', null,
      h('svg', { viewBox: `0 0 ${width} ${height}`, style: { width: '100%', height: 'auto', maxHeight: 210, display: 'block' } },
        [0, 0.5, 1].map((frac) => {
          const y = padT + plotH * (1 - frac)
          const tickVal = maxV * frac
          return h('g', { key: frac },
            h('line', {
              x1: padL, x2: width - padR, y1: y, y2: y,
              stroke: 'var(--dsw-alias-border-l2, rgba(128,128,128,0.16))',
              strokeDasharray: frac === 0 ? undefined : '2 3',
            }),
            h('text', {
              x: padL - 6, y: y + 4,
              fontSize: axisFont, textAnchor: 'end',
              fill: 'var(--dsw-alias-label-tertiary, #9ca3af)',
            }, metric === 'costUsd' ? fmtMoney(tickVal) : fmtTokens(tickVal)),
          )
        }),
        points.map((pt, i) => {
          const v = metric === 'costUsd' ? pt.costUsd : pt.tokens
          const barH = Math.max(v > 0 ? 2 : 0, (v / maxV) * plotH)
          const x = padL + i * step + (step - barW) / 2
          const y = padT + plotH - barH
          const isAct = activeIdx === i
          return h('g', {
            key: pt.key,
            onPointerEnter: (e) => { if (e && e.pointerType === 'mouse') setHoverIdx(i) },
            onPointerLeave: (e) => { if (e && e.pointerType === 'mouse') setHoverIdx((p) => (p === i ? null : p)) },
            onClick: () => setPinnedIdx((p) => (p === i ? null : i)),
            style: { cursor: 'pointer' },
          },
            h('rect', {
              x: padL + i * step, y: padT, width: step, height: plotH,
              fill: 'transparent',
            }),
            h('rect', {
              x, y, width: barW, height: barH, rx: 2,
              fill: metric === 'costUsd' ? '#10b981' : '#3b82f6',
              opacity: activeIdx === null || isAct ? 0.94 : 0.42,
            }),
            i % labelEvery === 0
              ? h('text', {
                  x: x + barW / 2, y: height - 8,
                  fontSize: axisFont, textAnchor: 'middle',
                  fill: 'var(--dsw-alias-label-tertiary, #9ca3af)',
                }, pt.label)
              : null,
          )
        }),
      ),
      h('div', {
        style: {
          fontSize: 11.5,
          color: 'var(--dsw-alias-label-secondary, #9ca3af)',
          minHeight: 18,
          marginTop: 4,
          fontVariantNumeric: 'tabular-nums',
          overflowWrap: 'anywhere',
        },
      },
        active
          ? `${active.label} · ${fmtTokens(active.tokens)} tok · ${fmtMoney(active.costUsd)} · ${active.calls} ${t('calls', '次调用')}`
          : t('Tap or hover bars to inspect period totals', '点击或悬停柱条查看该时段消耗明细'),
      ),
    )
  }

  /** G3 (simplified): Responsive SVG step-by-step context timeline */
  function ContextTimelineChart({ timeline, maxTokens }) {
    const [hoverIdx, setHoverIdx] = React.useState(null)
    const [pinnedIdx, setPinnedIdx] = React.useState(null)
    const timelineKey = Array.isArray(timeline) && timeline.length > 0
      ? `${timeline.length}:${timeline[timeline.length - 1].stepIndex}`
      : 'empty'

    React.useEffect(() => {
      setHoverIdx(null)
      setPinnedIdx(null)
    }, [timelineKey])

    if (!Array.isArray(timeline) || timeline.length === 0) {
      return h('div', { className: 'dsh-agu-empty', style: { padding: '14px 8px' } }, t('No timeline steps yet', '暂无步进上下文轨迹'))
    }
    const width = 320
    const height = 122
    const padL = 42
    const padR = 10
    const padT = 10
    const padB = 22
    const plotW = width - padL - padR
    const plotH = height - padT - padB

    const peakUsed = Math.max(...timeline.map((s) => s.usedTokens), 1)
    const yMax = Math.max(peakUsed * 1.12, maxTokens ? Math.min(maxTokens, peakUsed * 1.5) : peakUsed)
    const xOf = (i) => padL + (timeline.length === 1 ? plotW / 2 : (i / (timeline.length - 1)) * plotW)
    const yOf = (v) => padT + plotH - (Math.max(0, v) / yMax) * plotH

    const lineD = timeline.map((pt, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(pt.usedTokens).toFixed(1)}`).join(' ')
    const areaD = `${lineD} L${xOf(timeline.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${xOf(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`
    const selectedIdx = hoverIdx !== null && hoverIdx < timeline.length
      ? hoverIdx
      : pinnedIdx !== null && pinnedIdx < timeline.length
        ? pinnedIdx
        : null
    const activeIdx = selectedIdx !== null ? selectedIdx : timeline.length - 1
    const active = timeline[activeIdx]

    return h('div', null,
      h('svg', { viewBox: `0 0 ${width} ${height}`, style: { width: '100%', height: 'auto', maxHeight: 145, display: 'block' } },
        [0, 0.5, 1].map((f) => {
          const y = padT + plotH * (1 - f)
          return h('g', { key: f },
            h('line', {
              x1: padL, x2: width - padR, y1: y, y2: y,
              stroke: 'var(--dsw-alias-border-l2, rgba(128,128,128,0.16))',
              strokeDasharray: f === 0 ? undefined : '2 2',
            }),
            h('text', {
              x: padL - 5, y: y + 3, fontSize: 9.5, textAnchor: 'end',
              fill: 'var(--dsw-alias-label-tertiary, #9ca3af)',
            }, fmtTokens(yMax * f)),
          )
        }),
        h('path', { d: areaD, fill: 'rgba(59, 130, 246, 0.14)' }),
        h('path', { d: lineD, fill: 'none', stroke: '#3b82f6', strokeWidth: 1.8 }),
        timeline.map((pt, i) => {
          const cx = xOf(i)
          const cy = yOf(pt.usedTokens)
          const isAct = selectedIdx === i
          const fill = pt.degraded ? '#ef4444' : pt.compacted ? '#f59e0b' : '#3b82f6'
          const r = isAct ? 4 : pt.degraded || pt.compacted ? 3.2 : timeline.length <= 24 ? 2.2 : 0
          const hitLeft = i === 0 ? padL : (xOf(i - 1) + cx) / 2
          const hitRight = i === timeline.length - 1 ? width - padR : (cx + xOf(i + 1)) / 2
          const hitW = Math.max(2, hitRight - hitLeft)
          return h('g', {
            key: pt.stepIndex,
            onPointerEnter: (e) => { if (e && e.pointerType === 'mouse') setHoverIdx(i) },
            onPointerLeave: (e) => { if (e && e.pointerType === 'mouse') setHoverIdx((p) => (p === i ? null : p)) },
            onClick: () => setPinnedIdx((p) => (p === i ? null : i)),
            style: { cursor: 'pointer' },
          },
            h('rect', { x: hitLeft, y: padT, width: hitW, height: plotH, fill: 'transparent' }),
            r > 0 ? h('circle', { cx, cy, r, fill, stroke: '#ffffff', strokeWidth: isAct ? 1.2 : 0 }) : null,
          )
        }),
        h('text', { x: padL, y: height - 4, fontSize: 9.5, fill: 'var(--dsw-alias-label-tertiary, #9ca3af)' }, '#1'),
        h('text', { x: width - padR, y: height - 4, fontSize: 9.5, textAnchor: 'end', fill: 'var(--dsw-alias-label-tertiary, #9ca3af)' }, `#${timeline.length}`),
      ),
      active
        ? h('div', {
            style: {
              marginTop: 4,
              fontSize: 11,
              color: 'var(--dsw-alias-label-secondary, #9ca3af)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '4px 10px',
              fontVariantNumeric: 'tabular-nums',
            },
          },
            h('span', { style: { fontWeight: 600, color: 'var(--dsw-alias-label-primary, inherit)' } }, `#${active.stepIndex}`),
            h('span', null, `${t('Ctx', '上下文')}: ${fmtTokens(active.usedTokens)}`),
            h('span', null, `${t('Hit', '缓存')}: ${active.cacheHitPct}%`),
            h('span', null, `${t('Out', '输出')}: ${fmtTokens(active.outputTokens)}`),
            h('span', null, fmtTime(active.timestamp)),
            active.compacted ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-warn' }, t('Compacted', '压缩点')) : null,
            active.degraded ? h('span', { className: 'dsh-agu-badge dsh-agu-badge-danger' }, t('Degraded', '降级')) : null,
          )
        : null,
    )
  }

  return { HeatmapChart, TrendBarChart, ContextTimelineChart }
}
