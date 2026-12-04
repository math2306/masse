// Calculs : macros, portions, remplacements, rééquilibrage, courses, stock, analyse.
import { OLD_WEEK } from './oldmenu.js';
import { FOODS, RECIPES, DEFAULT_PLAN } from './data.js';
import * as S from './store.js';

export const SLOTS = ['Petit-déjeuner', 'Collation', 'Déjeuner', 'Goûter', 'Dîner'];
export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const DEF_SET = { start: 70, startDate: '2026-11-26', goal: 80, height: 185, kcal: 3010, p: 140, c: 500, f: 50, rateMin: 0.25, rateMax: 0.5, budgetMin: 50, budgetMax: 80, shopDay: 5, planStart: '2026-12-07' };

// ---------- Dates ----------
export const iso = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
export const today = () => iso(new Date());
export const D = s => new Date(s + 'T12:00:00');
export const addDays = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((D(b) - D(a)) / 864e5);
export const dow = s => (D(s).getDay() + 6) % 7;
export const monday = s => addDays(s, -dow(s));

// ---------- Réglages / données ----------
export const settings = () => ({ ...DEF_SET, ...(S.get('settings') || {}) });
export const plan = () => { const p = S.get('plan'); return p && Array.isArray(p.days) && p.days.length === 7 ? p.days : JSON.parse(JSON.stringify(DEFAULT_PLAN)); };
export const savePlan = days => S.put('plan', { v: 1, days });
export const prices = () => S.get('prices') || {};
export const food = k => FOODS[k] || { n: k, k: 0, p: 0, c: 0, f: 0, eur: 0, pack: 100, packl: '', per: 30, cat: 'Autre', grp: 'autre' };
export const eur = k => (prices()[k] ?? food(k).eur);

// ---------- Macros ----------
export const mac = (f, g) => { const x = food(f), q = (+g || 0) / 100; return { k: x.k * q, p: x.p * q, c: x.c * q, f: x.f * q }; };
export const sum = arr => arr.reduce((a, m) => ({ k: a.k + m.k, p: a.p + m.p, c: a.c + m.c, f: a.f + m.f }), { k: 0, p: 0, c: 0, f: 0 });
export const ingMac = ing => sum(ing.map(([f, g]) => mac(f, g)));
export const slotMac = s => s.old ? s.mac : ingMac(s.ing);
export const dayMac = d => sum(d.map(slotMac));
export const cost = ing => ing.reduce((a, [f, g]) => a + (+g || 0) / 1000 * eur(f), 0);

// Texte de portion : « 2 bananes (240 g) », « 1 c. à soupe »
const SPOON = { huile: { 5: '1 c. à café', 10: '1 c. à soupe' }, miel: { 5: '1 c. à café', 15: '1 c. à soupe', 30: '2 c. à soupe' }, cacahuete: { 5: '1 c. à café', 10: '2 c. à café', 15: '1 c. à soupe', 20: '1 c. à soupe bombée' }, moutarde: { 5: '1 c. à café', 10: '2 c. à café' }, soja: { 15: '1 c. à soupe', 30: '2 c. à soupe' } };
export function portion(f, g) {
  g = +g || 0; const x = food(f);
  if (SPOON[f] && SPOON[f][g]) return SPOON[f][g];
  if (x.unit) { const q = g / x.unit[0], n = Math.round(q * 4) / 4; if (n > 0 && Math.abs(n - q) / q < 0.15) { const w = Math.floor(n), r = n - w; const fr = r === .5 ? '½' : r === .25 ? '¼' : r === .75 ? '¾' : ''; return `${w || ''}${w && fr ? ' ' : ''}${fr} ${n > 1 ? x.unit[2] : x.unit[1]}`.trim(); } }
  const unit = ['lait', 'jus', 'soja'].includes(f) ? 'ml' : 'g';
  return `${Math.round(g)} ${unit}`;
}
export const RAW = { riz: 'cru', pates: 'cru', semoule: 'cru', pdt: 'cru, épluché', patate: 'cru, épluché' };
export const COOKED = { riz: 3, pates: 2.5, semoule: 2.5 };

// ---------- Remplacement d'un ingrédient (garde le macro principal) ----------
export function swapOptions(f) {
  const g = food(f).grp;
  return Object.entries(FOODS).filter(([k, v]) => k !== f && v.grp === g).map(([k]) => k);
}
export function swapGrams(from, to, g) {
  const a = food(from), b = food(to);
  const key = ['proteine', 'laitier', 'whey', 'fromage'].includes(a.grp) ? 'p' : ['grasse'].includes(a.grp) ? 'f' : ['legume', 'aromate'].includes(a.grp) ? null : 'c';
  if (!key || !b[key]) return g;
  const v = g * a[key] / b[key];
  const st = b.unit ? b.unit[0] / 2 : 5;
  return Math.max(st, Math.round(v / st) * st);
}

// ---------- Rééquilibrage d'une journée vers les objectifs ----------
const ROLE = g => ['proteine', 'whey', 'laitier', 'fromage'].includes(g) ? 0 : ['feculent', 'cereale', 'fruit', 'fruitsec', 'sucre', 'boisson'].includes(g) ? 1 : g === 'grasse' ? 2 : -1;
export function rebalanceDay(day, T) {
  const items = []; day.forEach((s, si) => s.ing.forEach((it, ii) => items.push({ si, ii, f: it[0], g: +it[1], r: ROLE(food(it[0]).grp), fixed: ['whey', 'ail', 'citron', 'soja', 'moutarde', 'oignon'].includes(it[0]) || food(it[0]).grp === 'legume' })));
  let sc = [1, 1, 1];
  for (let it = 0; it < 40; it++) {
    const tot = { p: 0, c: 0, f: 0 }, byRole = [{ p: 0, c: 0, f: 0 }, { p: 0, c: 0, f: 0 }, { p: 0, c: 0, f: 0 }];
    for (const x of items) { const m = mac(x.f, x.g * (x.r >= 0 && !x.fixed ? sc[x.r] : 1)); tot.p += m.p; tot.c += m.c; tot.f += m.f; if (x.r >= 0 && !x.fixed) { byRole[x.r].p += m.p; byRole[x.r].c += m.c; byRole[x.r].f += m.f; } }
    const want = [['p', T.p], ['c', T.c], ['f', T.f]];
    want.forEach(([k, t], r) => { const own = byRole[r][k]; if (own > 1) { const need = t - (tot[k] - own); sc[r] = Math.min(1.8, Math.max(0.5, sc[r] * Math.max(0.3, need) / own)); } });
  }
  const out = JSON.parse(JSON.stringify(day));
  for (const x of items) if (x.r >= 0 && !x.fixed) {
    const fd = food(x.f), st = fd.unit ? fd.unit[0] / 2 : (x.f === 'huile' || x.f === 'cacahuete' || x.f === 'miel' ? 5 : 10);
    out[x.si].ing[x.ii][1] = Math.max(st, Math.round(x.g * sc[x.r] / st) * st);
  }
  return out;
}

// ---------- Stock (lots par aliment, consommés dans l'ordre de péremption) ----------
export const stock = () => S.get('stock') || { items: [] };
export const stockQty = f => stock().items.filter(b => b.f === f).reduce((a, b) => a + b.g, 0);
export function stockAdd(f, g, exp) {
  const st = stock(); st.items.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), f, g: Math.round(g), exp: exp || addDays(today(), food(f).per) });
  S.put('stock', st);
}
export function stockUse(list) { // list [[f,g]] positive = consommer, négatif = remettre
  const st = stock(); let changed = false;
  for (const [f, g0] of list) {
    let g = g0;
    if (g < 0) { st.items.push({ id: Date.now().toString(36) + f, f, g: -g, exp: addDays(today(), food(f).per) }); changed = true; continue; }
    const lots = st.items.filter(b => b.f === f).sort((a, b) => a.exp < b.exp ? -1 : 1);
    for (const b of lots) { if (g <= 0) break; const t = Math.min(b.g, g); b.g -= t; g -= t; changed = true; }
  }
  if (changed) { st.items = st.items.filter(b => b.g > 0.5); S.put('stock', st); }
}

// ---------- Liste de courses ----------
export function shopWeekStart() { const st = settings(), t = today(); let d = t; for (let i = 0; i < 7; i++) { if (dow(d) === st.shopDay) return d; d = addDays(d, 1); } return t; }
export function needs(fromDate, days = 7) {
  const p = plan(), out = {}; // f -> {g, uses:[{date,slot}]}
  for (let i = 0; i < days; i++) {
    const date = addDays(fromDate, i), day = dayPlan(date);
    day.forEach((s, si) => s.ing.forEach(([f, g]) => { (out[f] = out[f] || { g: 0, uses: [] }); out[f].g += +g; out[f].uses.push({ date, si, g: +g }); }));
  }
  return out;
}
export function shoppingList() {
  const ps = settings().planStart, sw = shopWeekStart(), start = ps && ps > today() && ps > sw ? ps : sw, need = needs(start), lines = [];
  for (const [f, n] of Object.entries(need)) {
    const fd = food(f), have = stockQty(f), toBuy = Math.max(0, n.g - have);
    const packs = toBuy > 0 ? Math.ceil(toBuy / fd.pack - 0.02) : 0;
    const bought = packs * fd.pack, left = Math.max(0, bought + have - n.g);
    const price = bought / 1000 * eur(f);
    // Périssable : jours d'utilisation au-delà de la conservation
    const late = n.uses.filter(u => diffDays(start, u.date) >= fd.per && fd.per < 10);
    const freeze = late.reduce((a, u) => a + u.g, 0);
    lines.push({ f, need: n.g, have, packs, bought, left, price, freeze, lateDays: [...new Set(late.map(u => DAYS[dow(u.date)]))], uses: n.uses });
  }
  const cats = ['Viandes', 'Frais', 'Fruits et légumes', 'Surgelés', 'Boulangerie', 'Épicerie', 'Autre'];
  lines.sort((a, b) => cats.indexOf(food(a.f).cat) - cats.indexOf(food(b.f).cat) || food(a.f).n.localeCompare(food(b.f).n, 'fr'));
  return { start, lines, total: lines.reduce((a, l) => a + l.price, 0) };
}
// Substitutions moins chères (même famille, apport principal conservé)
export function cheaperSwaps(lines) {
  const out = [];
  for (const l of lines) {
    if (!l.packs) continue;
    for (const o of swapOptions(l.f)) {
      if (['whey', 'aromate', 'grasse'].includes(food(o).grp)) continue;
      const g2 = swapGrams(l.f, o, l.need), save = l.need / 1000 * eur(l.f) - g2 / 1000 * eur(o);
      if (save > 0.8) out.push({ from: l.f, to: o, save, g2 });
    }
  }
  return out.sort((a, b) => b.save - a.save).slice(0, 6);
}
export function applySwapToPlan(from, to) {
  const days = plan();
  days.forEach(d => d.forEach(s => s.ing.forEach(it => { if (it[0] === from) { it[1] = swapGrams(from, to, +it[1]); it[0] = to; } })));
  savePlan(days);
}
// Recettes qui utilisent un aliment
export const recipesWith = f => Object.values(RECIPES).filter(r => r.ing.some(i => i[0] === f));

// ---------- Journal ----------
export const log = date => S.get('f:' + date) || { date, meals: {}, extra: {} };
export function consumed(date) {
  const l = log(date), day = dayPlan(date);
  const meals = day.map((s, si) => { const pc = l.meals[si] ?? 0; const m = slotMac(s); return { k: m.k * pc, p: m.p * pc, c: m.c * pc, f: m.f * pc }; });
  const e = l.extra || {};
  return sum([...meals, { k: +e.k || 0, p: +e.p || 0, c: +e.c || 0, f: +e.f || 0 }]);
}

// ---------- Poids ----------
export const weighins = () => S.list('w:').filter(x => x.date && isFinite(x.w)).sort((a, b) => a.date < b.date ? -1 : 1);
export const current = () => { const w = weighins(); return w.length ? w[w.length - 1].w : +settings().start; };
export function series() { const st = settings(), w = weighins().filter(x => x.date >= st.startDate); if (!w.length || w[0].date > st.startDate) w.unshift({ date: st.startDate, w: +st.start }); return w; }
function reg(pts) { const x0 = pts[0].date, n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; pts.forEach(p => { const x = diffDays(x0, p.date); sx += x; sy += p.w; sxx += x * x; sxy += x * p.w; }); const d = n * sxx - sx * sx; return d ? (n * sxy - sx * sy) / d : 0; }

// ---------- Séances ----------
export const sessions = () => S.list('s:').filter(s => s.date && Array.isArray(s.ex)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0));
export const best = sets => Math.max(0, ...(sets || []).map(([kg, r]) => kg > 0 ? kg * (1 + r / 30) : r));
export const vol = s => (s.ex || []).reduce((a, e) => a + e.sets.reduce((b, [kg, r]) => b + kg * r, 0), 0);
export function perfTrend(ref = today()) {
  const by = {}; sessions().forEach(s => s.ex.forEach(e => { const b = best(e.sets); if (b > 0) (by[e.n] = by[e.n] || []).push({ date: s.date, v: b }); }));
  const res = []; for (const [n, a] of Object.entries(by)) { const rec = a.filter(x => { const d = diffDays(x.date, ref); return d >= 0 && d <= 14; }).map(x => x.v), old = a.filter(x => { const d = diffDays(x.date, ref); return d > 14 && d <= 42; }).map(x => x.v); if (rec.length && old.length) res.push({ n, ch: (Math.max(...rec) / Math.max(...old) - 1) * 100 }); }
  return { list: res.sort((a, b) => b.ch - a.ch), up: res.filter(r => r.ch > 1).length, flat: res.filter(r => r.ch <= 1 && r.ch >= -2).length, down: res.filter(r => r.ch < -2).length };
}

// ---------- Analyse du coach ----------
export function analyze() {
  const st = settings(), pts = series(), a = { slope: null, state: 'wait', recs: [] }, last = pts[pts.length - 1];
  let win = pts.filter(p => diffDays(p.date, last.date) <= 42); if (win.length < 3) win = pts.slice(-4);
  a.span = win.length ? diffDays(win[0].date, last.date) : 0; a.n = win.length;
  if (win.length >= 3 && a.span >= 14) { a.slope = reg(win) * 7; a.state = a.slope < 0.1 ? 'stag' : a.slope < st.rateMin - 0.05 ? 'slow' : a.slope > st.rateMax + 0.1 ? 'fast' : 'ok'; }
  const tw = weighins().filter(w => isFinite(w.t) && w.t > 0 && diffDays(w.date, today()) <= 56);
  a.waist = tw.length >= 2 && diffDays(tw[0].date, tw[tw.length - 1].date) >= 14 ? (tw[tw.length - 1].t - tw[0].t) / diffDays(tw[0].date, tw[tw.length - 1].date) * 30 : null;
  const days = []; for (let i = 1; i <= 14; i++) { const d = addDays(today(), -i), l = S.get('f:' + d); if (l) days.push(consumed(d)); }
  const logged = days.filter(x => x.k > 0);
  a.comp = { days: logged.length, avg: logged.length ? logged.reduce((s, x) => s + x.k, 0) / logged.length : null, prot: logged.length ? logged.reduce((s, x) => s + x.p, 0) / logged.length : null };
  a.comp.ratio = a.comp.avg ? a.comp.avg / st.kcal : null;
  a.perf = perfTrend();
  const under = a.comp.days >= 5 && a.comp.ratio < 0.92;
  let dk = 0, why = '';
  if (a.state === 'stag' || a.state === 'slow') {
    if (under) a.recs.push(`Avant d’augmenter les calories, mange tout ton programme : tu es à environ ${Math.round(a.comp.ratio * 100)} % de ton objectif ces deux dernières semaines.`);
    else { dk = 200; why = a.state === 'stag' ? 'Ton poids stagne depuis au moins deux semaines alors que tu suis ton programme.' : 'Tu prends du poids moins vite que prévu alors que tu suis ton programme.'; }
  } else if (a.state === 'fast') { dk = -150; why = 'Tu prends plus de 0,6 kg par semaine : au-delà, c’est surtout du gras.'; }
  else if (a.state === 'ok' && a.waist != null && a.waist > 1) { dk = -100; why = 'Ton poids monte au bon rythme, mais ton tour de taille augmente vite.'; }
  const adj = (S.get('adjust') || { list: [] }).list, recent = adj.find(x => diffDays(x.date, today()) < 7);
  if (dk && !recent) a.prop = { dk, dc: Math.round(dk / 4), why };
  if (dk && recent) a.recs.push('Un ajustement a été traité il y a moins d’une semaine : laisse-lui le temps d’agir.');
  if (a.state === 'ok') a.recs.push('Ton rythme est bon : garde exactement le même programme.');
  if (a.perf.list.length) a.recs.push(a.perf.up >= a.perf.list.length / 2 ? 'Tes charges progressent : continue d’ajouter une répétition ou 2,5 kg quand tu atteins le haut de la fourchette.' : 'Tes charges progressent peu : vise 7 à 9 h de sommeil et ajoute une répétition avant d’ajouter du poids.');
  if (!a.comp.days) a.recs.push('Coche tes repas dans « Repas du jour » : le coach saura si tu manges vraiment tes calories.');
  return a;
}
export const STATE = { wait: ['Pas encore assez de pesées', '', 'Il faut au moins trois pesées sur deux semaines pour juger la tendance.'], stag: ['Ton poids stagne', 'bad', 'Moins de 0,1 kg par semaine en moyenne.'], slow: ['Tu prends du poids trop lentement', 'wa', 'En dessous du rythme visé.'], ok: ['Tu es dans le bon rythme', 'ok', 'Ta prise de poids suit le rythme visé.'], fast: ['Tu prends du poids trop vite', 'bad', 'Au-dessus du rythme visé.'] };
// Applique un changement de glucides au planning (sur les féculents principaux)
export function applyCarbChange(dc) {
  const days = plan();
  days.forEach(d => {
    const tgt = [];
    d.forEach(s => s.ing.forEach(it => { if (food(it[0]).grp === 'feculent' && !['pain', 'wrap', 'galette'].includes(it[0])) tgt.push(it); }));
    if (!tgt.length) d.forEach(s => s.ing.forEach(it => { if (food(it[0]).grp === 'cereale' || it[0] === 'pain') tgt.push(it); }));
    tgt.forEach(it => { const c = food(it[0]).c || 1, delta = dc / tgt.length / (c / 100); it[1] = Math.max(10, Math.round((+it[1] + delta) / 10) * 10); });
  });
  savePlan(days);
}

// ---------- Calendrier de la semaine (étape 3) ----------
// cal:<lundi> = { meals: {"jour-repas": [jourSource, repasSource]}, sess: {indexSéance: date}, skip: {indexSéance: true} }
export const cal = ws => S.get('cal:' + ws) || {};
export function dayPlan(date) {
  if (!planStarted(date)) return OLD_WEEK[dow(date)];
  const p = plan(), d = dow(date), m = cal(monday(date)).meals || {};
  return p[d].map((s, si) => { const o = m[d + '-' + si]; return o && p[o[0]] && p[o[0]][o[1]] ? p[o[0]][o[1]] : s; });
}
export const mealSrc = (ws, d, si) => ((cal(ws).meals || {})[d + '-' + si]) || [d, si];
export function swapMeals(ws, a, b) {
  const c = cal(ws), m = { ...(c.meals || {}) }, sa = mealSrc(ws, a[0], a[1]), sb = mealSrc(ws, b[0], b[1]);
  m[a[0] + '-' + a[1]] = sb; m[b[0] + '-' + b[1]] = sa;
  for (const [k, v] of Object.entries(m)) if (k === v[0] + '-' + v[1]) delete m[k];
  S.put('cal:' + ws, { ...c, meals: m });
}
export const sessDate = (ws, i) => ((cal(ws).sess || {})[i]) || addDays(ws, i);
export const sessSkip = (ws, i) => !!((cal(ws).skip || {})[i]);
export function moveSess(ws, i, date) { const c = cal(ws), sk = { ...(c.skip || {}) }; delete sk[i]; S.put('cal:' + ws, { ...c, sess: { ...(c.sess || {}), [i]: date }, skip: sk }); }
export function skipSess(ws, i, v = true) { const c = cal(ws), sk = { ...(c.skip || {}) }; if (v) sk[i] = true; else delete sk[i]; S.put('cal:' + ws, { ...c, skip: sk }); }
export const sessDone = (ws, i) => sessions().some(s => s.day === i && s.date >= ws && s.date <= addDays(ws, 6));

// ---------- Récupération (étape 3) ----------
export const recups = () => S.list('r:').filter(r => r.date).sort((a, b) => a.date < b.date ? -1 : 1);
export const recup = date => S.get('r:' + date) || null;
export function readiness(date = today()) {
  const r = recup(date); if (!r) return null;
  const bad = [];
  if (isFinite(r.sleep) && r.sleep < 6) bad.push('nuit courte');
  if (r.energy && r.energy <= 2) bad.push('énergie basse');
  if (r.sore && r.sore >= 4) bad.push('fortes courbatures');
  if (r.stress && r.stress >= 4) bad.push('stress élevé');
  return { r, bad, low: bad.length >= 2 || (isFinite(r.sleep) && r.sleep < 5) };
}

// ---------- Ce qu'il me manque ----------
// Besoins des repas pas encore mangés sur la période, moins le stock.
export const planStarted = (date = today()) => !settings().planStart || date >= settings().planStart;
export function missing(days) {
  const ps = settings().planStart, t = ps && ps > today() ? ps : today(), need = {};
  for (let i = 0; i < days; i++) {
    const date = addDays(t, i), l = log(date);
    dayPlan(date).forEach((sl, si) => { if (l.meals[si] > 0) return; sl.ing.forEach(([f, g]) => { need[f] = (need[f] || 0) + (+g || 0); }); });
  }
  return Object.entries(need).map(([f, g]) => ({ f, need: g, have: stockQty(f), miss: Math.max(0, g - stockQty(f)) })).filter(x => x.miss > 0.5)
    .sort((a, b) => food(a.f).cat.localeCompare(food(b.f).cat, 'fr') || food(a.f).n.localeCompare(food(b.f).n, 'fr'));
}
export function missingDays(k) { const ps = settings().planStart; if (ps && ps > today() && k !== 'jour') return 7; const t = ps && ps > today() ? ps : today(); if (k === 'jour') return 1; if (k === 'semaine') return 7; let d = 1; while (d < 7 && dow(addDays(t, d)) !== settings().shopDay) d++; return d; }
