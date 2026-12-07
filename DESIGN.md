# `dsh-antigravity-usage` —— DeepSeek Harness (DSH) Antigravity 用量统计插件设计规格书

> 本文档沉淀了针对 `deepseek-harness`、`dsh-llm-antigravity-acp`、`antigravity-context-viewer` 及典型 Linux DSH Web 部署环境的调研结果、功能边界与技术架构规范（已脱敏，不含任何个人服务器路径或私密配置）。

---

## 1. 项目定位与核心原则

- **插件名称**：`dsh-antigravity-usage`
- **插件形态**：独立的 DSH Bundle 插件（通过 `dsh plugin --profile web add <路径或包名>` 安装），与 `dsh-llm-antigravity-acp` **完全解耦、互不修改对方源码**，避免升级 `dsh-llm-antigravity-acp` 时产生冲突。
- **核心目标**：
  1. 在 DSH 页面中补齐 **跨会话历史用量统计中心**（总览/热力图/趋势/项目排行/会话列表、多账号多池额度看板及 5h/周 Token 与 API 美元额度估算、按模型统计与套餐 ROI、本机实测速度对比、逐条请求明细与降级诊断）。
  2. 在使用 `dsh-llm-antigravity-acp` 调用 Antigravity 模型时，**用真实 `gen_metadata` 数据精准顶替 DSH 聊天输入框底部栏统计与上下文圆圈**（点击圆圈可展开右侧边栏深度上下文面板）；**切换到任何非 Antigravity 外部模型时，100% 保持 DSH 原生底部栏与原生上下文圆圈，零侵入、不生效**。
  3. 数据源口径采用 **方案 A**：以 DSH 内的 Antigravity（ACP）深度数据为核心，同时兼容统计 DSH 中使用的其他模型（如 DeepSeek / OpenAI 兼容模型等），并提供设置开关可选合并本机独立 `agy` CLI（`~/.gemini/antigravity-cli`）的历史记录与额度消耗，页面支持按来源切换筛选。

---

## 2. 运行环境与设计约束

| 维度 | 目标运行环境 | 对插件实现的要求 |
|---|---|---|
| 操作系统与运行方式 | Linux 服务器，systemd 运行 `dsh web`（如 `127.0.0.1:3080` + 反向代理 `https://<your-dsh-domain>`） | 专注 Linux 路径与只读 SQLite 扫描，无桌面端二进制魔改 |
| DSH 版本 | `@deepseek-ai/dsh@0.2.2-rc.x` | `package.json` 声明 `"engines": { "node": ">=22.19", "dsh": ">=0.2.0-rc.1 <0.3.0-0" }`，兼容 0.2.x 版本门禁 |
| Node 版本 | Node.js `>= 22.19`（实测 `v24.x LTS`） | 直接使用内置 `node:sqlite`（`DatabaseSync`），零 native addon、零第三方运行时依赖 |
| `DSH_HOME` | 由环境变量 `DSH_HOME` 传入（兜底 `~/.dsh`） | 插件自有持久化数据写入 `$DSH_HOME/data/dsh-antigravity-usage/`（原子写 JSON，不依赖受白名单限制的 DSH 第三方 settings 写入接口） |
| **低内存红线** | **适配 `MemoryMax=1500M` / `MemoryHigh=1200M` 等受限容器/VPS** | 流式逐库/逐行增量解析 SQLite，绝不常驻大 Protobuf 缓冲（单条 `gen_metadata` 可达 1.44 MB）；仅打开单会话右侧面板时按需解码最新 7/8 分组子项；DSH 历史会话采用后台小批慢扫（不阻塞冷启动）；**绝不私自拉起额外 `agy` 子进程** |
| ACP 插件联动 | `dsh-llm-antigravity-acp`（可选注入 `ctx.antigravityAcp`） | 额度查询严格复用 `ctx.antigravityAcp.quota()` 单飞缓存；`native` 模式下 `agy` 内部执行工具调用，必须从 `agy` SQLite 提取真实步数、LLM/工具耗时与上下文分段 |
| 外部模型兼容性 | DSH 内任意非 `antigravity` Provider | 底部栏顶替逻辑严格判断 `provider === 'antigravity'`，使用外部模型时绝不触发顶替 |

---

## 3. 功能范围与设计边界

### 3.1 核心功能

#### A 组：聊天输入框底部栏精准顶替（仅 `provider === 'antigravity'` 生效）
- **`A1` 真实活动 / 耗时 / 速度胶囊**（顶替原生 `ActivityPill`）
  - 从当前会话对应的 `agy` SQLite 读取真实轮次、内部模型调用步数、真实 LLM 耗时、内部工具执行耗时、平均 TTFT、纯流式 & 端到端 tok/s；点击弹出完整耗时明细浮层。
- **`A2` 真实 Token / 缓存命中率胶囊**（顶替原生 `UsagePill`）
  - 展示当前会话真实累计 Token 总量与缓存命中率；点击弹窗展示新增输入、缓存读、缓存写、输出、思考 Token、预估 API 参考费用，以及当前会话是否出现过 ACP 降级线路信号。
- **`A3` 真实上下文圆圈**（顶替原生 `ContextMeter`）
  - 圆环进度条展示 `gen_metadata` 真实上下文占用 %（`used / effectiveContextWindow`）；点击弹出精简版官方 7/8 分组构成速览浮层，并在浮层内提供两个快捷入口按钮：「在右侧边栏展开详情（打开 G 组面板）」与「打开用量统计中心（跳转 B 组全屏页）」。

#### G 组：右侧边栏单会话深度上下文面板（从底部圆圈 `A3` 打开）
- **`G1` 官方 7/8 分组上下文构成条 & 子项钻取**
  - 展示 `gen_metadata` 的官方分组（`System Prompt`、`Tools`、`Mcp Tools`、`Subagents`、`Skills`、`Chat Messages`、`Unspecified` 等）彩色堆叠比例条 + 图例（支持 `hoverKey` 悬停高亮联动）；点击任意分组展开内部按 Token 降序排列的子项明细列表，支持关键词搜索过滤与单条占比进度条。
  - 若当前会话无 `agy` SQLite（如非 ACP 会话或极早期会话），平滑降级回退到 DSH 会话事件统计，不空白不报错。
- **`G3` 简化版单会话上下文变化时间线**
  - 自适应宽度的轻量 SVG 折线图，按步数展示当前会话上下文占用变化曲线、每步 Token 增量与缓存命中率，标出压缩下降点与降级路由标记；鼠标悬停显示该步完整指标。

#### B 组：左侧导航入口 → 中央全屏「用量统计中心」· Tab 1「总览」
- **`B1` 顶部多维筛选栏 + 核心 KPI 总览卡**
  - 筛选维度：时间范围（今天 / 近 7 天 / 近 30 天 / 本月 / 今年 / 全部 / 自定义起止日期）、来源（全部 / DSH-Antigravity / DSH 其他模型 / 本机独立 `agy` CLI）、账号、模型。
  - 核心 KPI 卡：总会话数、总 Token（含新增输入 / 缓存读 / 输出构成条）、缓存命中率、API 等效参考费用（及缓存节省金额）、总模型调用次数、活跃时长。
  - **`B8`（简化版）**：在「今日 Token」KPI 卡下方附一行轻量小字显示较昨日同比变化。
- **`B2` 活跃度日历热力图（7×52 GitHub 风格）**
  - 按天展示过去一年活跃度网格，支持切换指标（Token / 会话数 / 请求数 / 参考费用），内置适配 DSH 深浅主题的 5 档色阶；点击任意日期联动筛选下方列表。
- **`B4`（简化版）自适应趋势柱图**
  - 跟随顶部时间范围筛选的单一自适应趋势柱图（短周期按日、长周期自动按周或按月聚合），支持在「Token 消耗 / 参考费用」之间切换。
- **`B6`（简化版）项目 / 工作区消耗排行**
  - 汇总各工作区/项目目录的 Token 消耗、会话数、调用次数与占比条。
- **`B7` 全量历史会话档案表**
  - 支持关键词搜索、按最近更新 / Token 总量 / 当前上下文 / 预估费用排序、分页浏览；点击仍在活跃列表中的 DSH 会话行直接跳回该对话。

#### C 组：用量统计中心 · Tab 2「额度看板」
- **`C1` 多账号 × 全模型池额度看板（含 5h & 每周可用 Token 与 API 美元额度估算、Pace）**
  - 复用 `ctx.antigravityAcp.accounts()` + `ctx.antigravityAcp.quota()`，同屏展示全部账号的 `Gemini` / `Argon` / `Claude & GPT` 额度池：
    - 5 小时 & 每周剩余百分比、10 阶动态语义色条、≤10% 低额度红警、重置倒计时；
    - **5h & 每周可用 Token 容量估算**与 **API 预估美元额度（`$`）**（基于本地账本本周期真实消耗与内置 API 单价 ÷ 本周期已用额度比例，附防补录尖峰保护与跨周期校准落盘，纯本地计算、零额外 `agy` 进程开销）；
    - **消耗速率（Pace）评估**（对比剩余额度比例与剩余时间比例：充裕 / 均衡 / 偏快 / 消耗过快，并预测耗尽时间）；
    - 手动一键「刷新额度」按钮（走 ACP 插件缓存/单飞锁，不后台高频轮询）。

#### D 组 + F 组：用量统计中心 · Tab 3「模型与速度」
- **`D1` 按模型 Token 构成与缓存省钱收益表**
  - 按模型维度统计调用次数、新增输入、缓存读、缓存写、输出、思考 Token、缓存命中率、API 等效参考费用、缓存节省金额。
- **`D2` 订阅套餐成本 & 回本倍率（ROI）对账**
  - 使用**内置静态参考单价表**（见 §4.4）计算等效 API 费用；提供下拉框选择订阅套餐（Free / Pro / Ultra / 自定义月费）与币种（USD / CNY 等），展示本月 API 等效价值、订阅成本、回本倍率与净省金额。
- **`F1` 本机实测速度速览**
  - 按 `(模型, 思考档位)` 分组对比：纯流式输出速度（`streamTps`）、端到端输出速度（`wallTps`）、首字延迟 TTFT（P50 / 均值 / P90）、有效样本数，配横向可视化对比条与排序切换，支持一键复制 Markdown 评测表。

#### E 组：用量统计中心 · Tab 4「请求明细」
- **`E1` 逐条模型请求明细表**
  - 逐条展示每次 LLM 调用：时间、所属会话、来源、模型与思考档位、账号、新增输入 / 缓存读 / 输出 / 思考 Token、缓存命中率、预估费用与缓存省钱额、TTFT、流式/端到端 tok/s、总耗时；支持筛选、排序、分页与单行展开详情。
- **`E2` ACP 5 维降级线路诊断标签**
  - 对 Gemini 4 旗舰（Hydrogen / Neon / Carbon / Argon）执行 5 维指纹判定（`context_truncated` 128K 截断、`cache_cliff` 缓存断崖、`fast_decode` 解码过快、`block_cache` 2048 块缓存、`shallow_thought` 高档零思考），在请求明细行和底部栏胶囊中醒目标注。

#### H 组：底层持久化与设置
- **`H1` 低内存增量索引引擎 + 磁盘归档账本**
  - 数据文件存于 `$DSH_HOME/data/dsh-antigravity-usage/`（原子临时文件 + rename 写入）：
    - `archive-v1.json`：按文件签名 `(size, mtimeMs, walSize, walMtimeMs)` 增量缓存每个会话 DB / DSH 会话的精简统计与调用摘要，旧会话库被清理后历史累计不丢失。
    - `quota-calibration.json`：各账号 × 额度池 × 窗口（5h/weekly）的 Token 与 USD 容量校准状态（随统计口径变化自动重置）。
    - `settings.json`：用户配置（是否合并本机独立 `agy` CLI 目录、订阅套餐/月费/币种/汇率等）。
- **`H2` DSH 设置页独立配置区**（`settings.section`）
  - 开关「合并本机独立 `agy` CLI 历史（`~/.gemini/antigravity-cli`）」、订阅套餐与币种设置、账本状态概览（已索引库数量/缓存大小/最后扫描时间）与「强制重建缓存」按钮。

---

### 3.2 刻意裁剪的非目标范围

为保持插件轻量、低内存、零侵入，不纳入以下重型或桌面端专属功能：
- 自定义 RGB 热力图调色器、月度艺术波形图、工具/命令/技能负载排行、独立昨日对比卡片、单任务额度追踪；
- 国家国旗/3D 滚轮币种选择器、自定义单价编辑器与在线拉取远程价格表；
- 14 视角深度速度实验室、Treemap 面积图、泳道图/子代理拓扑图、自由拖拽仪表板、会话导出；
- 桌面端二进制改盘 / ASAR / CDP 注入 / 代理魔改 / 跨平台桌面探测；
- 不往 `conversation.view` 顶部栏新增页签。

---

## 4. 数据源与核心解析规范

### 4.1 数据源 1：可选注入 `ctx.antigravityAcp`（Host 侧）

本插件在 Host 侧通过 `ctx.inject(['antigravityAcp'], ...)` **可选注入**（即使 ACP 插件未安装或停用，本插件仍能正常启动并展示历史与 DSH 其他模型统计）：

- `antigravityAcp.status()` → 运行时状态（`home`、`contextWindow`、`accounts` 等）
- `antigravityAcp.accounts()` → `Promise<AccountStatus[]>`
- `antigravityAcp.quota(request?)` → `Promise<QuotaSnapshot>`（`groups`: `gemini` / `argon` / `claude`，`buckets`: `5h` / `weekly`）
  - 注意：`5h` 窗口且 `!resetTime` 或 `disabled === true` 表示 5h 窗因周额度耗尽而暂停，不可显示为 100% 可用。

### 4.2 数据源 2：`agy` 本地 SQLite 会话库与 Protobuf Wire Schema

#### 路径发现规则
1. 来自 `antigravityAcp.status().accounts` 中每个账号的 `<account.geminiDir>/agy/conversations/*.db`；
2. 兜底扫描 `$DSH_HOME/cache/antigravity-acp/agy/conversations/*.db` 及 `$DSH_HOME/cache/antigravity-acp/accounts/*/gemini/agy/conversations/*.db`；
3. 读取 `<primaryHome>/session-index.json`，将 `dshSessionId` 精确关联到 `acpSessionId` 与 `accountId`；
4. 若用户在设置中开启「合并本机独立 `agy` CLI 历史」，额外扫描 `<localAgyCliDir>/conversations/*.db` 与 `<localAgyCliDir>/agy/conversations/*.db`（来源标记为 `'cli'`，按 UUID 去重），并读取 `<localAgyCliDir>/conversation_summaries.db` 补全会话标题与工作区路径，同时在额度校准时归属至本机系统账号。

#### SQLite 安全只读策略（零锁冲突）
对每个 `.db` 文件先 `stat` 计算缓存签名 `sig = "${size}:${mtimeMs}:${walSize}:${walMtimeMs}"`：
- `size === 0` → 正在建库初始化，跳过；
- `!hasWal || walSize === 0` → 以 `file:<encodedPath>?immutable=1` 只读打开；
- `hasWal && hasShm` → 以 `file:<encodedPath>?mode=ro` 只读打开；
- `hasWal && !hasShm` → 跳过本次（防止干扰活跃写入）；
- 使用 `DatabaseSync(uri, { readOnly: true, timeout: 100 })` + `stmt.iterate()` 流式读取，用完立刻 `close()`。

#### Protobuf Wire Schema（基于 `agy` 1.5.x 实测）

1. **表 `gen_metadata (idx, data, size)`** —— 实时精准账单 + 真实上下文分段（主源）：
   - 顶层 `field 2`（varint 或 packed varints）：`stepIndices: number[]`（关联 `steps.idx` 获取绝对时间戳）
   - 顶层 `field 1`（length-delimited `chat_model`）：
     - `f3` (varint)：`chatModelEnum`
     - `f4` (submessage `ModelUsageStats`)：
       - `f1`：`modelEnum`，`f2`：`inputTokens`，`f3`：`outputTokens`（含思考+正文），`f4`：`cachedWriteTokens`，`f5`：`cachedReadTokens`，`f7`：`responseId`，`f9`：`thoughtTokens`，`f10`：`textOutTokens`
     - `f9` → `f10`（`context_window_metadata`）：
       - `f1`：`usedTokens`，`f2|f4`：`maxTokens`
       - `f3`（`breakdown`）→ repeated `f1` (group)：`f1` label，`f4`（或回退 `f3`）group tokens，`f5` repeated child `{ f1: label, f3|f4: tokens }`（限流最多 20 组、每组 120 项防内存膨胀）
     - `f11` (Duration)：`ttftSeconds`；`f12` (Duration)：`streamSeconds`（`wallSeconds = ttftSeconds + streamSeconds`）
     - `f19` (string)：`rawModel`；`f21` (string)：`label`

2. **表 `steps (idx, step_type, status, metadata, ...)`** —— 绝对时间戳、用户轮次（`step_type = 14`）、工具耗时与旧版兜底：
   - `steps.metadata`：`f1` `startSec`、`f6` `firstSec`、`f7` `endSec`、`f9` 旧版兜底 `ModelUsageStats`（`step_type = 15 AND status = 3`）。
   - `llmMs = Σ wallSeconds * 1000`，非模型已完成步骤区间汇总为真实 `toolMs`。

### 4.3 数据源 3：DSH 原生持久化会话（`ctx.sessionPersistence`）

- 增量读取变更的会话（按 `revision` 缓存），冷启动仅前台扫描少量最新会话，其余由后台定时小批补扫（每批最多 5 个、限时 350ms、间隔 150ms），不阻塞 UI。
- **去重合并规则**：绑定了 `acpSessionId` 且 `.db` 可读的会话，Antigravity 步骤以 `agy` SQLite 为准，同时复用 DSH 的标题、项目路径与压缩标记；非 Antigravity 模型步骤直接采用 DSH `sessionPersistence` 记录（来源 `'dsh-other'`）。

### 4.4 内置静态参考定价表与核心算法

#### 内置静态参考定价（USD / 1M tokens）

| 模型匹配键 | 新增输入 | 输出（含思考） | 缓存读取 | 备注 |
|---|---|---|---|---|
| `gemini-4-hydrogen` | `$1.50` | `$7.50` | `$0.075` | 含 Low/Medium/High/XHigh |
| `gemini-4-neon` | `$3.00` | `$15.00` | `$0.15` | 含各思考档位 |
| `gemini-4-carbon` | `$4.00` | `$20.00` | `$0.20` | 2026-12-01 起（此前 `$2/$10/$0.10`） |
| `gemini-4-argon` | `$4.00` | `$20.00` | `$0.20` | 2026-12-01 起（此前 `$2/$10/$0.10`） |
| `gemini-3.8-flash` | `$0.75` | `$3.75` | `$0.075` | 2027-01-01 起 `$1.50/$7.50/$0.15` |
| `gemini-3.1-pro` | `$2.00` (>200K `$4.00`) | `$12.00` (>200K `$18.00`) | `$0.20` (>200K `$0.40`) | 分段阶梯 |
| `gemini-3.5-flash-lite` | `$0.30` | `$2.50` | `$0.03` | — |
| `gemini-2.5-pro` | `$1.25` (>200K `$2.50`) | `$10.00` (>200K `$15.00`) | `$0.125` (>200K `$0.25`) | 分段阶梯 |
| `claude-opus-5-5` / `claude-opus-4-6` | `$4.00` | `$20.00` | `$0.20` | — |
| `claude-sonnet-5-5` / `claude-sonnet-4-6` | `$2.00` | `$10.00` | `$0.10` | — |
| `gpt-oss-120b` | `$0.30` | `$1.20` | `$0.03` | — |
| `deepseek` | `$0.27` | `$1.10` | `$0.07` | 参考估算 |

#### 5h & 每周可用 Token 与 API 美元额度估算算法
- 窗口时长：`5h = 5 * 3600_000 ms`，`weekly = 7 * 86400_000 ms`。
- 汇总 `[effectiveStartMs, nowMs]` 内对应账号与额度池的本机总消耗 `cycleTokensUsed` 与内置 API 计费 `cycleCostUsd`。
- 在本机覆盖完整周期且已用比例 `usedFraction >= 0.02` 时，以 `cycleTokensUsed / usedFraction` 和 `cycleCostUsd / usedFraction` 同步校准满额 Token 与满额 API 美元额度，再乘以 `remainingFraction` 得到剩余预估；增量校准（Method A）具备防补录尖峰保护，切换 `mergeLocalAgyCli` 口径或重建索引时自动重置锚点。

#### ACP 5 维降级线路指纹
仅对 Gemini 4 旗舰非零账单步骤判定：`context_truncated`（128K 截断，单独即判降级）、`cache_cliff`（缓存断崖）、`fast_decode`（解码过快）、`block_cache`（2048 块缓存）、`shallow_thought`（高档零思考）；命中 `context_truncated` 或命中 ≥2 项即标记 `degraded = true`。

---

## 5. DSH 插件集成与 UI 架构规范

- **包入口**：`main: "lib/index.js"`，`exports["./client"]: "./lib/client.js"`，`dsh.bundle.patch: "./cordis.patch.yml"`。
- **Host ↔ Client RPC**：注册 `TypertRemoteService`（命名空间 `antigravityUsage`），提供 `overview`、`quota`、`modelsAndSpeed`、`requests`、`sessionDock`、`sessionContextDetail`、`getSettings`、`saveSettings`、`rebuildIndex` 共 9 个方法。
- **聊天底部栏条件顶替**：订阅当前会话 `modelDirectories.directoryFor(sessionId).store.getSnapshot()`：
  - `provider !== 'antigravity'` 时直接 `return null`，原生 `ActivityPill`、`UsagePill` 与 `ContextMeter` 100% 保持原样；
  - `provider === 'antigravity'` 时渲染 `[data-agy-dock-active="true"]`，配合精确 `:has()` 作用域样式无缝替换为真实 `A1` / `A2` / `A3`。
- **全屏页与侧边栏**：注册 `sidebar.panellist`、`main`、`settings.section`、`sidebarRightTabs`、`sidebar.right.pane.tab`、`sidebar.right.pane.tab.title`。

---

## 6. 目录结构

```text
dsh-antigravity-usage/
├── README.md                        # 项目说明与安装指南
├── DESIGN.md                        # 设计规格书（本文件）
├── package.json                     # dsh.bundle + dsh.client + engines + scripts
├── cordis.patch.yml                 # DSH bundle 挂载声明
├── tsconfig.json                    # Host 侧 TS 编译配置
├── icon.svg                         # 插件图标
├── scripts/
│   └── build.mjs                    # 编译 Host TS -> lib/*.js 并组装 Client -> lib/client.js
├── src/
│   ├── index.ts                     # Cordis Host 插件入口
│   ├── types.ts                     # Host/Client 共享数据结构类型定义
│   ├── storage.ts                   # 原子 JSON 读写与 `$DSH_HOME/data/dsh-antigravity-usage/`
│   ├── protobuf.ts                  # 零依赖 Protobuf 解析（gen_metadata + steps + breakdown）
│   ├── agy-db.ts                    # SQLite 安全只读流式读取与工具耗时计算
│   ├── degrade.ts                   # Gemini 4 旗舰 5 维降级线路指纹评估
│   ├── pricing.ts                   # 内置静态参考定价表、缓存省钱额、订阅 ROI 计算
│   ├── quota-estimate.ts            # 5h/周额度 Token 与 API 美元额度校准、Pace 速率评估
│   ├── dsh-sessions.ts              # 读取 DSH sessionPersistence
│   ├── indexer.ts                   # 低内存增量索引引擎（ACP DB + DSH 会话 + 可选本机 CLI）
│   ├── aggregator.ts                # 总览/热力图/趋势/项目排行/模型与速度/请求明细聚合
│   ├── remote.ts                    # TypertRemoteService `antigravityUsage` 注册
│   └── client/                      # Browser 侧源码（由 build.mjs 组装为 lib/client.js）
│       ├── styles.css
│       ├── rpc.js
│       ├── charts.js
│       ├── dock.js
│       ├── context-panel.js
│       ├── page-overview.js
│       ├── page-quota.js
│       ├── page-models-speed.js
│       ├── page-requests.js
│       ├── settings.js
│       └── main.js
├── lib/                             # 编译产物（开箱即用，也可由 `npm run build` 重新生成）
└── tests/
    ├── protobuf-db.test.mjs
    ├── pricing-quota.test.mjs
    ├── degrade.test.mjs
    ├── indexer-aggregator.test.mjs
    └── client-dock.test.mjs
```
