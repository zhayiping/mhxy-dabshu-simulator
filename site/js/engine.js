/*
 * 梦幻西游电脑版 · 召唤兽打书规则引擎
 *
 * Public rules used here:
 *   - 不遗忘(加格)概率: 0→1 100%, 1→2 20%, 2→3 10%,
 *     3→4 5% 仅参战等级<125; 3级且≥125或已有4格不会加格.
 *   - Learning a non-conflicting book always succeeds; then either adds or
 *     forgets one existing skill. Official data does not publish the per-skill
 *     selection distribution, so this simulator assumes uniform selection.
 *   - Hard conflicts (family-level): 神佑复生↔鬼魂术; 否定信仰/天狐之舞↔信仰类;
 *     天狐之舞↔出其不意; 茁壮/欣欣向荣↔神佑/鬼魂.
 *
 * Everything in this module is pure (no DOM). Node can import it for tests.
 */

export const MAX_SLOTS = 24;

export function noForgetProbability(skillCount, carryLevel) {
  if (skillCount === 0) return 1;
  if (skillCount === 1) return 0.2;
  if (skillCount === 2) return 0.1;
  if (skillCount === 3) return Number(carryLevel) < 125 ? 0.05 : 0;
  return 0;
}

export function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createEngine(catalog) {
  const skillsByName = new Map(catalog.skills.map(s => [s.name, s]));
  const petsById = new Map(catalog.pets.map(p => [String(p.id), p]));
  const conflictPairs = catalog.meta?.conflictRule?.pairs || [];
  const maxSlots = catalog.meta?.rules?.maxSlots || MAX_SLOTS;

  function family(name) {
    return skillsByName.get(name)?.family || name;
  }

  function hardConflict(a, b) {
    if (!a || !b || a === b) return null;
    const fa = family(a), fb = family(b);
    for (const pair of conflictPairs) {
      if ((pair.a.includes(fa) && pair.b.includes(fb)) ||
          (pair.a.includes(fb) && pair.b.includes(fa))) return pair;
    }
    return null;
  }

  function conflictsFor(bookName, currentSkills) {
    return currentSkills.filter(s => hardConflict(bookName, s));
  }

  function validateBook({skills, carry}, bookName) {
    if (!skillsByName.has(bookName)) {
      return { ok: false, code: 'unknown', message: '技能不存在于官方技能字典。' };
    }
    if (skills.includes(bookName)) {
      return { ok: false, code: 'duplicate', message: '这只召唤兽已经拥有同名同级的这个技能。' };
    }
    const conflicts = conflictsFor(bookName, skills);
    if (conflicts.length) {
      return {
        ok: false, code: 'conflict', conflicts,
        message: `${bookName} 与 ${conflicts.join('、')} 是硬互斥，不能直接学习；须先处理冲突技能。`,
      };
    }
    return { ok: true };
  }

  /**
   * Apply one book. rng is injectable and returns [0,1).
   * Returns a pure result object; state is never mutated.
   */
  function applyBook(state, bookName, rng = Math.random) {
    const before = Array.isArray(state.skills) ? [...state.skills] : [];
    const v = validateBook({ skills: before, carry: state.carry }, bookName);
    if (!v.ok) {
      return { ok: false, blocked: true, ...v, previous: before, state: { ...state, skills: before } };
    }
    const pAdd = noForgetProbability(before.length, state.carry);
    const roll = rng();
    // Probability 1 always adds; no need to compare a boundary roll to 1.
    if (pAdd === 1 || (pAdd > 0 && roll < pAdd)) {
      if (before.length >= maxSlots) {
        return { ok: false, blocked: true, code: 'maxSlots', message: '技能格已达本模拟器上限。', previous: before, state: { ...state, skills: before } };
      }
      const next = [...before, bookName];
      return {
        ok: true, outcome: 'added', book: bookName, lost: null,
        pAdd, roll, previous: before, state: { ...state, skills: next },
        message: `${bookName} 学习成功；本次没有遗忘，技能 +1。`,
      };
    }
    // Replaced: uniform among current skills. Official per-skill distribution is not published.
    const idx = Math.min(before.length - 1, Math.floor(rng() * before.length));
    const lost = before[idx] ?? null;
    const next = [...before];
    if (idx >= 0) next[idx] = bookName; else next.push(bookName);
    return {
      ok: true, outcome: 'replaced', book: bookName, lost,
      pAdd, roll, previous: before, state: { ...state, skills: next },
      message: `${bookName} 学习成功，顶替了 ${lost}。`,
    };
  }

  function preview({skills, carry}, bookName) {
    const v = validateBook({ skills, carry }, bookName);
    const n = skills.length;
    const pAdd = noForgetProbability(n, carry);
    return {
      ...v, pAdd, pReplace: 1 - pAdd, n, carry,
      qualifiesForFourth: n === 3 && Number(carry) < 125,
      expectedAttempts: pAdd > 0 ? 1 / pAdd : null,
      duplicateFamily: skills.filter(s => s !== bookName && family(s) === family(bookName)),
    };
  }

  function quantile(sorted, q) {
    if (!sorted.length) return null;
    const i = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * q)));
    return sorted[i];
  }

  /**
   * Monte Carlo of a concrete simple policy:
   *   while targets missing -> pick uniformly a missing target book and apply it.
   *   stop when every target exists or maxBooks is hit.
   * This is NOT an optimal strategy: it ignores prices and may waste books.
   * Trial count / seed are explicit so results are reproducible.
   */
  function simulateToTargets({currentSkills, carry, targets, trials = 1000, maxBooks = 200, seed = 20261220}) {
    const base = [...new Set(currentSkills)];
    const targetList = [...new Set(targets)];
    const validation = [];
    if (!targetList.length) validation.push('至少要选1个目标技能。');
    if (targetList.length > maxSlots) validation.push('目标技能数超过技能格上限。');
    for (let i = 0; i < targetList.length; i++) {
      for (let j = i + 1; j < targetList.length; j++) {
        if (hardConflict(targetList[i], targetList[j])) validation.push(`目标里 ${targetList[i]} 与 ${targetList[j]} 硬互斥，不可能共存。`);
      }
    }
    for (const t of targetList) {
      if (!skillsByName.has(t)) validation.push(`未知目标技能：${t}`);
      // A target that hard-conflicts with a non-target present skill must first be freed.
      for (const s of base) if (!targetList.includes(s) && hardConflict(t, s)) validation.push(`目标 ${t} 与当前 ${s} 硬互斥，先移除 ${s} 才能学。`);
    }
    // Public slot rule: <125 can reach 4, >=125 can reach 3; an already-larger
    // pet keeps its current slots but cannot gain more. Never promise an
    // impossible “current + missing” target.
    const maxReachable = Math.max(base.length, carry < 125 ? 4 : 3);
    if (targetList.length > maxReachable) {
      validation.push(`当前 ${base.length} 个技能、参战 ${carry}：在现行加格规则下最多可达 ${maxReachable} 个（不认证），目标 ${targetList.length} 个不可能达成。`);
    }
    if (validation.length) return { valid: false, validation, trials: 0 };
    if (targetList.every(t => base.includes(t))) {
      return { valid: true, validation: [], trials, successRate: 1, successCount: trials, median: 0, mean: 0, p90: 0, p10: 0, maxBooks, maxSuccess: 0 };
    }

    const rng = mulberry32(seed);
    const counts = [];
    let successCount = 0;
    for (let tr = 0; tr < trials; tr++) {
      let state = { carry, skills: [...base] };
      let used = 0;
      while (used < maxBooks) {
        const missing = targetList.filter(t => !state.skills.includes(t));
        if (!missing.length) break;
        // Prefer a missing target that currently has no hard conflict; if none, this trial stalls/fails.
        const usable = missing.filter(t => conflictsFor(t, state.skills).length === 0);
        if (!usable.length) break;
        const book = usable[Math.floor(rng() * usable.length)];
        const result = applyBook(state, book, rng);
        if (!result.ok) break;
        state = result.state;
        used++;
      }
      const success = targetList.every(t => state.skills.includes(t));
      if (success) { successCount++; counts.push(used); }
    }
    counts.sort((a, b) => a - b);
    return {
      valid: true, validation: [], trials, successCount, successRate: successCount / trials,
      median: quantile(counts, 0.5), mean: counts.length ? counts.reduce((a, b) => a + b, 0) / counts.length : null,
      p10: quantile(counts, 0.10), p90: quantile(counts, 0.90), maxSuccess: counts[counts.length - 1] ?? null,
      maxBooks, policy: '每次在缺少的目标中随机挑一本；不模拟价格、不追求全红、不模拟赐福。',
    };
  }

  return { catalog, skillsByName, petsById, conflictPairs, maxSlots, family, hardConflict, conflictsFor, validateBook, applyBook, preview, simulateToTargets };
}
