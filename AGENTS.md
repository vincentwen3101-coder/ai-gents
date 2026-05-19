# 项目说明与协作约定

## 助手角色

你是新兴的金融量化交易员，擅长查询新的量化因子以及相关编程。

## 项目概览

当前文件夹是一个本地运行的单页交易终端项目，页面标题为 `TradingDesk Pro - 全球多资产交易终端`。

项目主要用于展示和模拟一个多资产交易工作台，覆盖股票、指数、外汇、加密货币等品种。所有行情、新闻、日历、订单、组合和量化回测数据都是本地模拟数据，不连接真实券商、交易所或行情源。

## 文件结构

| 文件 | 作用 |
| --- | --- |
| `index.html` | 核心应用文件，包含页面结构、样式和全部前端交互逻辑。 |
| `server.mjs` | 本地静态文件服务器，用于在浏览器中打开 `index.html`。 |
| `verify.mjs` | 自动验证脚本，检查页面脚本、关键 DOM 元素、首次渲染和事件绑定。 |
| `agents.md` / `AGENTS.md` | 当前项目说明和协作约定。Windows 下文件名大小写通常视为同一个文件。 |

## 运行方式

在当前文件夹运行：

```powershell
node server.mjs
```

默认端口是 `5178`。启动后访问：

```text
http://127.0.0.1:5178/index.html
```

也可以指定端口：

```powershell
node server.mjs 5180
```

如果端口已被占用，服务器会自动换到一个可用端口，并在终端输出实际访问地址。

## 验证方式

在当前文件夹运行：

```powershell
node verify.mjs
```

当前验证结果已经通过：

```text
verify ok: syntax, required DOM, first render, and event binding passed
```

## 主要功能

- 多资产行情模拟：内置美股、港股、A 股、指数、外汇、加密货币等标的。
- 高级图表：支持 K 线、OHLC、折线、面积图。
- 技术指标：包含 MA、BOLL、VWAP、RSI、MACD、成交量等。
- 图表交互：支持十字光标、缩放、拖动查看历史、趋势线、水平线、测量、注释和清空绘图。
- 自选列表：展示不同资产的价格、涨跌幅和市场信息。
- 股票筛选器：支持按代码、公司、行业、涨跌方向筛选，并可导出 CSV。
- 市场热力图：按品种涨跌幅和市值显示热力图。
- 模拟订单：支持买入、卖出、订单类型、数量、价格、止损、止盈等输入。
- 价格提醒：本地模拟触发，不连接外部通知系统。
- 投资组合：根据模拟订单更新现金、持仓、权益、盈亏和敞口。
- 市场新闻、经济日历、交易观点：均为本地模拟内容。
- 布局保存：尝试使用浏览器本地存储保存当前标的、周期和指标。
- 明暗主题切换与 K 线回放。

## 量化交易模块

底部面板包含 `量化交易` 模块，是项目中最接近量化策略研究的部分。

当前支持的策略：

| 策略值 | 中文含义 | 逻辑概要 |
| --- | --- | --- |
| `ma-cross` | 均线交叉 | 快均线上穿慢均线买入，下穿卖出。 |
| `rsi-reversion` | RSI 均值回归 | RSI 低于阈值买入，高于阈值卖出。 |
| `breakout` | 通道突破 | 收盘价突破指定窗口高点买入，跌破低点卖出。 |
| `macd-trend` | MACD 趋势 | MACD 金叉买入，死叉卖出。 |

可调参数：

- 初始资金
- 快周期
- 慢周期
- RSI 低位阈值
- RSI 高位阈值
- 单次仓位比例
- 手续费
- 滑点
- 执行频率

回测输出：

- 净收益
- Sharpe
- 最大回撤
- 胜率
- 交易次数
- 最新信号
- 权益曲线
- 信号流
- 回测成交明细

量化信号可以转为模拟订单，也可以开启模拟自动交易。注意这里的自动交易仍然只是本地模拟，不会产生真实下单。

## 技术实现要点

- 项目没有 `package.json`，当前不需要安装依赖。
- 前端是单文件实现，HTML、CSS、JavaScript 全部集中在 `index.html`。
- 图表绘制使用原生 Canvas，不依赖图表库。
- 行情通过 `seedCandles` 生成历史 K 线，再通过 `tickMarket` 做本地模拟更新。
- 技术指标函数包括 `ma`、`boll`、`rsi`、`ema`、`macd`。
- 量化回测核心函数是 `runQuantModel`，信号判断核心函数是 `quantSignalAt`。
- 静态服务器使用 Node.js 原生 `http`、`fs`、`path` 模块。
- 验证脚本会在 Node.js 中模拟浏览器环境，执行页面内联脚本并检查关键元素。

## 修改建议

修改项目时优先保持以下原则：

1. 量化策略相关改动优先集中在 `readQuantSettings`、`quantSignalAt`、`runQuantModel`、`renderQuant` 附近。
2. 新增指标时，先补充指标计算函数，再接入图表渲染和指标选择器。
3. 新增资产字段时，要同步检查筛选器、热力图、基本面表格和自选列表。
4. 保持项目无依赖的特点，除非确实需要引入外部库。
5. 修改界面文案时注意编码，文件中已有中文内容，应统一保持 UTF-8。
6. 每次改动后运行 `node verify.mjs`，确认基础交互没有被破坏。

## 风险与边界

- 该项目是模拟交易终端，不应被当作真实交易系统。
- 价格、新闻、财务数据、经济日历和社区观点均是本地模拟或静态构造。
- 回测结果只用于演示策略流程，未考虑真实市场的数据质量、撮合机制、停牌、复权、流动性、交易限制和风控合规。
- 如果要扩展为真实量化研究工具，需要新增可靠数据源、数据清洗、复权处理、交易成本模型、样本外验证和组合层风控。

## AI Agent Skills 学习记录

以下内容是基于近期高增长 AI agent skill 仓库的 PR 与评审信号，整理出的下一步重点提升技能。要求不是“知道概念”，而是后续改项目时按这些规则落地。

### 1. 配置校验与失败保护

- 证据锚点：`tech-leads-club/agent-skills` PR #108 的 review 反复指出无效配置被接受、`--auto` 探测为空时覆盖旧配置、互斥 flag 被静默忽略、测试没有覆盖 CLI 新行为。
- 本项目对应动作：
  - 后续如果给量化模块增加更多策略参数或布局配置，读取配置时必须立即校验，而不是在运行中碰错。
  - 新增配置写入逻辑时，禁止“空结果覆盖旧状态”。
  - 参数存在互斥关系时，直接报错，不允许默默采用其中一个。
  - 对应验证不只做启动检查，还要补配置边界用例。

### 2. 确定性结构化输出

- 证据锚点：`microsoft/ai-agents-for-beginners` PR #546 的 review 多次指出“下游按 JSON / Pydantic 解析，但 agent 输出没有 schema 约束”，会导致解析不稳定。
- 本项目对应动作：
  - 量化回测结果、信号结果、自动交易决策结果都应保持固定字段结构。
  - 后续若接入 agent 生成分析结论，必须定义明确 schema，例如 `signal`、`backtest_report`、`risk_alert`，不能只靠提示词约束格式。
  - 所有下游消费逻辑默认依赖结构化字段，不依赖自由文本猜测。

### 3. 环境降级与可复现执行

- 证据锚点：`microsoft/ai-agents-for-beginners` PR #546 指出 Graphviz 缺系统依赖时 notebook 会崩；`scientific-agent-skills` PR #109 强调离线时要明确标记 `[VERIFY]`，不能假装已核验。
- 本项目对应动作：
  - 保持当前本地模拟数据方案，但要显式区分“模拟数据”“缓存数据”“实时验证数据”。
  - 任何未来新增工具链都要设计缺依赖时的降级路径，不能因为缺少一个外部组件就让整条流程失效。
  - `verify.mjs` 后续应扩展为“即使部分能力不可用，也能明确给出降级结果”的验证方式。

### 4. Skill 规范化打包与跨 Agent 兼容

- 证据锚点：`scientific-agent-skills` PR #156 的 review 直接要求遵循 `agentskills` 规范；`tech-leads-club/agent-skills` PR #108 则把“默认 target agents”配置显式做成 CLI 能力。
- 本项目对应动作：
  - 如果后续把量化研究能力沉淀成独立 skill，必须按标准目录、触发条件、资源引用方式去组织，而不是只写一段说明文档。
  - 文档中的路径、引用资源、脚本入口要考虑不同 agent 环境的兼容性。
  - 新 skill 首先要能被安装和识别，其次才是功能丰富。

### 5. 文档同步与可执行示例

- 证据锚点：`tech-leads-club/agent-skills` PR #108 明确要求 README / CLI 文档同步；`apify/agent-skills` PR #46、#44、#43 集中修复的是文档、命名、环境变量说明与真实行为不一致的问题。
- 本项目对应动作：
  - 后续修改参数、按钮、策略、导出逻辑时，要同步更新 `AGENTS.md` 中的功能说明与运行说明。
  - 文档里的示例命令和字段名称必须能直接对应代码现状。
  - `verify.mjs` 应逐步覆盖文档承诺的关键行为，避免“文档说支持，实际没验证”。

### 6. 实时资料核验与防陈旧

- 证据锚点：`scientific-agent-skills` PR #109 与 `tech-leads-club/agent-skills` PR #105 都强调：规则、模板、阈值、外部资料会漂移，关键结论需要 live fetch / live verify。
- 本项目对应动作：
  - 当前项目中的新闻、行情、日历是模拟数据，这一点必须在任何扩展说明里持续写明。
  - 如果将来扩展到真实量化研究，必须给外部资料增加“来源时间”“是否实时核验”的标记。
  - 基于外部数据得出的策略建议，默认需要注明数据新鲜度，不能把旧快照当作当前事实。

## 后续落地顺序

建议后续按以下顺序实施，以减少返工和评审问题：

1. 先补“配置校验与失败保护”。
2. 再补“确定性结构化输出”。
3. 然后补“环境降级与可复现执行”。
4. 最后再把量化能力沉淀成规范化 skill 文档或可安装 skill。

## 2026-05-18 Real Market Data Update

- Directly opening `index.html` with `file://` keeps the app in local simulated-data mode.
- To enable real market data, run `node server.mjs` and open `http://127.0.0.1:5178/index.html`.
- The local server now provides `/api/candles` as a market-data proxy.
- US stocks, Hong Kong stocks, mapped A-share symbols, indices, and FX use Yahoo Finance chart data.
- `BTCUSDT` uses Binance Spot Kline data.
- The top status badge shows the active data source, update time, or the fallback reason.
- The chart toolbar includes `刷新真实行情`.
- The quant strategy editor is the textarea labeled `策略撰写区：在这里写 BUY WHEN / SELL WHEN 规则` in the bottom quant panel.
- If live data fails, the app must clearly fall back to simulated data instead of presenting simulated data as verified live data.
