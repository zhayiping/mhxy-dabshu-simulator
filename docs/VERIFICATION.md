# 验收记录

日期：2026-12-20（Asia/Shanghai）

## 线上

- URL：<https://zhayiping.github.io/mhxy-dabshu-simulator/>
- 仓库：<https://github.com/zhayiping/mhxy-dabshu-simulator>
- 部署：GitHub Pages legacy，来源分支 `gh-pages`，路径 `/`，HTTPS enforced。
- Pages build：`status=built`，build commit `91dc32ea8e140a7eeab3113bf21bd03ce08d4d21`。
- 公网首页及 `data/catalog.json`、`js/app.js`、`js/engine.js`、CSS、图标加载成功；完整 E2E 直接对公网 URL 运行通过。

## 自动化测试

### 规则引擎（Node，`scripts/test_engine.mjs`）

命令：

```bash
node scripts/test_engine.mjs
```

结果：**ALL 10 TEST GROUPS PASSED**（完整输出见 `docs/test-engine.txt`）。

覆盖：数据完整性 / 官方概率表 / 硬冲突家族 / preview 校验 / 逐结果（加格、顶替、冲突不修改状态） / 固定种子蒙特卡洛 / 5% 分布 / 空台到目标 / 不可能目标拒绝 / 已满足目标。

### 浏览器 E2E（Playwright + Chromium，`scripts/e2e_test.mjs`）

对本地和公网地址各跑通一次；公网日志见 `docs/test-e2e-live.txt`：

```text
ALL 10 E2E GROUPS PASSED · https://zhayiping.github.io/mhxy-dabshu-simulator/
```

覆盖：初始 261/602/210 与示例 5% / 打一本+撤销 / 参战 125↔124 阈值 / 选书搜索 / 4 目标 1000 次蒙特卡洛 / localStorage 刷新保持 / 谛听详情→上场 / 技能图鉴→拿来打 / 空台 0→1 100% / 规则页 + 390px 无横向溢出。浏览器 `pageerror` / `console.error` 为 0。

截图：`docs/screenshot-lab.png`（桌面全页）、`screenshot-pets.png`（图鉴）、`screenshot-rules.png`（规则）、`screenshot-mobile.png`（390px 全页）。

## 数据快照哈希

见 `data/SHA256SUMS`：

- 官方 gSync 原始：`e7af49d239e2d5b013ab54979791ecbabca385a48d671a212e32004796ec0670`
- 归一化 catalog：`2864966c0ab77d65f87ebbed2996b6ed804f134cc4f8cc0f6406c566d4d87c1c`

官方数据 op_time：**2026-12-15 08:30:02**，gSync 版本 2299。

## 说明

- 这是非官方概率教学盘；官方没有公布逐技能的顶替选中分布，**等概率抽样是显式假设**。
- 线上验收只证明页面/交互/规则引擎按我们定义的模型运行；不代表本模拟器能预测真实服务器上的单次掉落。
- 实际游戏目前规则以游戏内说明为准；若 2026-12-15 后官方数据/规则有变，请先重新拉取官方 gSync 并更新。
