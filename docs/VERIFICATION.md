# 验收记录（2026-12-21 第七轮：老段位置论成为可选测算模式）

> 第六轮及更早记录保留在下方。

## 本轮线上状态

- URL：<https://zhayiping.github.io/mhxy-dabshu-simulator/>
- gh-pages commit：`47fdbaee575ba0f618b33958456c1c57a89a6154`；Pages `status=built`，更新 `2026-12-21T02:25:22Z`。
- main：本地功能提交 `9c90479`；GitHub API 回写后远端 main `1ee4a813e2bdb818f772e9a9fb9e109323bbfb5c`。
- 公网 E2E：**15/15 组通过**（`docs/test-e2e-live.txt`）。为应对 Pages 偶发 `networkidle` 超时，E2E 的 4 处导航改为 `domcontentloaded` + 等待 `simReady`。

## 本轮：让老段规律真正进入建议 / 预计成功率

- advice 卡顶部新增**测算模式切换**：`官方 / 等概率模型`（默认）↔ `老段位置论`（玩家经验·未验证）。模式写入 `state.adviceMode` 并随 localStorage 保存。
- **老段位置论模式**：
  - 危险例（4技能须弥4号位+法连）→ 主标题“老段：停手，别打大法”；主预计成功率显示 **20%**（视频口述约80%掉须弥的补数）；下一本栏显示 **80%**；禁用“采用建议”按钮。
  - 安全例（须弥1号位）→ 主标题“老段：可打「泰山压顶」”；主成功率位置显示“高”（视频未给数字，不编造）；允许采用。
  - 冲突对 → 显示“二选一”，不给伪数字；未命中视频示例 → 显示“无结论”，不编造。
- **官方 / 等概率模式仍为默认**，原有官方加格率、等概率假设、600次/1000次测算数值不变。
- 载入危险/安全示例后自动进入老段位置论模式；可手动切回官方模式。
- `state.adviceEstimate` 在两种模式分别保存 `status`；E2E 断言：危险例 `adviceMode=laoduan`、`#adviceSuccessRate=20%`、标题含“停手”、按钮禁用；安全例显示“高”/“可打”；切回 `official` 后 `aria-pressed=true`；重置后 `level=none`。

## 测试与哈希

- 引擎/数据：**11/11**；玩家案例：25条（19成功/1混合/5失败）+7模式。
- E2E：**本地 15/15、公网 15/15**。
- app：`3dbfc9957c96ea105260a3f8193b889cb2d7460e33435080ed95c0b74c43d61b`
- index：`0fcf9bcc057343923b5758328aa599e4011c33edef58bbae7d7ca68357413be3`
- css：`1985922ab0850afb13133027038274daf84815b7fdf0db785e0e0cc4de74e0de`
- 其它见 `data/SHA256SUMS`；官方 gSync 仍 2026-12-15 / v2299。

---

# 验收记录（2026-12-21 第六轮：应用老段位置论试算层）

> 第五轮及更早记录保留在下方。

## 本轮线上状态

- URL：<https://zhayiping.github.io/mhxy-dabshu-simulator/>
- gh-pages commit：`42f0dcb7135aadbc5032af2b9e3fa24e667c6c67`；Pages `status=built`，更新 `2026-12-21T02:17:44Z`。
- main：本地功能提交 `046fe0c`；GitHub API 回写后远端 main `13da7b1204364ff091d8a599e5d10f0fbc237180`。
- 公网 E2E：**15/15 组通过**（`docs/test-e2e-live.txt`）。

## 本轮应用：老段位置论（玩家经验 · 未验证）

- 新增 `#laoduanBox`，位于 advice 卡内。只对 2026-09-04 老段抖音视频明确说过的“须弥示例/冲突对”给风险提示。
- 数据：`site/data/laoduan_position_2026_09.json`（来源、冲突对、危险/安全信号、示例、边界）；来源转写见 knowledge base 的 `docs/evidence/douyin_laoduan_2026-09-04/`。
- 触发：4技能 + 须弥真言在4号位 + 带法术连击 → 高危，引视频“打大法很可能掉须弥（口述约80%）”、建议停手；须弥真言在1号位 → 低风险；再生↔须弥真言 / 合纵↔法术波动 → 冲突对提示。
- “载入危险示例 / 安全示例”可一键设置视频两帧的技能状态与“泰山压顶”书，随时「重置示例」恢复。
- **官方/等概率模式不进入**：不改 `#adviceSuccessRate`，不改引擎；明确标注无样本、未验证、与既有反例冲突。规则页 ADVICE MODEL 亦新增已应用说明。**第七轮起**另加可选「老段位置论」模式，在该模式下改主建议/预计显示（见顶部第七轮）。
- 新增 `docs/screenshot-laoduan.png`（危险示例状态）。

## 测试

- 引擎/数据：**11/11**（`docs/test-engine.txt`）。
- 玩家案例：25条 = 19成功/1混合/5失败，7模式。
- E2E：**本地 15/15、公网 15/15**。新增组覆盖：载入危险示例→level=danger、`#laoduanVerdict` 含“高危”、`#laoduanRate` 含80%；载入安全示例→level=safe、含“低风险”；重置后 level=none。
- 官方 gSync 仍 2026-12-15 / v2299，数据文件不变。

## 本轮 SHA-256

- app：`323facccae6f7f12f574d88f6fb6bde2b1072ea5709f875cbb705ad73f4015b1`
- index：`bc35a52763caf4a71410071db16249643df0ccc1accff821db8e0c340a71e2d3`
- css：`827946c33c0191e87d131584249c88111879c11de208bb1d9a733898570b9681`
- `laoduan_position_2026_09.json`：`ea9da4bac7f7cc2efb732341e87375bbde368d351f998e1ad126c0eb70477843`
- 其它见 `data/SHA256SUMS`。

---

# 验收记录（2026-12-21 第五轮：打书建议/预计成功率 · 撤回 · 数据源汇总）

> 前几轮记录保留在下方。

## 线上状态

- URL：<https://zhayiping.github.io/mhxy-dabshu-simulator/>
- gh-pages commit：`55c664b58889c9550c5a45c2d4460180a3e89160`；Pages `status=built`，更新 `2026-12-21T01:44:40Z`。
- main：本地功能提交 `88c158b`；GitHub API 回写后远端 main `e765ff61534bcb8ad27a677b443b66f2a7c556bb`。
- 公网 E2E：**14/14 组通过**（`docs/test-e2e-live.txt`）；第一次 goto 因网络超时失败，重试即全部通过。

## 新增 1：打书建议 + 预计成功率（按搜集规律）

- 新增 `#adviceCard`：自动随当前技能 / 参战等级 / 目标集合更新。
- 显示：`下一本建议`、`下一本推进1格`、`预算内预计达标率`（含 maxBooks 口径）、`成功中位本数`、状态标签（先设目标/可测算/已达成/不可达）。
- 算法：先 `simulateToTargets` 校验硬冲突/容量；通过后用**官方加格门槛** + **已验证硬冲突/容量** + **等概率顶替显式假设**，600次固定seed快速估算。点击“模拟到达目标”后，使用用户的 1,000/2,000/5,000 次结果及对应 seed。
- 公式：`下一本推进1格 = pAdd + pReplace × (n−k)/n`；`预算内预计达标率 = 成功局/局数`；“成功”=有限本数内同时包含全部目标。
- 已达成目标 → 建议停手（100%是当前状态满足）；不可达 → 直接显示不可达，不显示虚假成功率；无目标 → 引导“目标=当前全部”。
- “采用建议”按钮可一键选择建议书（或设目标=当前全部）。
- 规则页新增 **ADVICE MODEL** 分栏：纳入/不纳入的规则、公式、来源；advice 卡内可展开“这条建议凭哪些规律”。

## 新增 2：撤回打书

- 顶部按钮改显眼 `↶ 撤回上一本`（可连续撤回）。
- 结果区两个按钮：`↶ 撤回这一本`、`↶ 撤回并重打同一本`（恢复技能并把同一本兽诀重新放回槽）。
- 操作记录每一项新增 `↶ 回退到此`，撤回该步及之后。
- 支持 `Ctrl+Z` / `⌘+Z`（焦点不在输入框/弹窗时）。
- 旧 `undoStep` 仍保留完整恢复；本次新增 `undoToStep`、`undoAndRetry`。

## 新增 3：数据源 / 规律汇总

- 2026-12-21 复核：NGA 八技能实测（19本约3000R，规则完全随机，建议模拟打几本上的分布）支持预算/模拟；2026 自媒体“1247份样本高62.8%”无原始数据，不采信；“位置/时辰/垫书”不进模型。
- `docs/ADVICE_MODEL.md` 记录完整计算口径、公式、来源、排除项和示例。
- 官方 gSync 未变：2026-12-15 / v2299。

## 测试

- 引擎/数据：**11/11**（`docs/test-engine.txt`）。
- 玩家案例：25条 = 19成功/1混合/5失败，7模式。
- E2E：**本地 14/14、公网 14/14**（新增“打书建议/预计成功率”与“撤回按钮、撤回重打、Ctrl+Z”两组断言）。
- 新截图：`docs/screenshot-advice.png`；旧截图（lab/mobile/rules 等）已随 E2E 重新生成。

## 本轮 SHA-256

- app：`02120d34682ac422f5d015036c334d6c259baa5a94407ec96bfb6d258484175b`
- index：`17694d90607f55bf0f006bc8f6ef064a8d5f2469e8eb3630fae270b6f85ac4d7`
- css：`2b0f5653ac512e781a1c4a3f96e415de7f8fe80e0ea30a524de07b2298423d99`
- 其它见 `data/SHA256SUMS`。

---

# 验收记录（2026-12-21 第四轮：原版「打书」窗口 + 手动初始技能）

> 第三轮记录仍保留在下方。

## 本轮线上状态

- URL：<https://zhayiping.github.io/mhxy-dabshu-simulator/>
- gh-pages commit：`da9c40cd5f0cc5aebe49c71245b0d1c9d0380ef4`；Pages `status=built`（2026-12-21T01:20:21Z）。
- main：本地功能提交 `52e3391`；因当时 github.com HTTPS 超时，GitHub API 回写后的远端 main 为 `857440bb47a716472086d87ff1c96a1d9072950d`（tree 同本地 `52e3391`）。
- 公网完整 E2E：**13/13 组通过**（`docs/test-e2e-live.txt`），首页已加载新的 `mhxy-book-window`。

## 本轮 UI 改动（参考实机截图）

- 参考：17173 2021-11-15《运气用错地方 两本书上去直接变4技能鬼将》的「打书」窗口截图，保存于 `docs/reference/mhxy_dashu_window_17173_2021.jpg`，说明 `docs/reference/README.md`。
- 窗口顶部“打书”；左：召唤兽下拉/形象（官方图标）、`技能/内丹/进阶`页签、**4 列×3 行=12 格/页**技能格、翻页；右：资质（gSync 范围）/寿命/成长/五行、`打书/内丹/其他`页签、「请放入魔兽要诀或者高级魔兽要诀 ⓘ」、魔兽要诀槽（裁自参考截图 `site/assets/mhxy/book_scroll.png`）、红色「学习」。
- 成功反馈增加游戏文案“这样物品发生了作用！”，仍保留“学习成功/加格/顶替”的概率教学信息。
- 技能格无文字（悬浮/聚焦才显示名称），保留 ★目标、×移除；不代表游戏内技能排序。
- 参考布局是玩家工具，字体/素材为示意，不是网易客户端资源，不宣称像素级复刻。

## 手动设置初始技能

- 新增 `initialSkills` 独立初始快照，随 `localStorage` 持久化；`载入它的初始技能` 现在从手动初始快照载入。
- 「手动设置初始技能」打开多选编辑器：搜 603 个技能名，相关/已选/全部筛选，选择顺序=入台顺序，已选 chip 可移除；清空、恢复本宠默认；硬互斥会警告；保存替换 `skills` 并清空 history / lastResult / MC；重置示例恢复官方默认。
- 编辑弹窗 `docs/screenshot-initial-skills.png`。
- E2E：从初始 3 个→清空→选 高级必杀/须弥真言/高级连击→保存→刷新保持→清空→载入初始→重置示例，全部通过。

## 测试

- `node scripts/test_engine.mjs`：**ALL 11 TEST GROUPS PASSED**（`docs/test-engine.txt`）。
- `python3 scripts/validate_player_cases.py`：25 cases = 19 success / 1 mixed / 5 failure；7 patterns OK。
- `node scripts/e2e_test.mjs`：本地与公网均 **ALL 13 E2E GROUPS PASSED**；浏览器 pageerror / console.error=0。
- 更新截图：`docs/screenshot-lab.png`（新窗口）、`docs/screenshot-mobile.png`（390px 单列堆叠）、`docs/screenshot-initial-skills.png`。

## 本轮 SHA-256

- `site/js/app.js`：`ad82dfe410611ad2ef0d639863f5a4ce9dd8393d51a2c98348ee67a0838f9d36`
- `site/index.html`：`0c0ddea8b6731dec49aa21aa34f4bc44346e68f6c94b0627e6978bb458400ce6`
- `site/css/styles.css`：`fc36baa7fa5e72952d6252a1e1c450ada6ad0c88863266ef35f45d3dd8c1ccf5`
- `site/assets/mhxy/book_scroll.png`：`b86c0723c8305a8ae80e05a0816890641c6d7a6aa013569382873d4ba15c22ce`
- 数据文件/engine/catalog 未变：见 `data/SHA256SUMS`；官方 gSync 仍 `2026-12-15 / v2299`。

---

# 验收记录（2026-12-21 第三轮：游戏内风格 UI + 技能图标 + 成功率边界）

日期：2026-12-21（Asia/Shanghai）

## 线上

- URL：<https://zhayiping.github.io/mhxy-dabshu-simulator/>
- 仓库：<https://github.com/zhayiping/mhxy-dabshu-simulator>
- 部署：GitHub Pages legacy，来源 `gh-pages`，路径 `/`，HTTPS enforced。
- 源码 main（功能 + 页脚）：`9582c2d`（验收 docs 之后另有一笔纯文档提交）
- Pages build commit：`1e4dae5f55e53fcddbe4c1ce28c0eb954b061c45`，`status=built`（2026-12-21 00:46 UTC）。
- 公网完整 E2E 通过；首页已见游戏内风格“召唤兽技能”窗口、3×2 技能格和技能图标。

## 本轮改变

### 界面：游戏内风格技能窗

- 中央技能台改为：金边“召唤兽技能”窗口、3×2 每页 6 格、翻页箭头、金色图标框、`当前图 / 队伍图（不模拟）` 页签、底部“使用魔兽要诀”。
- 明确标注“只按入台顺序显示 ≠ 游戏内排序”；没有把本器顺序说成官方顺序。
- 每个技能格有官方 40×40 图标（或字印兜底）、等级、顺序、★设目标、×移除；超过 6 个技能可翻页。
- 视觉风格仿游戏内 UI，但不是网易官方客户端资源；不宣称像素级复刻。

### 图标：313个，相关技能 211/211 全覆盖

- 官方工具 JS 使用 `https://cbg-xyq.res.netease.com/images/skill/{id}.gif`（3 位编码补 0；5 位直接用原 ID）。
- 成功下载 **312** 个技能名的官方图标（覆盖全部 **210** 个官方相关技能）。
- 新技能 `源源不绝` 用 2026-12-16 玩家图鉴截图裁剪，得到 **211/211** 相关技能全覆盖。
- 全量 603 个技能名中 **313** 个有图标；其余 290 个多为非召唤兽技能字典条目，无同源图标，用 `skill-icon-fallback` 字印兜底（不冒充官方图标）。
- `data/skill_icon_map.json` 记录 技能名→id/本地文件/URL/来源；`scripts/fetch_skill_icons.py` 可重新抓取/生成映射。
- 新图标用于：技能格、左栏“关联技能”标签、技能弹窗、技能图鉴、详情页技能列表。

### 准确率：把“提高成功率”说准确

本轮再次联网搜索 2026-12 的玩家视频/攻略、直播切片与数学讨论，新增发现：

- 16技能雷鸟人打成“全红净台四季宝宝”的成功报道（2026-12-09，仍是曝光个案，不披露总数/全部前置失败）。
- 6只10+技能特殊宝宝样本：文章标题称“一本掉率50%，成品率仅16.7%”；是反例，不是概率表。
- 多篇“2026 42%/22% 位置概率”“成功率70%-80%”等精确数字仍无原始记录/可复核方法，不采信。

应用：

- `simulateToTargets` 增加**可达到上限**校验：`maxReachable = max(当前技能数, 参战<125 ? 4 : 3)`。3技能且参战≥125要4格、4格后还向更多格，直接 `valid:false` 并指出最多可达数；不再跑无意义的 0% 模拟。
- 规则页新增「把提高成功率说准确」段：不实现位置/时辰/垫书提效；可做的是别做0%的事、定可接受集合/止损、官方认证（本器未建模）。
- 2026-12-21 补录玩家案例：25条=19成功/1混合/5失败，7条模式；`player_case_patterns` 未增造新“成功秘诀”。
- 仍保留 **等概率顶替** 显式假设；没有把它说成官方概率。

## 自动化测试

### 规则引擎 / 数据（Node，`scripts/test_engine.mjs`）

结果：**ALL 11 TEST GROUPS PASSED**（`docs/test-engine.txt`）。

覆盖：271/603/211、技能图标 313/211 与本地文件存在、前瞻分离、官方概率表、硬冲突、加格/顶替边界、撤销不变性、固定种子 Monte Carlo、5% 分布、空台到目标、硬冲突拒绝、**容量上限拒绝**、已满足目标。

### 玩家案例（Python，`scripts/validate_player_cases.py`）

结果：**PASS player cases: 25 {'success': 19, 'mixed': 1, 'failure': 5}；PASS patterns: 7，case_ids 全部可解析**。

### 浏览器 E2E（Playwright + Chromium，`scripts/e2e_test.mjs`）

本地与公网各跑通一次；日志 `docs/test-e2e-local.txt`、`docs/test-e2e-live.txt`：

```text
ALL 12 E2E GROUPS PASSED · https://zhayiping.github.io/mhxy-dabshu-simulator/
```

覆盖：271/603/211；官方图标自然宽>0；6格分页加至7技能翻页/切回；前瞻→特处士详情；打一本+撤销；125↔124阈值；选书搜索；4目标1000次MC；localStorage刷新；谛听详情；技能图鉴→源源不绝/克敌五行/拿来打；0→1=100%；玩家案例7模式/25例、成功19/失败5筛选；规则页、390px无横向溢出。浏览器 pageerror/console.error=0。

## SHA-256

见 `data/SHA256SUMS`：

- 官方 gSync 原始：`e7af49d239e2d5b013ab54979791ecbabca385a48d671a212e32004796ec0670`
- upcoming：`9fc5043189f3c989c7e0ab2b5df9db3ad58907961fe0af9d9657a45e0b106a5f`
- player_cases：`4352087e4879ebe37ea60e2253bfd74548aa3687424997b103cbe996526fede6`
- skill_icon_map：`d36753ff6a59282afa491894818d439bd9e6c8faf2cd15e801479eaa8b2aeed7`
- catalog：`9ba3b15a60c6f82d7dd61bf74f909f2bfd4afbdcb7cdc7e3893f7518034714be`
- engine：`6aa0313d446aadb6768a6179249ac3559dd7a89ad9472eef3357497d0de44f4f`
- app：`ad16f4b16c34e27eaab028676c173513bb2e5134c21b98d0b95261033f0935a0`
- index：`4363fae95fee27e4f36cf6cf2cb7517b04d9cbaaed3fd4fd1caa6d3b29850c72`
- CSS：`b28f241bb65e12cd1a61ec675564bf0b7af6e63358b0e6dd0d7dac46fb054370`

官方数据 op_time **2026-12-15 08:30:02**，gSync v2299（2026-12-21 仍未更新）；含10只时间服开发测试前瞻 preview=true。

## 诚实边界

- 非官方工具；无网易授权。界面“像游戏内”是视觉借用，不是客户端 UI 源码复用。
- 官方没公布逐技能覆盖权重；“等概率顶替”仍是显式假设，模拟器的成功率是模型内的条件概率，不保证游戏账户。
- 没有任何方法被证实能提高官方单次掉率；本器不实现位置/时辰/垫书“提效”。能提高的是目标达成机会：避免不可达目标、在预算内止损、官方法术认证（未建模）。
- 图标 313/603 非全量：211个相关技能全覆盖，另外290个通用字典无官方同源图标，用字印兜底。
- 2026 SEO 的精确掉率/“特殊技能锁”不采信；官方只有法术认证。
