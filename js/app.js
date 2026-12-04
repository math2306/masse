import * as S from './store.js';
import * as N from './nutri.js';
import { FOODS, RECIPES } from './data.js';
import { DEF_PROG } from './program.js';
import { EX, BF_PROG, MUSCLES, exId, fiche, bodyMap } from './exercises.js';

const { DAYS, SLOTS } = N;
const $ = s => document.querySelector(s);
const main = $('#main');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (x, d = 1) => (x == null || !isFinite(x)) ? '–' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const sgn = (x, d = 1) => (x == null || !isFinite(x)) ? '–' : (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x), d);
const euro = x => fmt(x, 2) + ' €';
const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
const frDate = (s, o = { day: 'numeric', month: 'short' }) => N.D(s).toLocaleDateString('fr-FR', o);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let tm; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => e.classList.remove('on'), 2600); };

// ---------- Navigation ----------
const IC = {
  accueil: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  repas: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2 1-3 4-3 7s1 4 3 4"/>',
  planning: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  recettes: '<path d="M4 19V6a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2zM8 8h6"/>',
  courses: '<path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>',
  seances: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  poids: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M9 9a4 4 0 0 1 6 0M12 12l1.5-2.5"/>',
  bilan: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  reglages: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  calendrier: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M3 10h18M8 14h3M13 14h3M8 17h3"/>',
  recup: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  progres: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  photos: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l2-2h4l2 2"/>',
  plus: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
};
const NAV = [['accueil', 'Tableau de bord', 'Accueil'], ['repas', 'Repas du jour', 'Repas'], ['planning', 'Planning des repas', 'Planning'], ['recettes', 'Recettes', 'Recettes'], ['courses', 'Courses et stock', 'Courses'], ['seances', 'Entraînements', 'Séances'], ['calendrier', 'Calendrier de la semaine', 'Calendrier'], ['recup', 'Sommeil et récupération', 'Récup'], ['progres', 'Ma progression', 'Progrès'], ['photos', 'Photos de progression', 'Photos'], ['poids', 'Poids et mensurations', 'Poids'], ['bilan', 'Coach et bilan', 'Bilan'], ['reglages', 'Objectifs et données', 'Réglages']];
const TABS = ['accueil', 'repas', 'courses', 'seances'];
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
function nav(r) {
  $('#side').innerHTML = `<div class="brand"><i></i>Carnet de masse</div>${NAV.map(([k, l]) => `<a href="#${k}"${k === r ? ' aria-current="page"' : ''}>${ico(k)}${l}</a>`).join('')}<div class="sync ${S.sync.state}"><b></b><span>${esc(S.sync.msg)}</span></div>`;
  const more = !TABS.includes(r);
  $('#tab').innerHTML = TABS.map(k => { const n = NAV.find(x => x[0] === k); return `<a href="#${k}"${k === r ? ' aria-current="page"' : ''}>${ico(k)}${n[2]}</a>`; }).join('') + `<a href="#" data-act="sheet"${more ? ' aria-current="page"' : ''}>${ico('plus')}Plus</a>`;
  $('#sheetin').innerHTML = NAV.filter(([k]) => !TABS.includes(k)).map(([k, l]) => `<a href="#${k}"${k === r ? ' aria-current="page"' : ''}>${ico(k)}${l}</a>`).join('');
}
const linkBox = () => !S.sync.unlinked ? '' : `<section class="card mb12 state wa"><h2>Relie cette appli à ton carnet</h2><p>L’appli de l’écran d’accueil de l’iPhone a sa propre mémoire : elle ne connaît pas encore ta clé. Colle ton lien secret une seule fois et toutes tes données arrivent.</p><ol class="pts"><li>Ouvre ton carnet là où il marche (le lien), va dans <b>Objectifs et données</b> et touche <b>Copier mon lien secret</b>.</li><li>Reviens ici et touche <b>Coller mon lien</b>.</li></ol><label>Lien secret<input id="lk-in" placeholder="https://math2306.github.io/masse/#cle=…" autocomplete="off"></label><div class="row start" style="margin-top:8px"><button class="pri" data-act="lkpaste">Coller mon lien</button><button data-act="lkgo">Valider</button></div></section>`;
const syncLine = () => `<div class="syncm ${S.sync.state}"><b></b>${esc(S.sync.msg)}</div>` + linkBox();

// ---------- État d'interface ----------
const wd0 = N.dow(N.today());
const ui = { date: N.today(), pday: wd0, sday: wd0 < 5 ? wd0 : 0, edit: false, log: null, exSel: '', week: N.monday(N.today()), confirm: null, rcat: 'tous', modal: null, preview: false, sub: {}, cweek: N.monday(N.today()), mv: null, rdate: N.today(), cmpA: '', cmpB: '', cmpPose: 'face', mq: 'courses' };

// ---------- Graphiques ----------
const ros = [];
const niceStep = r => { const p = 10 ** Math.floor(Math.log10(r || 1)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
function chart(id, pts, opt = {}) {
  const el = document.getElementById(id); if (!el) return; const s = el.querySelector('svg'), col = opt.col || '#ff4b3e';
  const draw = () => {
    const W = s.clientWidth, H = s.clientHeight; if (!W || !H) return;
    if (!pts.length) { s.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="tk">${esc(opt.empty || 'Aucune donnée pour le moment')}</text>`; return; }
    const nar = W < 520, L = nar ? 36 : 46, R = nar ? 40 : 54, T = 16, B = 28;
    const xs = pts.map(p => N.D(p.x).getTime()); let x0 = Math.min(...xs), x1 = Math.max(...xs);
    if (opt.minSpan) x1 = Math.max(x1, x0 + opt.minSpan * 864e5); if (x1 === x0) { x0 -= 7 * 864e5; x1 += 7 * 864e5; }
    const ys = pts.map(p => p.y); let band = null;
    if (opt.corr) { const [s0, lo, hi] = opt.corr, wk = (x1 - N.D(pts[0].x).getTime()) / 6048e5; band = [s0, s0 + lo * wk, s0 + hi * wk]; ys.push(s0, band[2]); }
    let y0 = Math.min(...ys), y1 = Math.max(...ys); const pad = Math.max(opt.minPad || .5, (y1 - y0) * .15); y0 -= pad; y1 += pad;
    const PX = t => L + (t - x0) / (x1 - x0) * (W - L - R), PY = v => T + (y1 - v) / (y1 - y0) * (H - T - B);
    const st = niceStep((y1 - y0) / 4), dec = st < 1 ? 1 : 0; let g = '';
    for (let k = Math.ceil(y0 / st); k * st <= y1; k++) { const y = PY(k * st).toFixed(1); g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="#25282e"/><text x="${L - 8}" y="${+y + 4}" text-anchor="end" class="tk">${fmt(k * st, dec)}</text>`; }
    const nx = nar ? 3 : 5; for (let i = 0; i < nx; i++) { const t = x0 + (x1 - x0) * i / (nx - 1); g += `<text x="${PX(t).toFixed(1)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === nx - 1 ? 'end' : 'middle'}" class="tk">${esc(new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}</text>`; }
    let bs = ''; if (band) { const bx = PX(N.D(pts[0].x).getTime()); bs = `<polygon points="${bx},${PY(band[0])} ${PX(x1)},${PY(band[2])} ${PX(x1)},${PY(band[1])}" fill="rgba(53,208,127,.13)"/><text x="${PX(x1) - 6}" y="${PY(band[2]) - 6}" text-anchor="end" class="tk" style="fill:#35d07f">Rythme visé</text>`; }
    const P = pts.map(p => [PX(N.D(p.x).getTime()), PY(p.y)]);
    const line = P.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
    const area = P.length > 1 ? `<path d="${line}L${P[P.length - 1][0].toFixed(1)},${H - B}L${P[0][0].toFixed(1)},${H - B}Z" fill="url(#g-${id})"/>` : '';
    const dots = P.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="#0f1012" stroke="${col}" stroke-width="2.5"/>`).join('');
    const lp = P[P.length - 1];
    s.innerHTML = `<defs><linearGradient id="g-${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>${g}${bs}${area}<path d="${line}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round"/>${dots}<text x="${(lp[0] + 8).toFixed(1)}" y="${(lp[1] + 5).toFixed(1)}" class="lv">${esc(fmt(pts[pts.length - 1].y, opt.dec ?? 1))}</text>`;
  };
  const ro = new ResizeObserver(draw); ro.observe(s); ros.push(ro);
}
function plate(p) {
  const r = 74, c = 2 * Math.PI * r, len = (c * Math.max(0, Math.min(1, p))).toFixed(1);
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#1d1f24" stroke="#353941" stroke-width="2"/><circle cx="100" cy="100" r="${r}" fill="none" stroke="#2c2f36" stroke-width="22"/><circle cx="100" cy="100" r="${r}" fill="none" stroke="#ff4b3e" stroke-width="22" stroke-dasharray="${len} ${c.toFixed(1)}" transform="rotate(-90 100 100)"/><circle cx="100" cy="100" r="50" fill="#141518" stroke="#353941"/><circle cx="100" cy="100" r="15" fill="#0b0c0e" stroke="#4a4f58" stroke-width="3"/><text x="100" y="78" text-anchor="middle" style="fill:#9ba1ab;font:600 11px Barlow">OBJECTIF</text><text x="100" y="134" text-anchor="middle" style="fill:#eef0f3;font:700 22px 'Barlow Condensed'">${esc(fmt(Math.max(0, p) * 100, 0))} %</text></svg>`;
}
// Illustration d'assiette : chaque secteur = un ingrédient, couleur selon sa famille
const GCOL = { feculent: '#e9c98b', cereale: '#d9b07a', proteine: '#f0a58f', laitier: '#f4f1ea', fromage: '#f7d66b', whey: '#cfc6ff', legume: '#5fbf6b', fruit: '#ffd54a', fruitsec: '#9a5b3c', boisson: '#ff9f3a', sucre: '#f2a93b', grasse: '#a7c957', aromate: '#c7e3a0' };
function illus(ing, h = 120) {
  const items = ing.filter(([f]) => !['huile', 'ail', 'soja', 'moutarde', 'citron'].includes(f));
  const tot = items.reduce((a, [, g]) => a + Math.sqrt(+g || 1), 0) || 1; let a0 = -Math.PI / 2, paths = '';
  const cx = 100, cy = 60, r = 46;
  items.forEach(([f, g]) => { const a = Math.sqrt(+g || 1) / tot * Math.PI * 2, a1 = a0 + a; const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1); paths += `<path d="M${cx},${cy}L${x0.toFixed(1)},${y0.toFixed(1)}A${r},${r} 0 ${a > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}Z" fill="${GCOL[N.food(f).grp] || '#888'}" stroke="#1d1f24" stroke-width="2"/>`; a0 = a1; });
  return `<svg class="ill" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid meet" style="height:${h}px;background:radial-gradient(circle at 50% 40%,#2a2d34,#15161a)" aria-hidden="true"><ellipse cx="100" cy="66" rx="62" ry="58" fill="#0c0d0f" opacity=".5"/><circle cx="100" cy="60" r="56" fill="#e9eaee"/><circle cx="100" cy="60" r="50" fill="#d6d8de"/>${paths}<circle cx="100" cy="60" r="46" fill="none" stroke="rgba(255,255,255,.25)"/></svg>`;
}

// ---------- Blocs communs ----------
const kpi = (l, v, s, cls = '') => `<div class="card"><div class="lbl">${l}</div><div class="kv ${cls}">${v}</div><div class="lbl">${s}</div></div>`;
function macroBars(got, t) { return [['Calories', 'k', t.kcal, 'kcal'], ['Protéines', 'p', t.p, 'g'], ['Glucides', 'c', t.c, 'g'], ['Lipides', 'f', t.f, 'g']].map(([l, k, tg, u]) => { const v = got ? got[k] : 0, pc = tg ? Math.min(100, v / tg * 100) : 0; return `<div class="mb"><div class="row"><span>${l}</span><span>${fmt(v, 0)} / ${fmt(tg, 0)} ${u}</span></div><div class="bar"><i style="width:${pc.toFixed(1)}%;background:${pc >= 95 ? 'var(--ok)' : 'var(--acc)'}"></i></div></div>`; }).join(''); }
const macLine = m => `${fmt(m.k, 0)} kcal · P ${fmt(m.p, 0)} g · G ${fmt(m.c, 0)} g · L ${fmt(m.f, 0)} g`;
const ingList = ing => `<ul class="ing">${ing.map(([f, g]) => `<li><span>${esc(N.food(f).n)}${N.RAW[f] ? ` <span class="small">(${N.RAW[f]}${N.COOKED[f] ? ` · ≈ ${fmt(Math.round(g * N.COOKED[f] / 5) * 5, 0)} g cuit` : ''})</span>` : ''}</span><b>${esc(N.portion(f, g))}${N.food(f).unit && !/g$|ml$/.test(N.portion(f, g)) ? ` <span class="small">${fmt(+g, 0)} g</span>` : ''}</b></li>`).join('')}</ul>`;

// ================= PAGES =================
function pAccueil() {
  const st = N.settings(), cw = N.current(), gain = cw - st.start, prog = (cw - st.start) / ((st.goal - st.start) || 1), a = N.analyze(), t = N.today(), ws = N.monday(t), info = N.STATE[a.state];
  const c = N.consumed(t), day = N.dayPlan(t), l = N.log(t);
  const next = day.findIndex((s, i) => !(l.meals[i] > 0));
  const done = weekDone(ws), sh = N.shoppingList(), exp = N.stock().items.filter(b => N.diffDays(t, b.exp) <= 2).sort((x, y) => x.exp < y.exp ? -1 : 1);
  const weighed = N.weighins().some(w => w.date >= ws);
  return `${syncLine()}<header class="ph fade"><h1>${esc(info[0])}</h1><p class="sub">${esc(frDate(t, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${a.slope == null ? 'Pèse-toi chaque lundi pour suivre ton rythme.' : 'Tendance : ' + sgn(a.slope, 2) + ' kg par semaine.'}</p></header>
  ${missedBlock()}${(() => { const rd = N.readiness(t), td = sessOn(ws, t).filter(i => !N.sessDone(ws, i)); return (td.length ? `<div class="note mb12"><b>Séance du jour : ${esc(progDays()[td[0]].name)}</b>${rd && rd.low ? ' · forme basse : garde les charges de la dernière fois' : ''}. <a href="#seances">Y aller</a></div>` : '') + (!N.recup(t) ? `<div class="note mb12">Comment as-tu dormi ? <a href="#recup">Noter ma nuit</a></div>` : ''); })()}
${!weighed && N.dow(t) <= 1 ? `<div class="note wa">Pas encore de pesée cette semaine. <a href="#poids">Enregistrer ma pesée</a></div>` : ''}
  <section class="hero"><div class="card plate">${plate(prog)}<div><div class="lbl">Poids actuel</div><div class="big">${fmt(cw)}<small> kg</small></div><div class="lbl">Objectif ${fmt(st.goal)} kg</div></div></div>
  <div class="card"><div class="row"><h2>Évolution du poids</h2><a class="btn sm" href="#poids">+ Pesée</a></div><div class="fig" id="cw"><svg role="img" aria-label="Courbe de poids"></svg></div></div></section>
  <section class="grid k4">${kpi('Départ', fmt(st.start) + '<small> kg</small>', esc(frDate(st.startDate, { day: 'numeric', month: 'long' })))}${kpi('Prise totale', sgn(gain) + '<small> kg</small>', 'Reste ' + fmt(Math.max(0, st.goal - cw)) + ' kg', gain > 0 ? 'up' : '')}${kpi('Rythme', a.slope == null ? '–' : sgn(a.slope, 2) + '<small> kg/sem</small>', 'Visé ' + fmt(st.rateMin, 2) + ' à ' + fmt(st.rateMax, 2), a.state === 'ok' ? 'up' : a.state === 'wait' ? '' : 'wa')}${kpi('Courses', euro(sh.total), `Budget ${st.budgetMin}–${st.budgetMax} €`, sh.total > st.budgetMax ? 'wa' : 'up')}</section>
  <section class="grid k2"><div class="card"><div class="row"><h2>Aujourd’hui</h2><a class="btn sm" href="#repas">Mes repas</a></div>
  ${!N.planStarted(t) ? `<div class="note">${next >= 0 ? `<b>Prochain repas : ${esc(day[next].name)}</b> (menu actuel)<br>` : ''}Nouveaux menus à partir du ${esc(frDate(st.planStart, { weekday: 'long', day: 'numeric', month: 'long' }))} : la liste de courses est prête.</div>` : next >= 0 ? `<div class="note"><b>Prochain repas : ${SLOTS[next]}</b><br>${esc(RECIPES[day[next].r]?.name || '')}</div>` : `<div class="note">Tous les repas du jour sont notés.</div>`}${macroBars(c, st)}</div>
  <div class="card"><div class="row"><h2>Semaine d’entraînement</h2><a class="btn sm" href="#seances">Séances</a></div><ul class="pts" style="list-style:none;padding:0">${prog_().days.map((d, i) => `<li class="row"><span><b>${esc(d.d)}</b> <span class="lbl">${esc(d.name)}</span></span><span class="pill ${done[i] ? 'ok' : ''}">${done[i] ? 'Faite' : 'À faire'}</span></li>`).join('')}</ul>
  ${exp.length ? `<h3 style="margin-top:14px">À consommer vite</h3><ul class="pts">${exp.slice(0, 4).map(b => `<li>${esc(N.food(b.f).n)} : ${fmt(b.g, 0)} g, ${N.diffDays(t, b.exp) < 0 ? 'périmé' : N.diffDays(t, b.exp) === 0 ? 'aujourd’hui' : 'avant le ' + esc(frDate(b.exp))}</li>`).join('')}</ul>` : ''}</div></section>`;
}
const after_accueil = () => { const st = N.settings(); chart('cw', N.series().map(p => ({ x: p.date, y: p.w })), { corr: [+st.start, +st.rateMin, +st.rateMax], minSpan: 28 }); };

// ---------- Repas du jour ----------
const PORT = [[1, 'Mangé'], [.75, '¾'], [.5, '½'], [0, 'Sauté']];
const psNote = d => N.planStarted(d) ? '' : `<div class="note wa mb12"><b>Tes nouveaux menus commencent le ${esc(frDate(N.settings().planStart, { weekday: 'long', day: 'numeric', month: 'long' }))}.</b> Jusque-là, ce sont tes menus actuels qui s’affichent : tu as déjà les aliments, ils ne comptent ni dans les courses ni dans le stock.</div>`;
function pRepas() {
  const st = N.settings(), d = ui.date, day = N.dayPlan(d), l = N.log(d), c = N.consumed(d), pl = N.dayMac(day), e = l.extra || {};
  const miss = { k: pl.k - c.k, c: pl.c - c.c, p: pl.p - c.p }, late = d === N.today() && new Date().getHours() >= 17;
  return `${syncLine()}<header class="ph"><h1>Repas du ${esc(DAYS[N.dow(d)].toLowerCase())}</h1><p class="sub">Note chaque repas : le stock et ton bilan se mettent à jour.</p></header>${psNote(d)}
  <div class="row mb12"><div class="row start"><button class="sm" data-act="dnav" data-n="-1" aria-label="Jour précédent">‹</button><input type="date" id="dd" data-ch="date" value="${esc(d)}" style="width:auto"><button class="sm" data-act="dnav" data-n="1" aria-label="Jour suivant">›</button></div>${d !== N.today() ? '<button class="sm" data-act="dtoday">Aujourd’hui</button>' : ''}</div>
  <section class="grid k2"><div class="card"><h2>Mangé</h2>${macroBars(c, st)}</div><div class="card"><h2>Prévu aujourd’hui</h2><p class="lbl">${macLine(pl)}</p>
  ${late && miss.k > 250 ? `<div class="note wa"><b>Il te manque environ ${fmt(miss.k, 0)} kcal.</b><br>${rattrapage(miss)}</div>` : '<p class="lbl">Si tu rates un repas, rattrape surtout les glucides : banane, pain et miel, dattes ou un peu plus de féculents au repas suivant.</p>'}</div></section>
  ${day.map((s, si) => { const r = RECIPES[s.r] || {}, m = N.slotMac(s), pc = l.meals[si]; return `<article class="card meal"><div class="row"><div><div class="slot">${SLOTS[si].toUpperCase()}</div><h3>${esc(s.old ? s.name : r.name || 'Repas')}</h3></div>${s.old ? '<span class="pill">menu actuel</span>' : `<button class="sm ghost" data-act="recipe" data-r="${esc(s.r)}" data-d="${N.dow(d)}" data-s="${si}">Recette</button>`}</div>
    <div class="lbl">${macLine(m)}</div>${s.old ? oldList(s.items) : ingList(s.ing)}
    <div class="seg" role="group" aria-label="Portion mangée">${PORT.map(([v, t]) => `<button class="sm${v === 0 ? ' skip' : ''}" data-act="eat" data-s="${si}" data-v="${v}" aria-pressed="${pc === v}">${t}</button>`).join('')}</div></article>`; }).join('')}
  <section class="card"><h2>Hors programme</h2><p class="lbl">Un extra, un resto, un repas d’école ? Ajoute une estimation.</p><div class="form">${[['k', 'kcal'], ['p', 'Protéines (g)'], ['c', 'Glucides (g)'], ['f', 'Lipides (g)']].map(([k, t]) => `<label>${t}<input type="number" inputmode="decimal" id="ex-${k}" data-ch="extra" data-k="${k}" value="${esc(e[k] ?? '')}"></label>`).join('')}</div></section>`;
}
const oldList = items => `<ul class="ing">${items.map(([n, g, u, sub]) => `<li><span>${esc(n)}${/^(Riz|Pâtes|Semoule|Quinoa)/.test(n) ? ' <span class="small">(cru)</span>' : /^Pommes de terre|^Patate/.test(n) ? ' <span class="small">(cru, épluché)</span>' : ''}${sub ? `<br><span class="small">${esc(sub)}</span>` : ''}</span><b>${esc(u ? u + ' (' + g + ' g)' : (/Lait/.test(n) ? g + ' ml' : g + ' g'))}</b></li>`).join('')}</ul>`;
function rattrapage(m) {
  const opts = [];
  const c = Math.max(0, m.c);
  if (c > 20) { const ban = Math.min(2, Math.round(c / 24)); opts.push(`${ban} banane${ban > 1 ? 's' : ''}`); }
  if (c > 60) opts.push(`${Math.round((c - 48) / 10) * 1 > 0 ? 2 : 1} tranches de pain avec 1 c. à soupe de miel`);
  if (m.p > 20) opts.push('150 g de skyr ou 1 dose de whey');
  return 'Idées rapides : ' + (opts.join(', ') || 'une banane et un skyr') + '.';
}
function setEat(d, si, v) {
  const l = N.log(d), day = N.dayPlan(d), prev = l.meals[si] ?? 0;
  if (prev === v) return;
  l.meals[si] = v; l.date = d; S.put('f:' + d, l);
  const delta = v - prev; if (delta) N.stockUse(day[si].ing.map(([f, g]) => [f, +g * delta]).filter(([f]) => N.stockQty(f) > 0 || delta < 0));
}

// ---------- Recettes ----------
function pRecettes() {
  const cats = [['tous', 'Toutes'], ['pd', 'Petits-déjeuners'], ['coll', 'Collations'], ['plat', 'Plats'], ['gout', 'Goûters']];
  const list = Object.values(RECIPES).filter(r => ui.rcat === 'tous' || (ui.rcat === 'plat' ? ['dej', 'din'].includes(r.slot) : r.slot === ui.rcat));
  return `${syncLine()}<header class="ph"><h1>Recettes</h1><p class="sub">${Object.keys(RECIPES).length} recettes simples, assaisonnées, calculées pour ta prise de masse. Les valeurs sont pour 1 portion.</p></header>
  <div class="tabs">${cats.map(([k, t]) => `<button data-act="rcat" data-k="${k}" aria-pressed="${ui.rcat === k}">${t}</button>`).join('')}</div>
  <div class="rc">${list.map(r => { const m = N.ingMac(r.ing); return `<button class="rcard" data-act="recipe" data-r="${esc(r.id)}">${illus(r.ing)}<div class="bd"><h3>${esc(r.name)}</h3><div class="meta"><span>${r.prep + r.cook} min</span><span>${esc(r.diff)}</span><span>${euro(N.cost(r.ing))}</span></div><div class="small">${fmt(m.k, 0)} kcal · P ${fmt(m.p, 0)} · G ${fmt(m.c, 0)} · L ${fmt(m.f, 0)}</div></div></button>`; }).join('')}</div>
  <p class="small" style="margin-top:12px">Les illustrations montrent la composition de l’assiette (une couleur par famille d’aliments) : ce ne sont pas des photos.</p>`;
}
function recipeModal() {
  const m = ui.modal, r = RECIPES[m.r]; if (!r) return '';
  const base = m.ing, ing = base.map(([f, g]) => [f, +g * m.por]);
  const mm = N.ingMac(ing), uses = [];
  N.plan().forEach((d, di) => d.forEach((s, si) => { if (s.r === r.id) uses.push(`${DAYS[di]} ${SLOTS[si].toLowerCase()}`); }));
  return `<div class="modal" data-act="mclose"><div role="dialog" aria-label="${esc(r.name)}">
  ${illus(ing, 150)}<div class="row" style="margin-top:12px;flex-wrap:nowrap;align-items:flex-start"><h2 style="flex:1">${esc(r.name)}</h2><button class="x" data-act="mclose" aria-label="Fermer">×</button></div>
  <div class="meta"><span>Préparation ${r.prep} min</span><span>Cuisson ${r.cook} min</span><span>${esc(r.diff)}</span><span>${euro(N.cost(ing) / m.por)} / portion</span></div>
  <div class="row"><span class="lbl">Portions</span><div class="stepper" style="width:150px"><button data-act="por" data-n="-1" aria-label="Moins">−</button><input value="${m.por}" readonly aria-label="Portions"><button data-act="por" data-n="1" aria-label="Plus">+</button></div></div>
  <div class="grid k4" style="margin-top:10px">${[['kcal', mm.k / m.por, 0], ['Protéines', mm.p / m.por, 0], ['Glucides', mm.c / m.por, 0], ['Lipides', mm.f / m.por, 0]].map(([l, v]) => `<div class="card" style="padding:10px"><div class="lbl">${l}</div><div class="kv" style="font-size:24px">${fmt(v, 0)}${l === 'kcal' ? '' : '<small> g</small>'}</div></div>`).join('')}</div>
  <p class="small">Valeurs par portion${m.di != null ? ` · quantités de ton planning (${DAYS[m.di]} ${SLOTS[m.si].toLowerCase()})` : ''}.</p>
  <h3>Ingrédients ${m.por > 1 ? `pour ${m.por} portions` : ''}</h3>
  <ul class="ing">${ing.map(([f, g], i) => { const opts = N.swapOptions(f); return `<li><span>${esc(N.food(f).n)}${N.RAW[f] ? ` <span class="small">(${N.RAW[f]})</span>` : ''}${opts.length ? `<br><select class="sm" style="min-height:34px;font-size:14px;margin-top:4px;max-width:220px" data-ch="swap" data-i="${i}" aria-label="Remplacer"><option value="">Remplacer par…</option>${opts.map(o => `<option value="${o}">${esc(N.food(o).n)}</option>`).join('')}</select>` : ''}</span><b>${esc(N.portion(f, g))}</b></li>`; }).join('')}</ul>
  ${r.spices.length ? `<p><b>Assaisonnement :</b> ${esc(r.spices.join(', '))}</p>` : ''}
  <h3>Préparation</h3><ol class="steps">${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
  ${r.tip ? `<div class="note">${esc(r.tip)}</div>` : ''}
  ${m.changed ? `<div class="note wa">Tu as remplacé un ingrédient : les quantités et les valeurs sont recalculées.</div><div class="row end">${m.di != null ? '<button class="pri" data-act="swapslot">Appliquer à ce repas du planning</button>' : ''}${uses.length ? '<button data-act="swapall">Appliquer partout dans le planning</button>' : ''}</div>` : ''}
  ${uses.length ? `<p class="small">Au planning : ${esc(uses.join(', '))}.</p>` : ''}</div></div>`;
}
function openRecipe(rid, di, si) {
  const r = RECIPES[rid]; if (!r) return;
  const ing = di != null ? N.plan()[di][si].ing.map(x => [...x]) : r.ing.map(([f, g]) => [f, g]);
  ui.modal = { r: rid, ing, orig: ing.map(x => [...x]), por: 1, di: di != null ? +di : null, si: si != null ? +si : null, changed: false };
}

// ---------- Planning ----------
function pPlanning() {
  const st = N.settings(), days = N.plan(), d = days[ui.pday], dm = N.dayMac(d);
  const dev = k => { const t = { k: st.kcal, p: st.p, c: st.c, f: st.f }[k], v = dm[k]; return Math.abs(v - t) / t; };
  const off = ['k', 'p', 'c', 'f'].some(k => dev(k) > 0.06);
  return `${syncLine()}<header class="ph"><h1>Planning des repas</h1><p class="sub">Une semaine type, répétée chaque semaine. Change une recette ou une quantité : la liste de courses et le budget suivent tout de suite.</p></header>
  <div class="tabs">${DAYS.map((n, i) => `<button data-act="pday" data-i="${i}" aria-pressed="${ui.pday === i}">${n.slice(0, 3)}</button>`).join('')}</div>
  <section class="card mb12 ${off ? 'state wa' : ''}"><div class="row"><h2>${DAYS[ui.pday]}</h2><span class="pill ${off ? 'wa' : 'ok'}">${off ? 'À rééquilibrer' : 'Objectifs atteints'}</span></div>
  <p class="lbl">${macLine(dm)} · coût ≈ ${euro(d.reduce((a, s) => a + N.cost(s.ing), 0))}</p>
  ${off ? `<div class="row start"><button class="sm pri" data-act="rebal">Rééquilibrer automatiquement</button><span class="small">Ajuste les quantités pour retrouver ${st.kcal} kcal, ${st.p} g P, ${st.c} g G, ${st.f} g L.</span></div>` : ''}</section>
  ${d.map((s, si) => { const r = RECIPES[s.r] || {}; const m = N.slotMac(s); return `<article class="card meal"><div class="row"><div><div class="slot">${SLOTS[si].toUpperCase()}</div><h3>${esc(r.name)}</h3><div class="lbl">${macLine(m)}</div></div></div>
   <ul class="ing">${s.ing.map(([f, g], ii) => `<li><span>${esc(N.food(f).n)}${N.RAW[f] ? ` <span class="small">(${N.RAW[f]})</span>` : ''}</span><span class="stepper" style="width:190px"><button class="sm" data-act="g" data-s="${si}" data-i="${ii}" data-n="-1" aria-label="Moins">−</button><input value="${esc(N.portion(f, g))}" readonly aria-label="Quantité"><button class="sm" data-act="g" data-s="${si}" data-i="${ii}" data-n="1" aria-label="Plus">+</button></span></li>`).join('')}</ul>
   <div class="row start"><button class="sm" data-act="change" data-s="${si}">Changer de recette</button><button class="sm ghost" data-act="recipe" data-r="${esc(s.r)}" data-d="${ui.pday}" data-s="${si}">Voir la recette</button></div></article>`; }).join('')}
  <div class="row start"><button data-act="resetplan">${ui.confirm === 'plan' ? 'Confirmer : revenir au planning de départ' : 'Revenir au planning de départ'}</button></div>`;
}
function changeModal() {
  const si = ui.modal.si, slot = si === 2 || si === 4 ? ['dej', 'din'] : si === 0 ? ['pd'] : ['coll', 'gout'];
  const list = Object.values(RECIPES).filter(r => slot.includes(r.slot));
  return `<div class="modal" data-act="mclose"><div role="dialog" aria-label="Changer de recette"><div class="row"><h2>${SLOTS[si]} du ${DAYS[ui.pday].toLowerCase()}</h2><button class="x" data-act="mclose" aria-label="Fermer">×</button></div><p class="lbl">Les quantités sont ajustées pour garder à peu près les mêmes calories.</p>
  ${list.map(r => `<button class="slotb" data-act="pick" data-r="${esc(r.id)}"><b>${esc(r.name)}</b><small>${r.prep + r.cook} min · ${fmt(N.ingMac(r.ing).k, 0)} kcal (portion type)</small></button>`).join('')}</div></div>`;
}
function stepG(f, g, n) { const x = N.food(f); const st = x.unit ? x.unit[0] / 2 : ['huile', 'cacahuete', 'miel', 'moutarde'].includes(f) ? 5 : ['lait', 'jus'].includes(f) ? 50 : ['riz', 'pates', 'semoule', 'avoine', 'poulet', 'dinde', 'boeuf', 'thon', 'skyr', 'pdt', 'patate'].includes(f) ? 10 : 10; return Math.max(0, +g + n * st); }

// ---------- Courses & stock ----------
function pCourses() {
  const st = N.settings(), sh = N.shoppingList(), chk = (S.get('shop') || {}).week === sh.start ? (S.get('shop').checked || {}) : {};
  const weekCost = sh.lines.reduce((a, l) => a + l.need / 1000 * N.eur(l.f), 0), reserve = sh.lines.filter(l => l.packs && l.bought >= l.need * 2.5);
  const over = weekCost > st.budgetMax, swaps = over || ui.showSwaps ? N.cheaperSwaps(sh.lines) : [];
  const toBuy = sh.lines.filter(l => l.packs), cats = [...new Set(toBuy.map(l => N.food(l.f).cat))];
  const freeze = sh.lines.filter(l => l.freeze > 0 && l.packs), left = sh.lines.filter(l => l.left > 0 && N.food(l.f).per < 30 && l.packs);
  const stk = N.stock().items.slice().sort((a, b) => a.exp < b.exp ? -1 : 1);
  return `${syncLine()}<header class="ph"><h1>Courses de la semaine</h1><p class="sub">Calculées à partir de ton planning, du ${esc(frDate(sh.start, { weekday: 'long', day: 'numeric', month: 'long' }))} au ${esc(frDate(N.addDays(sh.start, 6), { weekday: 'long', day: 'numeric' }))}, en déduisant ton stock.</p></header>
  <section class="grid k3"><div class="card"><div class="lbl">Coût de ta semaine</div><div class="kv ${over ? 'wa' : 'up'}">${euro(weekCost)}</div><div class="lbl">ce que tu manges · budget ${st.budgetMin} à ${st.budgetMax} €</div></div><div class="card"><div class="lbl">À payer en caisse cette fois</div><div class="kv">${euro(sh.total)}</div><div class="lbl">${reserve.length ? 'dont réserves pour plusieurs semaines' : 'paquets entiers'}</div></div><div class="card"><div class="lbl">Articles</div><div class="kv">${toBuy.length}</div><div class="lbl">${Object.keys(chk).filter(k => chk[k]).length} cochés · courses le ${DAYS[st.shopDay].toLowerCase()}</div></div></section>
  ${reserve.length ? `<div class="note">Réserves qui durent plusieurs semaines : ${esc(reserve.map(l => N.food(l.f).n).join(', '))}. Si tu en as déjà, touche « J’en ai » : elles passent dans ton stock et sortent de la liste.</div>` : ''}
  ${over ? `<div class="note wa">Ton budget est dépassé de ${euro(weekCost - st.budgetMax)}. Voici des remplacements moins chers qui gardent les mêmes protéines ou glucides.</div>` : ''}
  ${swaps.length ? `<section class="card mb12"><h2>Économies possibles</h2><ul class="ing">${swaps.map(s => `<li><span>${esc(N.food(s.from).n)} → <b>${esc(N.food(s.to).n)}</b><br><span class="small">économie ≈ ${euro(s.save)} par semaine</span></span><button class="sm" data-act="cheap" data-a="${s.from}" data-b="${s.to}">Appliquer</button></li>`).join('')}</ul></section>` : `<div class="row start mb12"><button class="sm" data-act="showswaps">Voir les alternatives moins chères</button></div>`}
  <section class="card mb12" id="manque"><h2>Ce qu’il me manque</h2><div class="tabs" style="margin:6px 0">${[['jour', 'Aujourd’hui'], ['courses', 'Jusqu’aux courses'], ['semaine', '7 jours']].map(([k, l]) => `<button class="sm" data-act="mqper" data-k="${k}" aria-pressed="${ui.mq === k}">${l}</button>`).join('')}</div>
  ${(() => { const nd = N.missingDays(ui.mq), ms = N.missing(nd); return `<p class="lbl">${N.planStarted() ? `Repas pas encore mangés ${nd === 1 ? 'aujourd’hui' : `sur les ${nd} prochains jours`}` : `Nouveaux menus, ${nd === 1 ? 'pour le premier jour' : `pour les ${nd} premiers jours`} à partir du ${esc(frDate(N.settings().planStart, { weekday: 'long', day: 'numeric', month: 'long' }))}`}, moins ce que tu as en stock.</p>${ms.length ? `<ul class="ing">${ms.map(m => `<li><span><b>${esc(N.food(m.f).n)}</b><br><span class="small">il manque ${esc(N.portion(m.f, m.miss))}${m.have > 0 ? ` (tu en as ${esc(N.portion(m.f, m.have))})` : ''}</span></span><button class="sm" data-act="mqhave" data-f="${m.f}" data-g="${Math.ceil(m.miss)}">J’en ai</button></li>`).join('')}</ul><div class="row start" style="margin-top:8px"><button class="sm pri" data-act="mqshare">Partager la liste</button><button class="sm" data-act="mqcopy">Copier</button></div>` : '<p class="empty">Rien ne manque : tu as tout ce qu’il faut.</p>'}<p class="small">Mets ton stock à jour en bas de la page pour que la liste soit juste.</p>`; })()}</section>
  ${cats.map(c => `<section class="card mb12"><h2>${esc(c)}</h2><ul class="shop">${toBuy.filter(l => N.food(l.f).cat === c).map(l => { const fd = N.food(l.f); return `<li class="${chk[l.f] ? 'done' : ''}"><input type="checkbox" id="ck-${l.f}" data-ch="check" data-f="${l.f}"${chk[l.f] ? ' checked' : ''} aria-label="${esc(fd.n)}"><label for="ck-${l.f}" class="nm" style="color:var(--ink);font-size:16px">${esc(fd.n)}<br><span class="small">${fd.unit && fd.pack === fd.unit[0] ? `${l.packs} ${l.packs > 1 ? fd.unit[2] : fd.unit[1]}` : `${l.packs} × ${esc(fd.packl)}`} · besoin ${fmt(l.need, 0)} ${['lait', 'jus', 'soja'].includes(l.f) ? 'ml' : 'g'}${l.have ? `, déjà ${fmt(l.have, 0)} en stock` : ''}</span></label><span class="n">${euro(l.price)}<br><button class="sm ghost" style="min-height:32px;padding:0 8px;font-size:13px" data-act="have" data-f="${l.f}">J’en ai</button></span></li>`; }).join('')}</ul></section>`).join('')}
  <div class="row mb12"><button class="pri" data-act="bought">J’ai fait les courses : ajouter au stock</button></div>
  ${freeze.length ? `<section class="card mb12 state wa"><h2>Zéro gaspillage : à congeler en rentrant</h2><ul class="pts">${freeze.map(l => `<li><b>${esc(N.food(l.f).n)}</b> : congèle ${fmt(l.freeze, 0)} g, prévus ${esc(l.lateDays.join(', '))}. Sors-les la veille au frigo.</li>`).join('')}</ul></section>` : ''}
  ${left.length ? `<section class="card mb12"><h2>Restes prévus</h2><ul class="pts">${left.map(l => { const rs = N.recipesWith(l.f).slice(0, 2).map(r => r.name); return `<li><b>${esc(N.food(l.f).n)}</b> : il restera ${fmt(l.left, 0)} g${N.food(l.f).per <= 5 ? ' (à congeler)' : ''}. ${rs.length ? 'Idées : ' + esc(rs.join(' ou ')) + '.' : ''}</li>`; }).join('')}</ul><p class="small">Ils restent dans ton stock et seront déduits des courses suivantes.</p></section>` : ''}
  <section class="card"><div class="row"><h2>Mon stock (frigo et placards)</h2></div>
  ${stk.length ? `<table class="stack"><thead><tr><th>Aliment</th><th class="n">Quantité</th><th>À consommer avant</th><th></th></tr></thead><tbody>${stk.map(b => { const dl = N.diffDays(N.today(), b.exp); return `<tr><td>${esc(N.food(b.f).n)}</td><td class="n">${fmt(b.g, 0)} ${['lait', 'jus', 'soja'].includes(b.f) ? 'ml' : 'g'}</td><td><span class="pill ${dl < 0 ? 'bad' : dl <= 2 ? 'wa' : ''}">${esc(frDate(b.exp))}</span></td><td><button class="x" data-act="sdel2" data-id="${b.id}" aria-label="Retirer">×</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">Ton stock est vide. Ajoute ce que tu as déjà, ou valide tes courses.</p>'}
  <h3 style="margin-top:12px">Ajouter un aliment</h3><div class="form"><label>Aliment<select id="st-f">${Object.entries(FOODS).sort((a, b) => a[1].n.localeCompare(b[1].n, 'fr')).map(([k, v]) => `<option value="${k}">${esc(v.n)}</option>`).join('')}</select></label><label>Quantité (g ou ml)<input type="number" inputmode="decimal" id="st-g"></label><label>À consommer avant<input type="date" id="st-e"></label></div><div class="row end"><button data-act="stadd">Ajouter au stock</button></div>
  <p class="small">Le stock baisse tout seul quand tu notes un repas comme mangé. Les prix sont des estimations : ajuste-les dans Réglages.</p></section>`;
}

// ---------- Entraînement Basic-Fit (étape 2) ----------
const prog_ = () => { const p = S.get('program'); return p && Array.isArray(p.days) ? p : DEF_PROG; };
const isBF = () => prog_().v === BF_PROG.v;
const weekDone = ws => prog_().days.map((d, i) => N.sessions().some(s => s.day === i && s.date >= ws && s.date <= N.addDays(ws, 6)));
const topReps = r => { const m = String(r).match(/\d+/g); return m ? Math.max(...m.map(Number)) : 0; };
const lowReps = r => { const m = String(r).match(/\d+/g); return m ? Math.min(...m.map(Number)) : 0; };
const kgs = x => fmt(x, x % 1 ? (x * 100 % 50 ? 2 : 1) : 0);
const restTxt = r => r >= 60 ? fmt(r / 60, r % 60 ? 1 : 0) + ' min' : esc(r) + ' s';
// Clé de comparaison : l'id de fiche si l'exercice est reconnu, sinon le nom (anciennes séances conservées telles quelles).
const keyOf = e => exId(e) || 'n:' + (typeof e === 'string' ? e : e.n);
const nameOfKey = k => k.startsWith('n:') ? k.slice(2) : EX[k].n;
const histFor = key => N.sessions().flatMap(s => { const e = s.ex.find(x => keyOf(x) === key); return e && e.sets.length ? [{ date: s.date, sets: e.sets, feel: e.feel, dif: e.dif, n: e.n, ts: s.ts }] : []; });
const lastFor = e => histFor(keyOf(e))[0] || null;
const setsTxt = sets => sets.map(s => s[0] > 0 ? `${kgs(s[0])}×${s[1]}` : `${s[1]}`).join(', ');
// Conseil de charge prudent : double progression (d'abord les répétitions, puis la charge), jamais si la technique ou la sensation était mauvaise.
function suggestion(e) {
  const h = histFor(keyOf(e)); if (!h.length) return '';
  const l = h[0], f = fiche(e), inc = f ? f.inc : 2.5, top = topReps(e.r), low = lowReps(e.r), mx = Math.max(...l.sets.map(s => s[0]));
  const all = l.sets.length >= (+e.s || 1) && l.sets.every(s => s[1] >= top), under = l.sets.some(s => s[1] < low);
  const hard = l.feel === 'dur' || !!l.dif, hard2 = hard && h[1] && (h[1].feel === 'dur' || !!h[1].dif);
  const base = `Dernière fois (${frDate(l.date)}) : ${setsTxt(l.sets)}.`;
  if (f && f.time) return `${base} ${all && !hard ? 'Ajoute 5 à 10 secondes.' : 'Vise ' + top + ' s sur toutes les séries.'}`;
  if (mx <= 0 || (f && f.body)) return `${base} ${all && !hard ? 'Ajoute 1 à 2 répétitions ou passe à la version plus dure.' : 'Vise ' + top + ' répétitions partout.'}`;
  if (f && f.assist) return `${base} ${all && !hard ? `Essaie ${kgs(Math.max(0, mx - inc))} kg d’assistance (moins d’aide).` : `Garde ${kgs(mx)} kg d’assistance.`}`;
  if (hard2) return `${base} Deux séances difficiles d’affilée : redescends à ${kgs(Math.max(0, Math.round((mx * 0.9) / inc) * inc))} kg et soigne la technique.`;
  if (hard) return `${base} Tu l’as trouvé dur : garde ${kgs(mx)} kg et vise une exécution propre.`;
  if (all) return `${base} Toutes les séries au maximum : essaie ${kgs(mx + inc)} kg${f && f.uni ? ' par côté' : ''}, seulement si la technique reste propre.`;
  if (under) return `${base} Garde ${kgs(mx)} kg et remonte d’abord à ${low} répétitions minimum.`;
  return `${base} Garde ${kgs(mx)} kg et ajoute 1 répétition par série jusqu’à ${top}.`;
}
const muscles = f => f ? `<div class="mus">${f.m.map(m => `<span class="pill bad">${MUSCLES[m]}</span>`).join('')}${f.m2.map(m => `<span class="pill">${MUSCLES[m]}</span>`).join('')}</div>` : '';
// Exercice réellement fait aujourd'hui (remplacement temporaire si la machine est prise).
const subOf = (i, k) => (ui.sub[i] || {})[k];
const exToday = (i, k, e) => { const s = subOf(i, k); return s ? { ...e, x: s, n: EX[s].n, tip: '' } : e; };

function pSeances() {
  if (!ui.sdaySet) { ui.sdaySet = true; const ws = N.monday(N.today()), td = sessOn(ws, N.today()); if (td.length) ui.sday = td[0]; }
  const rdy = N.readiness(N.today());
  const p = ui.preview ? BF_PROG : prog_(), days = p.days, i = Math.min(ui.sday, days.length - 1), d = days[i];
  if (ui.log != null) return `${syncLine()}<header class="ph"><h1>${esc(prog_().days[ui.log].name)}</h1><p class="sub">Pré-rempli avec ta dernière séance : corrige ce qui a changé.</p></header>${pLog(ui.log)}`;
  const prev = S.get('program_prev');
  const banner = ui.preview ? `<section class="card mb12 hl"><h2>Aperçu du programme Basic-Fit</h2><p>5 séances de 45 à 60 min, du lundi au vendredi. Priorité aux épaules, aux pecs, aux bras et à la largeur du dos. Chaque exercice a sa fiche, une vidéo vérifiée et des alternatives si la machine est prise.</p><p class="small">Ton programme actuel sera gardé de côté et tu pourras y revenir. Ton historique de séances n’est pas touché.</p><div class="row end"><button data-act="pvclose">Fermer l’aperçu</button><button class="pri" data-act="adopt">Adopter ce programme</button></div></section>`
    : !isBF() ? `<section class="card mb12 hl"><div class="row"><div><h2>Nouveau programme Basic-Fit prêt</h2><p class="lbl">Fiches détaillées, vidéos, alternatives. Rien ne change tant que tu ne l’adoptes pas.</p></div><button class="pri" data-act="preview">Voir</button></div></section>` : '';
  const body = ui.edit && !ui.preview ? d.ex.map((e, k) => `<div class="edx"><label class="nm">Exercice<input id="e-n-${k}" data-ch="ex" data-k="n" data-x="${k}" value="${esc(e.n)}"></label><label>Séries<input type="number" inputmode="numeric" id="e-s-${k}" data-ch="ex" data-k="s" data-x="${k}" value="${esc(e.s)}"></label><label>Reps<input id="e-r-${k}" data-ch="ex" data-k="r" data-x="${k}" value="${esc(e.r)}"></label><label>Repos (s)<input type="number" inputmode="numeric" id="e-rest-${k}" data-ch="ex" data-k="rest" data-x="${k}" value="${esc(e.rest)}"></label><label>Charge<input id="e-load-${k}" data-ch="ex" data-k="load" data-x="${k}" value="${esc(e.load)}" placeholder="ex. 60 kg"></label><button class="x" data-act="exdel" data-x="${k}" aria-label="Supprimer">×</button><label class="tipi">Consigne<input id="e-tip-${k}" data-ch="ex" data-k="tip" data-x="${k}" value="${esc(e.tip)}"></label></div>`).join('') + `<div class="row start" style="margin-top:10px"><button class="sm" data-act="exadd">+ Exercice</button>${prev ? '<button class="sm" data-act="restore">Revenir au programme précédent</button>' : ''}</div>`
    : d.ex.map((e0, k) => { const e = ui.preview ? e0 : exToday(i, k, e0), f = fiche(e), sg = ui.preview ? '' : suggestion(e), sub = !ui.preview && subOf(i, k);
      return `<div class="ex"><h3>${f ? `<button class="lnk" data-act="fiche" data-x="${f.id}">${esc(e.n)}</button>` : esc(e.n)}</h3><div class="sr">${esc(e.s)} × ${esc(e.r)}</div>${muscles(f)}<div class="meta"><span>Repos ${restTxt(e.rest)}</span><span>Charge : ${e.load ? esc(e.load) : 'à définir'}</span>${f ? `<span>${esc(f.eq)}</span>` : ''}</div>${sub ? `<div class="sug wa">Remplace « ${esc(e0.n)} » aujourd’hui. <button class="lnk" data-act="unsub" data-k="${k}">Annuler</button></div>` : ''}${sg ? `<div class="sug">${esc(sg)}</div>` : ''}${e.tip ? `<div class="tip">${esc(e.tip)}</div>` : ''}${f && !ui.preview ? `<div class="acts"><button class="sm" data-act="fiche" data-x="${f.id}">Fiche et vidéo</button>${EX[exId(e0)] && EX[exId(e0)].alts.length ? `<button class="sm" data-act="alts" data-k="${k}">Machine prise ?</button>` : ''}</div>` : ''}</div>`; }).join('');
  const keys = [...new Set(N.sessions().flatMap(s => s.ex.map(keyOf)))].sort((a, b) => nameOfKey(a).localeCompare(nameOfKey(b), 'fr'));
  if (!keys.includes(ui.exSel)) ui.exSel = keys[0] || '';
  const hist = N.sessions();
  return `${syncLine()}<header class="ph"><h1>Mes séances</h1><p class="sub">${isBF() ? 'Programme Basic-Fit. Touche un exercice pour sa fiche, sa vidéo et ta progression.' : 'Programme repris de l’ancien carnet.'}</p></header>${banner}${rdy && rdy.low && !ui.preview ? `<div class="note wa mb12"><b>Forme basse aujourd’hui</b> (${esc(rdy.bad.join(', '))}) : garde les charges de la dernière fois et arrête-toi 2 répétitions avant l’échec.</div>` : ''}
  <div class="tabs">${days.map((x, k) => `<button data-act="sday" data-i="${k}" aria-pressed="${k === i}">${esc(x.d)}</button>`).join('')}</div>
  <section class="card mb12"><div class="row"><div><div class="lbl">${esc(d.d)}${ui.preview ? ' · aperçu' : ''}</div><h2>${esc(d.name)}</h2></div>${ui.preview ? '' : `<div class="row"><button class="sm" data-act="edit">${ui.edit ? 'Terminer' : 'Modifier'}</button>${ui.edit ? '' : `<button class="pri" data-act="logstart" data-i="${i}">Enregistrer ma séance</button>`}</div>`}</div>${body}</section>
  <section class="grid k2"><div class="card"><div class="row"><h2>Progression</h2>${keys.length ? `<select id="exsel" data-ch="exsel" style="width:auto;max-width:100%" aria-label="Exercice">${keys.map(k => `<option value="${esc(k)}"${k === ui.exSel ? ' selected' : ''}>${esc(nameOfKey(k))}</option>`).join('')}</select>` : ''}</div><p class="lbl">Force estimée sur ta meilleure série (charge × répétitions)</p><div class="fig s" id="cx"><svg role="img" aria-label="Progression"></svg></div></div>
  <div class="card"><h2>Historique</h2>${hist.length ? `<table class="stack"><thead><tr><th>Date</th><th>Séance</th><th class="n">Volume</th><th></th></tr></thead><tbody>${hist.slice(0, 30).map(s => `<tr><td>${esc(frDate(s.date))}</td><td>${esc(s.name)}${s.note ? `<br><span class="small">${esc(s.note)}</span>` : ''}</td><td class="n">${fmt(N.vol(s), 0)} kg</td><td><button class="x" data-act="sesdel" data-k="${esc(s._k)}" aria-label="Supprimer">${ui.confirm === s._k ? '✓' : '×'}</button></td></tr>`).join('')}</tbody></table>` : '<p class="empty">Aucune séance enregistrée.</p>'}</div></section>`;
}
function pLog(i) {
  const d = prog_().days[i];
  return `<section class="card"><label style="max-width:220px">Date<input type="date" id="lg-date" value="${N.today()}"></label>
  ${d.ex.map((e0, k) => { const e = exToday(i, k, e0), f = fiche(e), l = lastFor(e), n = Math.max(1, +e.s || 3); return `<fieldset><legend>${esc(e.n)}</legend><label class="skip"><input type="checkbox" id="lg-${k}-skip"> Pas fait aujourd’hui</label><div class="lbl">${esc(e.s)} × ${esc(e.r)}${f && f.time ? ' s' : ''}${e.load ? ' · ' + esc(e.load) : ''}${f && f.assist ? ' · charge = assistance' : ''}${l ? ' · dernière fois : ' + esc(setsTxt(l.sets)) : ''}</div>${Array.from({ length: n }, (_, j) => { const ls = l && l.sets[j]; const kg = ls ? ls[0] : (num(e.load) ?? ''); const r = ls ? ls[1] : ''; return `<div class="set"><span>Série ${j + 1}</span><input type="number" inputmode="decimal" step="0.25" min="0" id="lg-${k}-${j}-kg" value="${esc(kg)}" aria-label="Charge"><span>kg ×</span><input type="number" inputmode="numeric" min="0" id="lg-${k}-${j}-r" value="${esc(r)}" aria-label="${f && f.time ? 'Secondes' : 'Répétitions'}" placeholder="${esc(topReps(e.r) || '')}"><span>${f && f.time ? 's' : 'reps'}</span></div>`; }).join('')}
   <div class="form"><label>Sensation<select id="lg-${k}-feel"><option value="">—</option><option value="facile">Facile, technique propre</option><option value="ok">Correct</option><option value="dur">Dur ou technique dégradée</option></select></label><label>Difficulté (douleur, gêne…)<input id="lg-${k}-dif" placeholder="Rien à signaler"></label></div></fieldset>`; }).join('')}
  <label>Remarques sur la séance<textarea id="lg-note"></textarea></label>
  <div class="row end" style="margin-top:10px"><button data-act="logcancel">Annuler</button><button class="pri" data-act="logsave" data-i="${i}">Enregistrer la séance</button></div></section>`;
}
function after_seances() {
  if (ui.log != null || !ui.exSel) return chart('cx', [], { empty: 'Enregistre une séance pour voir ta progression' });
  chart('cx', bestPts(ui.exSel), { col: '#5b9bff', dec: 0, minPad: 2 });
}
const bestPts = key => histFor(key).reverse().map(h => ({ x: h.date, y: N.best(h.sets) })).filter(p => p.y > 0);

// Fiche d'exercice (fenêtre)
function ficheModal() {
  const id = ui.modal.x, f = EX[id]; if (!f) return '';
  const h = histFor(id), ctx = ui.modal.ctx;
  const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
  const cmp = h.length >= 2 ? (() => { const a = N.best(h[0].sets), b = N.best(h[1].sets); return b > 0 ? `<p class="lbl">Par rapport à la séance précédente : <b class="${a >= b ? 'up' : 'wa'}">${sgn((a / b - 1) * 100, 0)} %</b> de force estimée.</p>` : ''; })() : '';
  return `<div class="modal" data-act="mclose"><div role="dialog" aria-label="${esc(f.n)}">
  <div class="row"><h2 style="flex:1">${esc(f.n)}</h2><button class="x" data-act="mclose" aria-label="Fermer">×</button></div>
  <p class="lbl">${esc(f.cat)} · ${esc(f.eq)}</p>
  <div class="fiche-top">${bodyMap(f.m, f.m2)}<div><h3>Muscles</h3><p><b>Principaux :</b> ${f.m.map(m => MUSCLES[m]).join(', ')}</p>${f.m2.length ? `<p><b>Secondaires :</b> ${f.m2.map(m => MUSCLES[m]).join(', ')}</p>` : ''}<p class="small"><span class="dot acc"></span> principal <span class="dot or"></span> secondaire</p></div></div>
  <h3>Vidéo</h3>${f.vid.length ? `<div class="vids">${f.vid.map(([s, u, note]) => `<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">▶ ${esc(s)}${note ? ' (' + esc(note) + ')' : ''}</a>`).join('')}</div><p class="small">S’ouvre sur le site source. Le tutoriel officiel Basic-Fit est aussi dans l’application Basic-Fit.</p>` : '<p class="small">Pas de vidéo vérifiée pour cet exercice : suis les étapes ci-dessous et l’illustration.</p>'}
  <h3>Position de départ</h3><p>${esc(f.pos)}</p>
  <h3>Exécution</h3><ol class="pts">${li(f.steps)}</ol>
  ${f.tech.length ? `<h3>Technique</h3><ul class="pts">${li(f.tech)}</ul>` : ''}
  <h3>Erreurs à éviter</h3><ul class="pts">${li(f.err)}</ul>
  <h3>Respiration</h3><p>${esc(f.br)}</p>
  ${ctx ? `<h3>Dans ton programme</h3><p>${esc(ctx.s)} séries × ${esc(ctx.r)}${f.time ? ' s' : ' répétitions'}${f.uni ? ' (par côté)' : ''}, repos ${restTxt(ctx.rest)}.</p>` : ''}
  <h3>Charge</h3><p>${esc(f.load)}</p>
  <h3>Alternatives</h3><div class="vids">${f.alts.map(a => `<button class="sm" data-act="fiche" data-x="${a}">${esc(EX[a].n)}</button>`).join('')}</div>
  <h3>Ma progression</h3>${h.length ? `${cmp}<div class="fig s" id="cf"><svg role="img" aria-label="Progression"></svg></div><table class="stack"><thead><tr><th>Date</th><th>Séries</th><th>Ressenti</th></tr></thead><tbody>${h.slice(0, 8).map(x => `<tr><td>${esc(frDate(x.date))}</td><td>${esc(setsTxt(x.sets))}</td><td>${esc(x.feel || '—')}${x.dif ? '<br><span class="small">' + esc(x.dif) + '</span>' : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Pas encore de séance enregistrée pour cet exercice.</p>'}
  </div></div>`;
}
function altModal() {
  const { i, k } = ui.modal, e0 = prog_().days[i].ex[k], f = fiche(e0); if (!f) return '';
  return `<div class="modal" data-act="mclose"><div role="dialog" aria-label="Alternatives"><div class="row"><h2 style="flex:1">À la place de : ${esc(e0.n)}</h2><button class="x" data-act="mclose" aria-label="Fermer">×</button></div>
  <p class="lbl">Même muscle travaillé. « Aujourd’hui » ne change que la séance du jour ; « Remplacer » modifie ton programme.</p>
  ${f.alts.map(a => { const x = EX[a]; return `<div class="ex"><h3><button class="lnk" data-act="fiche" data-x="${a}">${esc(x.n)}</button></h3><div></div>${muscles(x)}<div class="meta"><span>${esc(x.eq)}</span></div><div class="acts"><button class="sm" data-act="subday" data-x="${a}">Aujourd’hui</button><button class="sm" data-act="subprog" data-x="${a}">Remplacer dans le programme</button></div></div>`; }).join('')}</div></div>`;
}

// ---------- Poids ----------
const MEAS = [['bras', 'Bras'], ['poitrine', 'Poitrine'], ['t', 'Taille'], ['cuisses', 'Cuisses'], ['epaules', 'Épaules']];
function pPoids() {
  const st = N.settings(), w = N.weighins(), a = N.analyze(), last = w[w.length - 1], prev = w[w.length - 2], d1 = last && prev ? last.w - prev.w : null, tot = N.current() - st.start, info = N.STATE[a.state];
  const mm = MEAS.map(([k, l]) => { const v = w.filter(x => isFinite(x[k]) && x[k] > 0); return v.length ? { l, first: +v[0][k], last: +v[v.length - 1][k] } : null; }).filter(Boolean);
  return `${syncLine()}<header class="ph"><h1>Poids et mensurations</h1><p class="sub">Pèse-toi le lundi matin, à jeun, après les toilettes. Taille chaque semaine, autres mesures une fois par mois.</p></header>
  <section class="card mb12"><h2>Nouvelle pesée</h2><div class="form"><label>Date<input type="date" id="w-date" value="${N.today()}"></label><label>Poids (kg)<input type="number" inputmode="decimal" step="0.1" id="w-w" placeholder="${esc(fmt(N.current()))}"></label>${MEAS.map(([k, l]) => `<label>${l} (cm)<input type="number" inputmode="decimal" step="0.5" id="w-${k}"></label>`).join('')}</div><div class="row end"><button class="pri" data-act="wsave">Enregistrer</button></div></section>
  <section class="grid k4">${kpi('Dernière pesée', last ? fmt(last.w) + '<small> kg</small>' : '–', last ? esc(frDate(last.date, { day: 'numeric', month: 'long' })) : 'Aucune')}${kpi('Depuis la précédente', d1 == null ? '–' : sgn(d1) + '<small> kg</small>', '', d1 > 0 ? 'up' : d1 < 0 ? 'down' : '')}${kpi('Prise totale', sgn(tot) + '<small> kg</small>', 'depuis ' + fmt(st.start) + ' kg', tot > 0 ? 'up' : '')}${kpi('Rythme', a.slope == null ? '–' : sgn(a.slope, 2) + '<small> kg/sem</small>', esc(info[0]), a.state === 'ok' ? 'up' : a.state === 'wait' ? '' : 'wa')}</section>
  <section class="card mb12"><h2>Courbe de poids</h2><p class="lbl">Zone verte : ${fmt(st.rateMin, 2)} à ${fmt(st.rateMax, 2)} kg par semaine.</p><div class="fig" id="cp"><svg role="img" aria-label="Courbe de poids"></svg></div></section>
  ${mm.length ? `<section class="card mb12"><h2>Mensurations</h2><table><thead><tr><th>Zone</th><th class="n">Première</th><th class="n">Dernière</th><th class="n">Écart</th></tr></thead><tbody>${mm.map(m => `<tr><td>${m.l}</td><td class="n">${fmt(m.first)} cm</td><td class="n">${fmt(m.last)} cm</td><td class="n">${sgn(m.last - m.first)} cm</td></tr>`).join('')}</tbody></table></section>` : ''}
  <section class="card"><h2>Historique</h2>${w.length ? `<table class="stack"><thead><tr><th>Date</th><th class="n">Poids</th><th class="n">Écart</th>${MEAS.map(([, l]) => `<th class="n">${l}</th>`).join('')}<th></th></tr></thead><tbody>${[...w].reverse().map((x, i, arr) => { const p = arr[i + 1], df = p ? x.w - p.w : null; return `<tr><td>${esc(frDate(x.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td class="n">${fmt(x.w)} kg</td><td class="n ${df > 0 ? 'up' : df < 0 ? 'down' : ''}">${df == null ? '–' : sgn(df)}</td>${MEAS.map(([k]) => `<td class="n">${isFinite(x[k]) && x[k] > 0 ? fmt(+x[k]) : ''}</td>`).join('')}<td><button class="x" data-act="wdel" data-k="${esc(x._k)}" aria-label="Supprimer">${ui.confirm === x._k ? '✓' : '×'}</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">Ta première pesée apparaîtra ici.</p>'}</section>`;
}
const after_poids = () => { const st = N.settings(); chart('cp', N.series().map(p => ({ x: p.date, y: p.w })), { corr: [+st.start, +st.rateMin, +st.rateMax], minSpan: 28 }); };

// ---------- Coach & bilan ----------
function weekReport(ws) {
  const st = N.settings(), we = N.addDays(ws, 6), w = N.weighins(), inW = w.filter(x => x.date >= ws && x.date <= we), before = w.filter(x => x.date < ws).pop();
  const start = before ? before.w : (st.startDate <= we ? +st.start : null), end = inW.length ? inW[inW.length - 1].w : null, delta = start != null && end != null ? end - start : null;
  const days = []; for (let i = 0; i < 7; i++) { const d = N.addDays(ws, i); if (S.get('f:' + d)) days.push(N.consumed(d)); }
  const ld = days.filter(x => x.k > 0), avg = ld.length ? ld.reduce((s, x) => s + x.k, 0) / ld.length : null, avgP = ld.length ? ld.reduce((s, x) => s + x.p, 0) / ld.length : null;
  const ss = N.sessions().filter(s => s.date >= ws && s.date <= we);
  const prs = []; ss.forEach(s => s.ex.forEach(e => { const b = N.best(e.sets); if (b <= 0) return; const pb = Math.max(0, ...N.sessions().filter(o => o.date < ws).flatMap(o => o.ex.filter(x => x.n === e.n).map(x => N.best(x.sets)))); if (pb > 0 && b > pb && !prs.includes(e.n)) prs.push(e.n); }));
  const pos = [], neg = [];
  const planned = prog_().days.filter((d, i) => !N.sessSkip(ws, i)).length;
  if (ss.length >= planned && planned) pos.push(`${ss.length} séance${ss.length > 1 ? 's' : ''} sur ${planned} prévues : programme respecté.`); else neg.push(ss.length ? `${ss.length} séance${ss.length > 1 ? 's' : ''} sur ${planned} prévues.` : 'Aucune séance enregistrée.');
  const ton = ss.reduce((a, s) => a + N.vol(s), 0), pss = N.sessions().filter(s => s.date >= N.addDays(ws, -7) && s.date < ws), pton = pss.reduce((a, s) => a + N.vol(s), 0);
  if (ton && pton) (ton >= pton ? pos : neg).push(`Volume soulevé : ${fmt(ton / 1000, 1)} t (${sgn((ton / pton - 1) * 100, 0)} % par rapport à la semaine d’avant).`);
  const rc = N.recups().filter(r => r.date >= ws && r.date <= we), sl = avgOf(rc, 'sleep'), en = avgOf(rc, 'energy');
  if (sl != null) (sl >= 7 ? pos : neg).push(`Sommeil : ${fmt(sl)} h en moyenne${sl < 7 ? ', vise au moins 7 h 30' : ''}.`); else neg.push('Sommeil non noté : le coach ne peut pas juger ta récupération.');
  if (en != null && en <= 2.2) neg.push('Énergie basse cette semaine : soigne le sommeil et les collations.');
  if (prs.length) pos.push('Nouveaux records : ' + prs.join(', ') + '.');
  if (delta != null) { if (delta >= st.rateMin - .1 && delta <= st.rateMax + .15) pos.push(`Prise de ${fmt(delta)} kg : dans le rythme.`); else if (delta < st.rateMin - .1) neg.push(`Évolution de ${sgn(delta)} kg : sous le rythme visé.`); else neg.push(`Prise de ${fmt(delta)} kg : un peu rapide.`); } else neg.push('Pas de pesée cette semaine.');
  if (avg != null) { if (avg >= st.kcal * .95) pos.push(`Calories respectées : ${fmt(avg, 0)} kcal en moyenne.`); else neg.push(`${fmt(avg, 0)} kcal en moyenne, sous ton objectif de ${fmt(st.kcal, 0)}.`); } else neg.push('Repas non notés : calories impossibles à vérifier.');
  return { ws, we, start, end, delta, avg, avgP, fdays: ld.length, ss, prs, pos, neg, planned, ton, sl };
}
function pBilan() {
  const st = N.settings(), a = N.analyze(), info = N.STATE[a.state], p = a.prop, r = weekReport(ui.week), cur = N.monday(N.today()), adj = (S.get('adjust') || { list: [] }).list;
  return `${syncLine()}<header class="ph"><h1>${esc(info[0])}</h1><p class="sub">${esc(info[2])} Le coach regarde la tendance sur six semaines, jamais une seule pesée, et vérifie tes repas avant de proposer un changement.</p></header>
  <section class="grid k4">${kpi('Tendance', a.slope == null ? '–' : sgn(a.slope, 2) + '<small> kg/sem</small>', `${a.n} pesée${a.n > 1 ? 's' : ''} sur ${a.span} jours`, a.state === 'ok' ? 'up' : '')}${kpi('Calories mangées', a.comp.avg == null ? '–' : fmt(a.comp.avg, 0) + '<small> kcal</small>', a.comp.days ? `moyenne sur ${a.comp.days} j` : 'repas non notés', a.comp.ratio && a.comp.ratio < .92 ? 'wa' : '')}${kpi('Protéines', a.comp.prot == null ? '–' : fmt(a.comp.prot, 0) + '<small> g</small>', 'objectif ' + st.p + ' g')}${kpi('Tour de taille', a.waist == null ? '–' : sgn(a.waist) + '<small> cm/mois</small>', a.waist == null ? 'à mesurer' : a.waist > 1 ? 'augmente vite' : 'sous contrôle', a.waist > 1 ? 'wa' : '')}</section>
  ${p ? `<section class="card mb12 state ${p.dk > 0 ? 'wa' : 'bad'}"><h2>Ajustement proposé : ${sgn(p.dk, 0)} kcal par jour</h2><p><b>Pourquoi :</b> ${esc(p.why)}</p><p>Objectif : ${fmt(st.kcal, 0)} → <b>${fmt(st.kcal + p.dk, 0)} kcal</b>, glucides ${fmt(st.c, 0)} → <b>${fmt(st.c + p.dc, 0)} g</b>. Protéines et lipides inchangés. Les féculents principaux de ton planning sont ajustés en conséquence.</p><div class="row end"><button data-act="adjno">Refuser</button><button class="ok" data-act="adjyes">Valider</button></div></section>` : ''}
  <section class="grid k2"><div class="card"><h2>Recommandations</h2><ul class="pts">${a.recs.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Continue comme ça.</li>'}</ul></div>
  <div class="card"><h2>Performances</h2>${a.perf.list.length ? `<p><span class="pill ok">${a.perf.up} en progrès</span> <span class="pill">${a.perf.flat} stables</span> <span class="pill bad">${a.perf.down} en baisse</span></p><table><tbody>${a.perf.list.slice(0, 8).map(x => `<tr><td>${esc(x.n)}</td><td class="n ${x.ch > 1 ? 'up' : x.ch < -2 ? 'down' : ''}">${sgn(x.ch, 1)} %</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Il faut environ trois semaines de séances enregistrées.</p>'}</div></section>
  <header class="ph" style="margin-top:22px"><h2>Bilan de la semaine du ${esc(frDate(r.ws, { day: 'numeric', month: 'long' }))}</h2></header>
  <div class="row start mb12"><button class="sm" data-act="wk" data-n="-7">‹ Précédente</button><button class="sm" data-act="wk" data-n="7"${ui.week >= cur ? ' disabled' : ''}>Suivante ›</button></div>
  <section class="grid k4">${kpi('Poids début → fin', `${r.start == null ? '–' : fmt(r.start)} → ${r.end == null ? '–' : fmt(r.end)}`, 'kg')}${kpi('Évolution', r.delta == null ? '–' : sgn(r.delta) + '<small> kg</small>', 'sur la semaine', r.delta > 0 ? 'up' : '')}${kpi('Moyenne', r.avg == null ? '–' : fmt(r.avg, 0) + '<small> kcal</small>', r.avgP == null ? '' : fmt(r.avgP, 0) + ' g de protéines')}${kpi('Séances', `${r.ss.length}<small> / ${prog_().days.length}</small>`, r.prs.length ? `${r.prs.length} record${r.prs.length > 1 ? 's' : ''}` : 'aucun record', r.ss.length >= 4 ? 'up' : '')}</section>
  <section class="grid k2"><div class="card"><h2 class="up">Points positifs</h2><ul class="pts">${r.pos.map(x => `<li>${esc(x)}</li>`).join('') || '<li>À toi de jouer.</li>'}</ul></div><div class="card"><h2 class="wa">À améliorer</h2><ul class="pts">${r.neg.map(x => `<li>${esc(x)}</li>`).join('') || '<li>Rien à signaler.</li>'}</ul></div></section>
  <section class="card"><h2>Historique des ajustements</h2>${adj.length ? `<table class="stack"><thead><tr><th>Date</th><th>Ajustement</th><th>Raison</th><th>Décision</th></tr></thead><tbody>${adj.map(x => `<tr><td>${esc(frDate(x.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td>${sgn(x.dk, 0)} kcal</td><td>${esc(x.why)}</td><td><span class="pill ${x.status === 'validé' ? 'ok' : ''}">${esc(x.status)}</span></td></tr>`).join('')}</tbody></table>` : '<p class="empty">Aucun ajustement pour l’instant.</p>'}</section>`;
}

// ================= Étape 3 =================
// ---------- Calendrier : repas et séances de la semaine, déplaçables ----------
const progDays = () => prog_().days;
// Séances prévues un jour donné (index de séance du programme)
const sessOn = (ws, date) => progDays().map((d, i) => i).filter(i => N.sessDate(ws, i) === date && !N.sessSkip(ws, i));
function missedSess(ws = N.monday(N.today())) {
  const t = N.today();
  return progDays().map((d, i) => i).filter(i => !N.sessSkip(ws, i) && !N.sessDone(ws, i) && N.sessDate(ws, i) < t);
}
function freeDays(ws, from) { const out = []; for (let k = 0; k < 7; k++) { const d = N.addDays(ws, k); if (d >= from && !sessOn(ws, d).some(i => !N.sessDone(ws, i))) out.push(d); } return out; }
const dayName = d => DAYS[N.dow(d)].toLowerCase();
function missedBlock() {
  const ws = N.monday(N.today()), ms = missedSess(ws); if (!ms.length) return '';
  const t = N.today(), free = freeDays(ws, t);
  return `<section class="card mb12 state wa"><h2>Séance${ms.length > 1 ? 's' : ''} manquée${ms.length > 1 ? 's' : ''}</h2>${ms.map(i => { const d = progDays()[i]; const opts = free.slice(0, 3); return `<div class="miss"><p><b>${esc(d.name)}</b> (prévue ${esc(dayName(N.sessDate(ws, i)))})</p><div class="row start">${opts.map(o => `<button class="sm${o === opts[0] ? ' pri' : ''}" data-act="mvsess" data-i="${i}" data-d="${o}">${o === t ? 'Aujourd’hui' : 'Le ' + esc(dayName(o))}</button>`).join('')}${opts.length ? '' : '<span class="lbl">Plus de jour libre cette semaine.</span>'}<button class="sm" data-act="skipsess" data-i="${i}">La sauter</button></div></div>`; }).join('')}
  <p class="small">${free.length ? 'Je te propose d’abord un jour sans autre séance, pour garder du repos entre deux entraînements.' : 'Si tu la sautes, la semaine reste valable : reprends normalement lundi.'}</p></section>`;
}
function pCalendrier() {
  const ws = ui.cweek, cur = N.monday(N.today()), t = N.today(), plan = N.plan(), mv = ui.mv;
  const days = Array.from({ length: 7 }, (_, k) => N.addDays(ws, k));
  const compat = (s1, s2) => s1 === s2 || (s1 === 2 && s2 === 4) || (s1 === 4 && s2 === 2) || (s1 === 1 && s2 === 3) || (s1 === 3 && s2 === 1);
  const locked = (date, si) => date < t || (N.log(date).meals[si] > 0);
  return `${syncLine()}<header class="ph"><h1>Calendrier</h1><p class="sub">Déplace un repas ou une séance pour cette semaine seulement. Ton planning type ne change pas.</p></header>
  ${ws === cur ? missedBlock() : ''}
  <div class="row start mb12"><button class="sm" data-act="cwk" data-n="-7">‹ Semaine précédente</button><b style="padding:0 6px">${esc(frDate(ws, { day: 'numeric', month: 'short' }))} – ${esc(frDate(N.addDays(ws, 6), { day: 'numeric', month: 'short' }))}</b><button class="sm" data-act="cwk" data-n="7">Suivante ›</button>${mv ? '<button class="sm pri" data-act="mvcancel">Annuler le déplacement</button>' : ''}</div>
  ${mv ? `<div class="note wa mb12">${mv.t === 'meal' ? `Choisis où mettre « ${esc(RECIPES[N.dayPlan(N.addDays(ws, mv.d))[mv.s].r]?.name || '')} » : touche « Échanger ici ».` : `Choisis le jour de la séance « ${esc(progDays()[mv.i].name)} ».`}</div>` : ''}
  <div class="calg">${days.map(date => { const d = N.dow(date), dp = N.dayPlan(date), ss = sessOn(ws, date), past = date < t;
    const sessHtml = ss.map(i => { const done = N.sessDone(ws, i), miss = !done && date < t; return `<div class="cs ${done ? 'ok' : miss ? 'bad' : ''}"><span>${ico('seances')}${esc(progDays()[i].name)}</span><span class="pill ${done ? 'ok' : miss ? 'bad' : ''}">${done ? 'Faite' : miss ? 'Manquée' : 'Prévue'}</span>${!done && !mv ? `<button class="sm" data-act="mvsel" data-t="sess" data-i="${i}">Déplacer</button>` : ''}</div>`; }).join('') || `<div class="cs rest"><span>Repos</span></div>`;
    const target = mv && mv.t === 'sess' && N.sessDate(ws, mv.i) !== date && date >= t ? `<button class="sm pri" data-act="mvsess" data-i="${mv.i}" data-d="${date}">Mettre ici</button>` : '';
    return `<section class="card cday${date === t ? ' today' : ''}"><div class="row"><h3>${esc(DAYS[d])} <span class="lbl">${esc(frDate(date, { day: 'numeric', month: 'short' }))}</span></h3>${target}</div>${sessHtml}
    ${!N.planStarted(date) ? `<ul class="cm">${dp.map((s, si) => `<li><span class="slot">${SLOTS[si]}</span><span class="nm">${esc(s.items.map(x => x[0]).slice(0, 3).join(', '))} <span class="pill">menu actuel</span>${N.log(date).meals[si] > 0 ? ' <span class="pill ok">mangé</span>' : ''}</span><span></span></li>`).join('')}</ul>` : ''}<ul class="cm">${(N.planStarted(date) ? dp : []).map((s, si) => { const moved = N.mealSrc(ws, d, si).join('-') !== d + '-' + si, lk = locked(date, si), sel = mv && mv.t === 'meal' && mv.d === d && mv.s === si;
      const canT = mv && mv.t === 'meal' && !sel && !lk && compat(mv.s, si);
      return `<li class="${sel ? 'sel' : ''}"><span class="slot">${SLOTS[si]}</span><span class="nm">${esc(RECIPES[s.r]?.name || '—')}${moved ? ' <span class="pill wa">déplacé</span>' : ''}${N.log(date).meals[si] > 0 ? ' <span class="pill ok">mangé</span>' : ''}</span>${canT ? `<button class="sm pri" data-act="mvmeal" data-d="${d}" data-s="${si}">Échanger ici</button>` : !mv && !lk ? `<button class="sm" data-act="mvsel" data-t="meal" data-d="${d}" data-s="${si}">Déplacer</button>` : ''}</li>`; }).join('')}</ul></section>`; }).join('')}</div>
  ${(N.cal(ws).meals && Object.keys(N.cal(ws).meals).length) || (N.cal(ws).sess && Object.keys(N.cal(ws).sess).length) ? `<div class="row end"><button class="sm" data-act="calreset">Remettre la semaine comme prévu</button></div>` : ''}
  <p class="small">Les repas déjà notés comme mangés et les jours passés ne se déplacent pas, pour garder ton historique juste. Un déjeuner peut s’échanger avec un dîner, une collation avec un goûter.</p>`;
}

// ---------- Sommeil et récupération ----------
const SCALE = { q: ['Très mauvaise', 'Mauvaise', 'Moyenne', 'Bonne', 'Excellente'], energy: ['Très basse', 'Basse', 'Normale', 'Bonne', 'Au top'], sore: ['Aucune', 'Légères', 'Moyennes', 'Fortes', 'Très fortes'], stress: ['Aucun', 'Faible', 'Moyen', 'Élevé', 'Très élevé'] };
const avgOf = (a, k) => { const v = a.map(x => +x[k]).filter(x => isFinite(x) && x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
function recupAdvice() {
  const t = N.today(), last7 = N.recups().filter(r => N.diffDays(r.date, t) >= 0 && N.diffDays(r.date, t) < 7), out = [];
  const sl = avgOf(last7, 'sleep'), en = avgOf(last7, 'energy'), so = avgOf(last7, 'sore');
  if (!last7.length) return { sl, en, so, n: 0, out: ['Note ton sommeil chaque matin : ça prend 10 secondes et le coach pourra adapter tes séances.'] };
  if (sl != null && sl < 7) out.push(`Tu dors ${fmt(sl)} h en moyenne. Pour prendre du muscle, vise 7 h 30 à 9 h : couche-toi 30 min plus tôt et coupe les écrans avant.`);
  else if (sl != null) out.push(`Sommeil correct (${fmt(sl)} h en moyenne). Garde des horaires réguliers, même le week-end.`);
  if (so != null && so >= 3.5) out.push('Courbatures fortes plusieurs jours : garde les charges, ne monte pas cette semaine, et marche un peu les jours de repos.');
  if (en != null && en <= 2.2) out.push('Énergie basse : vérifie que tu manges bien tes collations et ton repas d’après séance. Si ça dure 2 semaines, une semaine plus légère (−1 série par exercice) aide à récupérer.');
  if (!out.length) out.push('Récupération bonne : tu peux progresser normalement.');
  return { sl, en, so, n: last7.length, out };
}
function pRecup() {
  const d = ui.rdate, r = N.recup(d) || {}, adv = recupAdvice(), rd = N.readiness(N.today());
  const sel = (k, l) => `<label>${l}<select id="rc-${k}"><option value="">—</option>${SCALE[k].map((t, i) => `<option value="${i + 1}"${+r[k] === i + 1 ? ' selected' : ''}>${i + 1} · ${t}</option>`).join('')}</select></label>`;
  const hist = N.recups().slice(-14).reverse();
  return `${syncLine()}<header class="ph"><h1>Sommeil et récupération</h1><p class="sub">À remplir le matin. Le coach s’en sert pour adapter tes séances et ton bilan.</p></header>
  ${rd ? `<div class="note ${rd.low ? 'wa' : ''} mb12">${rd.low ? `<b>Forme basse aujourd’hui</b> (${esc(rd.bad.join(', '))}) : fais ta séance mais garde les charges de la dernière fois, sans chercher de record.` : rd.bad.length ? `À surveiller : ${esc(rd.bad.join(', '))}.` : 'Bonne forme aujourd’hui : tu peux pousser normalement.'}</div>` : ''}
  <section class="card mb12"><h2>Ma nuit et ma forme</h2><div class="form"><label>Date<input type="date" id="rc-date" data-ch="rdate" value="${d}"></label><label>Heures de sommeil<input type="number" inputmode="decimal" step="0.25" min="0" max="16" id="rc-sleep" value="${esc(r.sleep ?? '')}" placeholder="ex. 7.5"></label>${sel('q', 'Qualité du sommeil')}${sel('energy', 'Énergie')}${sel('sore', 'Courbatures')}${sel('stress', 'Stress')}</div><label>Remarque<input id="rc-note" value="${esc(r.note || '')}" placeholder="Réveils, douleur, journée chargée…"></label><div class="row end" style="margin-top:10px">${N.recup(d) ? '<button data-act="rcdel">Supprimer</button>' : ''}<button class="pri" data-act="rcsave">Enregistrer</button></div></section>
  <section class="grid k4">${kpi('Sommeil moyen', adv.sl == null ? '–' : fmt(adv.sl) + '<small> h</small>', '7 derniers jours', adv.sl != null && adv.sl >= 7 ? 'up' : adv.sl != null ? 'wa' : '')}${kpi('Énergie', adv.en == null ? '–' : fmt(adv.en) + '<small> /5</small>', 'moyenne')}${kpi('Courbatures', adv.so == null ? '–' : fmt(adv.so) + '<small> /5</small>', 'moyenne')}${kpi('Jours notés', adv.n + '<small> /7</small>', 'cette semaine')}</section>
  <section class="grid k2"><div class="card"><h2>Sommeil</h2><div class="fig s" id="csl"><svg role="img" aria-label="Heures de sommeil"></svg></div></div><div class="card"><h2>Conseils</h2><ul class="pts">${adv.out.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></section>
  ${hist.length ? `<section class="card" style="margin-top:12px"><h2>Derniers jours</h2><table class="stack"><thead><tr><th>Date</th><th class="n">Sommeil</th><th>Énergie</th><th>Courbatures</th><th>Remarque</th></tr></thead><tbody>${hist.map(x => `<tr><td><button class="lnk" data-act="rcopen" data-d="${x.date}">${esc(frDate(x.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</button></td><td class="n">${x.sleep != null ? fmt(x.sleep) + ' h' : '–'}</td><td>${x.energy ? SCALE.energy[x.energy - 1] : '–'}</td><td>${x.sore ? SCALE.sore[x.sore - 1] : '–'}</td><td>${esc(x.note || '')}</td></tr>`).join('')}</tbody></table></section>` : ''}`;
}
function after_recup() { chart('csl', N.recups().filter(r => isFinite(r.sleep) && r.sleep > 0).slice(-30).map(r => ({ x: r.date, y: +r.sleep })), { col: '#8b7bff', minPad: 1, empty: 'Note ton sommeil pour voir la courbe' }); }

// ---------- Photos de progression ----------
const POSES = [['face', 'Face'], ['profil', 'Profil'], ['dos', 'Dos']];
const photos = () => S.list('ph:').filter(p => p.date).sort((a, b) => a.date < b.date ? 1 : -1);
function pPhotos() {
  const ps = photos(), dates = [...new Set(ps.map(p => p.date))];
  if (!dates.includes(ui.cmpA)) ui.cmpA = dates[dates.length - 1] || ''; if (!dates.includes(ui.cmpB)) ui.cmpB = dates[0] || '';
  const pick = (date, pose) => ps.find(p => p.date === date && p.pose === pose);
  const opt = v => dates.map(d => `<option value="${d}"${d === v ? ' selected' : ''}>${esc(frDate(d, { day: 'numeric', month: 'long', year: 'numeric' }))}</option>`).join('');
  const A = pick(ui.cmpA, ui.cmpPose), B = pick(ui.cmpB, ui.cmpPose);
  const wOf = d => { const w = N.weighins().filter(x => x.date <= d).pop(); return w ? fmt(w.w) + ' kg' : ''; };
  return `${syncLine()}<header class="ph"><h1>Photos de progression</h1><p class="sub">Une série toutes les 2 à 4 semaines, même endroit, même lumière, le matin. Les photos sont privées : protégées par ta clé secrète, comme le reste.</p></header>
  <section class="card mb12"><h2>Ajouter des photos</h2><div class="form"><label>Date<input type="date" id="ph-date" value="${N.today()}"></label><label>Pose<select id="ph-pose">${POSES.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label><label>Photo<input type="file" id="ph-file" accept="image/*"></label></div><div class="row end"><button class="pri" data-act="phadd">Ajouter</button></div><p class="small">La photo est réduite (environ 100 Ko) avant d’être enregistrée. Elle n’est pas incluse dans le fichier de sauvegarde JSON, mais elle est synchronisée dans ta base.</p></section>
  ${dates.length >= 1 ? `<section class="card mb12"><h2>Comparer</h2><div class="form"><label>Avant<select data-ch="cmpA">${opt(ui.cmpA)}</select></label><label>Après<select data-ch="cmpB">${opt(ui.cmpB)}</select></label><label>Pose<select data-ch="cmpPose">${POSES.map(([k, l]) => `<option value="${k}"${k === ui.cmpPose ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
  <div class="cmp">${[[A, ui.cmpA], [B, ui.cmpB]].map(([p, d]) => `<figure>${p ? `<img data-ph="${esc(p._k)}" alt="Photo du ${esc(d)}">` : '<div class="empty">Pas de photo pour cette pose</div>'}<figcaption>${esc(d ? frDate(d, { day: 'numeric', month: 'short', year: 'numeric' }) : '')} ${esc(wOf(d))}</figcaption></figure>`).join('')}</div></section>` : ''}
  <section class="card"><h2>Toutes les photos</h2>${dates.length ? dates.map(d => `<h3>${esc(frDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))} <span class="lbl">${esc(wOf(d))}</span></h3><div class="phg">${ps.filter(p => p.date === d).map(p => `<figure><img data-ph="${esc(p._k)}" alt="${esc(p.pose)}"><figcaption>${esc((POSES.find(x => x[0] === p.pose) || [, p.pose])[1])} <button class="x" data-act="phdel" data-k="${esc(p._k)}" aria-label="Supprimer">${ui.confirm === p._k ? '✓' : '×'}</button></figcaption></figure>`).join('')}</div>`).join('') : '<p class="empty">Aucune photo pour le moment.</p>'}</section>`;
}
function after_photos() { document.querySelectorAll('img[data-ph]').forEach(async im => { const u = await S.getPhoto(im.dataset.ph); if (u) im.src = u; else im.replaceWith(Object.assign(document.createElement('div'), { className: 'empty', textContent: 'Photo en cours de synchronisation' })); }); }
async function shrink(file, max = 900) {
  const bmp = await createImageBitmap(file); const sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.72);
}

// ---------- Progression ----------
function weeklyTonnage(n = 10) { const cur = N.monday(N.today()); return Array.from({ length: n }, (_, k) => { const ws = N.addDays(cur, -7 * (n - 1 - k)), we = N.addDays(ws, 6); const ss = N.sessions().filter(s => s.date >= ws && s.date <= we); return { ws, t: ss.reduce((a, s) => a + N.vol(s), 0), n: ss.length }; }); }
function records() {
  const by = {}; [...N.sessions()].reverse().forEach(s => s.ex.forEach(e => { const k = keyOf(e), b = N.best(e.sets); if (b <= 0) return; const r = by[k] = by[k] || { k, first: b, firstD: s.date, best: 0 }; if (b > r.best) { r.best = b; r.date = s.date; r.set = e.sets.reduce((x, y) => N.best([y]) > N.best([x]) ? y : x); } }));
  return Object.values(by).sort((a, b) => (b.best / b.first) - (a.best / a.first));
}
function pProgres() {
  const rs = records(), wt = weeklyTonnage(), a = N.analyze(), st = N.settings(), w = N.weighins();
  const mm = MEAS.map(([k, l]) => { const v = w.filter(x => isFinite(x[k]) && x[k] > 0); return v.length ? { l, first: +v[0][k], last: +v[v.length - 1][k] } : null; }).filter(Boolean);
  const done = wt.slice(-4).reduce((s, x) => s + x.n, 0);
  return `${syncLine()}<header class="ph"><h1>Ma progression</h1><p class="sub">Force, volume d’entraînement, mensurations et poids au même endroit.</p></header>
  <section class="grid k4">${kpi('Poids', fmt(N.current()) + '<small> kg</small>', sgn(N.current() - st.start) + ' kg depuis le départ', N.current() > st.start ? 'up' : '')}${kpi('Séances', done + '<small> / 4 sem.</small>', 'objectif 20')}${kpi('Records', rs.filter(r => r.best > r.first).length, 'exercices en progrès')}${kpi('Tendance', a.slope == null ? '–' : sgn(a.slope, 2) + '<small> kg/sem</small>', esc(N.STATE[a.state][0]))}</section>
  <section class="grid k2"><div class="card"><h2>Volume par semaine</h2><p class="lbl">Total soulevé (charge × répétitions), 10 dernières semaines</p><div class="fig s" id="cton"><svg role="img" aria-label="Volume par semaine"></svg></div></div>
  <div class="card"><h2>Mensurations</h2>${mm.length ? `<table><thead><tr><th>Zone</th><th class="n">Début</th><th class="n">Dernière</th><th class="n">Écart</th></tr></thead><tbody>${mm.map(m => `<tr><td>${m.l}</td><td class="n">${fmt(m.first)}</td><td class="n">${fmt(m.last)}</td><td class="n ${m.last > m.first ? 'up' : ''}">${sgn(m.last - m.first)} cm</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Ajoute tes mensurations dans Poids.</p>'}<div class="row end"><a class="btn sm" href="#photos">Photos avant / après</a></div></div></section>
  <section class="card" style="margin-top:12px"><h2>Records par exercice</h2>${rs.length ? `<table class="stack"><thead><tr><th>Exercice</th><th>Meilleure série</th><th class="n">Progrès</th><th>Date</th></tr></thead><tbody>${rs.map(r => `<tr><td>${EX[r.k] ? `<button class="lnk" data-act="fiche" data-x="${r.k}">${esc(nameOfKey(r.k))}</button>` : esc(nameOfKey(r.k))}</td><td>${r.set ? esc(setsTxt([r.set])) : ''}</td><td class="n ${r.best > r.first ? 'up' : ''}">${sgn((r.best / r.first - 1) * 100, 0)} %</td><td>${esc(frDate(r.date))}</td></tr>`).join('')}</tbody></table><p class="small">Progrès = force estimée de ta meilleure série par rapport à ta première séance sur cet exercice.</p>` : '<p class="empty">Enregistre des séances pour voir tes records.</p>'}</section>`;
}
function after_progres() { chart('cton', weeklyTonnage().filter(x => x.t > 0).map(x => ({ x: x.ws, y: Math.round(x.t) })), { col: '#35d07f', dec: 0, minPad: 100, empty: 'Pas encore de séance' }); }

// ---------- Réglages ----------
function pReglages() {
  const st = N.settings(), f = (k, l, step = '0.1', type = 'number') => `<label>${l}<input type="${type}" ${type === 'number' ? `inputmode="decimal" step="${step}"` : ''} id="s-${k}" data-ch="set" data-k="${k}" value="${esc(st[k])}"></label>`;
  const pr = N.prices();
  return `${syncLine()}<header class="ph"><h1>Objectifs et données</h1><p class="sub">Appli personnelle, sans compte : tes données sont sur ton téléphone et dans ta base Supabase, protégées par ta clé secrète.</p></header>
  <section class="card mb12"><h2>Mes objectifs</h2><div class="form">${f('start', 'Poids de départ (kg)')}${f('startDate', 'Date de départ', '', 'date')}${f('planStart', 'Début des nouveaux menus', '', 'date')}${f('goal', 'Objectif (kg)')}${f('kcal', 'Calories / jour', '10')}${f('p', 'Protéines (g)', '5')}${f('c', 'Glucides (g)', '5')}${f('f', 'Lipides (g)', '5')}${f('rateMin', 'Rythme mini (kg/sem)', '0.05')}${f('rateMax', 'Rythme maxi (kg/sem)', '0.05')}${f('budgetMin', 'Budget mini (€)', '5')}${f('budgetMax', 'Budget maxi (€)', '5')}<label>Jour des courses<select id="s-shopDay" data-ch="set" data-k="shopDay">${DAYS.map((d, i) => `<option value="${i}"${i === +st.shopDay ? ' selected' : ''}>${d}</option>`).join('')}</select></label></div></section>
  <section class="card mb12"><h2>Synchronisation</h2><p><span class="pill ${S.sync.state === 'ok' ? 'ok' : S.sync.state === 'error' ? 'bad' : 'wa'}">${esc(S.sync.msg)}</span></p>
  <p class="lbl">Pour ouvrir ton carnet sur un autre appareil, copie ton lien secret et ouvre-le une fois sur cet appareil. Ne le partage avec personne : il donne accès à toutes tes données.</p><div class="row start"><button data-act="copylink">Copier mon lien secret</button><button class="sm" data-act="syncnow">Synchroniser maintenant</button></div>${S.sync.unlinked ? '' : `<details style="margin-top:10px"><summary class="lbl">Relier cet appareil avec un lien secret</summary><label>Lien secret<input id="lk-in" autocomplete="off" placeholder="Colle ton lien ici"></label><div class="row start" style="margin-top:8px"><button data-act="lkpaste">Coller</button><button class="pri" data-act="lkgo">Relier</button></div></details>`}</section>
  <section class="grid k2"><div class="card"><h2>Sauvegarde</h2><p class="lbl">Une copie complète de toutes tes données (fichier JSON).</p><div class="row start"><button class="pri" data-act="export">Télécharger</button><button data-act="copy">Copier</button></div></div>
  <div class="card"><h2>Importer</h2><p class="lbl">Une sauvegarde de cette appli ou de ton ancien carnet Claude. Rien n’est effacé : les données importées s’ajoutent ou remplacent celles du même jour.</p><input type="file" id="imp" accept="application/json,.json" aria-label="Fichier"><div class="row end" style="margin-top:10px"><button data-act="import">Importer</button></div></div></section>
  <section class="card" style="margin-top:12px"><h2>Prix des aliments</h2><p class="lbl">Estimations en € par kg (ou par litre). Mets tes vrais prix pour un budget juste.</p><div class="form">${Object.entries(FOODS).sort((a, b) => a[1].n.localeCompare(b[1].n, 'fr')).map(([k, v]) => `<label>${esc(v.n)}<input type="number" inputmode="decimal" step="0.1" id="pr-${k}" data-ch="price" data-f="${k}" value="${esc(pr[k] ?? v.eur)}"></label>`).join('')}</div></section>`;
}

// ---------- Export / import ----------
const dump = () => ({ app: 'carnet-de-masse', version: 1, exported: new Date().toISOString(), docs: S.allDocs() });
function exportData() {
  const blob = new Blob([JSON.stringify(dump(), null, 1)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'carnet-de-masse-' + N.today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  toast('Sauvegarde téléchargée.');
}
async function importData() {
  const f = $('#imp').files[0]; if (!f) { toast('Choisis un fichier.'); return; }
  let d; try { d = JSON.parse(await f.text()); } catch (e) { toast('Fichier illisible.'); return; }
  const docs = {};
  if (d.app === 'carnet-de-masse' && d.docs) Object.assign(docs, d.docs);
  else if (d.app === 'carnet-prise-de-masse') { // ancien carnet Claude
    if (d.settings) { const s = d.settings; docs.settings = { ...N.settings(), start: s.start, startDate: s.startDate, goal: s.goal, rateMin: s.rateMin, rateMax: s.rateMax, height: s.height || 185 }; }
    (d.weighins || []).forEach(w => { if (w.date && isFinite(w.w)) docs['w:' + w.date] = { date: w.date, w: +w.w, ...Object.fromEntries(MEAS.map(([k]) => [k, w[k]]).filter(([, v]) => isFinite(v))) }; });
    (d.sessions || []).forEach(s => { if (s.date && Array.isArray(s.ex)) docs['s:' + (s.id || uid())] = { date: s.date, ts: s.ts || 0, day: s.day, name: s.name, ex: s.ex }; });
    (d.food || []).forEach(l => { if (l.date && l.tot) docs['f:' + l.date] = { date: l.date, meals: {}, extra: { k: Math.round(l.tot.k), p: Math.round(l.tot.p), c: Math.round(l.tot.c), f: Math.round(l.tot.f) }, imported: true }; });
    if (d.program && Array.isArray(d.program.days)) docs.program = d.program;
    if (Array.isArray(d.adjust) && d.adjust.length) docs.adjust = { list: d.adjust };
  } else { toast('Ce fichier n’est pas une sauvegarde reconnue.'); return; }
  S.importDocs(docs);
  toast(`Import terminé : ${Object.keys(docs).length} éléments.`); render();
}

// ================= Rendu & événements =================
const PAGES = { accueil: [pAccueil, after_accueil], repas: [pRepas], planning: [pPlanning], recettes: [pRecettes], courses: [pCourses], seances: [pSeances, after_seances], calendrier: [pCalendrier], recup: [pRecup, after_recup], progres: [pProgres, after_progres], photos: [pPhotos, after_photos], poids: [pPoids, after_poids], bilan: [pBilan], reglages: [pReglages] };
const route = () => { const h = location.hash.slice(1); return PAGES[h] ? h : 'accueil'; };
let pend = false;
const editing = () => { const a = document.activeElement; return a && main.contains(a) && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.type !== 'checkbox'; };
function schedule() { if (editing() || ui.modal) { pend = true; renderModal(); return; } render(); }
function renderModal() { $('#modal').innerHTML = !ui.modal ? '' : ui.modal.kind === 'change' ? changeModal() : ui.modal.kind === 'fiche' ? ficheModal() : ui.modal.kind === 'alts' ? altModal() : recipeModal(); if (ui.modal && ui.modal.kind === 'fiche') { const p = bestPts(ui.modal.x); if (p.length) chart('cf', p, { col: '#5b9bff', dec: 0, minPad: 2 }); } document.body.style.overflow = ui.modal ? 'hidden' : ''; }
function render() {
  pend = false; const r = route(), fid = document.activeElement && document.activeElement.id, y = scrollY;
  ros.splice(0).forEach(o => o.disconnect()); nav(r);
  try { main.innerHTML = PAGES[r][0](); if (PAGES[r][1]) PAGES[r][1](); } catch (e) { console.error(e); main.innerHTML = '<p class="empty">Un problème d’affichage est survenu. Recharge la page.</p>'; }
  renderModal();
  if (fid) { const e = document.getElementById(fid); if (e && main.contains(e)) e.focus({ preventScroll: true }); }
  scrollTo(0, y);
}
document.addEventListener('focusout', () => setTimeout(() => { if (pend && !editing() && !ui.modal) render(); }, 60));
addEventListener('hashchange', () => { if (/^#cle=/.test(location.hash)) return; ui.log = null; ui.confirm = null; ui.modal = null; $('#sheet').classList.remove('on'); render(); scrollTo(0, 0); });

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act]'); if (!b) { if (ev.target.id === 'sheet') $('#sheet').classList.remove('on'); return; }
  const A = b.dataset.act, ds = b.dataset;
  if (A === 'sheet') { ev.preventDefault(); $('#sheet').classList.toggle('on'); return; }
  if (A === 'mclose') { if (ev.target !== b && b.classList.contains('modal')) return; ui.modal = null; render(); return; }
  if (!['sesdel', 'wdel', 'resetplan', 'restore', 'calreset', 'rcdel', 'phdel'].includes(A)) ui.confirm = null;
  const st = N.settings();
  switch (A) {
    case 'dnav': ui.date = N.addDays(ui.date, +ds.n); break;
    case 'dtoday': ui.date = N.today(); break;
    case 'eat': setEat(ui.date, +ds.s, +ds.v); break;
    case 'recipe': openRecipe(ds.r, ds.d, ds.s); renderModal(); return;
    case 'por': ui.modal.por = Math.max(1, Math.min(8, ui.modal.por + +ds.n)); renderModal(); return;
    case 'swapslot': { const days = N.plan(); days[ui.modal.di][ui.modal.si].ing = ui.modal.ing.map(x => [...x]); N.savePlan(days); ui.modal = null; toast('Repas du planning mis à jour.'); break; }
    case 'swapall': { const m = ui.modal, days = N.plan(); m.orig.forEach(([f], i) => { const nf = m.ing[i][0]; if (nf !== f) days.forEach(d => d.forEach(s => { if (s.r === m.r) s.ing.forEach(it => { if (it[0] === f) { it[1] = N.swapGrams(f, nf, +it[1]); it[0] = nf; } }); })); }); N.savePlan(days); ui.modal = null; toast('Remplacement appliqué à tout le planning.'); break; }
    case 'rcat': ui.rcat = ds.k; break;
    case 'pday': ui.pday = +ds.i; break;
    case 'g': { const days = N.plan(), it = days[ui.pday][+ds.s].ing[+ds.i]; it[1] = stepG(it[0], it[1], +ds.n); N.savePlan(days); break; }
    case 'rebal': { const days = N.plan(); days[ui.pday] = N.rebalanceDay(days[ui.pday], st); N.savePlan(days); toast('Journée rééquilibrée.'); break; }
    case 'change': ui.modal = { kind: 'change', si: +ds.s }; renderModal(); return;
    case 'pick': { const days = N.plan(), si = ui.modal.si, old = N.slotMac(days[ui.pday][si]), r = RECIPES[ds.r]; let ing = r.ing.map(([f, g]) => [f, g]); const nk = N.ingMac(ing).k; if (nk > 0 && old.k > 0) { const sc = old.k / nk; ing = ing.map(([f, g, ]) => { const fx = r.ing.find(x => x[0] === f)[2]; return [f, fx ? g : Math.max(5, Math.round(g * sc / 5) * 5)]; }); } days[ui.pday][si] = { r: r.id, ing }; N.savePlan(days); ui.modal = null; toast('Recette changée. Vérifie l’équilibre de la journée.'); break; }
    case 'resetplan': if (ui.confirm !== 'plan') { ui.confirm = 'plan'; break; } S.del('plan'); ui.confirm = null; toast('Planning de départ restauré.'); break;
    case 'showswaps': ui.showSwaps = true; break;
    case 'cheap': N.applySwapToPlan(ds.a, ds.b); toast(`${N.food(ds.a).n} remplacé par ${N.food(ds.b).n} dans le planning.`); break;
    case 'bought': { const sh = N.shoppingList(), chk = (S.get('shop') || {}).week === sh.start ? (S.get('shop').checked || {}) : {}; const lines = sh.lines.filter(l => l.packs && (chk[l.f] || !Object.keys(chk).length)); lines.forEach(l => N.stockAdd(l.f, l.bought)); S.put('shop', { week: sh.start, checked: {}, done: N.today() }); toast(`${lines.length} articles ajoutés à ton stock.`); break; }
    case 'have': { const l = N.shoppingList().lines.find(x => x.f === ds.f); if (l) N.stockAdd(ds.f, Math.max(l.need - l.have, 1)); toast(`${N.food(ds.f).n} : ajouté à ton stock.`); break; }
    case 'stadd': { const f = $('#st-f').value, g = num($('#st-g').value), e = $('#st-e').value; if (!g) { toast('Indique une quantité.'); return; } N.stockAdd(f, g, e || null); toast('Ajouté au stock.'); break; }
    case 'sdel2': { const s = N.stock(); s.items = s.items.filter(x => x.id !== ds.id); S.put('stock', s); break; }
    case 'sday': ui.sday = +ds.i; ui.edit = false; break;
    case 'mqper': ui.mq = ds.k; break;
    case 'mqhave': N.stockAdd(ds.f, +ds.g); toast(`${N.food(ds.f).n} ajouté à ton stock.`); break;
    case 'mqshare': case 'mqcopy': { const nd = N.missingDays(ui.mq), txt = 'Il me manque :\n' + N.missing(nd).map(m => `- ${N.food(m.f).n} : ${N.portion(m.f, m.miss)}`).join('\n'); if (A === 'mqshare' && navigator.share) navigator.share({ text: txt }).catch(() => {}); else navigator.clipboard.writeText(txt).then(() => toast('Liste copiée.'), () => toast('Copie refusée.')); return; }
    case 'lkpaste': (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject()).then(t => { if (S.linkWith(t)) toast('Appareil relié : synchronisation…'); else { $('#lk-in').value = t || ''; toast('Ce n’est pas un lien secret valide.'); } }, () => { toast('Colle le lien dans le champ (appui long → Coller), puis Valider.'); $('#lk-in').focus(); }); return;
    case 'lkgo': if (S.linkWith($('#lk-in').value)) toast('Appareil relié : synchronisation…'); else toast('Ce n’est pas un lien secret valide.'); return;
    case 'cwk': ui.cweek = N.addDays(ui.cweek, +ds.n); ui.mv = null; break;
    case 'mvsel': ui.mv = ds.t === 'sess' ? { t: 'sess', i: +ds.i } : { t: 'meal', d: +ds.d, s: +ds.s }; break;
    case 'mvcancel': ui.mv = null; break;
    case 'mvmeal': { const m = ui.mv; if (!m) break; N.swapMeals(ui.cweek, [m.d, m.s], [+ds.d, +ds.s]); ui.mv = null; toast('Repas échangés pour cette semaine.'); break; }
    case 'mvsess': { const ws = N.monday(ds.d); N.moveSess(ws, +ds.i, ds.d); ui.mv = null; if (ds.d === N.today()) ui.sday = +ds.i; toast(`Séance placée ${ds.d === N.today() ? 'aujourd’hui' : 'le ' + DAYS[N.dow(ds.d)].toLowerCase()}.`); break; }
    case 'skipsess': { N.skipSess(N.monday(N.today()), +ds.i); toast('Séance sautée pour cette semaine.'); break; }
    case 'calreset': { if (ui.confirm !== 'calreset') { ui.confirm = 'calreset'; toast('Touche encore pour confirmer.'); return; } S.del('cal:' + ui.cweek); ui.confirm = null; ui.mv = null; toast('Semaine remise comme prévu.'); break; }
    case 'rcopen': ui.rdate = ds.d; scrollTo(0, 0); break;
    case 'rcsave': { const d = $('#rc-date').value || N.today(), o = { date: d }; const sl = num($('#rc-sleep').value); if (sl != null) { if (sl < 0 || sl > 16) { toast('Heures de sommeil entre 0 et 16.'); return; } o.sleep = sl; } ['q', 'energy', 'sore', 'stress'].forEach(k => { const v = +$('#rc-' + k).value; if (v) o[k] = v; }); const nt = $('#rc-note').value.trim(); if (nt) o.note = nt; if (Object.keys(o).length < 2) { toast('Remplis au moins un champ.'); return; } S.put('r:' + d, o); ui.rdate = d; toast('Récupération enregistrée.'); break; }
    case 'rcdel': if (ui.confirm !== 'rcdel') { ui.confirm = 'rcdel'; toast('Touche encore pour supprimer.'); return; } S.del('r:' + ui.rdate); ui.confirm = null; break;
    case 'phadd': { const f = $('#ph-file').files[0]; if (!f) { toast('Choisis une photo.'); return; } const date = $('#ph-date').value || N.today(), pose = $('#ph-pose').value; toast('Préparation de la photo…'); shrink(f).then(u => S.putPhoto('ph:' + uid(), { date, pose }, u)).then(() => { toast('Photo ajoutée.'); render(); }, e => { console.error(e); toast('Impossible de lire cette photo.'); }); return; }
    case 'phdel': if (ui.confirm !== ds.k) { ui.confirm = ds.k; break; } S.removePhoto(ds.k).then(render); ui.confirm = null; return;
    case 'preview': ui.preview = true; ui.edit = false; break;
    case 'pvclose': ui.preview = false; break;
    case 'adopt': { const cur = S.get('program'); S.put('program_prev', { date: N.today(), prog: cur && Array.isArray(cur.days) ? cur : DEF_PROG }); S.put('program', JSON.parse(JSON.stringify(BF_PROG))); ui.preview = false; ui.sub = {}; toast('Programme Basic-Fit adopté. L’ancien est gardé de côté.'); scrollTo(0, 0); break; }
    case 'restore': { const pv = S.get('program_prev'); if (!pv || !pv.prog) break; if (ui.confirm !== 'restore') { ui.confirm = 'restore'; toast('Touche encore pour confirmer le retour à l’ancien programme.'); return; } const cur = prog_(); S.put('program', pv.prog); S.put('program_prev', { date: N.today(), prog: cur }); ui.confirm = null; ui.edit = false; ui.sub = {}; toast('Programme précédent restauré.'); break; }
    case 'fiche': { const e = prog_().days[ui.sday] && prog_().days[ui.sday].ex.find(x => exId(x) === ds.x); ui.modal = { kind: 'fiche', x: ds.x, ctx: e ? { s: e.s, r: e.r, rest: e.rest } : null }; renderModal(); return; }
    case 'alts': ui.modal = { kind: 'alts', i: ui.sday, k: +ds.k }; renderModal(); return;
    case 'subday': { const { i, k } = ui.modal; ui.sub[i] = { ...(ui.sub[i] || {}), [k]: ds.x }; ui.modal = null; toast(EX[ds.x].n + ' pour aujourd’hui.'); break; }
    case 'subprog': { const { i, k } = ui.modal, p = JSON.parse(JSON.stringify(prog_())), e = p.days[i].ex[k]; e.x = ds.x; e.n = EX[ds.x].n; e.load = ''; e.tip = ''; S.put('program', p); if (ui.sub[i]) delete ui.sub[i][k]; ui.modal = null; toast('Programme modifié.'); break; }
    case 'unsub': if (ui.sub[ui.sday]) delete ui.sub[ui.sday][+ds.k]; break;
    case 'edit': ui.edit = !ui.edit; break;
    case 'exadd': { const p = JSON.parse(JSON.stringify(prog_())); p.days[ui.sday].ex.push({ id: uid(), n: 'Nouvel exercice', s: 3, r: '10', rest: 90, load: '', tip: '' }); S.put('program', p); break; }
    case 'exdel': { const p = JSON.parse(JSON.stringify(prog_())); p.days[ui.sday].ex.splice(+ds.x, 1); S.put('program', p); break; }
    case 'logstart': ui.log = +ds.i; scrollTo(0, 0); break;
    case 'logcancel': ui.log = null; break;
    case 'logsave': {
      const d = prog_().days[+ds.i], date = $('#lg-date').value || N.today();
      const ex = d.ex.map((e0, k) => { const e = exToday(+ds.i, k, e0), n = Math.max(1, +e.s || 3), sets = []; if ($(`#lg-${k}-skip`).checked) return { sets }; for (let j = 0; j < n; j++) { const kg = num($(`#lg-${k}-${j}-kg`).value) ?? 0, r = num($(`#lg-${k}-${j}-r`).value); if (r) sets.push([kg, r]); } const x = exId(e); return { n: e.n, x: x || undefined, sets, feel: $(`#lg-${k}-feel`).value || undefined, dif: $(`#lg-${k}-dif`).value.trim() || undefined }; }).filter(e => e.sets.length);
      if (!ex.length) { toast('Aucune série remplie.'); return; }
      const id = uid(); S.put('s:' + id, { date, ts: Date.now(), day: +ds.i, name: d.name, ex, note: $('#lg-note').value.trim() || undefined }); ui.log = null; ui.sub[+ds.i] = {}; toast('Séance enregistrée. Bien joué !'); scrollTo(0, 0); break; }
    case 'sesdel': if (ui.confirm !== ds.k) { ui.confirm = ds.k; break; } S.del(ds.k); ui.confirm = null; break;
    case 'wsave': { const date = $('#w-date').value || N.today(), w = num($('#w-w').value); if (w == null || w < 30 || w > 250) { toast('Entre ton poids en kg.'); return; } const o = { date, w }; MEAS.forEach(([k]) => { const v = num($('#w-' + k).value); if (v != null) o[k] = v; }); const old = S.get('w:' + date) || {}; S.put('w:' + date, { ...old, ...o }); toast('Pesée enregistrée.'); break; }
    case 'wdel': if (ui.confirm !== ds.k) { ui.confirm = ds.k; break; } S.del(ds.k); ui.confirm = null; break;
    case 'adjyes': case 'adjno': { const a = N.analyze(), p = a.prop; if (!p) break; const ok = A === 'adjyes'; if (ok) { S.put('settings', { ...st, kcal: st.kcal + p.dk, c: st.c + p.dc }); N.applyCarbChange(p.dc); } const adj = (S.get('adjust') || { list: [] }).list; adj.unshift({ id: uid(), date: N.today(), dk: p.dk, dc: p.dc, why: p.why, status: ok ? 'validé' : 'refusé' }); S.put('adjust', { list: adj }); toast(ok ? 'Ajustement appliqué.' : 'Ajustement refusé.'); break; }
    case 'wk': ui.week = N.addDays(ui.week, +ds.n); break;
    case 'copylink': navigator.clipboard.writeText(S.linkUrl()).then(() => toast('Lien secret copié. Ne le partage avec personne.'), () => toast('Copie refusée.')); return;
    case 'syncnow': S.syncNow(); toast('Synchronisation…'); return;
    case 'export': exportData(); return;
    case 'copy': navigator.clipboard.writeText(JSON.stringify(dump())).then(() => toast('Données copiées.'), () => toast('Copie refusée.')); return;
    case 'import': importData(); return;
  }
  render();
});
document.addEventListener('change', ev => {
  const t = ev.target, ds = t.dataset, C = ds.ch; if (!C) return;
  const st = N.settings();
  switch (C) {
    case 'date': if (t.value) ui.date = t.value; break;
    case 'extra': { const l = N.log(ui.date); l.extra = l.extra || {}; const v = num(t.value); if (v == null) delete l.extra[ds.k]; else l.extra[ds.k] = v; l.date = ui.date; S.put('f:' + ui.date, l); break; }
    case 'swap': { if (!t.value) return; const m = ui.modal, i = +ds.i, [f, g] = m.ing[i]; m.ing[i] = [t.value, N.swapGrams(f, t.value, +g)]; m.changed = true; renderModal(); return; }
    case 'check': { const sh = N.shoppingList(), s = S.get('shop') || {}; const chk = s.week === sh.start ? { ...(s.checked || {}) } : {}; chk[ds.f] = t.checked; S.put('shop', { week: sh.start, checked: chk }); break; }
    case 'ex': { const p = JSON.parse(JSON.stringify(prog_())), e = p.days[ui.sday].ex[+ds.x]; e[ds.k] = ['s', 'rest'].includes(ds.k) ? Math.max(0, num(t.value) ?? 0) : t.value.trim(); if (ds.k === 'n') delete e.x; S.put('program', p); break; }
    case 'exsel': ui.exSel = t.value; break;
    case 'rdate': if (t.value) ui.rdate = t.value; break;
    case 'cmpA': ui.cmpA = t.value; break;
    case 'cmpB': ui.cmpB = t.value; break;
    case 'cmpPose': ui.cmpPose = t.value; break;
    case 'set': { const k = ds.k; let v; if (k === 'startDate' || k === 'planStart') { if (!t.value) return; v = t.value; } else { v = num(t.value); if (v == null) return; } S.put('settings', { ...st, [k]: v }); break; }
    case 'price': { const v = num(t.value); if (v == null) return; S.put('prices', { ...N.prices(), [ds.f]: v }); break; }
    default: return;
  }
  render();
});
S.onChange(schedule);
S.init();
render();
