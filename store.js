// store.js: every record lives in S[list][id].
// Local first: records and photos are kept in this browser's IndexedDB, so the journal works offline and
// signed out. Signed in, each record syncs on its own to the dogear_items table in Supabase; the newest edit wins.
const LISTS = ["events", "tasks", "clients", "pages", "memories", "diary", "chats", "logs", "ideas", "challenges", "contacts", "saves", "settings"];
const S = { ledger: null }, SYNC = { state: "local", msg: "", email: "" };
for (const l of LISTS) S[l] = {};
let onData = () => {}, ready = false, dbName = "", idb = null, sb = null, me = null, pulled = "", syncing = false, again = false, timer = 0;
const meta = {}; // "list/id" -> { at, dirty, gone }

const PULLED = "~pulled" + LISTS.length; // changes when a list is added, so skipped rows are fetched again
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad2 = n => String(n).padStart(2, "0");
const isoOf = d => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
const dayOf = s => { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2] || 1); };
const today = () => isoOf(new Date());
const plusDays = (s, n) => { const d = dayOf(s); d.setDate(d.getDate() + n); return isoOf(d); };
const list = l => Object.values(S[l]);
const cfg = () => S.settings.main || {};

// ---- IndexedDB -------------------------------------------------------------
const openIdb = name => new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { r.result.createObjectStore("items"); r.result.createObjectStore("photos"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const idbDo = (db, store, mode, f) => new Promise((ok, no) => { const t = db.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); });
const idbAll = async (db, store) => { const [k, v] = await Promise.all([idbDo(db, store, "readonly", s => s.getAllKeys()), idbDo(db, store, "readonly", s => s.getAll())]); return k.map((x, i) => [x, v[i]]); };
const keep = (k, v) => idb ? idbDo(idb, "items", "readwrite", s => s.put(v, k)).catch(() => toast("This device is out of space, so that wasn't saved.")) : Promise.resolve();

async function loadLocal(name) {
  pulled = "";
  try { const db = await openIdb(name); idb = db; dbName = name; } catch (e) { idb = null; dbName = name; SYNC.msg = "This browser blocks saving (private window?). What you write here will be lost when you close it."; }
  for (const l of LISTS) S[l] = {}; for (const k in meta) delete meta[k];
  if (idb) for (const [k, v] of await idbAll(idb, "items")) { if (k === PULLED) { pulled = v; continue; } const i = k.indexOf("/"), l = k.slice(0, i); if (!S[l]) continue; meta[k] = { at: v.at, dirty: v.dirty, gone: v.gone }; if (!v.gone) S[l][k.slice(i + 1)] = v.data; }
}
function write(l, id, data, at, dirty) {
  const k = l + "/" + id, n = { ...S[l] }; if (data) n[id] = data; else delete n[id]; S[l] = n;
  meta[k] = { at, dirty, gone: !data }; return keep(k, { data, at, dirty, gone: !data });
}
function put(l, obj) { const o = { ...obj, id: obj.id || uid() }; write(l, o.id, o, Date.now(), true); onData(); soon(); return o; }
const patch = (l, id, p) => S[l][id] ? put(l, { ...S[l][id], ...p }) : null;
function del(l, id, label) { const old = S[l][id]; if (!old) return; write(l, id, null, Date.now(), true); onData(); soon(); toast(label || "Deleted.", { undo: () => put(l, old) }); }

// ---- Photos ----------------------------------------------------------------
// A record keeps a photo's id. The file is in IndexedDB and, signed in, in the private "documents" bucket.
const urls = {}, wanted = {};
const photoPath = id => me.id + "/dogear/" + id + ".jpg";
async function photoBlob(id) {
  const row = idb && await idbDo(idb, "photos", "readonly", s => s.get(id)); if (row) return row.blob;
  if (!me) return null;
  const { data } = await sb.storage.from("documents").download(photoPath(id)); if (!data) return null;
  if (idb) idbDo(idb, "photos", "readwrite", s => s.put({ blob: data, up: true }, id)).catch(() => {});
  return data;
}
const photoUrl = id => urls[id] ? Promise.resolve(urls[id]) : wanted[id] = wanted[id] || photoBlob(id).catch(() => null).then(b => { delete wanted[id]; return b ? urls[id] = URL.createObjectURL(b) : null; });
const ph = (id, alt = "") => `<img alt="${esc(alt)}" data-ph="${esc(id)}"${urls[id] ? ` src="${urls[id]}"` : ""}>`;
const fillPhotos = root => { for (const i of root.querySelectorAll("img[data-ph]:not([src])")) photoUrl(i.dataset.ph).then(u => { if (u) i.src = u; else i.alt = "Photo not on this device yet"; }); };
new MutationObserver(m => { for (const x of m) for (const n of x.addedNodes) if (n.nodeType === 1 && n.parentNode) fillPhotos(n.parentNode); }).observe(document.documentElement, { childList: true, subtree: true });
async function savePhoto(file) {
  const u = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = u; await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .85)), id = "p" + uid();
    if (idb) await idbDo(idb, "photos", "readwrite", s => s.put({ blob, up: false }, id));
    urls[id] = URL.createObjectURL(blob); soon(); return { photo: id, ratio: c.width / c.height };
  } catch (e) { toast(e && e.name === "QuotaExceededError" ? "This device is out of space for photos." : "That file can't be opened as a photo. JPG, PNG or WebP works best."); return null; }
  finally { URL.revokeObjectURL(u); }
}
async function keepPhoto(id, blob) { if (idb) await idbDo(idb, "photos", "readwrite", s => s.put({ blob, up: false }, id)); urls[id] = URL.createObjectURL(blob); soon(); }
const pickPhotos = many => new Promise(res => {
  const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.multiple = !!many; i.style.display = "none"; document.body.append(i);
  i.onchange = async () => { const out = []; for (const f of [...i.files]) { const p = await savePhoto(f); if (p) out.push(p); } i.remove(); res(out); };
  i.oncancel = () => { i.remove(); res([]); }; i.click();
});

// ---- Sync ------------------------------------------------------------------
function soon() { if (me) { clearTimeout(timer); timer = setTimeout(sync, 900); } }
function must(r) { if (r.error) throw r.error; return r.data; }
function why(e) {
  const m = String(e && e.message || e);
  if (!navigator.onLine) return "You're offline. Everything is kept on this device and syncs when you're back.";
  if (e.code === "42P01" || e.code === "PGRST205") return "setup";
  if (/failed to fetch|networkerror|load failed/i.test(m)) return "Can't reach Supabase. Free projects pause after a week without use: open supabase.com/dashboard and press Restore.";
  return "Sync stopped: " + m;
}
async function sync() {
  if (!me) return; if (syncing) { again = true; return; }
  syncing = true; const who = me.id;
  try {
    // Pull first, so an old offline edit can't overwrite a newer one.
    let changed = false;
    for (;;) {
      let q = sb.from("dogear_items").select("list,id,data,edited_at,deleted,updated_at").order("updated_at").order("list").order("id").limit(500); if (pulled) q = q.gte("updated_at", pulled);
      const rows = must(await q); if (!me || me.id !== who) return;
      for (const r of rows) { if (!S[r.list]) continue; const m = meta[r.list + "/" + r.id]; if (m && m.at >= r.edited_at) continue; write(r.list, r.id, r.deleted ? null : r.data, r.edited_at, false); changed = true; }
      const last = rows.length ? rows[rows.length - 1].updated_at : pulled, stuck = last === pulled; pulled = last; if (rows.length < 500 || stuck) break;
    }
    await keep(PULLED, pulled); if (changed) onData();
    const dirty = Object.keys(meta).filter(k => meta[k].dirty);
    for (let i = 0; i < dirty.length; i += 40) {
      const sent = dirty.slice(i, i + 40).map(k => { const c = k.indexOf("/"), l = k.slice(0, c), id = k.slice(c + 1); return { k, at: meta[k].at, row: { user_id: who, list: l, id, data: S[l][id] || {}, edited_at: meta[k].at, deleted: !!meta[k].gone } }; });
      must(await sb.from("dogear_items").upsert(sent.map(x => x.row)));
      if (!me || me.id !== who) return;
      for (const x of sent) if (meta[x.k].at === x.at) { meta[x.k].dirty = false; const [l, id] = [x.row.list, x.row.id]; keep(x.k, { data: S[l][id] || null, at: x.at, dirty: false, gone: x.row.deleted }); }
    }
    if (idb) for (const [id, p] of await idbAll(idb, "photos")) if (!p.up) { must(await sb.storage.from("documents").upload(photoPath(id), p.blob, { contentType: p.blob.type || "image/jpeg", upsert: true })); await idbDo(idb, "photos", "readwrite", s => s.put({ blob: p.blob, up: true }, id)); }
    setSync("synced", "");
  } catch (e) { const w = why(e); setSync(w === "setup" ? "setup" : "error", w); }
  finally { syncing = false; if (again) { again = false; soon(); } }
}
function setSync(state, msg) { if (SYNC.state === state && SYNC.msg === msg) return; Object.assign(SYNC, { state, msg }); onData(); }
let entering = null, onLeave = () => {};
const enter = user => me && me.id === user.id ? entering : entering = enterAs(user);
async function enterAs(user) {
  const before = dbName === "dogear" ? idb : null; // only what was written signed out moves in, never another account's journal
  me = user; SYNC.email = user.email; SYNC.state = "syncing"; pulled = "";
  const items = before ? (await idbAll(before, "items")).filter(([k, v]) => k[0] !== "~" && !v.gone && S[k.slice(0, k.indexOf("/"))]) : [], pics = before ? await idbAll(before, "photos") : [];
  await loadLocal("dogear-" + user.id); if (me !== user) return;
  for (const [k, v] of items) { const c = k.indexOf("/"), l = k.slice(0, c), id = k.slice(c + 1); if (!meta[k] || meta[k].at < v.at) await write(l, id, v.data, v.at, true); }
  if (idb) for (const [k, v] of pics) await idbDo(idb, "photos", "readwrite", s => s.put({ blob: v.blob, up: false }, k));
  // Clear the signed-out copy only once every item is really in the account's copy.
  if (before && idb && items.length + pics.length) { const there = new Set([...(await idbAll(idb, "items")), ...(await idbAll(idb, "photos"))].map(x => x[0])); if ([...items, ...pics].every(x => there.has(x[0]))) for (const s of ["items", "photos"]) await idbDo(before, s, "readwrite", x => x.clear()); }
  flag("known", "1"); flag("guest", null); ready = true; onData(); await sync(); await loadLedger();
}
// Back to the cover. The account's copy stays on this device, unsent edits included, and opens again at the next sign-in.
async function leave() { if (!me) return; onLeave(); me = entering = null; clearTimeout(timer); Object.assign(SYNC, { state: "local", msg: "", email: "" }); pulled = ""; await loadLocal("dogear"); await loadLedger(); }
async function signOut() { await sync(); await sb.auth.signOut({ scope: "local" }); await leave(); }
// The person in the saved sign-in, so the journal opens at once and offline too. If the sign-in turns out to be over, Supabase says SIGNED_OUT.
function savedUser() { try { const t = JSON.parse(localStorage.getItem("sb-" + new URL(SUPABASE_URL).hostname.split(".")[0] + "-auth-token")); return t && t.user && t.user.id ? t.user : null; } catch (e) { return null; } }
async function openStore() {
  await loadLocal("dogear");
  setInterval(() => document.hidden || sync(), 60000);
  addEventListener("online", sync); addEventListener("visibilitychange", () => { if (document.hidden) return sync(); sync(); loadLedger(); });
  if (window.supabase && window.SUPABASE_URL) {
    const u = savedUser();
    // Same settings as Ledger: the two sites share one address, so they share one sign-in.
    sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit", storage: localStorage } });
    // Signing in or out in Ledger, or in another tab, is followed here. (Supabase must not be called inside this callback.)
    sb.auth.onAuthStateChange((ev, ses) => setTimeout(() => { if (ev === "SIGNED_OUT") leave(); else if (ev === "SIGNED_IN" && ses) enter(ses.user); }));
    if (u) return enter(u);
    const { data } = await sb.auth.getSession().catch(() => ({ data: {} })); if (data && data.session) return enter(data.session.user);
  }
  ready = true; onData(); await loadLedger();
}

// ---- What falls on a day ----------------------------------------------------
function occurs(e, d) {
  if (e.date === d) return true; if (!e.repeat || d < e.date) return false;
  const a = dayOf(e.date), b = dayOf(d);
  if (e.repeat === "daily") return true;
  if (e.repeat === "weekly") return a.getDay() === b.getDay();
  const last = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(), same = b.getDate() === Math.min(a.getDate(), last);
  return e.repeat === "monthly" ? same : same && a.getMonth() === b.getMonth();
}
function dayItems(d) {
  const out = [], client = t => S.clients[t.client] || {};
  for (const e of list("events")) if (occurs(e, d)) out.push({ k: "event", id: e.id, t: e.title, time: e.time || "", c: "#8ccbff", done: (e.doneOn || []).includes(d), bell: e.remind });
  for (const t of list("tasks")) if (t.due === d) out.push({ k: "task", id: t.id, t: t.title, time: t.time || "", c: client(t).color || "#c9cbd6", done: t.col === "done", sub: client(t).name, bell: t.remind });
  for (const p of list("contacts")) if (p.birthday && p.birthday.slice(5) === d.slice(5)) out.push({ k: "contact", id: p.id, t: p.name + "'s birthday", time: "", c: "#ff9ec4" });
  if (S.ledger) for (const b of S.ledger.due) if (b.date === d) out.push({ k: "bill", t: b.name, time: "", c: b.pay ? "#8fe0b0" : "#ff7d5c", sub: (b.pay ? "Payday " : "Bill ") + money(b.amount) });
  return out.sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
}
const daysLogged = () => new Set([...Object.keys(S.diary), ...Object.keys(S.memories)]).size;
function streak() { let d = today(), n = 0; const has = x => S.diary[x] || S.memories[x]; if (!has(d)) d = plusDays(d, -1); while (has(d)) { n++; d = plusDays(d, -1); } return n; }
const openStickers = () => STICK_KEYS.slice(0, Math.min(STICK_KEYS.length, 8 + Math.floor(daysLogged() / 2)));
const money = n => "₱" + Math.round(n || 0).toLocaleString("en-PH");

// ---- Ledger (read only) -----------------------------------------------------
// Signed in: Ledger's own row. Otherwise: the copy Ledger keeps in this browser. Nothing is ever written back.
async function loadLedger() {
  let st = null, from = "";
  if (me) try { const row = must(await sb.from("user_data").select("data").eq("user_id", me.id).maybeSingle()); if (row) { st = row.data; from = "your account"; } } catch (e) {}
  if (!st) try { st = JSON.parse(localStorage.getItem("ledger:state:v2")); from = "this browser"; } catch (e) {}
  try { S.ledger = st ? { ...readLedger(st), from } : null; } catch (e) { S.ledger = null; }
  onData();
}
function readLedger(st) {
  if (!Array.isArray(st.transactions) || !Array.isArray(st.cashAccounts)) throw new Error("Not Ledger data");
  st = { ...st }; for (const k of ["debts", "creditAccounts", "goals", "recurring", "expectedIncome", "plannedExpenses", "incomeSources", "savingsLog", "invoices", "categories"]) st[k] = st[k] || [];
  st.payLog = st.payLog || {}; st.settings = st.settings || {};
  const t = today(), end = plusDays(t, 59), due = [], months = {}; let partial = false;
  for (const x of st.transactions) { const m = (x.date || "").slice(0, 7); if (!m) continue; const o = months[m] = months[m] || { in: 0, out: 0 }; if (x.kind === "income") o.in += x.amount; else if (x.kind === "expense") o.out += x.amount; }
  try { for (let m = t.slice(0, 7); m <= end.slice(0, 7); m = Money.shiftMonth(m, 1)) for (const b of Money.billsFor(st, m, t)) if (!b.paid && !b.skipped && b.dueDate >= t && b.dueDate <= end) due.push({ name: b.name, date: b.dueDate, amount: b.amount || 0 }); } catch (e) { partial = true; }
  try { for (const p of Money.periodsFor(st, t, end)) if (!p.received) due.push({ name: p.source.name || "Payday", date: p.payDate, amount: p.amount, pay: true }); } catch (e) { partial = true; }
  let cash = st.cashAccounts.reduce((s, a) => s + (a.balance || 0), 0); try { cash += Money.savingsOutside(st); } catch (e) { partial = true; }
  return { cash, months, partial, tx: st.transactions.filter(x => x.kind === "income" && x.date).map(x => ({ d: x.date, v: x.amount })), due: due.sort((a, b) => a.date.localeCompare(b.date)), goals: st.goals.map(g => ({ name: g.name, saved: g.saved || 0, target: g.target || 0 })) };
}

// ---- Backup -----------------------------------------------------------------
const toB64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function backup() {
  const photos = {}; if (idb) for (const [id, p] of await idbAll(idb, "photos")) photos[id] = await toB64(p.blob);
  saveFile("dogear-backup-" + today() + ".json", JSON.stringify({ app: "dogear", at: Date.now(), lists: Object.fromEntries(LISTS.map(l => [l, S[l]])), photos }), "application/json");
}
async function restore(file) {
  const b = JSON.parse(await file.text()); if (b.app !== "dogear" || !b.lists) throw new Error("Not a Dogear backup");
  for (const id in b.photos || {}) { const blob = await (await fetch(b.photos[id])).blob(); if (idb) await idbDo(idb, "photos", "readwrite", s => s.put({ blob, up: false }, id)); }
  let n = 0; for (const l of LISTS) for (const id in b.lists[l] || {}) { await write(l, id, b.lists[l][id], Date.now(), true); n++; }
  onData(); soon(); return n;
}
function saveFile(name, text, type) { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
