;(() => {
'use strict';
const CLIENT_CSS = "/* === dsh-antigravity-usage scoped styles (auto-adapts to DSH light/dark theme & mobile viewports) === */\n\n/* Conditional bottom composer dock replacement: ONLY active when provider === 'antigravity' */\n[data-composer-dock]:has([data-agy-dock-active=\"true\"]) [data-composer-stat=\"activity\"],\n[data-composer-dock]:has([data-agy-dock-active=\"true\"]) [data-composer-stat=\"usage\"],\n[data-composer-dock]:has([data-agy-dock-active=\"true\"]) > span {\n  display: none !important;\n}\n\n[data-composer-dock]:has([data-agy-dock-active=\"true\"]) {\n  min-width: 0;\n  max-width: 100%;\n  box-sizing: border-box;\n}\n\n.dsh-agu-dock-wrap {\n  display: contents;\n}\n\n.dsh-agu-pill-btn {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  min-width: 0;\n  max-width: 100%;\n  height: 22px;\n  padding: 0 7px;\n  border: none;\n  border-radius: 6px;\n  box-sizing: border-box;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #6b7280);\n  font-size: 12px;\n  line-height: 1;\n  font-family: inherit;\n  cursor: pointer;\n  white-space: nowrap;\n  overflow: hidden;\n  touch-action: manipulation;\n  transition: background-color 0.14s ease, color 0.14s ease;\n}\n\n.dsh-agu-pill-btn:focus-visible,\n.dsh-agu-btn:focus-visible,\n.dsh-agu-tab:focus-visible,\n.dsh-agu-chip:focus-visible,\n.dsh-agu-side-group-head:focus-visible,\n.dsh-agu-legend-btn:focus-visible,\n.dsh-agu-mcard-toggle:focus-visible,\n.dsh-agu-mcard-click:focus-visible,\n.dsh-agu-mcard-link:focus-visible {\n  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3b82f6));\n  outline-offset: -2px;\n}\n\n.dsh-agu-pill-btn svg {\n  flex-shrink: 0;\n}\n\n.dsh-agu-pill-text {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.dsh-agu-pill-btn[aria-expanded=\"true\"],\n.dsh-agu-pill-btn:active {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));\n  color: var(--dsw-alias-label-primary, #111827);\n}\n\n@media (hover: hover) {\n  .dsh-agu-pill-btn:hover {\n    background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));\n    color: var(--dsw-alias-label-primary, #111827);\n  }\n}\n\n.dsh-agu-pill-sep {\n  opacity: 0.45;\n  margin: 0 1px;\n}\n\n.dsh-agu-pill-ctx {\n  flex-shrink: 0;\n  font-variant-numeric: tabular-nums;\n}\n\n.dsh-agu-dot-alert {\n  width: 6px;\n  height: 6px;\n  border-radius: 999px;\n  background: var(--dsw-alias-state-error-primary, #ef4444);\n  flex-shrink: 0;\n}\n\n.dsh-agu-popover {\n  position: fixed;\n  z-index: 9999;\n  box-sizing: border-box;\n  width: 310px;\n  max-width: calc(100vw - 20px);\n  max-height: calc(100dvh - 24px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));\n  overflow-y: auto;\n  overflow-x: hidden;\n  overscroll-behavior: contain;\n  -webkit-overflow-scrolling: touch;\n  padding: 12px 14px;\n  border-radius: 10px;\n  background: var(--dsw-alias-bg-layer-1, #1e1e24);\n  color: var(--dsw-alias-label-primary, #f3f4f6);\n  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.25));\n  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.24);\n  font-size: 12px;\n  line-height: 1.45;\n}\n\n.dsh-agu-pop-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 4px 8px;\n  margin-bottom: 8px;\n  font-weight: 600;\n  font-size: 12.5px;\n  min-width: 0;\n}\n\n.dsh-agu-pop-sub {\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  font-weight: 400;\n  font-size: 11.5px;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.dsh-agu-dl {\n  display: grid;\n  grid-template-columns: minmax(88px, auto) minmax(0, 1fr);\n  gap: 5px 12px;\n  margin: 0;\n}\n\n.dsh-agu-dl dt {\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.dsh-agu-dl dd {\n  margin: 0;\n  min-width: 0;\n  font-variant-numeric: tabular-nums;\n  font-weight: 500;\n  text-align: right;\n  overflow-wrap: anywhere;\n}\n\n.dsh-agu-stack-bar {\n  display: flex;\n  width: 100%;\n  height: 8px;\n  border-radius: 999px;\n  overflow: hidden;\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.16));\n  margin: 8px 0 10px;\n}\n\n.dsh-agu-stack-seg {\n  height: 100%;\n  min-width: 2px;\n  transition: opacity 0.15s ease, filter 0.15s ease;\n}\n\n.dsh-agu-swatch {\n  display: inline-block;\n  width: 8px;\n  height: 8px;\n  border-radius: 2px;\n  flex-shrink: 0;\n}\n\n.dsh-agu-pop-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  margin-top: 10px;\n  padding-top: 10px;\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n}\n\n.dsh-agu-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 5px;\n  padding: 5px 10px;\n  border-radius: 7px;\n  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.25));\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.1));\n  color: var(--dsw-alias-label-primary, inherit);\n  font-size: 12px;\n  font-family: inherit;\n  white-space: nowrap;\n  cursor: pointer;\n  touch-action: manipulation;\n  transition: background-color 0.14s ease, border-color 0.14s ease;\n}\n\n.dsh-agu-btn:active:not(:disabled) {\n  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.18)));\n}\n\n@media (hover: hover) {\n  .dsh-agu-btn:hover:not(:disabled) {\n    background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.18));\n  }\n}\n\n.dsh-agu-btn:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n\n.dsh-agu-btn-primary {\n  background: var(--dsw-alias-state-business-primary, #3b82f6);\n  border-color: transparent;\n  color: #ffffff;\n}\n\n.dsh-agu-btn-primary:active:not(:disabled) {\n  filter: brightness(0.96);\n  background: var(--dsw-alias-state-business-primary, #3b82f6);\n}\n\n@media (hover: hover) {\n  .dsh-agu-btn-primary:hover:not(:disabled) {\n    filter: brightness(1.06);\n    background: var(--dsw-alias-state-business-primary, #3b82f6);\n  }\n}\n\n.dsh-agu-btn-sm {\n  padding: 4px 8px;\n  font-size: 11.5px;\n}\n\n/* === Full-page Usage Center === */\n.dsh-agu-page {\n  display: flex;\n  flex-direction: column;\n  height: 100%;\n  width: 100%;\n  min-width: 0;\n  overflow-y: auto;\n  overflow-x: hidden;\n  -webkit-overflow-scrolling: touch;\n  padding: 20px clamp(16px, 3vw, 24px) 36px;\n  box-sizing: border-box;\n  color: var(--dsw-alias-label-primary, inherit);\n  background: var(--dsw-alias-bg-layer-1, transparent);\n}\n\n/* macOS hiddenInset desktop titlebar clears the top strip (AppFrame already pads global panels on mobile drawer) */\n@media (min-width: 768px) {\n  html[data-platform='darwin'] .dsh-agu-page {\n    padding-top: calc(20px + var(--dsh-frame-top-clearance, 0px));\n  }\n}\n\n.dsh-agu-page-inner {\n  width: 100%;\n  min-width: 0;\n  max-width: 1240px;\n  margin: 0 auto;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n\n.dsh-agu-header {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  min-width: 0;\n}\n\n.dsh-agu-header-copy {\n  min-width: 0;\n  flex: 1 1 280px;\n}\n\n.dsh-agu-title {\n  margin: 0;\n  font-size: 20px;\n  font-weight: 600;\n  letter-spacing: -0.01em;\n}\n\n.dsh-agu-subtitle {\n  margin: 2px 0 0;\n  font-size: 12px;\n  line-height: 1.45;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n}\n\n.dsh-agu-tabs {\n  display: flex;\n  gap: 4px;\n  padding: 3px;\n  border-radius: 9px;\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.1));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.15));\n  width: fit-content;\n  max-width: 100%;\n  box-sizing: border-box;\n  overflow-x: auto;\n  -webkit-overflow-scrolling: touch;\n  scrollbar-width: none;\n}\n\n.dsh-agu-tabs::-webkit-scrollbar {\n  display: none;\n}\n\n.dsh-agu-tab {\n  flex: 0 0 auto;\n  border: none;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  padding: 6px 14px;\n  border-radius: 7px;\n  font-size: 13px;\n  font-weight: 500;\n  font-family: inherit;\n  white-space: nowrap;\n  cursor: pointer;\n  touch-action: manipulation;\n  transition: background-color 0.14s ease, color 0.14s ease;\n}\n\n.dsh-agu-tab:active {\n  color: var(--dsw-alias-label-primary, inherit);\n}\n\n@media (hover: hover) {\n  .dsh-agu-tab:hover {\n    color: var(--dsw-alias-label-primary, inherit);\n  }\n}\n\n.dsh-agu-tab-active {\n  background: var(--dsw-alias-bg-layer-1, #ffffff);\n  color: var(--dsw-alias-label-primary, inherit);\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);\n}\n\n.dsh-agu-filter-bar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.dsh-agu-date-range {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  max-width: 100%;\n  min-width: 0;\n}\n\n.dsh-agu-check-label {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 12.5px;\n  cursor: pointer;\n  white-space: nowrap;\n  touch-action: manipulation;\n}\n\n.dsh-agu-select,\n.dsh-agu-input {\n  height: 30px;\n  max-width: 100%;\n  min-width: 0;\n  padding: 0 9px;\n  border-radius: 7px;\n  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.25));\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.08));\n  color: var(--dsw-alias-label-primary, inherit);\n  font-size: 12.5px;\n  font-family: inherit;\n  box-sizing: border-box;\n}\n\n.dsh-agu-filter-search {\n  width: 220px;\n}\n\n.dsh-agu-input-path {\n  width: 260px;\n}\n\n.dsh-agu-input-num {\n  width: 108px;\n}\n\n.dsh-agu-chip-group {\n  display: inline-flex;\n  max-width: 100%;\n  box-sizing: border-box;\n  border-radius: 7px;\n  overflow-x: auto;\n  overflow-y: hidden;\n  -webkit-overflow-scrolling: touch;\n  scrollbar-width: none;\n  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.25));\n}\n\n.dsh-agu-chip-group::-webkit-scrollbar {\n  display: none;\n}\n\n.dsh-agu-chip {\n  flex: 0 0 auto;\n  height: 28px;\n  padding: 0 10px;\n  border: none;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  font-size: 12px;\n  font-family: inherit;\n  white-space: nowrap;\n  cursor: pointer;\n  touch-action: manipulation;\n}\n\n.dsh-agu-chip:active:not(.dsh-agu-chip-active) {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));\n  color: var(--dsw-alias-label-primary, inherit);\n}\n\n.dsh-agu-chip-active {\n  background: var(--dsw-alias-state-business-primary, #3b82f6);\n  color: #ffffff;\n}\n\n.dsh-agu-kpi-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(min(175px, 100%), 1fr));\n  gap: 12px;\n}\n\n.dsh-agu-card {\n  min-width: 0;\n  box-sizing: border-box;\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.06));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));\n  border-radius: 10px;\n  padding: 14px 16px;\n}\n\n.dsh-agu-subcard {\n  min-width: 0;\n  box-sizing: border-box;\n  background: var(--dsw-alias-bg-layer-1, rgba(0, 0, 0, 0.04));\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  border-radius: 9px;\n  padding: 10px 12px;\n}\n\n.dsh-agu-card-title {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  margin: 0 0 10px;\n  font-size: 13.5px;\n  font-weight: 600;\n  min-width: 0;\n}\n\n.dsh-agu-card-controls {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n  max-width: 100%;\n}\n\n.dsh-agu-kpi-label {\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  margin-bottom: 6px;\n}\n\n.dsh-agu-kpi-val {\n  font-size: 22px;\n  font-weight: 700;\n  font-variant-numeric: tabular-nums;\n  line-height: 1.2;\n}\n\n.dsh-agu-kpi-val-md {\n  font-size: 19px;\n}\n\n.dsh-agu-text-ok {\n  color: var(--dsw-alias-state-success-primary, light-dark(#15803d, #4ade80));\n}\n\n.dsh-agu-text-warn {\n  color: var(--dsw-alias-state-warn-label, light-dark(#b45309, #fbbf24));\n}\n\n.dsh-agu-text-danger {\n  color: var(--dsw-alias-state-error-primary, light-dark(#dc2626, #f87171));\n}\n\n.dsh-agu-text-accent {\n  color: var(--dsw-alias-state-business-primary, #3b82f6);\n}\n\n.dsh-agu-kpi-sub {\n  margin-top: 5px;\n  font-size: 11.5px;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  font-variant-numeric: tabular-nums;\n  overflow-wrap: anywhere;\n}\n\n.dsh-agu-grid-2 {\n  display: grid;\n  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);\n  gap: 14px;\n}\n\n@media (max-width: 920px) {\n  .dsh-agu-grid-2 {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n.dsh-agu-table-wrap {\n  width: 100%;\n  overflow-x: auto;\n  -webkit-overflow-scrolling: touch;\n}\n\n.dsh-agu-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 12.5px;\n  font-variant-numeric: tabular-nums;\n}\n\n.dsh-agu-table th {\n  text-align: left;\n  padding: 8px 10px;\n  font-weight: 600;\n  font-size: 11.5px;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));\n  white-space: nowrap;\n}\n\n.dsh-agu-table td {\n  padding: 8px 10px;\n  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n  vertical-align: middle;\n}\n\n.dsh-agu-table tr.dsh-agu-row-click {\n  cursor: pointer;\n}\n\n@media (hover: hover) {\n  .dsh-agu-table tr.dsh-agu-row-click:hover td {\n    background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.08));\n  }\n}\n\n.dsh-agu-num {\n  text-align: right !important;\n  white-space: nowrap;\n}\n\n/* Mobile card list (replaces wide multi-column tables on narrow viewports) */\n.dsh-agu-mcard-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.dsh-agu-mcard {\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));\n  border-radius: 9px;\n  padding: 10px 12px;\n  background: var(--dsw-alias-bg-layer-1, rgba(0, 0, 0, 0.04));\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  min-width: 0;\n  box-sizing: border-box;\n}\n\n.dsh-agu-mcard-click {\n  cursor: pointer;\n  touch-action: manipulation;\n  transition: background-color 0.12s ease;\n}\n\n.dsh-agu-mcard-click:active {\n  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12)));\n}\n\n.dsh-agu-mcard-toggle {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  width: 100%;\n  padding: 0;\n  border: none;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  touch-action: manipulation;\n  min-width: 0;\n}\n\n.dsh-agu-mcard-toggle:active {\n  opacity: 0.85;\n}\n\n.dsh-agu-mcard-chevron {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 13px;\n  line-height: 1;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  flex-shrink: 0;\n}\n\n.dsh-agu-mcard-footer-meta {\n  padding-top: 6px;\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-agu-mcard-link {\n  display: inline-flex;\n  align-items: center;\n  color: var(--dsw-alias-state-business-primary, #3b82f6);\n  text-decoration: none;\n  font-weight: 500;\n  overflow-wrap: anywhere;\n  padding: 2px 0;\n  touch-action: manipulation;\n}\n\n.dsh-agu-legend-btn {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  padding: 3px 5px;\n  margin: -1px -3px;\n  border: none;\n  border-radius: 5px;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  cursor: pointer;\n  touch-action: manipulation;\n}\n\n.dsh-agu-legend-btn:active {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.12));\n}\n\n.dsh-agu-mcard-head {\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.dsh-agu-mcard-title {\n  font-weight: 600;\n  font-size: 13px;\n  line-height: 1.35;\n  min-width: 0;\n  flex: 1 1 auto;\n  overflow-wrap: anywhere;\n}\n\n.dsh-agu-mcard-badges {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.dsh-agu-mcard-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px 8px;\n  font-size: 11.5px;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.dsh-agu-mcard-stats {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 6px 10px;\n  padding-top: 7px;\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.12));\n  font-variant-numeric: tabular-nums;\n}\n\n.dsh-agu-mcard-stats-3 {\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n}\n\n.dsh-agu-mcard-stat {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.dsh-agu-mcard-stat-k {\n  font-size: 10.5px;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n}\n\n.dsh-agu-mcard-stat-v {\n  font-size: 12px;\n  font-weight: 600;\n  color: var(--dsw-alias-label-primary, inherit);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.dsh-agu-mcard-detail {\n  padding: 8px 10px;\n  border-radius: 7px;\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.08));\n  font-size: 11.5px;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.dsh-agu-badge {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 2px 7px;\n  border-radius: 999px;\n  font-size: 11px;\n  font-weight: 500;\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.15));\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  white-space: nowrap;\n  max-width: 100%;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  box-sizing: border-box;\n}\n\n.dsh-agu-badge-acp {\n  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3b82f6) 15%, transparent);\n  color: var(--dsw-alias-state-business-primary, light-dark(#1d4ed8, #60a5fa));\n}\n\n.dsh-agu-badge-other {\n  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #10b981) 15%, transparent);\n  color: var(--dsw-alias-state-success-primary, light-dark(#047857, #34d399));\n}\n\n.dsh-agu-badge-cli {\n  background: color-mix(in srgb, var(--dsw-alias-state-done-primary, #8b5cf6) 15%, transparent);\n  color: var(--dsw-alias-state-done-primary, light-dark(#6d28d9, #c084fc));\n}\n\n.dsh-agu-badge-danger {\n  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ef4444) 15%, transparent);\n  color: var(--dsw-alias-state-error-primary, light-dark(#dc2626, #f87171));\n}\n\n.dsh-agu-badge-warn {\n  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f59e0b) 16%, transparent);\n  color: var(--dsw-alias-state-warn-label, light-dark(#b45309, #fbbf24));\n}\n\n.dsh-agu-badge-ok {\n  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #22c55e) 15%, transparent);\n  color: var(--dsw-alias-state-success-primary, light-dark(#15803d, #4ade80));\n}\n\n/* Heatmap theme levels */\n.dsh-agu-hm-0 { fill: var(--dsw-alias-bg-layer-1, rgba(128, 128, 128, 0.14)); stroke: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18)); stroke-width: 0.6; }\n.dsh-agu-hm-1 { fill: rgba(59, 130, 246, 0.28); }\n.dsh-agu-hm-2 { fill: rgba(59, 130, 246, 0.52); }\n.dsh-agu-hm-3 { fill: rgba(59, 130, 246, 0.78); }\n.dsh-agu-hm-4 { fill: #2563eb; }\n\n.dsh-agu-heatmap-scroll {\n  overflow-x: auto;\n  -webkit-overflow-scrolling: touch;\n  padding-bottom: 4px;\n}\n\n.dsh-agu-chart-footer {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 4px 10px;\n  font-size: 11.5px;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  margin-top: 4px;\n  min-height: 18px;\n}\n\n/* Quota 10-step bar */\n.dsh-agu-quota-steps {\n  display: grid;\n  grid-template-columns: repeat(10, 1fr);\n  gap: 3px;\n  height: 8px;\n  margin: 6px 0;\n}\n\n.dsh-agu-quota-step {\n  border-radius: 2px;\n  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));\n}\n\n.dsh-agu-quota-pool-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));\n  gap: 12px;\n}\n\n/* Right sidebar single-session context panel */\n.dsh-agu-side {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 14px;\n  height: 100%;\n  min-width: 0;\n  overflow-y: auto;\n  overflow-x: hidden;\n  -webkit-overflow-scrolling: touch;\n  box-sizing: border-box;\n  font-size: 12.5px;\n  color: var(--dsw-alias-label-primary, inherit);\n}\n\n.dsh-agu-side-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.dsh-agu-side-group {\n  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.18));\n  border-radius: 8px;\n  overflow: hidden;\n  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.05));\n  min-width: 0;\n}\n\n.dsh-agu-side-group-head {\n  width: 100%;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 8px 10px;\n  border: none;\n  background: transparent;\n  color: inherit;\n  font-family: inherit;\n  font-size: 12.5px;\n  cursor: pointer;\n  text-align: left;\n  box-sizing: border-box;\n  min-width: 0;\n}\n\n.dsh-agu-side-group-head:active {\n  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1)));\n}\n\n@media (hover: hover) {\n  .dsh-agu-side-group-head:hover {\n    background: var(--dsw-alias-interactive-bg-hover, rgba(128, 128, 128, 0.1));\n  }\n}\n\n.dsh-agu-side-children {\n  padding: 6px 10px 10px;\n  border-top: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.dsh-agu-child-row {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n}\n\n.dsh-agu-child-top {\n  display: flex;\n  justify-content: space-between;\n  align-items: baseline;\n  gap: 8px;\n  font-size: 11.5px;\n  min-width: 0;\n}\n\n.dsh-agu-child-label {\n  min-width: 0;\n  flex: 1 1 auto;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n}\n\n.dsh-agu-mini-bar-bg {\n  height: 4px;\n  border-radius: 999px;\n  background: var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.16));\n  overflow: hidden;\n}\n\n.dsh-agu-mini-bar-fill {\n  height: 100%;\n  border-radius: 999px;\n}\n\n.dsh-agu-pager {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 10px;\n  margin-top: 10px;\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n}\n\n.dsh-agu-empty {\n  padding: 28px 16px;\n  text-align: center;\n  color: var(--dsw-alias-label-secondary, #9ca3af);\n  font-size: 13px;\n}\n\n/* Settings section */\n.dsh-agu-settings {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  padding: 4px 0 20px;\n  min-width: 0;\n}\n\n.dsh-agu-settings-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  min-width: 0;\n}\n\n.dsh-agu-form-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px 16px;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.14));\n  min-width: 0;\n}\n\n.dsh-agu-form-row:last-child {\n  border-bottom: none;\n}\n\n.dsh-agu-form-copy {\n  min-width: 0;\n  flex: 1 1 180px;\n}\n\n.dsh-agu-form-controls {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  flex-wrap: wrap;\n  max-width: 100%;\n  min-width: 0;\n}\n\n/* === Responsive Breakpoints === */\n\n/* Tablet / drawer threshold (matches DSH SIDEBAR_DRAWER_BREAKPOINT = 768px) */\n@media (max-width: 767px) {\n  .dsh-agu-page {\n    padding: 8px 12px calc(28px + env(safe-area-inset-bottom, 0px));\n  }\n\n  .dsh-agu-page-inner {\n    gap: 12px;\n  }\n\n  .dsh-agu-header {\n    flex-direction: column;\n    align-items: stretch;\n    gap: 10px;\n  }\n\n  .dsh-agu-header-copy {\n    flex: none;\n  }\n\n  .dsh-agu-title {\n    font-size: 18px;\n    line-height: 1.3;\n  }\n\n  .dsh-agu-subtitle {\n    font-size: 11.5px;\n  }\n\n  .dsh-agu-tabs {\n    width: 100%;\n  }\n\n  .dsh-agu-tab {\n    flex: 1 0 auto;\n    text-align: center;\n    padding: 7px 8px;\n    font-size: 12px;\n    min-height: 34px;\n  }\n\n  .dsh-agu-card {\n    padding: 12px;\n  }\n\n  .dsh-agu-side {\n    padding: 12px;\n    padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));\n  }\n}\n\n/* Mobile phones */\n@media (max-width: 640px) {\n  .dsh-agu-filter-bar {\n    gap: 8px;\n  }\n\n  .dsh-agu-filter-bar > .dsh-agu-chip-group {\n    width: 100%;\n  }\n\n  .dsh-agu-filter-bar > .dsh-agu-chip-group .dsh-agu-chip {\n    flex: 1 0 auto;\n    text-align: center;\n    padding: 0 7px;\n  }\n\n  .dsh-agu-date-range {\n    width: 100%;\n  }\n\n  .dsh-agu-date-range .dsh-agu-input {\n    flex: 1 1 135px;\n    min-width: 0;\n  }\n\n  .dsh-agu-filter-select {\n    flex: 1 1 calc(50% - 4px);\n    min-width: 0;\n  }\n\n  .dsh-agu-filter-search {\n    flex: 1 1 100%;\n    width: 100% !important;\n  }\n\n  .dsh-agu-card-controls {\n    width: 100%;\n  }\n\n  .dsh-agu-card-controls .dsh-agu-filter-search {\n    flex: 1 1 100%;\n  }\n\n  .dsh-agu-card-controls .dsh-agu-select {\n    flex: 1 1 140px;\n  }\n\n  .dsh-agu-kpi-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    gap: 8px;\n  }\n\n  .dsh-agu-kpi-wide {\n    grid-column: 1 / -1;\n    order: -1;\n  }\n\n  .dsh-agu-kpi-val,\n  .dsh-agu-kpi-val-md {\n    font-size: 17px;\n  }\n\n  .dsh-agu-kpi-label {\n    font-size: 11.5px;\n    margin-bottom: 4px;\n  }\n\n  .dsh-agu-kpi-sub {\n    font-size: 11px;\n  }\n\n  .dsh-agu-quota-pool-grid {\n    grid-template-columns: minmax(0, 1fr);\n    gap: 10px;\n  }\n\n  .dsh-agu-form-row:not(.dsh-agu-form-row-toggle) {\n    flex-direction: column;\n    align-items: stretch;\n    gap: 8px;\n  }\n\n  .dsh-agu-form-copy {\n    flex: none;\n  }\n\n  .dsh-agu-form-controls {\n    width: 100%;\n  }\n\n  .dsh-agu-form-controls .dsh-agu-select,\n  .dsh-agu-form-row:not(.dsh-agu-form-row-toggle) > .dsh-agu-select {\n    flex: 1 1 160px;\n    width: 100%;\n  }\n\n  .dsh-agu-input-path {\n    width: 100%;\n  }\n\n  .dsh-agu-settings-head .dsh-agu-btn {\n    width: 100%;\n  }\n}\n\n/* Composer dock compact layout on narrow viewports */\n@media (max-width: 600px) {\n  [data-composer-dock]:has([data-agy-dock-active=\"true\"]) {\n    gap: 4px;\n  }\n\n  .dsh-agu-pill-btn {\n    padding: 0 5px;\n    gap: 4px;\n    font-size: 11.5px;\n    min-height: 26px;\n  }\n}\n\n@media (max-width: 480px) {\n  [data-composer-dock]:has([data-agy-dock-active=\"true\"]) {\n    flex-wrap: wrap;\n    row-gap: 2px;\n  }\n\n  .dsh-agu-pill-extra {\n    display: none;\n  }\n\n  .dsh-agu-popover {\n    padding: 11px 12px;\n  }\n\n  .dsh-agu-dl {\n    grid-template-columns: minmax(80px, 50%) minmax(0, 1fr);\n    gap: 5px 10px;\n  }\n\n  .dsh-agu-mcard-stats-3 {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n/* Touch / coarse pointer ergonomics (prevents iOS Safari auto-zoom on <16px inputs) */\n@media (pointer: coarse) {\n  .dsh-agu-input,\n  .dsh-agu-select {\n    font-size: 16px;\n    height: 36px;\n  }\n\n  .dsh-agu-input-num {\n    width: 120px;\n  }\n\n  .dsh-agu-check-label {\n    min-height: 36px;\n  }\n\n  .dsh-agu-check-label input[type=\"checkbox\"],\n  .dsh-agu-form-row-toggle input[type=\"checkbox\"] {\n    width: 18px;\n    height: 18px;\n  }\n\n  .dsh-agu-btn {\n    min-height: 34px;\n  }\n\n  .dsh-agu-btn-sm {\n    min-height: 32px;\n    padding: 5px 10px;\n  }\n\n  .dsh-agu-chip {\n    height: 32px;\n  }\n\n  .dsh-agu-pill-btn {\n    height: auto;\n    min-height: 32px;\n  }\n\n  .dsh-agu-side-group-head {\n    min-height: 40px;\n  }\n\n  .dsh-agu-legend-btn {\n    min-height: 28px;\n    padding: 4px 6px;\n  }\n\n  .dsh-agu-mcard-link {\n    min-height: 28px;\n  }\n}\n";

// --- rpc.js ---
function createUsageRpc() {
  const PACKAGE = 'dsh-antigravity-usage'
  const SERVICE = 'antigravityUsage'
  const PROVIDER = 'antigravity'

  const isZh = () => typeof navigator !== 'undefined' && /^zh/i.test(navigator.language || '')
  const t = (en, cn) => (isZh() ? cn : en)

  function codec(symbol, parse) {
    return { mode: 'strict', typeSymbol: `${PACKAGE}#${symbol}`, create: () => ({ parse }) }
  }
  const anyObject = (v) => {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) throw new TypeError('Invalid usage payload')
    return v
  }
  const optionalObject = (v) => (v === undefined || v === null ? undefined : anyObject(v))

  const DESCRIPTORS = [
    { id: `${PACKAGE}#${SERVICE}/overview`, service: SERVICE, namespace: SERVICE, method: 'overview', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('OverviewQuery', optionalObject) }], result: codec('OverviewResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/quota`, service: SERVICE, namespace: SERVICE, method: 'quota', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('QuotaRequest', optionalObject) }], result: codec('QuotaResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/modelsAndSpeed`, service: SERVICE, namespace: SERVICE, method: 'modelsAndSpeed', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('ModelsSpeedQuery', optionalObject) }], result: codec('ModelsSpeedResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/requests`, service: SERVICE, namespace: SERVICE, method: 'requests', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('RequestsQuery', optionalObject) }], result: codec('RequestsResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/sessionDock`, service: SERVICE, namespace: SERVICE, method: 'sessionDock', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec('SessionRequest', anyObject) }], result: codec('SessionDockResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/sessionContextDetail`, service: SERVICE, namespace: SERVICE, method: 'sessionContextDetail', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec('SessionRequest', anyObject) }], result: codec('SessionContextDetailResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/getSettings`, service: SERVICE, namespace: SERVICE, method: 'getSettings', invocation: { kind: 'direct' }, parameters: [], result: codec('SettingsResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/saveSettings`, service: SERVICE, namespace: SERVICE, method: 'saveSettings', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: false, codec: codec('SettingsPatch', anyObject) }], result: codec('SettingsResponse', anyObject) },
    { id: `${PACKAGE}#${SERVICE}/rebuildIndex`, service: SERVICE, namespace: SERVICE, method: 'rebuildIndex', invocation: { kind: 'direct' }, parameters: [{ name: 'request', wire: 'request', source: 'json', acceptsUndefined: true, codec: codec('RebuildRequest', optionalObject) }], result: codec('RebuildResponse', anyObject) },
  ]

  const isEnvelope = (res) =>
    res !== null &&
    typeof res === 'object' &&
    'ok' in res &&
    (res.ok === true ? 'value' in res : res.error !== null && typeof res.error === 'object')

  function unwrap(res) {
    if (isEnvelope(res)) {
      if (res.ok) return res.value
      throw new Error((res.error && res.error.message) || 'unknown error')
    }
    return res
  }

  function makeClient(scope, isStopped = () => false) {
    const call = async (method, ...args) => {
      const deadline = Date.now() + 20_000
      for (;;) {
        if (isStopped()) throw new Error('Usage client disposed')
        const svc = scope.get(`remote.${SERVICE}`)
        if (svc && typeof svc[method] === 'function') {
          return unwrap(await svc[method](...args))
        }
        if (Date.now() >= deadline) {
          throw new Error(t('Usage service is not ready', '用量统计服务尚未就绪'))
        }
        await new Promise((r) => setTimeout(r, 350))
      }
    }

    return {
      overview: (q) => call('overview', q || {}),
      quota: (force) => call('quota', force === true ? { force: true } : {}),
      modelsAndSpeed: (q) => call('modelsAndSpeed', q || {}),
      requests: (q) => call('requests', q || {}),
      sessionDock: (sessionId) => call('sessionDock', { sessionId }),
      sessionContextDetail: (sessionId) => call('sessionContextDetail', { sessionId }),
      getSettings: () => call('getSettings'),
      saveSettings: (patch) => call('saveSettings', patch),
      rebuildIndex: () => call('rebuildIndex', {}),
    }
  }

  // Formatting utilities
  const fmtTokens = (n) => {
    const v = Number(n) || 0
    if (v < 1000) return String(Math.round(v))
    if (v < 1_000_000) {
      const k = v / 1000
      return `${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}K`
    }
    if (v < 1_000_000_000) {
      const m = v / 1_000_000
      return `${m >= 100 ? Math.round(m) : Math.round(m * 10) / 10}M`
    }
    const b = v / 1_000_000_000
    return `${Math.round(b * 100) / 100}B`
  }

  const fmtExact = (n) => (Number(n) || 0).toLocaleString()

  const fmtDuration = (ms) => {
    const v = Math.max(0, Number(ms) || 0)
    if (v < 1000) return `${Math.round(v)}ms`
    const s = v / 1000
    if (s < 60) return `${Math.round(s * 10) / 10}s`
    const whole = Math.round(s)
    const m = Math.floor(whole / 60)
    const rem = whole % 60
    if (m < 60) return `${m}m${rem}s`
    const hr = Math.floor(m / 60)
    return `${hr}h${m % 60}m`
  }

  const fmtMoney = (usd, symbol = '$', rate = 1) => {
    const v = (Number(usd) || 0) * (Number(rate) || 1)
    if (Math.abs(v) < 0.01 && v !== 0) return `${symbol}${v.toFixed(4)}`
    return `${symbol}${v.toFixed(2)}`
  }

  const fmtTime = (ms) => {
    if (!ms) return '—'
    try {
      const d = new Date(ms)
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      const dd = String(d.getDate()).padStart(2, '0')
      const hh = String(d.getHours()).padStart(2, '0')
      const mi = String(d.getMinutes()).padStart(2, '0')
      return `${mm}-${dd} ${hh}:${mi}`
    } catch {
      return '—'
    }
  }

  const fmtCountdown = (iso) => {
    if (!iso) return ''
    const diff = Date.parse(iso) - Date.now()
    if (!Number.isFinite(diff)) return ''
    if (diff <= 0) return t('resetting', '即将重置')
    const mins = Math.max(1, Math.round(diff / 60_000))
    const hrs = Math.floor(mins / 60)
    const remM = mins % 60
    if (hrs >= 24) return t(`${Math.floor(hrs / 24)}d ${hrs % 24}h`, `${Math.floor(hrs / 24)}天${hrs % 24}小时`)
    return t(`${hrs}h ${remM}m`, `${hrs}小时${remM}分`)
  }

  const GROUP_COLORS = {
    system: '#6366f1',
    tools: '#f59e0b',
    mcp_tools: '#ec4899',
    subagents: '#14b8a6',
    skills: '#8b5cf6',
    chat_messages: '#3b82f6',
    user_messages: '#0ea5e9',
    unspecified: '#94a3b8',
  }

  const groupColor = (key, idx = 0) => {
    if (GROUP_COLORS[key]) return GROUP_COLORS[key]
    const palette = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b']
    return palette[idx % palette.length]
  }

  const DEGRADE_LABELS = {
    context_truncated: () => t('128K Truncated', '128K 截断'),
    cache_cliff: () => t('Cache Cliff', '缓存断崖'),
    fast_decode: () => t('Fast Decode', '解码过快'),
    block_cache: () => t('2048 Block Cache', '2048 块缓存'),
    shallow_thought: () => t('Zero Thought', '零思考'),
  }

  const degradeLabel = (kind) => (DEGRADE_LABELS[kind] ? DEGRADE_LABELS[kind]() : kind)

  const sourceBadge = (source) => {
    if (source === 'dsh-acp') return { text: 'DSH-Antigravity', cls: 'dsh-agu-badge dsh-agu-badge-acp' }
    if (source === 'dsh-other') return { text: t('DSH Other', 'DSH 其他'), cls: 'dsh-agu-badge dsh-agu-badge-other' }
    return { text: 'agy CLI', cls: 'dsh-agu-badge dsh-agu-badge-cli' }
  }

  const CURRENCY_META = {
    USD: { symbol: '$', rate: 1 },
    CNY: { symbol: '¥', rate: 7.25 },
    EUR: { symbol: '€', rate: 0.92 },
    JPY: { symbol: '¥', rate: 154 },
    GBP: { symbol: '£', rate: 0.79 },
    HKD: { symbol: 'HK$', rate: 7.78 },
    TWD: { symbol: 'NT$', rate: 32.5 },
  }

  function ensureStyles() {
    if (typeof document === 'undefined') return () => {}
    const id = 'dsh-antigravity-usage-styles'
    let el = document.getElementById(id)
    if (!el) {
      el = document.createElement('style')
      el.id = id
      el.textContent = CLIENT_CSS
      document.head.appendChild(el)
    }
    return () => {
      if (el && el.parentNode) el.parentNode.removeChild(el)
    }
  }

  function createUseIsMobile(React) {
    return function useIsMobile(maxWidth = 767) {
      const query = `(max-width: ${maxWidth}px)`
      const getMatches = () => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
        try {
          return Boolean(window.matchMedia(query).matches)
        } catch {
          return false
        }
      }
      const [isMobile, setIsMobile] = React.useState(getMatches)
      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        let mql
        try {
          mql = window.matchMedia(query)
        } catch {
          return undefined
        }
        setIsMobile(Boolean(mql.matches))
        const onChange = (e) => setIsMobile(Boolean(e && 'matches' in e ? e.matches : mql.matches))
        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', onChange)
          return () => mql.removeEventListener('change', onChange)
        }
        if (typeof mql.addListener === 'function') {
          mql.addListener(onChange)
          return () => mql.removeListener(onChange)
        }
        return undefined
      }, [query])
      return isMobile
    }
  }

  return {
    PACKAGE,
    SERVICE,
    PROVIDER,
    DESCRIPTORS,
    t,
    makeClient,
    fmtTokens,
    fmtExact,
    fmtDuration,
    fmtMoney,
    fmtTime,
    fmtCountdown,
    groupColor,
    degradeLabel,
    sourceBadge,
    CURRENCY_META,
    ensureStyles,
    createUseIsMobile,
  }
}


// --- charts.js ---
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


// --- dock.js ---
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


// --- context-panel.js ---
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


// --- page-overview.js ---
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


// --- page-quota.js ---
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


// --- page-models-speed.js ---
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


// --- page-requests.js ---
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


// --- settings.js ---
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


// --- main.js ---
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


})();
