// Stockage local d'abord (fonctionne hors ligne), synchronisé avec Supabase par une clé secrète.
import { CONFIG } from './config.js';

const LS = 'masse:v1';
// Les photos (clés « ph: ») ne vont pas dans localStorage (trop petit) : image dans IndexedDB, infos dans les docs.
const IMG = 'ph:';
let idbP = null;
function idb() { return idbP || (idbP = new Promise((ok, ko) => { const r = indexedDB.open('masse-img', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); })); }
async function idbDo(mode, fn) { const db = await idb(); return new Promise((ok, ko) => { const tx = db.transaction('img', mode), st = tx.objectStore('img'), req = fn(st); tx.oncomplete = () => ok(req && req.result); tx.onerror = () => ko(tx.error); }); }
export const getPhoto = k => idbDo('readonly', st => st.get(k)).catch(() => null);
const setPhoto = (k, v) => idbDo('readwrite', st => st.put(v, k));
const delPhoto = k => idbDo('readwrite', st => st.delete(k)).catch(() => {});
export async function putPhoto(k, meta, dataUrl) { await setPhoto(k, dataUrl); put(k, meta); }
export async function removePhoto(k) { await delPhoto(k); del(k); }
let mem = { docs: {}, dirty: {}, cfg: {} };
const listeners = new Set();
let pushTimer = null, syncing = false;
export const sync = { state: 'local', msg: 'Sur cet appareil', last: null, unlinked: false };

function load() {
  try { const m = JSON.parse(localStorage.getItem(LS) || 'null'); if (m && m.docs) mem = { docs: m.docs, dirty: m.dirty || {}, cfg: m.cfg || {} }; } catch (e) {}
}
function save() {
  try { localStorage.setItem(LS, JSON.stringify(mem)); }
  catch (e) { setSync('error', 'Mémoire du téléphone pleine : exporte tes données'); }
}
function emit() { listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
function setSync(state, msg) { sync.state = state; sync.msg = msg; emit(); }
export const onChange = f => listeners.add(f);

export const get = k => { const d = mem.docs[k]; return d && !d.del ? d.d : undefined; };
export const list = prefix => Object.entries(mem.docs).filter(([k, v]) => k.startsWith(prefix) && !v.del).map(([k, v]) => ({ ...v.d, _k: k }));
export function put(k, d) {
  mem.docs[k] = { d: JSON.parse(JSON.stringify(d)), t: new Date().toISOString() };
  mem.dirty[k] = 1; save(); emit(); schedulePush();
}
export function del(k) {
  mem.docs[k] = { d: null, t: new Date().toISOString(), del: true };
  mem.dirty[k] = 1; save(); emit(); schedulePush();
}
export const allDocs = () => Object.fromEntries(Object.entries(mem.docs).filter(([, v]) => !v.del).map(([k, v]) => [k, v.d]));
export const cfg = () => mem.cfg;

// ---------- Clé secrète ----------
function newSecret() { const a = new Uint8Array(32); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }
export function secret() { return mem.cfg.secret; }
// Relier cet appareil en collant le lien secret (utile pour l'appli de l'écran d'accueil iPhone, qui a sa propre mémoire)
export function linkWith(text) {
  const m = String(text || '').match(/[0-9a-f]{64}/i); if (!m) return false;
  mem.cfg.secret = m[0].toLowerCase(); mem.cfg.claimed = false; mem.cfg.lastPull = null; save(); syncNow(); return true;
}
export function linkUrl() { return location.origin + location.pathname + '#cle=' + mem.cfg.secret; }
function readHashKey() {
  const m = location.hash.match(/^#cle=([0-9a-f]{64})$/);
  if (m) { mem.cfg.secret = m[1]; mem.cfg.claimed = false; mem.cfg.lastPull = null; save(); history.replaceState(null, '', location.pathname + '#accueil'); return true; }
  return false;
}

// ---------- Supabase ----------
const online = () => !!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);
async function rpc(fn, body) {
  const r = await fetch(CONFIG.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: CONFIG.supabaseAnonKey, ...(CONFIG.supabaseAnonKey.startsWith('eyJ') ? { Authorization: 'Bearer ' + CONFIG.supabaseAnonKey } : {}) },
    body: JSON.stringify(body)
  });
  const txt = await r.text();
  if (!r.ok) { const e = new Error(txt || r.statusText); e.status = r.status; throw e; }
  return txt ? JSON.parse(txt) : null;
}
function schedulePush() { clearTimeout(pushTimer); pushTimer = setTimeout(syncNow, 1200); }

export async function syncNow() {
  if (!online()) { setSync('local', 'Sauvegardé sur cet appareil (synchronisation non configurée)'); return; }
  if (syncing) { schedulePush(); return; }
  if (!navigator.onLine) { setSync('offline', 'Hors ligne : enregistré sur le téléphone, envoi à la reconnexion'); return; }
  syncing = true;
  try {
    if (!mem.cfg.claimed) {
      const res = await rpc('masse_claim', { secret: mem.cfg.secret });
      if (res === 'taken') { sync.unlinked = true; setSync('error', 'Cet appareil n’est pas encore relié à ton carnet'); syncing = false; return; }
      sync.unlinked = false;
      mem.cfg.claimed = true; save();
    }
    // Envoi des modifications locales
    for (const k of Object.keys(mem.dirty)) {
      const d = mem.docs[k]; if (!d) { delete mem.dirty[k]; continue; }
      let data = d.del ? { _del: true } : d.d;
      if (!d.del && k.startsWith(IMG)) { const img = await getPhoto(k); if (!img) { delete mem.dirty[k]; continue; } data = { ...d.d, img }; }
      await rpc('masse_push', { secret: mem.cfg.secret, p_k: k, p_data: data, p_ts: d.t });
      if (mem.docs[k] && mem.docs[k].t === d.t) delete mem.dirty[k];
    }
    save();
    // Réception des modifications des autres appareils
    const rows = await rpc('masse_pull', { secret: mem.cfg.secret, since: mem.cfg.lastPull || null });
    let changed = false, maxT = mem.cfg.lastPull;
    for (const row of rows || []) {
      const loc = mem.docs[row.k];
      if (!mem.dirty[row.k] && (!loc || loc.t < row.updated_at)) {
        if (row.k.startsWith(IMG)) { if (row.data && row.data._del) await delPhoto(row.k); else if (row.data && row.data.img) { await setPhoto(row.k, row.data.img); const { img, ...meta } = row.data; row.data = meta; } }
        mem.docs[row.k] = row.data && row.data._del ? { d: null, t: row.updated_at, del: true } : { d: row.data, t: row.updated_at };
        changed = true;
      }
      if (!maxT || row.updated_at > maxT) maxT = row.updated_at;
    }
    mem.cfg.lastPull = maxT; save();
    sync.last = new Date();
    setSync('ok', 'Synchronisé');
    if (changed) emit();
  } catch (e) {
    console.error(e);
    if (String(e.message).includes('denied')) { sync.unlinked = true; setSync('error', 'Cet appareil n’est pas encore relié à ton carnet'); }
    else setSync('offline', 'Serveur injoignable : enregistré sur le téléphone, nouvel essai bientôt');
  }
  syncing = false;
}

export function init() {
  load();
  readHashKey();
  if (!mem.cfg.secret) { mem.cfg.secret = newSecret(); mem.cfg.claimed = false; save(); }
  addEventListener('online', syncNow);
  addEventListener('focus', syncNow);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
  setInterval(syncNow, 60000);
  syncNow();
}
// Remplace toutes les données (import) en gardant la clé
export function importDocs(docs) {
  const t = new Date().toISOString();
  for (const [k, d] of Object.entries(docs)) { mem.docs[k] = { d, t }; mem.dirty[k] = 1; }
  save(); emit(); schedulePush();
}
