# 验收记录（2026-12-20 第二轮复核后）

日期：2026-12-20（Asia/Shanghai）

## 线上

- URL：<https://zhayiping.github.io/mhxy-dabshu-simulator/>
- 仓库：<https://github.com/zhayiping/mhxy-dabshu-simulator>
- 部署：GitHub Pages legacy，来源分支 `gh-pages`，路径 `/`，HTTPS enforced。
- Pages build：`status=built`，build commit `ebb8c0190021605d76ba3aa296080cd3022c7e9f`（2026-12-20 10:21 UTC）。
- 源码 main：`16e09f8adc2e5f7384d74cde97523c10d9f5828b`。
- 本地 Git 恢复说明：重初始化时旧对象库损坏，保留了远端旧 main 为分支 `archive-2026-12-20-before-second-pass`（`e21a534…`）；新的 main 从当前完整工作树创建。
- 公网首页、`data/catalog.json`、`data/player_cases_2026_12.json`、`js/app.js`、`js/engine.js`、CSS、图标加载成功；完整 E2E 直接对公网 URL 运行通过。

## 自动化测试

### 规则引擎 / 数据（Node，`scripts/test_engine.mjs`）

结果：**ALL 11 TEST GROUPS PASSED**（完整输出见 `docs/test-engine.txt`）。

覆盖：271 / 603 / 211 数据与前瞻层分离、特处士/源源不绝/克敌五行前瞻断言、官方概率表、硬冲突家族、preview 校验、逐结果（加格、顶替、冲突不修改状态）、固定种子蒙特卡洛、5% 分布、空台到目标、不可能目标拒绝、已满足目标。

### 玩家案例校验（Python，`scripts/validate_player_cases.py`）

结果：**PASS player cases: 23 {'success': 18, 'mixed': 1, 'failure': 4}；PASS patterns: 7，case_ids 全部可解析**。

### 浏览器 E2E（Playwright + Chromium，`scripts/e2e_test.mjs`）

对本地和公网各跑通一次；日志见 `docs/test-e2e-local.txt`、`docs/test-e2e-live.txt`：

```text
ALL 11 E2E GROUPS PASSED · https://zhayiping.github.io/mhxy-dabshu-simulator/
```

覆盖：初始 271/603/211（261官方+10前瞻）、前瞻筛选→特处士详情→返回、打一本+撤销、参战 125↔124 阈值、选书搜索、4 目标 1000 次蒙特卡洛、localStorage 刷新保持、谛听详情→上场、技能图鉴→源源不绝/克敌五行/拿来打、空台 0→1 100%、玩家案例7模式/23例与成功18/失败4筛选、PC01 跳转、规则页 + 390px 无横向溢出。浏览器 `pageerror` / `console.error` 为 0。

截图：`docs/screenshot-lab.png`（桌面全页）、`screenshot-cases.png`（玩家案例）、`screenshot-pets.png`、`screenshot-rules.png`、`screenshot-mobile.png`。

## 数据快照哈希

见 `data/SHA256SUMS`：

- 官方 gSync 原始：`e7af49d239e2d5b013ab54979791ecbabca385a48d671a212e32004796ec0670`（与 2026-12-20 重新请求完全一致）
- 前瞻层 `data/upcoming_2026_12.json`：`9fc5043189f3c989c7e0ab2b5df9db3ad58907961fe0af9d9657a45e0b106a5f`
- 玩家案例 `data/player_cases_2026_12.json`：`2cfd2aaa363d5ae2fc9bb1af54b2ec687a1b1c4f88247adf27dff1a286181e03`
- 归一化 catalog：`7db2b30ce446bc02104d82afedc07f50bb9cc21537b9d5c1d4afab91d9fb6148`
- app：`5fe6a5aa53cc8bfb48f993ff433df5709b28154188c72d7d70a618d1fc96fc5a`
- index：`96e0c23e66ad22e7bc729ca369cffb2aa53b7bbbd7eb2e8fa9e5317cd069809c`

官方数据 op_time：**2026-12-15 08:30:02**，gSync 版本 2299；本轮重新请求仍是最新版本。另加 **10 只** 时间服开发测试前瞻（`preview=true`，2026-12-16 起测试，预计 12-29 全服）。

## 本轮范围

- 新宠/新技能只收**时间服（电脑版）**「筑梦成家」开发测试：10只新宠、新技能源源不绝、克敌五行测试调整；**不含畅玩服与手游**。
- 玩家案例只来自公开标题/简介/已存正文，未逐条转写/逐帧；18成功/1混合/4失败，不能当概率。
- 知识库本轮：B站候选 1594 / 核心 649、攻略 63 / 核心 39、claims 21 / 91、player_cases 23、patterns 7、coverage_gaps 11。

## 说明

- 这是非官方概率教学盘；官方没有公布逐技能的顶替选中分布，**等概率抽样是显式假设**。
- 2026-10-23 新浪黑猫的投诉是玩家单方陈述、处理中：不能证明隐藏权重，但支持“逐技能概率未公开”的判断。
- 2026 SEO 的 41.5%、32%-38%、假“白皮书”和“特殊技能锁”不采用；官方只有“法术认证”例外，且模拟器未建模。
- 线上验收只证明页面/交互/规则引擎按我们定义的模型运行；不代表本模拟器能预测真实服务器上的单次掉落。
- 实际游戏当前规则以游戏内说明为准；官方 gSync 更新后需重新拉取并替换前瞻层。
