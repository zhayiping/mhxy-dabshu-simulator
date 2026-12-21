import { createEngine } from './engine.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x) => {
  if (x === null || x === undefined) return '—';
  const v = Math.round(Number(x) * 1000) / 10;
  return `${Number.isInteger(v) ? v : v.toFixed(1)}%`;
};
const intFmt = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('zh-CN'));
const round1 = (n) => (n === null || n === undefined ? '—' : Math.round(Number(n) * 10) / 10);
const arr = (v) => (v ? (Array.isArray(v) ? v : Object.values(v)) : []);

let CATALOG = null;
let E = null;
let PLAYER_CASES = null;
let LAODUAN = null;
let MODAL_STATE = null;
let TOAST_TIMER = null;
const LS_KEY = 'mhxy-dabshu-simulator-v1';
const VIEWS = ['lab', 'pets', 'skills', 'cases', 'rules'];
const SKILLS_PER_PAGE = 12;
const TIER_ORDER = { '超级': 4, '高级': 3, '低级': 2, '特殊': 1 };

const state = {
  petId: null, carry: 45, skills: [], initialSkills: [], targets: new Set(), selectedBook: null,
  history: [], lastResult: null, mcResult: null, mcMeta: null,
  skillPage: 0, adviceEstimate: null, laoduanEstimate: null, adviceMode: 'official',
  ui: {
    petQuery: '', petGroup: '全部', petLimit: 48,
    skillQuery: '', skillFilter: 'relevant', skillLimit: 36,
    caseFilter: 'all',
  },
};

/* ------------------------------------------------------------------ helpers */

function showToast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(TOAST_TIMER);
  TOAST_TIMER = setTimeout(() => { el.hidden = true; }, 2500);
}

function skillTier(name) { return E?.skillsByName.get(name)?.tier || '特殊'; }
function familyOf(name) { return E?.skillsByName.get(name)?.family || name; }
function currentPet() { return state.petId ? E.petsById.get(String(state.petId)) : null; }
function hasSkill(name) { return state.skills.includes(name); }
function safeInt(v, fallback) { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(250, Math.round(n))) : fallback; }
function carryLabel(pet) { return pet?.carryNote || `${pet?.carry ?? '—'} 级`; }
function previewBadge(pet) { return pet?.preview ? '<span class="badge badge-red">开发测试前瞻</span>' : ''; }
function skillDescText(s) {
  if (!s) return '';
  return s.previewDesc ? `【开发测试调整】${s.previewDesc}（现行：${s.desc}）` : (s.desc || '');
}
function skillIconHtml(s) {
  if (s && s.icon) return `<img class="skill-icon" src="${esc(s.icon)}" alt="" width="40" height="40" loading="lazy" decoding="async">`;
  return `<span class="skill-icon skill-icon-fallback" aria-hidden="true">${esc((s && s.name ? s.name : '?').slice(0, 1))}</span>`;
}
function petSearchBlob(p) {
  return `${p.name} ${p.epithet || ''} ${p.scene || ''} ${p.desc || ''} ${p.carryNote || ''} ${[...p.baseSkills, ...p.possibleSkills, ...p.stage1Skills, ...p.stage2Skills].join(' ')}`.toLowerCase();
}
function petGroupDefs() {
  const c = CATALOG.meta.counts;
  const og = c.official?.petsByGroup || c.petsByGroup;
  const out = [
    ['全部', '全部', c.pets],
    ['普通召唤兽', '普通', og['普通召唤兽'] || 0],
    ['稀有召唤兽', '稀有', og['稀有召唤兽'] || 0],
    ['神兽', '神兽', og['神兽'] || 0],
    ['泡泡灵仙', '灵仙', og['泡泡灵仙'] || 0],
  ];
  if (c.previewPets) out.push(['前瞻', '前瞻', c.previewPets]);
  return out;
}

function saveState() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      v: 1, petId: state.petId, carry: state.carry, skills: state.skills, initialSkills: state.initialSkills,
      targets: [...state.targets], selectedBook: state.selectedBook,
      history: state.history, lastResult: state.lastResult, adviceMode: state.adviceMode,
    }));
  } catch (_) { /* private mode / storage disabled is fine */ }
}

function restoreState() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (!raw || !raw.petId || !E.petsById.has(String(raw.petId))) return false;
    const pet = E.petsById.get(String(raw.petId));
    const clean = (a) => [...new Set(arr(a).filter(n => E.skillsByName.has(n)))];
    state.petId = String(raw.petId);
    state.carry = Number.isFinite(Number(raw.carry)) ? Number(raw.carry) : pet.carry;
    state.skills = clean(raw.skills);
    state.initialSkills = Array.isArray(raw.initialSkills) ? clean(raw.initialSkills) : clean(pet.defaultSkills);
    state.targets = new Set(clean(raw.targets));
    state.selectedBook = E.skillsByName.has(raw.selectedBook) ? raw.selectedBook : null;
    state.history = Array.isArray(raw.history) ? raw.history.filter(h => h && E.skillsByName.has(h.book) && Array.isArray(h.before)) : [];
    state.lastResult = raw.lastResult && typeof raw.lastResult === 'object' ? raw.lastResult : null;
    state.adviceMode = raw.adviceMode === 'laoduan' ? 'laoduan' : 'official';
    return true;
  } catch (_) { return false; }
}

function selectExample(force = false) {
  const pet = CATALOG.pets.find(p => p.name === '雷鸟人') || CATALOG.pets.find(p => p.defaultSkills.length >= 2) || CATALOG.pets[0];
  state.petId = pet.id;
  state.carry = pet.carry;
  state.skills = [...pet.defaultSkills];
  state.initialSkills = [...pet.defaultSkills];
  state.targets = new Set();
  state.history = [];
  state.lastResult = null;
  state.mcResult = null;
  state.mcMeta = null;
  state.skillPage = 0;
  state.selectedBook = E.skillsByName.has('高级必杀') ? '高级必杀' : null;
  state.ui.petGroup = '全部'; state.ui.petQuery = ''; state.ui.petLimit = 48;
  if (force) showToast('已载入示例：雷鸟人 + 高级必杀');
  saveState();
  renderLab();
}

function choosePet(petId, { quiet = false } = {}) {
  const pet = E.petsById.get(String(petId));
  if (!pet) return;
  state.petId = pet.id;
  state.carry = pet.carry;
  state.skills = [...pet.defaultSkills];
  state.initialSkills = [...pet.defaultSkills];
  state.targets = new Set();
  state.history = [];
  state.lastResult = null;
  state.mcResult = null;
  state.mcMeta = null;
  state.skillPage = 0;
  state.selectedBook = null;
  saveState();
  switchView('lab');
  renderLab();
  if (!quiet) showToast(`已选择 ${pet.name} · 参战 ${pet.carry} 级`);
}

function clearWorkspace() {
  state.skills = [];
  state.targets = new Set();
  state.history = [];
  state.lastResult = null;
  state.mcResult = null;
  state.selectedBook = null;
  state.skillPage = 0;
  saveState(); renderLab();
}

function randomInitial() {
  const pet = currentPet(); if (!pet) return;
  const base = [...pet.baseSkills];
  const pool = [...pet.possibleSkills].filter(n => !base.includes(n));
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const take = Math.min(pool.length, Math.min(3, Math.floor(Math.random() * 4)));
  let out = [...base, ...pool.slice(0, take)];
  if (!out.length) out = [...pet.defaultSkills].slice(0, 4);
  if (!out.length) out = [...pet.stage1Skills].slice(0, 3);
  state.skills = [...new Set(out)];
  state.initialSkills = [...state.skills];
  state.targets = new Set(); state.history = []; state.lastResult = null; state.mcResult = null; state.selectedBook = null;
  state.skillPage = 0;
  saveState(); renderLab();
  showToast('已生成教学用随机初态（不代表真实捕获概率）');
}

function loadInitialSkills() {
  const pet = currentPet(); if (!pet) return;
  const initial = Array.isArray(state.initialSkills) ? state.initialSkills : pet.defaultSkills;
  if (!initial.length) {
    showToast('这只的初始技能是空的；先点“手动设置初始技能”。');
    return;
  }
  state.skills = [...initial]; state.targets = new Set(); state.history = []; state.lastResult = null; state.mcResult = null; state.selectedBook = null;
  state.skillPage = 0;
  saveState(); renderLab();
  showToast(`已载入 ${pet.name} 的初始技能（${state.skills.length} 个）`);
}

function addSkillToBoard(name, announce = true) {
  if (!E.skillsByName.has(name)) return;
  if (state.skills.includes(name)) { if (announce) showToast(`已在台面：${name}`); return; }
  if (state.skills.length >= E.maxSlots) { showToast(`本模拟器上限 ${E.maxSlots} 格，已满。`); return; }
  state.skills.push(name); state.skillPage = Math.floor((state.skills.length - 1) / SKILLS_PER_PAGE); state.mcResult = null; state.mcMeta = null;
  saveState(); renderLab();
}

function removeSkillFromBoard(name) {
  state.skills = state.skills.filter(n => n !== name);
  state.mcResult = null; state.mcMeta = null;
  saveState(); renderLab();
}

function toggleTarget(name) {
  if (!E.skillsByName.has(name)) return;
  if (state.targets.has(name)) state.targets.delete(name); else state.targets.add(name);
  state.mcResult = null; state.mcMeta = null;
  saveState(); renderLab();
}

function setSelectedBook(name) {
  state.selectedBook = E.skillsByName.has(name) ? name : null;
  state.mcResult = null; state.mcMeta = null;
  saveState(); renderLab();
}

function undoStep(announce = true) {
  if (!state.history.length) { if (announce) showToast('没有可撤回的打书。'); return; }
  const last = state.history.pop();
  state.skills = [...last.before];
  state.lastResult = null; state.mcResult = null; state.mcMeta = null;
  state.skillPage = 0;
  state.selectedBook = last.book || null;
  saveState(); renderLab();
  if (announce) showToast(`已撤回上一本：${last.book}`);
}

function undoToStep(step) {
  const i = state.history.findIndex(h => Number(h.step) === Number(step));
  if (i < 0) return;
  const rec = state.history[i];
  state.skills = [...rec.before];
  state.history = state.history.slice(0, i);
  state.lastResult = null; state.mcResult = null; state.mcMeta = null;
  state.skillPage = 0;
  state.selectedBook = rec.book || null;
  saveState(); renderLab();
  showToast(`已撤回第 ${step} 步及之后`);
}

function undoAndRetry() {
  if (!state.history.length) return;
  const book = state.history[state.history.length - 1].book;
  undoStep(false);
  state.selectedBook = book;
  saveState(); renderLab();
  showToast(`已撤回并重新选中：${book}（学习按钮可重打）`);
}

function castBook() {
  const book = state.selectedBook;
  if (!book) return;
  const res = E.applyBook({ skills: state.skills, carry: state.carry }, book, Math.random);
  if (!res.ok) {
    state.lastResult = { ok: false, message: res.message };
    renderLab();
    return;
  }
  const step = state.history.length + 1;
  state.history.push({ step, book, outcome: res.outcome, lost: res.lost, pAdd: res.pAdd, before: res.previous });
  state.skills = res.state.skills;
  state.skillPage = Math.floor(Math.max(0, state.skills.indexOf(book)) / SKILLS_PER_PAGE);
  state.lastResult = { ok: true, step, book, outcome: res.outcome, lost: res.lost, pAdd: res.pAdd };
  state.selectedBook = null;
  state.mcResult = null; state.mcMeta = null;
  saveState(); renderLab();
}

function runMonteCarlo() {
  if (!state.targets.size) { showToast('先设一个目标：点技能卡 ★，或“目标 = 当前全部”。'); return; }
  // Do not use safeInt() here: it is clamped to the carry-level range.
  const trials = Math.max(1, Math.min(5000, Math.round(Number($('#trialSelect').value) || 1000)));
  const maxBooks = Math.max(1, Math.min(500, Math.round(Number($('#maxBooksSelect').value) || 200)));
  const seed = (typeof crypto !== 'undefined' && crypto.getRandomValues)
    ? crypto.getRandomValues(new Uint32Array(1))[0] : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  const res = E.simulateToTargets({ currentSkills: state.skills, carry: state.carry, targets: [...state.targets], trials, maxBooks, seed });
  state.mcResult = res; state.mcMeta = { trials, maxBooks, seed };
  renderMCResult();
  renderAdvice();
}

/* ------------------------------------------------------------------ modals */

function prepareModal(kicker, title) {
  $('#modalKicker').textContent = kicker;
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = '';
  if (!$('#modal').open) $('#modal').showModal();
}

function closeModal() { if ($('#modal').open) $('#modal').close(); MODAL_STATE = null; }

function openBookPicker(mode = 'book') {
  MODAL_STATE = { mode, query: '', filter: 'relevant' };
  prepareModal(mode === 'book' ? 'CHOOSE YOUR BOOK · 01' : 'ADD TO TARGETS · 02',
    mode === 'book' ? '选择要打的魔兽要诀' : '加一个目标技能');
  const body = $('#modalBody');
  body.innerHTML = `
    <label class="search-field picker-search"><span aria-hidden="true">⌕</span>
      <input id="pickerSearch" type="search" placeholder="${mode === 'book' ? '搜技能名 / 家族 / 效果…' : '搜目标技能名 / 家族 / 效果…'}" autocomplete="off" aria-label="搜索技能">
    </label>
    <div id="pickerFilters" class="filter-chips picker-filters" role="group" aria-label="技能筛选"></div>
    <p class="picker-note" id="pickerNote"></p>
    <div id="pickerList" class="picker-list"></div>`;
  $('#pickerSearch').addEventListener('input', (e) => { MODAL_STATE.query = e.target.value; renderPickerList(); });
  $('#pickerFilters').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-pfilter]'); if (!b) return;
    MODAL_STATE.filter = b.dataset.pfilter; renderPickerFilters(); renderPickerList();
  });
  renderPickerFilters(); renderPickerList();
  $('#pickerSearch').focus();
}

/* ------------------------- manual initial skills editor ------------------- */

function filteredInitialSkills() {
  const q = MODAL_STATE.query.trim().toLowerCase();
  let list = CATALOG.skills.filter(s => {
    if (MODAL_STATE.filter === 'relevant') return s.isSummonSkill || s.inOfficialTable;
    if (MODAL_STATE.filter === 'selected') return MODAL_STATE.selected.includes(s.name);
    return true;
  });
  if (q) list = list.filter(s => `${s.name} ${s.family} ${s.desc} ${s.previewDesc || ''}`.toLowerCase().includes(q));
  return list.sort((a, b) => {
    if (q) {
      const as = a.name.toLowerCase().startsWith(q) ? 0 : 1, bs = b.name.toLowerCase().startsWith(q) ? 0 : 1;
      if (as !== bs) return as - bs;
    }
    return (Number(b.standardBook) - Number(a.standardBook)) || (b.summonCount - a.summonCount) || ((TIER_ORDER[b.tier] || 0) - (TIER_ORDER[a.tier] || 0)) || a.name.localeCompare(b.name, 'zh');
  });
}

function drawInitialSkillEditor() {
  if (!MODAL_STATE || MODAL_STATE.mode !== 'initial') return;
  const m = MODAL_STATE;
  const list = filteredInitialSkills();
  const full = m.selected.length >= E.maxSlots;
  $('#initialFilterChips').innerHTML = [
    ['relevant', '相关', CATALOG.meta.counts.relevantSkills],
    ['selected', '已选', m.selected.length],
    ['all', '全部', CATALOG.meta.counts.skillNames],
  ].map(([key, label, n]) => `<button type="button" class="filter-chip ${m.filter === key ? 'is-active' : ''}" data-initial-filter="${key}">${label} <span>${n}</span></button>`).join('');
  $('#initialSelectedCount').textContent = String(m.selected.length);
  $('#initialSelectedMax').textContent = String(E.maxSlots);
  $('#initialSelectedChips').innerHTML = m.selected.length
    ? m.selected.map(name => `<button type="button" class="initial-chip" data-remove-initial="${esc(name)}" title="点击从初始技能移除">${skillIconHtml(E.skillsByName.get(name))}<span>${esc(name)}</span><b aria-hidden="true">×</b></button>`).join('')
    : `<span class="mini-empty">还没选初始技能。可从下方 603 个技能名中挑选，或点“恢复本宠默认”。</span>`;
  const conflicts = [];
  for (let i = 0; i < m.selected.length; i++) for (let j = i + 1; j < m.selected.length; j++) {
    if (E.hardConflict(m.selected[i], m.selected[j])) conflicts.push(`${m.selected[i]} ↔ ${m.selected[j]}`);
  }
  $('#initialWarning').hidden = !conflicts.length;
  $('#initialWarning').textContent = conflicts.length
    ? `注意：这些技能在真实游戏中硬互斥、不能同时拥有：${conflicts.slice(0, 3).join('；')}${conflicts.length > 3 ? ' 等' : ''}。仍可保存用于验证，但真实游戏不可达。`
    : '';
  const slice = list.slice(0, 160);
  $('#initialSkillList').innerHTML = slice.length ? slice.map(s => {
    const selected = m.selected.includes(s.name);
    const disabled = !selected && full;
    return `<button type="button" class="picker-item initial-pick ${selected ? 'is-current' : ''}" data-initial-skill="${esc(s.name)}" aria-pressed="${selected}" ${disabled ? 'disabled' : ''}>
      <span class="initial-check" aria-hidden="true">${selected ? '✓' : ''}</span>
      <span class="tier-badge" data-tier="${esc(s.tier)}">${esc(s.tier)}</span>
      ${skillIconHtml(s)}
      <span class="picker-copy"><strong>${esc(s.name)}${s.preview ? ' <span class="badge badge-red">测试新增</span>' : (s.previewDesc ? ' <span class="badge badge-red">测试调整</span>' : '')}</strong><small>${esc(s.family)}家族 · ${s.summonCount ? `出现于 ${s.summonCount} 只召唤兽` : (s.inOfficialTable ? '官方图鉴' : '技能字典')}</small><span class="picker-desc">${esc(skillDescText(s))}</span></span>
      <span class="picker-extra">${selected ? '<span class="ok">已在初始</span>' : (disabled ? '<span class="warn">已满 24 格</span>' : '<span>点击选取</span>')}</span>
    </button>`;
  }).join('') : `<div class="codex-empty"><strong>没有匹配</strong>试试更短的关键词，或切换到“全部”。</div>`;
  if (list.length > slice.length) $('#initialSkillList').insertAdjacentHTML('beforeend', `<p class="picker-note">还有 ${list.length - slice.length} 条结果；继续输入可缩小范围。</p>`);
}

function toggleInitialSkill(name) {
  if (!MODAL_STATE || MODAL_STATE.mode !== 'initial' || !E.skillsByName.has(name)) return;
  const i = MODAL_STATE.selected.indexOf(name);
  if (i >= 0) MODAL_STATE.selected.splice(i, 1);
  else if (MODAL_STATE.selected.length >= E.maxSlots) { showToast(`初始技能最多 ${E.maxSlots} 格。`); return; }
  else MODAL_STATE.selected.push(name);
  const top = $('#initialSkillList')?.scrollTop || 0;
  drawInitialSkillEditor();
  if ($('#initialSkillList')) $('#initialSkillList').scrollTop = top;
}

function openInitialSkillEditor() {
  if (!E) return;
  const pet = currentPet();
  MODAL_STATE = {
    mode: 'initial', query: '', filter: 'relevant',
    selected: [...(state.initialSkills || pet?.defaultSkills || [])].filter(n => E.skillsByName.has(n)),
  };
  prepareModal('INITIAL SKILLS · 手动设置', '设置初始技能');
  $('#modalBody').innerHTML = `
    <p class="initial-lead">从 603 个技能名里勾选<strong>初始技能</strong>；已选顺序就是入台顺序。保存后，当前台面会替换成这份初始技能，并清空操作记录、撤销栈和蒙特卡洛结果。</p>
    <div class="initial-topline">
      <label class="search-field picker-search"><span aria-hidden="true">⌕</span><input id="initialSkillSearch" type="search" placeholder="搜技能名 / 家族 / 效果，例如：高级必杀、须弥" autocomplete="off" aria-label="搜索初始技能"></label>
      <button id="initialDefaultBtn" class="btn btn-small btn-ghost" type="button">恢复本宠默认</button>
    </div>
    <div id="initialFilterChips" class="filter-chips picker-filters" role="group" aria-label="初始技能筛选"></div>
    <div class="initial-selected">
      <div class="initial-selected-head"><strong>已选 <span id="initialSelectedCount">0</span> / <span id="initialSelectedMax">24</span> 格</strong><span>点击已选标签可移除 · 只按下面顺序入台</span></div>
      <div id="initialSelectedChips" class="initial-chips"></div>
      <p id="initialWarning" class="initial-warning" hidden></p>
    </div>
    <div id="initialSkillList" class="initial-list"></div>
    <div class="initial-actions">
      <button id="initialClearBtn" class="text-btn text-btn-danger" type="button">全部清空</button>
      <span class="initial-actions-note">未选任何技能也可保存：0 → 1 第一本必定学会。</span>
      <button id="initialSaveBtn" class="btn btn-gold" type="button">保存并应用初始技能</button>
    </div>`;
  $('#initialSkillSearch').addEventListener('input', (e) => { MODAL_STATE.query = e.target.value; drawInitialSkillEditor(); });
  $('#initialFilterChips').addEventListener('click', (e) => { const b = e.target.closest('button[data-initial-filter]'); if (b) { MODAL_STATE.filter = b.dataset.initialFilter; drawInitialSkillEditor(); } });
  $('#initialSkillList').addEventListener('click', (e) => { const b = e.target.closest('button[data-initial-skill]'); if (b && !b.disabled) toggleInitialSkill(b.dataset.initialSkill); });
  $('#initialSelectedChips').addEventListener('click', (e) => { const b = e.target.closest('button[data-remove-initial]'); if (b) toggleInitialSkill(b.dataset.removeInitial); });
  $('#initialDefaultBtn').addEventListener('click', () => { if (!pet) return; MODAL_STATE.selected = [...pet.defaultSkills]; drawInitialSkillEditor(); });
  $('#initialClearBtn').addEventListener('click', () => { MODAL_STATE.selected = []; drawInitialSkillEditor(); });
  $('#initialSaveBtn').addEventListener('click', saveInitialSkills);
  drawInitialSkillEditor();
  $('#initialSkillSearch').focus();
}

function saveInitialSkills() {
  if (!MODAL_STATE || MODAL_STATE.mode !== 'initial') return;
  state.initialSkills = [...MODAL_STATE.selected];
  state.skills = [...MODAL_STATE.selected];
  state.history = [];
  state.lastResult = null;
  state.mcResult = null;
  state.mcMeta = null;
  state.skillPage = 0;
  saveState();
  closeModal();
  renderLab();
  showToast(`初始技能已设置：${state.initialSkills.length} 个`);
}

function filteredPickerSkills() {
  const q = MODAL_STATE.query.trim().toLowerCase();
  let list = CATALOG.skills.filter(s => {
    if (MODAL_STATE.filter === 'relevant') return s.isSummonSkill || s.inOfficialTable;
    if (MODAL_STATE.filter === 'standard') return s.standardBook;
    if (MODAL_STATE.filter === 'super') return s.isSuper;
    return true;
  });
  if (q) list = list.filter(s => `${s.name} ${s.family} ${s.desc} ${s.previewDesc || ''}`.toLowerCase().includes(q));
  return list.sort((a, b) => {
    if (q) {
      const as = a.name.toLowerCase().startsWith(q) ? 0 : 1, bs = b.name.toLowerCase().startsWith(q) ? 0 : 1;
      if (as !== bs) return as - bs;
    }
    return (Number(b.standardBook) - Number(a.standardBook)) || (b.summonCount - a.summonCount) || ((TIER_ORDER[b.tier] || 0) - (TIER_ORDER[a.tier] || 0)) || a.name.localeCompare(b.name, 'zh');
  });
}

function renderPickerFilters() {
  const isBook = MODAL_STATE.mode === 'book';
  const defs = [
    ['relevant', '相关', CATALOG.meta.counts.relevantSkills],
    ...(isBook ? [['standard', '经典兽诀', CATALOG.meta.counts.standardBookNames], ['super', '超级', CATALOG.meta.counts.superSkills]] : []),
    ['all', '全部', CATALOG.meta.counts.skillNames],
  ];
  $('#pickerFilters').innerHTML = defs.map(([key, label, n]) =>
    `<button type="button" class="filter-chip ${MODAL_STATE.filter === key ? 'is-active' : ''}" data-pfilter="${key}">${label} <span>${n}</span></button>`).join('');
  const counts = CATALOG.meta.counts;
  const previewSkill = counts.previewNewSkills ? `，含 ${counts.previewNewSkills} 个测试服新增（源源不绝）` : '';
  $('#pickerNote').textContent = isBook
    ? `本器允许选任意官方技能名来验证单次打书（含特殊/超级兽诀）；真实游戏中并非每个技能都有普通魔兽要诀。蓝色“相关”= ${counts.summonRelatedSkills} 个召唤兽相关 + 148 个官方图鉴技能的去重并集（${counts.relevantSkills}）${previewSkill}。`
    : '目标 = 最终必须同时拥有的完整技能集合。可以多次添加；也可直接点技能卡右上角的 ★。';
}

function renderPickerList() {
  const list = filteredPickerSkills();
  const root = $('#pickerList');
  if (!root) return;
  const slice = list.slice(0, 140);
  if (!slice.length) {
    root.innerHTML = `<div class="codex-empty"><strong>没有匹配</strong>试试更短的关键词，或切换到“全部”。</div>`;
    return;
  }
  const isBook = MODAL_STATE.mode === 'book';
  let html = '';
  for (const s of slice) {
    let extra = '', disabled = false, why = '';
    if (isBook) {
      const pv = E.preview({ skills: state.skills, carry: state.carry }, s.name);
      if (pv.ok) {
        extra = pv.pAdd > 0 ? `<span class="ok">可学 · 加格 ${pct(pv.pAdd)}</span><span>否则随机顶替</span>` : `<span class="ok">可学 · 顶替</span><span>不会加格</span>`;
      } else {
        disabled = true;
        extra = `<span class="warn">${pv.code === 'conflict' ? `硬冲突：${esc(pv.conflicts.join('、'))}` : pv.code === 'duplicate' ? '已拥有同名同级' : esc(pv.message)}</span>`;
      }
    } else {
      if (state.targets.has(s.name)) { disabled = true; extra = '<span class="ok">已在目标</span>'; }
      else if (state.skills.includes(s.name)) extra = '<span class="ok">已在当前</span><span>可设为目标</span>';
      else extra = '<span>点击加入目标</span>';
    }
    const current = (isBook && state.selectedBook === s.name) || (!isBook && state.targets.has(s.name));
    html += `<button type="button" class="picker-item ${current ? 'is-current' : ''}" data-pick-skill="${esc(s.name)}" ${disabled ? 'disabled' : ''} aria-label="${esc(isBook ? '选择兽诀 ' : '设为目标 ') + esc(s.name)}">
      <span class="tier-badge" data-tier="${esc(s.tier)}">${esc(s.tier)}</span>
      ${skillIconHtml(s)}
      <span class="picker-copy"><strong>${esc(s.name)}${s.preview ? ' <span class="badge badge-red">测试新增</span>' : (s.previewDesc ? ' <span class="badge badge-red">测试调整</span>' : '')}</strong><small>${esc(s.family)}家族 · ${s.summonCount ? `出现于 ${s.summonCount} 只召唤兽` : (s.inOfficialTable ? '官方图鉴' : '技能字典')}</small><span class="picker-desc">${esc(skillDescText(s))}</span></span>
      <span class="picker-extra">${extra}</span>
    </button>`;
  }
  if (list.length > slice.length) html += `<p class="picker-note">还有 ${list.length - slice.length} 条结果；继续输入可缩小范围。</p>`;
  root.innerHTML = html;
  root.onclick = (e) => {
    const b = e.target.closest('button[data-pick-skill]'); if (!b || b.disabled) return;
    const name = b.dataset.pickSkill;
    if (MODAL_STATE.mode === 'book') {
      state.selectedBook = name; state.mcResult = null; state.mcMeta = null; saveState(); closeModal(); renderLab();
    } else {
      addTargetFromUi(name); closeModal();
    }
  };
}

function addTargetFromUi(name) {
  if (!E.skillsByName.has(name)) return;
  state.targets.add(name); state.mcResult = null; state.mcMeta = null; saveState(); renderLab();
  showToast(`已加入目标：${name}`);
}

function openPetDetail(petId) {
  const pet = E.petsById.get(String(petId)); if (!pet) return;
  prepareModal(pet.preview ? 'BESTIARY ENTRY · 开发测试前瞻' : 'BESTIARY ENTRY · 官方数据', pet.name);
  const tierChip = (name) => `<span class="detail-skill" data-tier="${esc(skillTier(name))}">${skillIconHtml(E.skillsByName.get(name))}${esc(name)}</span>`;
  const block = (title, list) => list.length ? `<div class="detail-block"><h3>${title}</h3><div class="detail-skills">${list.map(tierChip).join('')}</div></div>` : '';
  const statLabels = [['attack', '攻击资质'], ['defense', '防御资质'], ['hp', '体力资质'], ['mana', '法力资质'], ['speed', '速度资质'], ['dodge', '躲闪资质'], ['growth', '成长'], ['lifespan', '寿命']];
  const stats = statLabels.map(([k, label]) => {
    const v = pet.stats[k] || [];
    if (!v.length) return '';
    return `<div class="stat-cell"><b>${esc(v[0])}${v.length > 1 ? `–${esc(v[1])}` : ''}</b><span>${label}</span></div>`;
  }).join('');
  const isGod = pet.group === '神兽';
  const blocks = [
    block(isGod ? '初始技能' : '必带技能', pet.baseSkills),
    block(isGod ? '转生后技能' : '可能携带技能', pet.possibleSkills),
    ...(isGod ? [] : block('初始/示例技能', pet.defaultSkills)),
  ].join('');
  const body = $('#modalBody');
  body.innerHTML = `<div class="pet-detail">
    <div class="pet-detail-top">
      <div class="pet-avatar">${pet.icon ? `<img src="${esc(pet.icon)}" alt="${esc(pet.name)}" loading="lazy">` : `<span>${esc(pet.name.slice(0, 1))}</span>`}</div>
      <div><div class="pet-detail-name">${esc(pet.name)}${pet.epithet ? ` <small style="font-family:var(--sans);font-size:12px;font-weight:400;color:var(--muted)">${esc(pet.epithet)}</small>` : ''}</div><div class="pet-badges"><span class="badge badge-jade">参战 ${esc(carryLabel(pet))}</span><span class="badge">${esc(pet.group)}</span>${pet.isRare ? '<span class="badge badge-gold">稀有</span>' : ''}${pet.preview ? '<span class="badge badge-red">2026-12 开发测试</span>' : `<span class="badge badge-purple">官方类型码 ${esc(pet.typeCode)}</span>`}</div></div>
    </div>
    <p class="pet-detail-desc">${esc(pet.desc || '暂无简介')}</p>
    ${pet.preview ? `<div class="callout callout-gold"><strong>${esc(pet.previewStatus || '开发测试前瞻')} · 预计 ${esc(pet.previewFullRelease || '2026-12-29')} 全服</strong><span>测试窗口 ${esc(pet.previewWindow || '2026-12-16至12-22')}。${esc(pet.rarityBasis || '')}。数据来自官方前瞻与 12-16 玩家图鉴；官方 gSync 尚未收录，可能改动，不是最终数值。</span></div>` : ''}
    <div class="detail-block"><h3>获取场景 / 说明</h3><p>${esc(pet.scene || '官方数据未列场景')}。${esc(pet.getNote || '')}</p></div>
    ${blocks || '<p class="detail-note">官方数据中这只没有列初始/可能技能，可从技能图鉴选择。</p>'}
    ${stats ? `<div class="detail-block"><h3>${pet.preview ? '开发测试资质（二手转写）' : '官方资质范围 <small style="color:var(--faint);font-family:var(--sans);font-size:10px;font-weight:400">（gSync 数据）</small>'}</h3><div class="stats-grid">${stats}</div></div>` : ''}
    <p class="detail-note">${pet.preview ? `来源：官方 12-18/19 前瞻 + 2026-12-16 玩家图鉴 + 叶子猪盘点。官方 gSync 数据 ${esc(CATALOG.meta.dataTime)} 尚未收录；图标未入官方资源，暂用姓字占位。` : `来源：网易《梦幻西游》综合工具箱 gSync 数据，op_time ${esc(CATALOG.meta.dataTime)}。图标来自官方静态资源（部分新召唤兽无可用图标，使用姓字代替）。`}</p>
    <div class="detail-actions"><button class="btn btn-gold" type="button" id="detailUseBtn">用 ${esc(pet.name)} 上推演台</button><button class="btn btn-ghost" type="button" id="detailCloseBtn">继续看看</button></div>
  </div>`;
  $('#detailUseBtn').addEventListener('click', () => { closeModal(); choosePet(pet.id); });
  $('#detailCloseBtn').addEventListener('click', closeModal);
}

/* ------------------------------------------------------------------ rendering */

function renderLab() {
  if (!CATALOG) return;
  const pet = currentPet();
  renderPetPanel(pet);
  renderBoardChrome(pet);
  renderSkillGrid();
  renderPreview();
  renderTargets();
  renderLaoduanAdvice();
  renderAdvice();
  renderHistory();
  const c = $('#carryInput'); if (c && document.activeElement !== c) c.value = state.carry;
  $('#undoBtn').disabled = !state.history.length;
  const meta = $('#slotMeta');
  if (meta) {
    const manual = pet && Array.isArray(state.initialSkills) && JSON.stringify(state.initialSkills) !== JSON.stringify(pet.defaultSkills);
    meta.textContent = `${state.skills.length} / ${E.maxSlots} 格 · 初始 ${state.initialSkills.length}${manual ? '（手动）' : ''}`;
  }
  renderLastResult();
}

function renderBoardChrome(pet) {
  const nameEl = $('#boardPetName'), levelEl = $('#boardPetLevel'), portrait = $('#boardPetPortrait'), statsEl = $('#boardStats');
  if (nameEl) nameEl.textContent = pet ? pet.name : '未选择';
  if (levelEl) levelEl.textContent = pet ? `参战 ${pet.carry} 级` : '';
  if (portrait) portrait.innerHTML = pet
    ? (pet.icon ? `<img src="${esc(pet.icon)}" alt="${esc(pet.name)}的召唤兽形象">` : `<span class="mhxy-portrait-fallback">${esc(pet.name.slice(0, 1))}</span>`)
    : '';
  if (!statsEl) return;
  if (!pet) { statsEl.innerHTML = `<p class="mhxy-stats-empty">选择召唤兽后显示 gSync 资质区间。</p>`; return; }
  const st = pet.stats || {};
  const rng = (a) => {
    if (!Array.isArray(a) || !a.length) return '—';
    return a[0] === a[1] ? String(a[0]) : `${a[0]}–${a[1]}`;
  };
  const rows = [
    ['攻击资质', rng(st.attack)], ['防御资质', rng(st.defense)],
    ['体力资质', rng(st.hp)], ['法力资质', rng(st.mana)],
    ['速度资质', rng(st.speed)], ['躲闪资质', rng(st.dodge)],
    ['寿　　命', rng(st.lifespan)], ['成　　长', rng(st.growth)],
    ['五　　行', '—'],
  ];
  statsEl.innerHTML = rows.map(([label, val]) => {
    const title = label.includes('五') ? '官方 gSync 数据没有提供每只召唤兽的五行；这里不编造。' : '官方 gSync 数据区间；与游戏内个体实际资质可能不同。';
    return `<div class="mhxy-stat" title="${esc(title)}"><span class="mhxy-stat-label">${esc(label)}</span><span class="mhxy-stat-value">${esc(val)}</span></div>`;
  }).join('');
}

function renderPetPanel(pet) {
  const root = $('#petCard');
  if (!pet) { root.innerHTML = `<div class="empty-board"><h3>还没选召唤兽</h3><p>点击“更换召唤兽”开始。</p></div>`; return; }
  root.innerHTML = `<div class="pet-card-inner${pet.preview ? ' is-preview' : ''}">
    <div class="pet-card-top">
      <div class="pet-avatar">${pet.icon ? `<img src="${esc(pet.icon)}" alt="${esc(pet.name)}">` : `<span>${esc(pet.name.slice(0, 1))}</span>`}</div>
      <div class="pet-card-copy"><strong class="pet-name">${esc(pet.name)}</strong>
        <div class="pet-badges"><span class="badge badge-jade">参战 ${esc(carryLabel(pet))}</span><span class="badge">${esc(pet.group)}</span>${pet.isRare ? '<span class="badge badge-gold">稀有</span>' : ''}${previewBadge(pet)}</div>
      </div>
    </div>
    <p class="pet-desc">${esc(pet.desc || '')}</p>
    <p class="pet-scene">出现：${esc(pet.scene || '—')}</p>
  </div>`;
  const suggestions = [...new Set([...pet.baseSkills, ...pet.possibleSkills, ...pet.defaultSkills])].slice(0, 32);
  const chips = $('#petSkillChips');
  chips.innerHTML = suggestions.map(name => {
    const tier = skillTier(name);
    return `<button type="button" class="skill-chip ${hasSkill(name) ? 'is-in' : ''}" data-add-skill="${esc(name)}" data-tier="${esc(tier)}" aria-pressed="${hasSkill(name)}" title="${esc(skillDescText(E.skillsByName.get(name)))}">${skillIconHtml(E.skillsByName.get(name))}${esc(name)}</button>`;
  }).join('') || `<span class="mini-empty">官方数据未列关联技能。</span>`;
  chips.onclick = (e) => { const b = e.target.closest('button[data-add-skill]'); if (b) addSkillToBoard(b.dataset.addSkill); };
  $('#petSkillChips').previousElementSibling.querySelector('span').textContent = pet.preview
    ? '测试服必带 / 可带技能'
    : (pet.group === '神兽' ? '它的初始 / 转生技能' : '它的关联技能（必带 + 可能携带）');
}

function renderSkillGrid() {
  const root = $('#skillGrid');
  const empty = $('#emptyBoard');
  const pager = $('#skillPager');
  const total = state.skills.length;
  const pages = Math.max(1, Math.ceil(total / SKILLS_PER_PAGE));
  state.skillPage = Math.max(0, Math.min(Number(state.skillPage) || 0, pages - 1));
  const start = state.skillPage * SKILLS_PER_PAGE;
  const slots = Array.from({ length: SKILLS_PER_PAGE }, (_, j) => state.skills[start + j] || null);
  root.innerHTML = slots.map((name, j) => {
    if (!name) return `<div class="skill-slot-empty" aria-hidden="true"></div>`;
    const i = start + j;
    const s = E.skillsByName.get(name);
    const tier = s?.tier || '特殊';
    return `<article class="skill-card ${state.targets.has(name) ? 'is-target' : ''}" data-tier="${esc(tier)}" data-skill="${esc(name)}" tabindex="0" aria-label="${esc(`第${i + 1}格 ${name}，${tier}技能`)}" title="${esc(`${name} · ${skillDescText(s)}`)}">
      <span class="skill-card-icon-frame">${skillIconHtml(s)}</span>
      <span class="skill-card-name">${esc(name)}</span>
      <button type="button" class="target-star ${state.targets.has(name) ? 'is-on' : ''}" data-action="target" data-name="${esc(name)}" aria-pressed="${state.targets.has(name)}" aria-label="${state.targets.has(name) ? '取消目标 ' : '设为目标 '}${esc(name)}" title="设为最终目标">★</button>
      <button type="button" class="skill-remove" data-action="remove" data-name="${esc(name)}" aria-label="从台面移除 ${esc(name)}" title="从台面移除">×</button>
    </article>`;
  }).join('');
  empty.hidden = total > 0;
  if (pager) {
    pager.hidden = pages <= 1;
    $('#skillPageLabel').textContent = `${state.skillPage + 1} / ${pages}`;
    $('#skillPrev').disabled = state.skillPage <= 0;
    $('#skillNext').disabled = state.skillPage >= pages - 1;
  }
}

function renderPreview() {
  const box = $('#previewBox'), cast = $('#castBtn');
  const oddsNumber = $('#oddsNumber'), replaceNumber = $('#replaceNumber'), sentence = $('#oddsSentence'), fill = $('#oddsBarFill');
  const bookName = state.selectedBook;
  const book = bookName ? E.skillsByName.get(bookName) : null;
  $('#selectedBookName').textContent = bookName || '还没有选书';
  if (!book) {
    box.innerHTML = `<p class="preview-note">选一本魔兽要诀，看看这一本在你的台面上会发生什么。也可以先点“规则与假设”搞清楚概率来源。</p>`;
    oddsNumber.textContent = '—'; replaceNumber.textContent = '—'; fill.style.width = '0%';
    sentence.textContent = '选择一本兽诀后显示本次加格 / 顶替概率。';
    cast.disabled = true; cast.setAttribute('aria-disabled', 'true'); return;
  }
  const pv = E.preview({ skills: state.skills, carry: state.carry }, bookName);
  if (!pv.ok) {
    box.innerHTML = `<div class="preview-top"><strong>打「<b>${esc(bookName)}</b>」</strong><span class="preview-state state-block">不可直接学习</span></div>
      <p class="preview-note warn">${esc(pv.message)}</p>`;
    oddsNumber.textContent = '—'; replaceNumber.textContent = '—'; fill.style.width = '0%';
    sentence.textContent = pv.message;
    cast.disabled = true; cast.setAttribute('aria-disabled', 'true'); return;
  }
  const n = state.skills.length;
  let why = '';
  if (n === 0) why = '第一本必定学会，并直接增加一个技能格。';
  else if (n === 1) why = '本次若“不遗忘”则加一格；否则随机顶替当前 1 个技能。';
  else if (n === 2) why = '本次若“不遗忘”则加一格；否则随机顶替当前 2 个中的一个。';
  else if (n === 3 && Number(state.carry) < 125) why = '3 技能且参战 <125：符合 5% 顶 4 的门槛；失败不会“降格”，而是随机顶替一本。';
  else if (n === 3) why = '3 技能且参战 ≥125：不会加格。必定随机顶替一本。';
  else why = '已有 4 个及以上技能：不会加格；必定随机顶替一本。';
  let warnings = '';
  if (pv.duplicateFamily.length) warnings += `<p class="preview-note warn">同族已有：${pv.duplicateFamily.map(esc).join('、')}。同族可共存，但通常只有最高级效果生效，仍要占一格。</p>`;
  if (book.tier === '超级') warnings += `<p class="preview-note warn">超级兽诀仅按“普通过程”演示单次概率；真实超级兽诀有额外上限/规则，本模拟器未建模。</p>`;
  box.innerHTML = `<div class="preview-top"><strong>打「<b>${esc(bookName)}</b>」</strong><span class="preview-state state-ok">可学习</span></div>
    <div class="preview-numbers">
      <div><b>${pct(pv.pAdd)}</b><span>不遗忘 · 加格</span></div>
      <div><b>${pct(pv.pReplace)}</b><span>顶替已有技能</span></div>
      <div><b>${pv.expectedAttempts ? `${round1(pv.expectedAttempts)} 本` : '—'}</b><span>若只等加格 · 期望</span></div>
    </div>
    <p class="preview-note">${why}</p>${warnings}`;
  oddsNumber.textContent = pct(pv.pAdd); replaceNumber.textContent = pct(pv.pReplace); fill.style.width = `${pv.pAdd * 100}%`;
  sentence.textContent = why;
  cast.disabled = false; cast.disabled = false; cast.removeAttribute('aria-disabled');
}

function renderAdvice() {
  const card = $('#adviceCard'); if (!card) return;
  const set = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  const btn = $('#adviceApplyBtn');
  const mode = state.adviceMode === 'laoduan' ? 'laoduan' : 'official';
  $$('[data-advice-mode]').forEach(b => {
    const on = b.dataset.adviceMode === mode;
    b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
  });
  if (mode === 'laoduan') { renderLaoduanPrimaryAdvice(); return; }
  const maxBooks = Math.max(1, Math.min(500, Number($('#maxBooksSelect')?.value) || 200));
  const targets = [...state.targets];
  const usingFormal = !!(state.mcResult && state.mcMeta && state.mcMeta.maxBooks === maxBooks && state.mcResult.trials);
  const setAction = (action, book = null, text = '') => {
    state.adviceEstimate = { ...(state.adviceEstimate || {}), action, book };
    if (btn) { btn.disabled = !action; btn.textContent = text || '采用建议'; }
  };
  const resetRates = (label = '预算内预计达标率') => {
    set('#adviceRateLabel', label); set('#adviceSuccessRate', '—'); set('#adviceStepRate', '—'); set('#adviceMedian', '—');
  };

  if (!targets.length) {
    set('#adviceTag', '先设目标');
    set('#adviceTitle', '先定下要留下的技能');
    set('#adviceReason', state.skills.length
      ? '把“可接受集合”设为目标，才能按规则测算下一步该怎么打。可以点下面“采用：目标 = 当前全部”，再点“+ 加目标”补一个想追的技能。'
      : '台面还是空的。先等 0→1 的 100% 机会；设目标后再测算。');
    resetRates('等待目标');
    set('#adviceBudgetLabel', '设目标后自动测算');
    set('#adviceNote', '预计成功率按“官方加格门槛 + 硬冲突/容量拦截 + 等概率顶替假设”测算，不是官方公式。');
    state.adviceEstimate = { status: 'no-target' };
    setAction(state.skills.length ? 'lock-current' : null, null, state.skills.length ? '采用：目标 = 当前全部' : '先载入初始技能');
    return;
  }

  const sim = usingFormal ? state.mcResult : E.simulateToTargets({
    currentSkills: state.skills, carry: state.carry, targets, trials: 600, maxBooks, seed: 20261221,
  });
  if (!sim.valid) {
    set('#adviceTag', '不可达');
    set('#adviceTitle', '这个目标目前不可达');
    set('#adviceReason', sim.validation.join(' '));
    resetRates('无法测算');
    set('#adviceBudgetLabel', '先修目标或换胚子');
    set('#adviceNote', '不满足规则的目标不会给出虚假的“成功率”；容量、硬冲突等必须先解决。');
    state.adviceEstimate = { status: 'invalid', validation: sim.validation };
    setAction(null, null, '先修目标');
    return;
  }

  const missing = targets.filter(t => !state.skills.includes(t));
  if (!missing.length) {
    set('#adviceTag', '已达成');
    set('#adviceTitle', '目标已达成 · 建议停手');
    set('#adviceReason', '当前技能已经包含你的全部目标。继续打只会增加失去已有目标的风险；把“达标即停”当成规则，而不是再赌一本。');
    set('#adviceRateLabel', '目标达成率'); set('#adviceSuccessRate', '100%'); set('#adviceStepRate', '—'); set('#adviceMedian', '0 本');
    set('#adviceBudgetLabel', '当前状态已满足');
    set('#adviceNote', '如果你还想追更多技能，先把新目标加进去再重新测算。');
    state.adviceEstimate = { status: 'done', successRate: 1, median: 0, stepRate: null };
    setAction(null, null, '已达成，无需再打');
    return;
  }

  const n = state.skills.length;
  const k = targets.length - missing.length;
  const book = missing.includes(state.selectedBook) ? state.selectedBook : missing[0];
  const pv = E.preview({ skills: state.skills, carry: state.carry }, book);
  const nonTarget = Math.max(0, n - k);
  const pStep = pv.ok ? pv.pAdd + (n ? pv.pReplace * nonTarget / n : 0) : null;
  const missingPreview = missing.length <= 3 ? missing.map(esc).join('、') : `${missing.slice(0, 3).map(esc).join('、')} 等 ${missing.length} 个`;
  set('#adviceTag', '可测算');
  set('#adviceTitle', missing.length === 1 ? `下一本：${book}` : `缺 ${missing.length} 个：先打 ${book}`);
  set('#adviceReason', missing.length === 1
    ? `只差「${book}」。当前 ${n} 个技能、参战 ${state.carry}：官方加格 ${pv.ok ? pct(pv.pAdd) : '—'}${nonTarget ? `；顶替到 ${nonTarget} 个非目标技能也能补齐` : ''}。下一本推进 1 格概率 ${pStep === null ? '—' : pct(pStep)}。`
    : `还缺 ${missingPreview}。等概率模型下，先打哪一本缺失目标没有可证实的顺序优势；这里按目标顺序示例选「${book}」。下一本推进 1 格概率 ${pStep === null ? '—' : pct(pStep)}。`);
  set('#adviceRateLabel', '预算内预计达标率');
  set('#adviceSuccessRate', pct(sim.successRate));
  set('#adviceStepRate', pStep === null ? '—' : pct(pStep));
  set('#adviceMedian', sim.median === null || sim.median === undefined ? '—' : `${sim.median} 本`);
  set('#adviceBudgetLabel', usingFormal
    ? `${state.mcMeta.trials.toLocaleString()} 次模拟 · 每局 ${maxBooks} 本`
    : `快速估算 600 次 · 每局 ${maxBooks} 本`);
  set('#adviceNote', '预计成功率 = 官方加格门槛 + 已验证硬冲突/容量拦截 + “等概率顶替”显式假设；不是官方承诺。缺失目标按随机补书策略估算。');
  state.adviceEstimate = {
    status: 'active', successRate: sim.successRate, median: sim.median, stepRate: pStep,
    book, missing: [...missing], maxBooks, trials: usingFormal ? state.mcMeta.trials : 600,
  };
  setAction('pick-book', book, state.selectedBook === book ? `已选建议书「${book}」` : `采用：选「${book}」`);

  // 建议也提示一个不增加概率但常见的成本原则；不编造价格。
  if (missing.length > 1) {
    set('#adviceNote', '预计成功率 = 官方加格门槛 + 硬冲突/容量拦截 + 等概率顶替假设；不是官方承诺。多本缺失时同模型等价，实际优先选更便宜的书——本器没有价格数据。');
  }
}

function renderLaoduanPrimaryAdvice() {
  const a = state.laoduanEstimate || { level: 'none' };
  const set = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  const btn = $('#adviceApplyBtn');
  if (a.level === 'danger') {
    set('#adviceTag', '老段 · 高危');
    set('#adviceTitle', '老段：停手，别打大法');
    set('#adviceReason', a.note);
    set('#adviceRateLabel', '按老段口述 · 保住须弥');
    set('#adviceSuccessRate', '20%');
    set('#adviceStepRate', '80%');
    set('#adviceMedian', '—');
    set('#adviceBudgetLabel', '视频口述 · 无样本');
    set('#adviceNote', '视频原话：“很有可能80%的概率都掉须弥”。若须弥是必须保留的目标，保住概率约20%。不是官方概率，不能与官方模型混读。');
    state.adviceEstimate = { status: 'laoduan', action: null, level: 'danger' };
    if (btn) { btn.disabled = true; btn.textContent = '老段：停手，不要打'; }
    return;
  }
  if (a.level === 'safe') {
    const book = state.selectedBook || '大法';
    set('#adviceTag', '老段 · 低风险');
    set('#adviceTitle', `老段：可打「${book}」`);
    set('#adviceReason', a.note);
    set('#adviceRateLabel', '按老段 · 成功机会');
    set('#adviceSuccessRate', '高');
    set('#adviceStepRate', '—');
    set('#adviceMedian', '—');
    set('#adviceBudgetLabel', '视频称“很难掉”，未给百分比');
    set('#adviceNote', '视频称1号位须弥很难掉、一般能成，但没有给任何百分比；这里只显示“高/低”，不伪造数字。');
    state.adviceEstimate = { status: 'laoduan', action: state.selectedBook ? 'pick-book' : null, book: state.selectedBook || null };
    if (btn) { btn.disabled = !state.selectedBook; btn.textContent = state.selectedBook ? `采用：选「${state.selectedBook}」` : '先选一本大法'; }
    return;
  }
  if (a.level === 'warn') {
    set('#adviceTag', '老段 · 冲突对');
    set('#adviceTitle', '老段：冲突对，可能二选一');
    set('#adviceReason', a.note);
    set('#adviceRateLabel', '按老段 · 冲突提示');
    set('#adviceSuccessRate', '二选一');
    set('#adviceStepRate', '—'); set('#adviceMedian', '—');
    set('#adviceBudgetLabel', '视频口述 · 无样本');
    set('#adviceNote', '作者说两个冲突技能同在时“很容易二选一”；没有具体比例，也没有官方权重表。不是官方硬冲突。');
    state.adviceEstimate = { status: 'laoduan', action: null, level: 'warn' };
    if (btn) { btn.disabled = true; btn.textContent = '老段：先看冲突对'; }
    return;
  }
  set('#adviceTag', '老段 · 无结论');
  set('#adviceTitle', '老段：此状态没有可套结论');
  set('#adviceReason', '老段视频只明确示范了须弥的跑位与少量冲突对；当前状态不在这些例子里，所以不编造预测。请切回“官方 / 等概率模型”看规则测算。');
  set('#adviceRateLabel', '按老段 · 无结论');
  set('#adviceSuccessRate', '—');
  set('#adviceStepRate', '—'); set('#adviceMedian', '—');
  set('#adviceBudgetLabel', '视频未覆盖此状态');
  set('#adviceNote', '视频只覆盖少量示例，不能推广成全量概率。主模型见“官方 / 等概率模型”。');
  state.adviceEstimate = { status: 'laoduan', action: null, level: 'none' };
  if (btn) { btn.disabled = true; btn.textContent = '老段：无结论'; }
}

function renderLaoduanAdvice() {
  const box = $('#laoduanBox'); if (!box) return;
  const set = (sel, text) => { const el = $(sel); if (el) el.textContent = text; };
  if (!LAODUAN) {
    box.dataset.level = 'none'; set('#laoduanVerdict', '老段规则数据未载入'); set('#laoduanExplain', '缺少 data/laoduan_position_2026_09.json。');
    state.laoduanEstimate = { level: 'none' }; return;
  }
  const S = state.skills;
  const hasFam = (fam) => S.some(x => familyOf(x) === fam);
  const pos = (fam) => { const i = S.findIndex(x => familyOf(x) === fam); return i < 0 ? null : i + 1; };
  const conflicts = LAODUAN.conflictPairs.filter(p => hasFam(p.a) && hasFam(p.b));
  const xumiPos = pos('须弥真言');
  let level = 'none', title = '未命中视频明确示例';
  let explain = '视频明确示范的是 4 技能须弥的跑位与少量冲突对；当前台面没有可套用的提示，不能拿来预测。此层只是玩家经验。';
  let rate = '';

  if (xumiPos && S.length === 4 && xumiPos === 4 && hasFam('法术连击')) {
    level = 'danger';
    title = '老段位置论：高危 · 须弥在 4 号位 + 法连';
    explain = '命中视频危险示例：4技能须弥，法连在2号位、须弥跑到4号位。视频说打大法很可能掉须弥，建议不要打，卖/回炉。这是作者口述，没有样本。';
    rate = '视频口述：约 80% 掉须弥（保住约 20%）；无样本，不是官方概率。';
  } else if (xumiPos === 1) {
    level = 'safe';
    title = '老段位置论：低风险 · 须弥在 1 号位';
    explain = '命中视频安全示例：须弥本该末位却跑到1号位。视频称打大法只动后三个，1号位不动，很难掉、一般能成。这个说法与九游2023的事前预测反例冲突。';
    rate = '视频说“很难掉 / 一般能成”，未给百分比。';
  } else if (xumiPos) {
    explain = `当前须弥真言在 ${xumiPos} 号位（共 ${S.length} 个技能）；不是视频明确举例的“4号位+法连”或“1号位”，无法套用。`;
  }
  if (conflicts.length) {
    const names = conflicts.map(p => `${p.a} ↔ ${p.b}`).join('、');
    if (level === 'none') { level = 'warn'; title = `老段位置论：命中冲突对 · ${names}`; }
    explain += ` 另外命中视频冲突对：${names}（作者称“很容易二选一”；不是官方硬冲突，也不是确定掉率）。`;
  }
  box.dataset.level = level;
  set('#laoduanVerdict', title);
  set('#laoduanExplain', explain);
  const rateEl = $('#laoduanRate');
  rateEl.hidden = !rate; rateEl.textContent = rate;
  state.laoduanEstimate = { level, title, rate, xumiPos, conflictPairs: conflicts.map(p => [p.a, p.b]), note: explain };
}

function loadLaoduanExample(kind) {
  const ex = LAODUAN && LAODUAN.examples && LAODUAN.examples[kind];
  if (!ex || !Array.isArray(ex.skills)) return;
  state.skills = ex.skills.filter(n => E.skillsByName.has(n));
  state.initialSkills = [...state.skills];
  state.targets = new Set();
  state.history = []; state.lastResult = null; state.mcResult = null; state.mcMeta = null;
  state.skillPage = 0;
  state.selectedBook = ex.book && E.skillsByName.has(ex.book) ? ex.book : null;
  state.adviceMode = 'laoduan';
  saveState(); switchView('lab'); renderLab();
  showToast(`已载入老段${kind === 'danger' ? '危险' : '安全'}示例：图标识别，高低级可能混`);
}

function renderTargets() {
  const list = $('#targetList');
  const targets = [...state.targets];
  if (!targets.length) list.innerHTML = `<span class="mini-empty">还没有目标。点技能卡右上角的 ★，或“目标 = 当前全部”。</span>`;
  else list.innerHTML = targets.map(name => `<span class="mini-chip" title="${esc(E.skillsByName.get(name)?.desc || '')}">${state.skills.includes(name) ? '●' : '○'} ${esc(name)}<button type="button" data-remove-target="${esc(name)}" aria-label="从目标移除 ${esc(name)}">×</button></span>`).join('');
  $('#runMonteCarloBtn').disabled = !targets.length;
  const mc = $('#mcResult');
  if (!state.mcResult) { mc.hidden = true; mc.innerHTML = ''; mc.classList.remove('is-invalid'); }
  else renderMCResult();
}

function renderMCResult() {
  const mc = $('#mcResult'); const r = state.mcResult; if (!mc || !r) return;
  mc.hidden = false;
  if (!r.valid) {
    mc.classList.add('is-invalid');
    mc.innerHTML = `<div class="mc-title"><strong>目标还不能模拟</strong></div><ul>${r.validation.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    return;
  }
  mc.classList.remove('is-invalid');
  const rate = pct(r.successRate);
  if (r.successCount === 0) {
    mc.innerHTML = `<div class="mc-title"><strong>${state.mcMeta.trials.toLocaleString()} 次模拟</strong><span class="mc-big">0%</span></div>
      <p>每局最多 ${state.mcMeta.maxBooks} 本，仍没有一次到目标。可能目标太难，或上限太低；这不等于“不可能”，只是本样本里没成功。</p>
      <p class="microcopy">机制假设：按当前技能等概率顶替；每次随机点一个缺失目标。不是官方概率。</p>`;
    return;
  }
  mc.innerHTML = `<div class="mc-title"><strong>${state.mcMeta.trials.toLocaleString()} 次 · 到目标</strong><span class="mc-big">${rate}</span></div>
    <div class="mc-grid">
      <div><b>${r.median ?? '—'}</b><span>成功局中位 · 本</span></div>
      <div><b>${r.p10 ?? '—'}</b><span>10% 分位</span></div>
      <div><b>${r.p90 ?? '—'}</b><span>90% 分位</span></div>
      <div><b>${round1(r.mean)}</b><span>成功局平均</span></div>
    </div>
    <p class="microcopy">成功 ${r.successCount.toLocaleString()} / ${r.trials.toLocaleString()} 局；每局最多 ${state.mcMeta.maxBooks} 本。每次在缺失目标中随机挑一本，不模拟价格、不追全红、不模拟赐福。</p>
    <p class="microcopy">seed ${state.mcMeta.seed} · 本模拟器为非官方概率教学盘，不是收益承诺。</p>`;
}

function renderHistory() {
  const list = $('#historyList');
  $('#historyCount').textContent = `${state.history.length} 步`;
  if (!state.history.length) { list.innerHTML = `<li class="history-empty">还没有操作。每次打书都会记在这里，可撤销。</li>`; return; }
  list.innerHTML = [...state.history].reverse().map(h =>
    `<li class="history-item"><span class="step">${h.step}</span><span><strong>${esc(h.book)}</strong>${h.outcome === 'added' ? ' <span style="color:var(--jade)">加格 +1</span>' : ` → <span class="lost">${esc(h.lost)}</span>`}</span><button type="button" class="history-undo-btn" data-undo-step="${h.step}" title="撤回第 ${h.step} 步及之后" aria-label="撤回第 ${h.step} 步及之后">↶ 回退到此</button></li>`).join('');
}

function renderLastResult() {
  const el = $('#lastResult');
  if (!state.lastResult) { el.hidden = true; el.innerHTML = ''; el.classList.remove('is-bad'); return; }
  el.hidden = false;
  const r = state.lastResult;
  if (r.ok === false) { el.classList.add('is-bad'); el.innerHTML = `<span class="mhxy-result-title">无法使用魔兽要诀</span><strong>没有打出去：</strong>${esc(r.message || '条件不满足')}`; return; }
  el.classList.remove('is-bad');
  const undoBar = `<span class="last-result-actions"><button type="button" class="mhxy-undo-inline" data-action="undo-last">↶ 撤回这一本</button><button type="button" class="mhxy-undo-inline" data-action="undo-retry">↶ 撤回并重打同一本</button></span>`;
  el.innerHTML = r.outcome === 'added'
    ? `<span class="mhxy-result-title">这样物品发生了作用！</span><strong>第 ${r.step} 本 · ${esc(r.book)}</strong> 学习成功：本次没有遗忘，技能 +1。${undoBar}`
    : `<span class="mhxy-result-title">这样物品发生了作用！</span><strong>第 ${r.step} 本 · ${esc(r.book)}</strong> 学习成功：顶替了 <span style="color:var(--red)">${esc(r.lost)}</span>。${undoBar}`;
}

/* ------------------------------------------------------------------ codex */

function petFiltered() {
  const q = state.ui.petQuery.trim().toLowerCase();
  const group = state.ui.petGroup;
  return CATALOG.pets.filter(p => {
    if (group === '前瞻') { if (!p.preview) return false; }
    else if (group !== '全部') { if (p.preview || p.group !== group) return false; }
    if (!q) return true;
    return petSearchBlob(p).includes(q);
  });
}

function renderPetFilters() {
  $('#petGroupFilters').innerHTML = petGroupDefs().map(([key, label, n]) =>
    `<button type="button" class="filter-chip ${state.ui.petGroup === key ? 'is-active' : ''}" data-pet-group="${esc(key)}">${label} <span>${n}</span></button>`).join('');
}

function renderPetCodex() {
  renderPetFilters();
  const list = petFiltered();
  const slice = list.slice(0, state.ui.petLimit);
  const counts = CATALOG.meta.counts;
  $('#petCodexCount').textContent = `${counts.pets} 只 · 官方${counts.official.pets} + 前瞻${counts.previewPets}`;
  $('#petCodexGrid').innerHTML = slice.length ? slice.map(p => {
    const skills = [...new Set([...p.baseSkills, ...p.possibleSkills, ...p.defaultSkills])].slice(0, 4);
    return `<button type="button" class="pet-tile" data-open-pet="${esc(p.id)}" aria-label="查看 ${esc(p.name)} 详情">
      <span class="pet-avatar">${p.icon ? `<img src="${esc(p.icon)}" alt="" loading="lazy">` : `<span>${esc(p.name.slice(0, 1))}</span>`}</span>
      <span class="pet-tile-copy"><span class="pet-tile-name">${esc(p.name)}</span><span class="pet-tile-meta"><span class="badge badge-jade">参战 ${esc(carryLabel(p))}</span><span class="badge">${esc(p.group)}</span>${p.isRare ? '<span class="badge badge-gold">稀有</span>' : ''}${p.preview ? '<span class="badge badge-red">前瞻</span>' : ''}</span><span class="pet-tile-skills">${esc(skills.join(' · ') || '官方未列携带技能')}</span></span>
      <span class="tile-arrow" aria-hidden="true">↗</span>
    </button>`;
  }).join('') : `<div class="codex-empty"><strong>没有这样的召唤兽</strong>换一个关键词，或把类型切回“全部”。</div>`;
  $('#petLoadMore').hidden = slice.length >= list.length;
  $('#petShownCount').textContent = slice.length ? `显示 ${slice.length} / ${list.length}` : '';
}

function skillFiltered() {
  const q = state.ui.skillQuery.trim().toLowerCase();
  const f = state.ui.skillFilter;
  return CATALOG.skills.filter(s => {
    if (f === 'relevant' && !(s.isSummonSkill || s.inOfficialTable)) return false;
    if (f === 'standard' && !s.standardBook) return false;
    if (f === 'super' && !s.isSuper) return false;
    if (!q) return true;
    return `${s.name} ${s.family} ${s.desc} ${s.previewDesc || ''}`.toLowerCase().includes(q);
  }).sort((a, b) => {
    if (q) {
      const as = a.name.toLowerCase().startsWith(q) ? 0 : 1, bs = b.name.toLowerCase().startsWith(q) ? 0 : 1;
      if (as !== bs) return as - bs;
    }
    return (b.summonCount - a.summonCount) || ((TIER_ORDER[b.tier] || 0) - (TIER_ORDER[a.tier] || 0)) || a.name.localeCompare(b.name, 'zh');
  });
}

function renderSkillFilters() {
  const defs = [
    ['relevant', '召唤兽相关', CATALOG.meta.counts.relevantSkills],
    ['standard', '经典兽诀', CATALOG.meta.counts.standardBookNames],
    ['super', '超级', CATALOG.meta.counts.superSkills],
    ['all', '全部', CATALOG.meta.counts.skillNames],
  ];
  $('#skillFilters').innerHTML = defs.map(([k, label, n]) =>
    `<button type="button" class="filter-chip ${state.ui.skillFilter === k ? 'is-active' : ''}" data-skill-filter="${k}">${label} <span>${n}</span></button>`).join('');
}

function renderSkillCodex() {
  renderSkillFilters();
  const list = skillFiltered();
  const slice = list.slice(0, state.ui.skillLimit);
  $('#skillCodexCount').textContent = `${list.length} 个技能名 · ${CATALOG.meta.counts.skillIds} 条官方 ID`;
  $('#skillCodexGrid').innerHTML = slice.length ? slice.map(s => `<article class="skill-tile" data-tier="${esc(s.tier)}">
    <div class="skill-tile-head">${skillIconHtml(s)}<span class="tier-badge" data-tier="${esc(s.tier)}">${esc(s.tier)}</span><h3>${esc(s.name)}</h3>${s.standardBook ? '<span class="badge badge-gold">经典兽诀</span>' : ''}${s.isSuper ? '<span class="badge badge-purple">超级</span>' : ''}${s.preview ? '<span class="badge badge-red">开发测试新增</span>' : ''}${s.previewDesc ? '<span class="badge badge-red">开发测试调整</span>' : ''}</div>
    <p class="skill-tile-desc">${esc(skillDescText(s))}</p>
    <div class="skill-tile-foot"><span>${s.summonCount ? `出现于 ${s.summonCount} 只` : (s.inOfficialTable ? '官方图鉴' : '技能字典')} · ${esc(s.family)}家族</span><span><button type="button" class="text-btn" data-action="skill-book" data-name="${esc(s.name)}">拿来打</button>　<button type="button" class="text-btn" data-action="skill-target" data-name="${esc(s.name)}">设为目标</button></span></div>
  </article>`).join('') : `<div class="codex-empty"><strong>没有这样的技能</strong>试试更短的关键词，或把筛选切回“召唤兽相关”。</div>`;
  $('#skillLoadMore').hidden = slice.length >= list.length;
  $('#skillShownCount').textContent = slice.length ? `显示 ${slice.length} / ${list.length}` : '';
}

/* ------------------------------------------------------------------ player cases */

function renderCases() {
  const root = $('#caseList'); if (!root) return;
  if (!PLAYER_CASES) {
    $('#casePatterns').innerHTML = '<div class="case-empty">案例数据没有加载；确定通过 HTTP 打开并刷新。</div>';
    root.innerHTML = ''; return;
  }
  const all = PLAYER_CASES.cases;
  const filter = state.ui.caseFilter || 'all';
  const filtered = filter === 'all' ? all : all.filter(c => c.case_type === filter);
  const labels = { all: '全部', success: '成功', mixed: '混合', failure: '失败对照' };
  $('#caseFilters').innerHTML = ['all', 'success', 'mixed', 'failure'].map(k => {
    const n = k === 'all' ? all.length : all.filter(c => c.case_type === k).length;
    return `<button type="button" class="filter-chip ${filter === k ? 'is-active' : ''}" data-case-filter="${k}">${labels[k]} <span>${n}</span></button>`;
  }).join('');
  const byId = Object.fromEntries(all.map(c => [c.id, c]));
  $('#casePatterns').innerHTML = PLAYER_CASES.patterns.map(p => {
    const ids = p.case_ids.map(id => {
      const c = byId[id];
      return c ? `<button type="button" class="text-btn" data-case-jump="${esc(id)}" title="${esc(c.outcome)}">${esc(id)}</button>` : esc(id);
    }).join(' · ');
    return `<article class="pattern-card">
      <div class="pattern-top"><span class="pattern-id">${esc(p.id)} · 经验模式</span><span class="pattern-strength">${esc(p.strength)}</span></div>
      <h3>${esc(p.statement)}</h3>
      <p class="pattern-action"><strong>怎么用：</strong>${esc(p.action)}</p>
      <p><strong>边界：</strong>${esc(p.caveat)}</p>
      <div class="pattern-ids">案例：${ids}</div>
    </article>`;
  }).join('');
  const typeLabel = { success: '成功', mixed: '混合', failure: '失败对照' };
  $('#caseList').innerHTML = filtered.length ? filtered.map(c => {
    const links = (c.source_urls || []).map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">来源${c.source_urls.length > 1 ? ` ${i + 1}` : ''} ↗</a>`).join('');
    const tags = (c.tactic_tags || []).map(t => `<span>#${esc(t)}</span>`).join(' ');
    return `<article class="case-card ${esc(c.case_type)}" data-case-id="${esc(c.id)}">
      <div class="case-card-top"><span class="case-id">${esc(c.id)} · ${esc(c.date)}</span><span class="case-type">${typeLabel[c.case_type] || esc(c.case_type)}</span></div>
      <h3>${esc(c.pet)}</h3>
      <p class="case-sub">${esc(c.player)} · 参战/技能数：${c.skill_count || '未说明'} · ${c.books_used != null ? `${c.books_used} 本` : '本数未披露'}</p>
      <p class="case-outcome"><strong>目标：</strong>${esc(c.goal)}<br><strong>结果：</strong>${esc(c.outcome)}</p>
      <p class="case-lesson">${esc(c.lesson)}</p>
      <div class="case-foot"><span>${tags}</span><span>${esc(c.evidence_level)}</span>${links}</div>
    </article>`;
  }).join('') : '<div class="case-empty">这个筛选下没有案例。</div>';
  const counts = { success: all.filter(c => c.case_type === 'success').length, mixed: all.filter(c => c.case_type === 'mixed').length, failure: all.filter(c => c.case_type === 'failure').length };
  $('#caseSummary').textContent = `${counts.success} 成功 · ${counts.mixed} 混合 · ${counts.failure} 失败`;
}

/* ------------------------------------------------------------------ rules */

function renderRules() {
  const rows = [
    ['0 个技能', '100%', '0 → 1：必定不遗忘，直接加格。'],
    ['1 个技能', '20%', '1 → 2：不遗忘则加格，否则顶替现有 1 本。'],
    ['2 个技能', '10%', '2 → 3：不遗忘则加格，否则顶替现有 2 本之一。'],
    ['3 个 · 参战 <125', '5%', '3 → 4：符合门槛，才有 5% 不遗忘。'],
    ['3 个 · 参战 ≥125', '0%', '3 → 4：不会加格，只能随机顶替。'],
    ['4 个及以上', '0%', '不会再加格，学成后必定遗忘一本已有技能。'],
  ];
  $('#rulesProbabilityTable').innerHTML = `<div class="probability-row is-head"><span>学习前技能数</span><b>不遗忘 · 加格</b><span class="prob-desc">说明</span></div>` + rows.map(([a, b, c]) => `<div class="probability-row"><span>${a}</span><b>${b}</b><span class="prob-desc">${c}</span></div>`).join('');
  $('#conflictList').innerHTML = CATALOG.meta.conflictRule.pairs.map(p => `<div class="conflict-item"><div class="conflict-pair">${esc(p.a.join(' / '))} <span style="color:var(--faint)">↔</span> ${esc(p.b.join(' / '))}</div><small>${esc(p.why)}</small></div>`).join('');
  $('#sourceList').innerHTML = CATALOG.meta.sources.map(s => {
    const url = s.url && /^https?:\/\//.test(s.url) ? s.url : null;
    const title = url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a>` : `<span style="color:var(--gold-soft);font-size:12px">${esc(s.title)}</span>`;
    const time = s.data_time ? `数据时间 ${s.data_time}` : (s.fetched_at ? `抓取 ${s.fetched_at}` : '');
    return `<div class="source-item">${title}<p>${esc(s.what)}</p><span class="source-meta">${esc(time)}${s.version ? ` · 版本 ${esc(s.version)}` : ''}</span></div>`;
  }).join('');
  const pr = CATALOG.meta.preview;
  $('#rulesUpdateLine').textContent = `官方召唤兽数据 op_time：${CATALOG.meta.dataTime} · gSync 版本 ${CATALOG.meta.dataVersion} · 2026-12-20 再次核对仍为 v2299 · 另收 10 只时间服开发测试前瞻（12-16）· 正式规则以游戏内当前说明为准。` + (pr ? ` · 前瞻测试窗口 ${pr.testWindow} · 预计 ${pr.fullRelease} 全服。` : '');
}

/* ------------------------------------------------------------------ view + events */

function switchView(name, { hash = true } = {}) {
  if (!VIEWS.includes(name)) name = 'lab';
  $$('.nav-btn').forEach(b => {
    const on = b.dataset.view === name;
    b.classList.toggle('is-active', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $$('.view').forEach(v => { v.hidden = v.dataset.viewPanel !== name; });
  if (hash) history.replaceState(null, '', `#${name}`);
  window.scrollTo({ top: 0, behavior: 'auto' });
  if (name === 'pets') renderPetCodex();
  if (name === 'skills') renderSkillCodex();
  if (name === 'cases') renderCases();
}

function bindEvents() {
  $$('.nav-btn').forEach(b => b.addEventListener('click', () => switchView(b.dataset.view)));
  $$('[data-view-link]').forEach(el => el.addEventListener('click', (e) => { e.preventDefault(); switchView(el.dataset.viewLink); }));
  $$('[data-quickstart="example"]').forEach(el => el.addEventListener('click', () => { selectExample(true); switchView('lab'); }));
  $$('[data-goto-preview]').forEach(el => el.addEventListener('click', () => {
    state.ui.petQuery = ''; state.ui.petGroup = '前瞻'; state.ui.petLimit = 48;
    switchView('pets'); renderPetCodex();
  }));

  $('#changePetBtn').addEventListener('click', () => openPetPicker());
  $('#petSelectTopBtn').addEventListener('click', () => openPetPicker());
  $('#manualInitialBtn').addEventListener('click', openInitialSkillEditor);
  $('#loadInitialBtn').addEventListener('click', loadInitialSkills);
  $('#randomInitialBtn').addEventListener('click', randomInitial);
  $('#clearBtn').addEventListener('click', clearWorkspace);
  $('#undoBtn').addEventListener('click', undoStep);
  $('#resetExampleBtn').addEventListener('click', () => { selectExample(true); switchView('lab'); });
  $('#openBookBtn').addEventListener('click', () => openBookPicker('book'));
  $('#castBtn').addEventListener('click', castBook);
  $('#addTargetBtn').addEventListener('click', () => openBookPicker('targets'));
  $('#lockCurrentBtn').addEventListener('click', () => { if (!state.skills.length) { showToast('台面是空的，先加技能。'); return; } state.targets = new Set(state.skills); state.mcResult = null; state.mcMeta = null; saveState(); renderLab(); });
  $('#clearTargetsBtn').addEventListener('click', () => { state.targets = new Set(); state.mcResult = null; state.mcMeta = null; saveState(); renderLab(); });
  $('#runMonteCarloBtn').addEventListener('click', runMonteCarlo);
  $('#adviceApplyBtn').addEventListener('click', () => {
    const a = state.adviceEstimate; if (!a || !a.action) return;
    if (a.action === 'lock-current') {
      if (!state.skills.length) return;
      state.targets = new Set(state.skills); state.mcResult = null; state.mcMeta = null; saveState(); renderLab();
      showToast('已把当前全部技能设为目标'); return;
    }
    if (a.action === 'pick-book' && a.book) { setSelectedBook(a.book); showToast(`已采用建议书：${a.book}`); }
  });
  $('#laoduanDangerBtn').addEventListener('click', () => loadLaoduanExample('danger'));
  $('#laoduanSafeBtn').addEventListener('click', () => loadLaoduanExample('safe'));
  $$('[data-advice-mode]').forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.adviceMode === 'laoduan' ? 'laoduan' : 'official';
    if (state.adviceMode === m) return;
    state.adviceMode = m; saveState(); renderLab();
    showToast(m === 'laoduan' ? '已切换：老段位置论（玩家经验，未验证）' : '已切换：官方 / 等概率模型');
  }));
  $('#lastResult').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-action]'); if (!b) return;
    if (b.dataset.action === 'undo-last') undoStep();
    if (b.dataset.action === 'undo-retry') undoAndRetry();
  });
  $('#historyList').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-undo-step]'); if (b) undoToStep(b.dataset.undoStep);
  });
  $('#maxBooksSelect').addEventListener('change', () => { state.mcResult = null; state.mcMeta = null; renderLab(); });
  $('#trialSelect').addEventListener('change', () => { state.mcResult = null; state.mcMeta = null; renderLab(); });
  $('#targetList').addEventListener('click', (e) => { const b = e.target.closest('button[data-remove-target]'); if (b) { state.targets.delete(b.dataset.removeTarget); state.mcResult = null; state.mcMeta = null; saveState(); renderLab(); } });
  $('#skillGrid').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-action]'); if (!b) return;
    if (b.dataset.action === 'target') toggleTarget(b.dataset.name);
    if (b.dataset.action === 'remove') removeSkillFromBoard(b.dataset.name);
  });
  $('#skillPrev').addEventListener('click', () => { if (state.skillPage > 0) { state.skillPage -= 1; renderSkillGrid(); } });
  $('#skillNext').addEventListener('click', () => { state.skillPage += 1; renderSkillGrid(); });
  $('#carryInput').addEventListener('change', (e) => {
    state.carry = safeInt(e.target.value, state.carry); e.target.value = state.carry; state.mcResult = null; state.mcMeta = null; saveState(); renderLab();
  });
  $('#carryInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  $('#modalClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) closeModal(); });
  $('#modal').addEventListener('cancel', () => { MODAL_STATE = null; });

  // codex
  $('#petSearch').addEventListener('input', (e) => { state.ui.petQuery = e.target.value; state.ui.petLimit = 48; renderPetCodex(); });
  $('#petGroupFilters').addEventListener('click', (e) => { const b = e.target.closest('[data-pet-group]'); if (!b) return; state.ui.petGroup = b.dataset.petGroup; state.ui.petLimit = 48; renderPetCodex(); });
  $('#petLoadMore').addEventListener('click', () => { state.ui.petLimit += 60; renderPetCodex(); });
  $('#petCodexGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-open-pet]'); if (b) openPetDetail(b.dataset.openPet); });
  $('#skillSearch').addEventListener('input', (e) => { state.ui.skillQuery = e.target.value; state.ui.skillLimit = 36; renderSkillCodex(); });
  $('#skillFilters').addEventListener('click', (e) => { const b = e.target.closest('[data-skill-filter]'); if (!b) return; state.ui.skillFilter = b.dataset.skillFilter; state.ui.skillLimit = 36; renderSkillCodex(); });
  $('#skillLoadMore').addEventListener('click', () => { state.ui.skillLimit += 48; renderSkillCodex(); });
  $('#skillCodexGrid').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-action]'); if (!b) return;
    const name = b.dataset.name;
    if (b.dataset.action === 'skill-book') { state.selectedBook = name; state.mcResult = null; state.mcMeta = null; saveState(); switchView('lab'); renderLab(); showToast(`已选兽诀：${name}`); }
    if (b.dataset.action === 'skill-target') addTargetFromUi(name);
  });
  $('#caseFilters').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-case-filter]'); if (!b) return;
    state.ui.caseFilter = b.dataset.caseFilter; renderCases();
  });
  $('#casePatterns').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-case-jump]'); if (!b) return;
    state.ui.caseFilter = 'all'; renderCases();
    requestAnimationFrame(() => {
      const card = document.querySelector(`.case-card[data-case-id="${b.dataset.caseJump}"]`);
      if (card) card.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !$('#modal').open &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) &&
        !document.activeElement?.isContentEditable) {
      e.preventDefault(); undoStep(); return;
    }
    if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && !$('#modal').open) {
      e.preventDefault(); switchView('lab'); openBookPicker('book');
    }
  });
}

/* ------------------------------------------------------------------ modal pet picker */

function openPetPicker() {
  prepareModal('BESTIARY · CHOOSE A PET', '选择一只召唤兽');
  const body = $('#modalBody');
  body.innerHTML = `<label class="search-field picker-search"><span aria-hidden="true">⌕</span><input id="mpetSearch" type="search" placeholder="搜名字、技能、场景，例如：雷鸟人 / 须弥 / 鬼市" autocomplete="off" aria-label="搜索召唤兽"></label>
    <div id="mpetGroups" class="filter-chips picker-filters"></div><div id="mpetList" class="picker-list"></div>`;
  const local = { q: '', group: '全部' };
  const draw = () => {
    $('#mpetGroups').innerHTML = petGroupDefs().map(([k, label, n]) => `<button type="button" class="filter-chip ${local.group === k ? 'is-active' : ''}" data-mgroup="${esc(k)}">${label} <span>${n}</span></button>`).join('');
    const q = local.q.trim().toLowerCase();
    let list = CATALOG.pets.filter(p => {
      const inGroup = local.group === '全部' || (local.group === '前瞻' ? p.preview : (!p.preview && p.group === local.group));
      return inGroup && (!q || petSearchBlob(p).includes(q));
    });
    list = list.sort((a, b) => a.carry - b.carry || a.name.localeCompare(b.name, 'zh'));
    const slice = list.slice(0, 100);
    $('#mpetList').innerHTML = slice.length ? slice.map(p => `<button type="button" class="picker-item" data-mpick-pet="${esc(p.id)}">
      <span class="pet-avatar" style="flex:0 0 42px;width:42px;height:42px;border-radius:10px">${p.icon ? `<img src="${esc(p.icon)}" alt="" loading="lazy" style="width:36px;height:36px">` : `<span style="font-size:22px">${esc(p.name.slice(0, 1))}</span>`}</span>
      <span class="picker-copy"><strong>${esc(p.name)}${p.preview ? ' <span class="badge badge-red">前瞻</span>' : ''}</strong><small>参战 ${esc(carryLabel(p))} · ${esc(p.group)}${p.isRare ? ' · 稀有' : ''}</small><span class="picker-desc">${esc([...p.baseSkills, ...p.possibleSkills].slice(0, 5).join(' · ') || '官方未列携带技能')}</span></span>
      <span class="picker-extra">选用 →</span></button>`).join('') : `<div class="codex-empty"><strong>没有匹配</strong>换个关键词或类型。</div>`;
    if (list.length > slice.length) $('#mpetList').insertAdjacentHTML('beforeend', `<p class="picker-note">还有 ${list.length - slice.length} 只；继续搜索缩小范围。</p>`);
  };
  $('#mpetSearch').addEventListener('input', (e) => { local.q = e.target.value; draw(); });
  $('#mpetGroups').addEventListener('click', (e) => { const b = e.target.closest('[data-mgroup]'); if (b) { local.group = b.dataset.mgroup; draw(); } });
  $('#mpetList').addEventListener('click', (e) => { const b = e.target.closest('[data-mpick-pet]'); if (b) { closeModal(); choosePet(b.dataset.mpickPet); } });
  draw(); $('#mpetSearch').focus();
}

/* ------------------------------------------------------------------ boot */

async function boot() {
  try {
    const r = await fetch('data/catalog.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    CATALOG = await r.json();
    E = createEngine(CATALOG);
    try {
      const cr = await fetch('data/player_cases_2026_12.json', { cache: 'no-store' });
      if (cr.ok) PLAYER_CASES = await cr.json();
    } catch (err) { console.warn('player cases not loaded', err); }
    try {
      const lr = await fetch('data/laoduan_position_2026_09.json', { cache: 'no-store' });
      if (lr.ok) LAODUAN = await lr.json();
    } catch (err) { console.warn('laoduan theory not loaded', err); }
    window.XYQ_SIM_APP = { state, E, CATALOG, LAODUAN, switchView, choosePet, selectExample, addTargetFromUi, addSkillToBoard, playerCases: PLAYER_CASES };
    const meta = CATALOG.meta;
    $('#hero-pet-count').textContent = meta.counts.pets;
    $('#hero-skill-count').textContent = meta.counts.skillNames;
    $('#hero-related-count').textContent = meta.counts.relevantSkills;

    renderRules();
    renderPetCodex();
    renderSkillCodex();
    bindEvents();

    if (!restoreState()) {
      selectExample(false);
    } else {
      renderLab();
    }
    const wanted = (location.hash || '#lab').replace('#', '');
    switchView(VIEWS.includes(wanted) ? wanted : 'lab', { hash: false });

    document.documentElement.dataset.simReady = '1';
  } catch (err) {
    console.error(err);
    $('#petCard').innerHTML = `<div class="empty-board"><div class="empty-rune">!</div><h3>数据没有加载成功</h3><p>请确认通过 HTTP 打开本站点，而不是 file://。错误：${esc(err.message || err)}</p></div>`;
    $('#previewBox').innerHTML = `<p class="preview-note warn">无法加载 data/catalog.json。请运行本地静态服务器后重试。</p>`;
    document.documentElement.dataset.simReady = 'error';
  }
}

boot();
