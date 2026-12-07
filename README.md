# dsh-antigravity-usage

Standalone usage analytics, quota dashboard, and context inspector bundle plugin for **DeepSeek Harness (DSH `0.2.x`)** + **Antigravity ACP (`dsh-llm-antigravity-acp`)**.

零外部运行时依赖、与 `dsh-llm-antigravity-acp` 完全解耦的 DSH 用量统计与上下文分析插件。直接通过 Node.js 内置 `node:sqlite` 以只读流式方式解析 `agy` 本地会话数据库与 DSH 持久化会话，低内存安全运行。

---

## 核心特性

- **聊天底部栏精准顶替（仅 Antigravity 生效）**
  - 仅在当前会话所选模型的 `provider === 'antigravity'` 时激活；切换到其他外部模型（如 DeepSeek / OpenAI 兼容模型）时自动退回 100% DSH 原生底部栏，零侵入。
  - 替换原生 `ActivityPill`、`UsagePill`、`ContextMeter`，展示基于 `gen_metadata` 的真实步数、LLM/工具耗时、TTFT、流式/端到端 `tok/s`、真实累计 Token、缓存命中率、ACP 降级信号与真实上下文占用圆环。
- **右侧边栏单会话深度上下文解剖（Context Inspector）**
  - 点击底部上下文圆环展开官方 7/8 分组堆叠条（`System Prompt` / `Tools` / `Mcp Tools` / `Subagents` / `Skills` / `Chat Messages` 等）、可搜索子项钻取列表，以及按步展示的上下文变化时间线。
- **全屏四页签「用量统计中心」**
  1. **总览（Overview）**：多维时间/来源/账号/模型筛选、核心 KPI 与较昨日同比、52 周 GitHub 风格日历热力图、自适应趋势柱图、项目/工作区消耗排行、可搜索排序的历史会话档案表。
  2. **额度看板（Quota）**：复用 `ctx.antigravityAcp.quota()` 单飞缓存（绝不额外拉起 `agy` 进程），展示多账号 × 全模型池（`Gemini` / `Argon` / `Claude & GPT`）的 5h 与每周剩余百分比、10 阶语义色条、≤10% 低额度红警、重置倒计时、Pace 速率与预计耗尽时间，以及**基于本机实测消耗校准的 5h/每周剩余 Token 容量与 API 预估美元额度（`$`）**。
  3. **模型与速度（Models & Speed）**：按模型统计 Token 构成与缓存省钱收益、内置参考定价表的订阅套餐 ROI 对账、按 `(模型, 思考档位)` 的本机实测流式/端到端速度与 TTFT P50/Mean/P90 对比（支持一键复制 Markdown 表格）。
  4. **请求明细（Requests）**：逐条模型请求日志、展开详情，以及 Gemini 4 旗舰 5 维 ACP 降级线路指纹诊断标签（128K 截断 / 缓存断崖 / 解码过快 / 2048 块缓存 / 高档零思考）。
- **可选合并本机独立 `agy` CLI 历史**
  - 在 DSH **设置 → 用量统计** 中可一键开启合并 `~/.gemini/antigravity-cli` 下的独立 `agy` CLI 对话记录（自动读取 `conversation_summaries.db` 标题与工作区，并同步计入本机系统账号的 5h / 每周额度校准）。
- **低内存与锁安全**
  - 全部 SQLite 读取采用只读 URI（`immutable=1` / `mode=ro`）+ `stmt.iterate()` 流式扫描；DSH 历史会话采用后台小批增量补扫并原子落盘至 `$DSH_HOME/data/dsh-antigravity-usage/`。

---

## 环境要求

- Node.js `>= 22.19`（推荐 Node 24 LTS，内置 `node:sqlite`）
- `@deepseek-ai/dsh` `>= 0.2.0-rc.1 < 0.3.0-0`
- 可选：`dsh-llm-antigravity-acp`（未安装时本插件仍可正常运行并统计 DSH 其他模型与历史归档）

---

## 安装与部署

### 方式一：通过 DSH CLI 安装

```bash
git clone https://github.com/hkjhfks/dsh-antigravity-usage.git
cd dsh-antigravity-usage
npm run build
dsh plugin --profile web add "$(pwd)"
```

### 方式二：手动挂载到已有 DSH Web Profile（不触发 pnpm 重装依赖）

如果你在 DSH profile 中保留了本地补丁，可以直接将仓库（或 `package.json`、`cordis.patch.yml`、`icon.svg`、`lib/`）放入 `$DSH_HOME/profiles/web/node_modules/dsh-antigravity-usage/`，并在 `$DSH_HOME/profiles/web/package.json` 的 `dependencies` 中添加对应条目，再安全重启 DSH 服务即可。

---

## 本地开发与测试

```bash
# 编译 Host TypeScript -> lib/*.js 并打包浏览器端 lib/client.js（零外部构建依赖）
npm run build

# 语法/类型检查
npm run typecheck

# 运行全部单元测试（Protobuf/SQLite、定价与额度校准、5 维降级、索引与聚合、客户端条件顶替契约）
npm test
```

更多架构细节与协议规范见 [DESIGN.md](./DESIGN.md)。

---

## License

MIT
