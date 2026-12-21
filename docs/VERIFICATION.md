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
