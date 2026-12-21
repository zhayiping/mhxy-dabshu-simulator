import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEngine, noForgetProbability, mulberry32 } from '../site/js/engine.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(here, '../site/data/catalog.json'), 'utf8'));
const E = createEngine(catalog);
let n = 0;
const ok = (name) => { n++; console.log('PASS', name); };

// data integrity
assert.equal(catalog.pets.length, 271);
assert.equal(catalog.skills.length, 603);
assert.equal(catalog.meta.counts.relevantSkills, 211);
assert.equal(catalog.meta.counts.skillIds, 693);
assert.equal(catalog.meta.counts.petsByGroup['神兽'], 48);
assert.equal(catalog.meta.counts.petsByGroup['泡泡灵仙'], 8);
assert.equal(catalog.meta.counts.official.pets, 261);
assert.equal(catalog.meta.counts.official.skillNames, 602);
assert.equal(catalog.meta.counts.official.relevantSkills, 210);
assert.equal(catalog.meta.counts.previewPets, 10);
assert.equal(catalog.meta.counts.previewNewSkills, 1);
assert.equal(catalog.meta.counts.skillIcons, 313);
assert.equal(catalog.meta.counts.relevantSkillIcons, 211);
assert.equal(catalog.pets.filter(p => p.preview).length, 10);
assert.equal(new Set(catalog.pets.map(p => p.id)).size, 271);
assert.equal(new Set(catalog.skills.map(s => s.name)).size, 603);
assert(catalog.pets.every(p => p.name && Number.isInteger(p.carry)));
assert(catalog.skills.every(s => s.name && s.desc && s.tier));
assert(catalog.skills.filter(s => s.isSummonSkill || s.inOfficialTable).every(s => s.icon));
assert(catalog.skills.filter(s => s.icon).every(s => fs.existsSync(path.join(here, '../site', s.icon))));
assert.equal(catalog.skills.find(s => s.name === '高级必杀').icon, 'assets/skills/0416.gif');
assert.equal(catalog.skills.find(s => s.name === '观照万象').icon, 'assets/skills/0440.gif');
assert.equal(catalog.skills.find(s => s.name === '源源不绝').icon, 'assets/skills/yuanyuanbujue.png');
ok('catalog integrity / counts');
const texushi = catalog.pets.find(p => p.name === '特处士');
assert.equal(texushi.carry, 65);
assert.equal(texushi.preview, true);
assert.deepEqual(texushi.baseSkills, ['势如破竹', '弱点雷', '感知']);
assert(catalog.skills.find(s => s.name === '源源不绝').preview === true);
assert.ok(catalog.skills.find(s => s.name === '克敌五行').previewDesc);
ok('2026-12 dev-test preview layer separated (特处士 / 源源不绝 / 克敌五行)');

// official probability table
assert.equal(noForgetProbability(0, 45), 1);
assert.equal(noForgetProbability(1, 45), 0.2);
assert.equal(noForgetProbability(2, 45), 0.1);
assert.equal(noForgetProbability(3, 124), 0.05);
assert.equal(noForgetProbability(3, 125), 0);
assert.equal(noForgetProbability(4, 45), 0);
assert.equal(noForgetProbability(12, 45), 0);
ok('noForgetProbability table');

// hard conflicts: family-level, symmetric
assert(E.hardConflict('高级神佑复生', '鬼魂术'));
assert(E.hardConflict('鬼魂术', '高级神佑复生'));
assert(E.hardConflict('高级否定信仰', '高级感知'));
assert(E.hardConflict('天狐之舞', '出其不意'));
assert(E.hardConflict('欣欣向荣', '高级神佑复生'));
assert(!E.hardConflict('高级连击', '连击'));
assert(!E.hardConflict('高级连击', '必杀'));
assert.equal(E.conflictsFor('高级神佑复生', ['鬼魂术', '必杀']).length, 1);
ok('hard conflict families');

const st3 = { carry: 45, skills: ['必杀', '连击', '吸血'] };
let pv = E.preview(st3, '偷袭');
assert.equal(pv.pAdd, 0.05);
assert.equal(pv.pReplace, 0.95);
assert.equal(E.preview({ carry: 45, skills: ['必杀'] }, '偷袭').pAdd, 0.2);
assert.equal(E.preview({ carry: 125, skills: ['必杀', '连击', '吸血'] }, '偷袭').pAdd, 0);
assert.equal(E.preview({ carry: 45, skills: [] }, '偷袭').pAdd, 1);
assert.equal(E.preview(st3, '连击').code, 'duplicate');
assert.equal(E.preview(st3, '不存在技能').code, 'unknown');
assert.equal(E.preview({ carry: 45, skills: ['鬼魂术'] }, '神佑复生').code, 'conflict');
ok('preview validation');

// exact deterministic outcomes
let r = E.applyBook({ carry: 45, skills: [] }, '必杀', mulberry32(1));
assert.equal(r.ok, true); assert.equal(r.outcome, 'added'); assert.deepEqual(r.state.skills, ['必杀']);

// 3-skill, carry 45: first RNG .04 => add (5% chance), next value irrelevant
let seq = [0.04]; let ri = 0; const frng = () => seq[ri++];
r = E.applyBook(st3, '偷袭', frng);
assert.equal(r.outcome, 'added'); assert.deepEqual(r.state.skills, ['必杀', '连击', '吸血', '偷袭']);
assert.equal(r.pAdd, 0.05);

// roll .10 (not add), second RNG 0.0 => removes index 0
seq = [0.10, 0.0]; ri = 0;
r = E.applyBook(st3, '偷袭', frng);
assert.equal(r.outcome, 'replaced'); assert.equal(r.lost, '必杀');
assert.deepEqual(r.state.skills, ['偷袭', '连击', '吸血']);

// 3 skills at carry 125: never adds, even with roll 0.0 / 0.04
seq = [0.0, 0.66]; ri = 0;
r = E.applyBook({ carry: 125, skills: st3.skills }, '偷袭', frng);
assert.equal(r.outcome, 'replaced'); assert.equal(r.lost, '连击');
assert.deepEqual(r.state.skills, ['必杀', '偷袭', '吸血']);

// 4 skills always replace, even on roll 0
seq = [0.0, 0.0]; ri = 0;
r = E.applyBook({ carry: 45, skills: ['必杀', '连击', '吸血', '偷袭'] }, '夜战', frng);
assert.equal(r.outcome, 'replaced'); assert.equal(r.state.skills.length, 4);

// blocked conflict does not mutate state
const before = { carry: 45, skills: ['鬼魂术'] };
r = E.applyBook(before, '神佑复生', mulberry32(2));
assert.equal(r.ok, false); assert.equal(r.code, 'conflict'); assert.deepEqual(before.skills, ['鬼魂术']);
ok('applyBook outcomes / no mutation');

// Monte Carlo: keep the existing 连击 while adding 必杀, i.e. 1→2 at 20%.
// At every attempt the state contains exactly one of the two targets; the
// missing target succeeds with 20% (adds) or swaps (still one target, try again).
const mc = E.simulateToTargets({
  currentSkills: ['连击'], carry: 45, targets: ['连击', '必杀'], trials: 20000, maxBooks: 200, seed: 12345,
});
assert.equal(mc.valid, true);
assert.equal(mc.successCount, 20000);
assert.ok(mc.median >= 4 && mc.median <= 4, 'median expected 4: ' + mc.median);
assert.ok(mc.mean > 4.7 && mc.mean < 5.3, 'mean expected 5: ' + mc.mean);
const mc2 = E.simulateToTargets({ currentSkills: ['连击'], carry: 45, targets: ['连击', '必杀'], trials: 20000, maxBooks: 200, seed: 12345 });
assert.deepEqual(mc, mc2);
ok('Monte Carlo geometric + deterministic seed');

// three skills under 125 + keep all three and add 偷袭, i.e. 3→4 at 5%.
// Failures can drop another target, so this random-walk hitting time is larger
// than the pure geometric(0.05) case; we only assert broad reproducibility.
const mc3 = E.simulateToTargets({ currentSkills: ['必杀', '连击', '吸血'], carry: 124,
  targets: ['必杀', '连击', '吸血', '偷袭'], trials: 20000, maxBooks: 300, seed: 7 });
assert(mc3.successRate > 0.99);
assert.ok(mc3.median >= 12 && mc3.median <= 80, 'median broad range: ' + mc3.median);
assert.ok(mc3.mean > 18 && mc3.mean < 200, 'mean broad range: ' + mc3.mean);
ok('Monte Carlo 3→4 5% distribution');

// current 0 skill target: guaranteed first book
const mc4 = E.simulateToTargets({ currentSkills: [], carry: 0, targets: ['必杀'], trials: 100, maxBooks: 5, seed: 1 });
assert.equal(mc4.successRate, 1); assert.equal(mc4.median, 1); assert.equal(mc4.mean, 1);
ok('Monte Carlo empty -> target');

// invalid conflict targets and base conflict
assert.equal(E.simulateToTargets({ currentSkills: ['鬼魂术'], carry: 95, targets: ['神佑复生'], trials: 10 }).valid, false);
assert.equal(E.simulateToTargets({ currentSkills: [], carry: 95, targets: ['神佑复生', '鬼魂术'], trials: 10 }).valid, false);
const mcCap = E.simulateToTargets({ currentSkills: ['必杀', '连击', '吸血'], carry: 125, targets: ['必杀', '连击', '吸血', '偷袭'], trials: 10 });
assert.equal(mcCap.valid, false);
assert.match(mcCap.validation[0], /最多可达 3 个/);
assert.equal(E.simulateToTargets({ currentSkills: ['必杀', '连击', '吸血'], carry: 124, targets: ['必杀', '连击', '吸血', '偷袭'], trials: 10 }).valid, true);
ok('Monte Carlo rejects impossible hard-conflict and capacity targets');

// target already present
const mc5 = E.simulateToTargets({ currentSkills: ['必杀', '连击'], carry: 45, targets: ['必杀'], trials: 10 });
assert.equal(mc5.successRate, 1); assert.equal(mc5.median, 0);
ok('Monte Carlo already matches target');

console.log(`\nALL ${n} TEST GROUPS PASSED`);
