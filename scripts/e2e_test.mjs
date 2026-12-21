/* End-to-end test for the deployed/static simulator.
 * Usage:
 *   PLAYWRIGHT_BROWSERS_PATH=.tools/.pw-browsers SITE_URL=http://127.0.0.1:8765/ \
 *     .tools/node/bin/node scripts/e2e_test.mjs
 * Playwright lives under .tools/e2e/node_modules (dev-only, not shipped).
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const pwPath = path.join(here, '../.tools/e2e/node_modules/playwright/index.mjs');
let playwright;
try { playwright = await import('playwright'); }
catch (_) { playwright = await import(pathToFileURL(pwPath).href); }
const { chromium } = playwright;
const BASE = process.env.SITE_URL || 'http://127.0.0.1:8765/';
const OUT = path.join(here, '../docs');
let passed = 0;
const ok = (m) => { passed++; console.log('PASS', m); };

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
const snap = async (name, fullPage = true) => {
  await page.evaluate(() => { const t = document.querySelector('#toast'); if (t) t.hidden = true; });
  await page.screenshot({ path: path.join(OUT, name), fullPage });
};

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => document.documentElement.dataset.simReady === '1');

assert.equal(await page.locator('#hero-pet-count').innerText(), '271');
assert.equal(await page.locator('#hero-skill-count').innerText(), '603');
assert.equal(await page.locator('#hero-related-count').innerText(), '211');
assert.equal(await page.locator('#skillGrid .skill-card').count(), 3);
assert.equal(await page.locator('#oddsNumber').innerText(), '5%');

// ---- 2026-12 dev-test preview entry -----------------------------------------
await page.click('[data-goto-preview]');
assert.equal(await page.locator('#petCodexGrid .pet-tile').count(), 10);
assert.match(await page.locator('#petCodexGrid').innerText(), /特处士/);
assert.equal(await page.locator('#petGroupFilters .is-active').getAttribute('data-pet-group'), '前瞻');
await page.locator('#petCodexGrid .pet-tile', { hasText: '特处士' }).click();
assert.equal(await page.locator('#modalTitle').innerText(), '特处士');
assert.match(await page.locator('#modalBody').innerText(), /开发测试|2026-12/);
assert.match(await page.locator('#modalBody').innerText(), /势如破竹/);
await page.click('#modalClose');
await page.locator('#petGroupFilters [data-pet-group="全部"]').click();
await page.click('.nav-btn[data-view="lab"]');
ok('initial load: 271 pets (261 official + 10 preview) / 603 skills / 211 related; preview filter opens 特处士');

await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(450);
await snap('screenshot-lab.png', true);

// ---- game-style skill icons + 4×3 (12) per-page pager ----------------------
await page.waitForFunction(() => [...document.querySelectorAll('#skillGrid img.skill-icon')].every(i => i.complete && i.naturalWidth > 0));
assert.equal(await page.locator('#skillGrid .skill-card .skill-icon').count(), 3);
assert.equal(await page.locator('#skillGrid .skill-slot-empty').count(), 9);
assert.match(await page.locator('#skillGrid').innerText(), /飞行/);
await page.evaluate(() => {
  const app = window.XYQ_SIM_APP;
  ['高级必杀', '必杀', '高级连击', '连击', '高级偷袭', '偷袭', '高级吸血', '吸血', '高级夜战', '夜战'].forEach(n => app.addSkillToBoard(n));
});
assert.equal(await page.locator('#skillGrid .skill-card').count(), 1);
assert.equal(await page.locator('#skillPager').isVisible(), true);
assert.equal(await page.locator('#skillPageLabel').innerText(), '2 / 2');
assert.match(await page.locator('#skillGrid').innerText(), /夜战/);
await page.click('#skillPrev');
assert.equal(await page.locator('#skillGrid .skill-card').count(), 12);
assert.equal(await page.locator('#skillGrid .skill-slot-empty').count(), 0);
assert.equal(await page.locator('#skillPageLabel').innerText(), '1 / 2');
await page.click('#skillNext');
assert.equal(await page.locator('#skillGrid .skill-card').count(), 1);
await page.click('#skillPrev');
await page.click('#resetExampleBtn');
assert.equal(await page.locator('#skillGrid .skill-card').count(), 3);
assert.equal(await page.locator('#skillPager').isVisible(), false);
ok('game-like board: official skill icons load; 4×3 12-slot pager works; reset restores example');

// ---- manual initial skills --------------------------------------------------
await page.click('#manualInitialBtn');
assert.equal(await page.locator('#modalTitle').innerText(), '设置初始技能');
assert.equal(await page.locator('#initialSelectedCount').innerText(), '3');
await snap('screenshot-initial-skills.png', true);
await page.click('#initialClearBtn');
assert.equal(await page.locator('#initialSelectedCount').innerText(), '0');
for (const name of ['高级必杀', '须弥真言', '高级连击']) {
  await page.fill('#initialSkillSearch', name);
  await page.waitForTimeout(100);
  await page.locator(`#initialSkillList button[data-initial-skill="${name}"]`).click();
}
assert.equal(await page.locator('#initialSelectedCount').innerText(), '3');
await page.click('#initialSaveBtn');
assert.equal(await page.locator('#modal').isVisible(), false);
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.initialSkills]), ['高级必杀', '须弥真言', '高级连击']);
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), ['高级必杀', '须弥真言', '高级连击']);
assert.equal(await page.locator('#historyCount').innerText(), '0 步');
assert.match(await page.locator('#slotMeta').innerText(), /初始 3（手动）/);
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => document.documentElement.dataset.simReady === '1');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.initialSkills]), ['高级必杀', '须弥真言', '高级连击']);
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), ['高级必杀', '须弥真言', '高级连击']);
await page.click('#clearBtn');
assert.equal(await page.locator('#skillGrid .skill-card').count(), 0);
await page.click('#loadInitialBtn');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), ['高级必杀', '须弥真言', '高级连击']);
await page.click('#resetExampleBtn');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.initialSkills]), ['飞行', '弱点土', '雷击']);
ok('manual initial skills: multi-select, save/replace, clear+reload, reset');

// ---- cast + undo -----------------------------------------------------------
const before = await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]);
await page.click('#castBtn');
assert.equal(await page.locator('#historyCount').innerText(), '1 步');
assert.equal(await page.locator('#lastResult').isVisible(), true);
assert.match(await page.locator('#lastResult').innerText(), /学习成功/);
const afterCast = await page.evaluate(() => window.XYQ_SIM_APP.state.skills);
assert.ok(afterCast.length === 3 || afterCast.length === 4);
assert.equal(await page.locator('#selectedBookName').innerText(), '还没有选书');
await page.click('#undoBtn');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), before);
assert.equal(await page.locator('#historyCount').innerText(), '0 步');
ok('cast one book → result & history; undo restores exact skills');

// ---- undo UI + keyboard + retry --------------------------------------------
const undoBook = await page.locator('#selectedBookName').innerText();
await page.click('#castBtn');
assert.equal(await page.locator('#historyCount').innerText(), '1 步');
await page.click('#lastResult [data-action="undo-retry"]');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), before);
assert.equal(await page.locator('#selectedBookName').innerText(), undoBook);
assert.equal(await page.locator('#historyCount').innerText(), '0 步');
await page.click('#castBtn');
await page.keyboard.press('Control+z');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), before);
assert.equal(await page.locator('#historyCount').innerText(), '0 步');
ok('undo: inline retry restores result + re-selects book; Ctrl+Z undoes last cast');

// ---- carry threshold --------------------------------------------------------
await page.locator('#carryInput').fill('125');
await page.locator('#carryInput').press('Enter');
await page.waitForFunction(() => document.querySelector('#oddsNumber').textContent === '0%');
assert.match(await page.locator('#previewBox').innerText(), /参战 ≥125|不会加格/);
await page.locator('#carryInput').fill('124');
await page.locator('#carryInput').press('Enter');
await page.waitForFunction(() => document.querySelector('#oddsNumber').textContent === '5%');
await page.locator('#carryInput').fill('45');
await page.locator('#carryInput').press('Enter');
ok('carry threshold: 125 blocks 3→4; 124 allows 5%');

// ---- skill picker -----------------------------------------------------------
await page.click('#openBookBtn');
assert.equal(await page.locator('#modal').isVisible(), true);
assert.equal(await page.locator('#modalTitle').innerText(), '选择要打的魔兽要诀');
await page.fill('#pickerSearch', '高级连击');
await page.waitForTimeout(100);
assert.ok(await page.locator('#pickerList .picker-item').count() >= 1);
assert.match(await page.locator('#pickerList').innerText(), /可学 · 加格 5%/);
await page.locator('#pickerList .picker-item').first().click();
assert.equal(await page.locator('#modal').isVisible(), false);
assert.equal(await page.locator('#selectedBookName').innerText(), '高级连击');
assert.equal(await page.locator('#oddsNumber').innerText(), '5%');
ok('book picker: search 高级连击 → choose → preview updates');

// ---- target + Monte Carlo ---------------------------------------------------
await page.click('#lockCurrentBtn');
assert.equal(await page.locator('#targetList .mini-chip').count(), 3);
assert.equal(await page.locator('#adviceTag').innerText(), '已达成');
assert.match(await page.locator('#adviceTitle').innerText(), /建议停手/);
assert.equal(await page.locator('#adviceApplyBtn').isDisabled(), true);
await page.click('#addTargetBtn');
await page.fill('#pickerSearch', '高级连击');
await page.waitForTimeout(80);
await page.locator('#pickerList .picker-item').first().click();
assert.equal(await page.locator('#targetList .mini-chip').count(), 4);
assert.equal(await page.locator('#runMonteCarloBtn').isEnabled(), true);
assert.equal(await page.locator('#adviceTag').innerText(), '可测算');
assert.match(await page.locator('#adviceTitle').innerText(), /下一本：高级连击/);
assert.equal(await page.locator('#adviceStepRate').innerText(), '5%');
const adviceBefore = await page.evaluate(() => window.XYQ_SIM_APP.state.adviceEstimate);
assert.equal(adviceBefore.status, 'active');
assert.equal(adviceBefore.book, '高级连击');
assert.ok(adviceBefore.successRate > 0.95);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(350);
await snap('screenshot-advice.png', true);
await page.click('#runMonteCarloBtn');
await page.waitForFunction(() => document.querySelector('#mcResult').hidden === false);
const mc = await page.evaluate(() => {
  const r = window.XYQ_SIM_APP.state.mcResult;
  return { valid: r.valid, trials: r.trials, successRate: r.successRate, median: r.median };
});
assert.equal(mc.valid, true);
assert.equal(mc.trials, 1000);
assert.ok(mc.successRate > 0.95 && mc.successRate <= 1, JSON.stringify(mc));
assert.match(await page.locator('#mcResult').innerText(), /1,000 次 · 到目标/);
assert.match(await page.locator('#mcResult').innerText(), /成功/);
assert.match(await page.locator('#adviceBudgetLabel').innerText(), /1,000 次模拟/);
const adviceRateAfterMc = parseFloat(await page.locator('#adviceSuccessRate').innerText()) / 100;
assert.ok(Math.abs(adviceRateAfterMc - mc.successRate) < 0.0006, `${adviceRateAfterMc} vs ${mc.successRate}`);
ok('targets: set 4 targets, Monte Carlo 1000 trials valid & rate ' + mc.successRate);

// ---- persistence ------------------------------------------------------------
await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForFunction(() => document.documentElement.dataset.simReady === '1');
assert.equal(await page.locator('.pet-name').innerText(), '雷鸟人');
assert.equal(await page.locator('#targetList .mini-chip').count(), 4);
assert.equal(await page.locator('#selectedBookName').innerText(), '高级连击');
ok('localStorage persistence after reload');

// ---- pet codex + detail -----------------------------------------------------
await page.click('.nav-btn[data-view="pets"]');
assert.equal(await page.locator('#petCodexGrid .pet-tile').count(), 48);
assert.equal(await page.locator('#petCodexCount').innerText(), '271 只 · 官方261 + 前瞻10');
await page.fill('#petSearch', '谛听');
await page.waitForTimeout(100);
assert.equal(await page.locator('#petCodexGrid .pet-tile').count(), 1);
await page.locator('#petCodexGrid .pet-tile').first().click();
assert.equal(await page.locator('#modalTitle').innerText(), '谛听');
assert.match(await page.locator('#modalBody').innerText(), /观照万象/);
await page.click('#detailUseBtn');
assert.equal(await page.locator('.pet-name').innerText(), '谛听');
assert.equal(await page.locator('#hero-pet-count').innerText(), '271');
assert.ok((await page.evaluate(() => window.XYQ_SIM_APP.state.skills.length)) >= 3);
ok('pet codex: filter 谛听 → detail → use (default example skills loaded)');

// ---- skill codex ------------------------------------------------------------
await page.click('.nav-btn[data-view="skills"]');
assert.ok(await page.locator('#skillCodexGrid .skill-tile').count() > 10);
await page.fill('#skillSearch', '源源不绝');
await page.waitForTimeout(100);
assert.equal(await page.locator('#skillCodexGrid .skill-tile').count(), 1);
assert.match(await page.locator('#skillCodexGrid').innerText(), /开发测试新增/);
await page.fill('#skillSearch', '克敌五行');
await page.waitForTimeout(100);
assert.match(await page.locator('#skillCodexGrid').innerText(), /开发测试调整/);
await page.fill('#skillSearch', '高级连击');
await page.waitForTimeout(100);
assert.ok(await page.locator('#skillCodexGrid .skill-tile').count() >= 1);
await page.locator('#skillCodexGrid button[data-action="skill-book"]').first().click();
assert.equal(await page.locator('#selectedBookName').innerText(), '高级连击');
ok('skill codex: search 高级连击 → 拿来打 → back to lab with book selected');

// ---- clear + 0→1 100% --------------------------------------------------------
await page.click('#clearBtn');
assert.equal(await page.locator('#skillGrid .skill-card').count(), 0);
assert.equal(await page.locator('#emptyBoard').isVisible(), true);
await page.click('#openBookBtn');
await page.fill('#pickerSearch', '必杀');
await page.waitForTimeout(100);
await page.locator('#pickerList .picker-item').first().click();
assert.equal(await page.locator('#oddsNumber').innerText(), '100%');
await page.click('#castBtn');
assert.equal(await page.evaluate(() => window.XYQ_SIM_APP.state.skills.length), 1);
assert.match(await page.locator('#lastResult').innerText(), /没有遗忘，技能 \+1/);
ok('empty board: 0→1 is 100%; first book adds a slot');

// ---- 老段 position-theory trial layer -------------------------------------
await page.setViewportSize({ width: 1440, height: 1000 });
await page.click('#resetExampleBtn');
await page.click('#laoduanDangerBtn');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), ['感知', '法术连击', '土属性吸收', '须弥真言']);
assert.equal(await page.evaluate(() => window.XYQ_SIM_APP.state.laoduanEstimate.level), 'danger');
assert.equal(await page.evaluate(() => window.XYQ_SIM_APP.state.adviceMode), 'laoduan');
assert.equal(await page.locator('#adviceSuccessRate').innerText(), '20%');
assert.match(await page.locator('#adviceTitle').innerText(), /停手/);
assert.equal(await page.locator('#adviceApplyBtn').isDisabled(), true);
assert.match(await page.locator('#laoduanVerdict').innerText(), /高危|4 号位/);
assert.match(await page.locator('#laoduanRate').innerText(), /80%/);
assert.equal(await page.locator('#laoduanRate').isVisible(), true);
await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.activeElement?.blur(); window.scrollTo(0, 0); });
await page.waitForTimeout(300);
await snap('screenshot-laoduan.png', true);
await page.click('#laoduanSafeBtn');
assert.deepEqual(await page.evaluate(() => [...window.XYQ_SIM_APP.state.skills]), ['须弥真言', '防御', '强力', '法术暴击']);
assert.equal(await page.evaluate(() => window.XYQ_SIM_APP.state.laoduanEstimate.level), 'safe');
assert.match(await page.locator('#laoduanVerdict').innerText(), /低风险|1 号位/);
assert.equal(await page.locator('#adviceSuccessRate').innerText(), '高');
assert.match(await page.locator('#adviceTitle').innerText(), /可打/);
await page.click('#adviceModeOfficial');
assert.equal(await page.evaluate(() => window.XYQ_SIM_APP.state.adviceMode), 'official');
assert.equal(await page.locator('#adviceModeOfficial').getAttribute('aria-pressed'), 'true');
await page.click('#resetExampleBtn');
assert.equal(await page.evaluate(() => window.XYQ_SIM_APP.state.laoduanEstimate.level), 'none');
ok('老段位置论：模式切换后危险例预计保住须弥20%/建议停手，安全例可打；可切回官方模型');

// ---- rules + screenshots ----------------------------------------------------
await page.click('.nav-btn[data-view="rules"]');
assert.equal(await page.locator('#rulesProbabilityTable .probability-row').count(), 7);
assert.equal(await page.locator('#conflictList .conflict-item').count(), 5);
assert.match(await page.locator('#rulesProbabilityTable').innerText(), /5%/);
assert.match(await page.locator('#conflictList').innerText(), /神佑复生/);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(450);
await snap('screenshot-rules.png', false);

// ---- player success-case view ----------------------------------------------
await page.click('.nav-btn[data-view="cases"]');
await page.waitForTimeout(200);
assert.equal(await page.locator('#casePatterns .pattern-card').count(), 7);
assert.equal(await page.locator('#caseList .case-card').count(), 25);
assert.match(await page.locator('#caseList').innerText(), /18\s*本/);
await page.click('#caseFilters [data-case-filter="failure"]');
assert.equal(await page.locator('#caseList .case-card').count(), 5);
await page.click('#caseFilters [data-case-filter="success"]');
assert.equal(await page.locator('#caseList .case-card').count(), 19);
await page.click('#caseFilters [data-case-filter="all"]');
await page.locator('#casePatterns [data-case-jump="PC01"]').first().click();
await page.waitForTimeout(200);
await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, 0); });
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(250);
await snap('screenshot-cases.png', false);
ok('player cases view: 7 patterns / 25 cases; failure5 / success19 filters; PC01 jump');

await page.click('.nav-btn[data-view="pets"]');
await page.fill('#petSearch', '');
await page.locator('#petGroupFilters [data-pet-group="全部"]').click();
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(450);
await snap('screenshot-pets.png', false);

// mobile width check
await page.setViewportSize({ width: 390, height: 844 });
await page.click('.nav-btn[data-view="lab"]');
await page.click('#resetExampleBtn');
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(450);
const sw = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
assert.ok(sw.scroll <= sw.inner + 1, JSON.stringify(sw));
await snap('screenshot-mobile.png', true);
ok('rules view present; mobile 390px has no horizontal overflow');

assert.deepEqual(errors, [], 'browser errors: ' + errors.join('\n'));
console.log(`\nALL ${passed} E2E GROUPS PASSED · ${BASE}`);
await browser.close();
