// main.js: navigation, painting, events, reminders, settings and sign-in.
let shown = "";
function tabs() {
  const more = TABS.some(t => t[3] && t[0] === V.view);
  $("#tabs").innerHTML = `<button type="button" class="logo" data-act="go" data-id="today" aria-label="Dogear, go to Today">${buddy("good")}<span>Dogear</span></button>` + TABS.map(([k, l, c, far]) => `<button type="button" class="tab${far ? " far" : ""}" style="--tab:${c}" data-act="go" data-id="${k}" title="${l}"${V.view === k ? ' aria-current="page"' : ""}><i></i>${icon(k)}<span>${k === "calendar" ? "Calendar" : l}</span></button>`).join("") +
    `<button type="button" class="tab" id="tab-more" style="--tab:#ffd02e" data-act="more"${more ? ' aria-current="page"' : ""}>${icon("more")}<span>More</span></button><div class="gap"></div><button type="button" class="tab far" style="--tab:#dcdde6" data-act="settings" title="Settings">${icon("gear")}<span>Settings</span></button>`;
}
// Repaint the view and put back whatever was being typed, with the cursor where it was.
function paint(force) {
  if (!ready) return; const cov = onCover(); document.body.classList.toggle("cover", cov); notice();
  if (cov) { if (shown !== "cover") { $("#view").innerHTML = coverHtml(); shown = "cover"; scrollTo(0, 0); } return; }
  const v = $("#view"), key = V.view + "|" + (V.page || ""); if (!force && V.page && shown === key && $("#stage")) return; // the editor looks after itself
  const a = document.activeElement, typed = shown === key ? $$("input[id]:not([type=checkbox]),textarea[id]", v).filter(e => e.id !== "search").map(e => [e.id, e.value]) : [], id = v.contains(a) && a.id, pos = id && a.selectionStart, end = id && a.selectionEnd, sc = scrollY;
  if (a && a.isComposing) return; v.innerHTML = VIEW[V.view](); for (const [i, val] of typed) { const e = document.getElementById(i); if (e) { e.value = val; if (i === "msg") acts.grow(e); } }
  if (shown !== key) { const b = $(".band", v); if (b) b.classList.add("enter"); } else scrollTo(0, sc); shown = key;
  if (V.page) AFTER.editor(); else if (AFTER[V.view]) AFTER[V.view]();
  if (id) { const e = document.getElementById(id); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(pos, end); } catch (x) {} } }
}
let composing = false, late = false; addEventListener("compositionstart", () => composing = true); addEventListener("compositionend", () => { composing = false; if (late) { late = false; paint(); } });
let due = 0; onData = () => { if (composing) { late = true; return; } cancelAnimationFrame(due); due = requestAnimationFrame(() => paint()); };
function go(v) {
  if (V.page) { edFlush(); V.page = null; ED.p = null; } if (T.mic) T.mic.stop(); if (V.view !== v) { V.q = ""; V.view = v; } if (location.hash.slice(1) !== v) history.pushState(null, "", "#" + v); tabs(); paint(true); scrollTo(0, 0); $("#view").focus({ preventScroll: true });
}
const route = () => { const h = location.hash.slice(1); if (TAB[h] && (h !== V.view || V.page)) go(h); };
addEventListener("popstate", route); acts.go = e => { closeMore(); go(e.dataset.id); };
const closeMore = () => { const d = $("#dlg"); if (d.open && !form) { document.body.append($("#toasts")); d.close(); d.innerHTML = ""; } };
acts.more = () => { form = null; const d = $("#dlg"); d.innerHTML = `<div style="padding:18px;display:grid;gap:8px">${TABS.filter(t => t[3]).map(([k, l, c]) => `<button type="button" class="btn" style="justify-content:flex-start;background:${c};color:#1b1a1f;min-height:52px" data-act="go" data-id="${k}">${icon(k)}<span>${l}</span></button>`).join("")}<div class="row">${btn("settings", "Settings", { icon: "gear" })}${btn("closeMore", "Close")}</div></div>`; d.showModal(); };
acts.closeMore = closeMore; acts.closeForm = () => closeForm();
acts.formDelete = () => { const d = form.spec.del; closeForm(); del(...d); };
acts.formPhoto = async e => { const k = e.dataset.id, f = form, [p] = await pickPhotos(); if (!p || form !== f) return; const v = formVals(); v[k] = p.photo; drawForm(v); }; acts.formNoPhoto = e => { const v = formVals(); v[e.dataset.id] = ""; drawForm(v); };
const run = (n, e, ev) => { if (!acts[n]) return; const r = acts[n](e, ev); if (r && r.catch) r.catch(x => { console.error(x); toast("That didn't work. Try again."); }); };
addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && !b.disabled) run(b.dataset.act, b, e); });
addEventListener("input", e => { if (e.target.dataset.inp) run(e.target.dataset.inp, e.target); }); addEventListener("change", e => { if (e.target.dataset.chg) run(e.target.dataset.chg, e.target); });
addEventListener("submit", e => { const n = e.target.dataset.sub; if (n) { e.preventDefault(); run(n, e.target); } });
$("#dlg").addEventListener("click", e => { if ($(".mview") && e.target.matches("#dlg, .mview")) closeMore(); });
$("#dlg").addEventListener("keydown", e => { const b = { ArrowLeft: ".mview .left", ArrowRight: ".mview .right" }[e.key], t = b && $(b); if (t) { e.preventDefault(); t.click(); } });
$("#dlg").addEventListener("cancel", e => { e.preventDefault(); form ? closeForm() : closeMore(); }); $("#film").addEventListener("cancel", e => { e.preventDefault(); acts.closeFilm(); });
addEventListener("keydown", e => { if (e.target.id === "msg" && e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); run("send"); } });
// Tasks can be dragged between lanes and desks; the arrow button does the same on a phone.
let drag = null; addEventListener("dragstart", e => { const t = e.target.closest && e.target.closest("[data-task]"); if (t) { drag = t.dataset.task; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", drag); } });
addEventListener("dragover", e => { const l = drag && e.target.closest(".lane"); $$(".lane.over").forEach(x => x !== l && x.classList.remove("over")); if (l) { e.preventDefault(); l.classList.add("over"); } });
addEventListener("drop", e => { const l = drag && e.target.closest(".lane"); if (l) { e.preventDefault(); moveTask(drag, l.dataset.lane, l.dataset.client); } drag = null; }); addEventListener("dragend", () => { drag = null; $$(".lane.over").forEach(x => x.classList.remove("over")); });
let rs = 0; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { if (V.view === "wins") AFTER.wins(); if (V.page) edResize(); }, 150); });
addEventListener("pagehide", () => { if (V.page) edFlush(); });

// ---- Reminders: checked while the site is open -------------------------------------------------------
const RUNG = "dogear:rung";
function remind() {
  const d = today(), now = new Date(), t = pad2(now.getHours()) + ":" + pad2(now.getMinutes()); let rung = {}; try { rung = JSON.parse(localStorage.getItem(RUNG)) || {}; } catch (e) {} if (rung.d !== d) rung = { d };
  for (const i of dayItems(d)) { const k = i.k + i.id + i.time; if (!i.bell || !i.time || i.done || i.time > t || rung[k]) continue; rung[k] = 1; toast(`${clock(i.time)}: ${i.t}${i.sub ? " (" + i.sub + ")" : ""}`, { stay: true }); if ("Notification" in window && Notification.permission === "granted") try { new Notification(i.t, { body: clock(i.time) + (i.sub ? ", " + i.sub : ""), icon: "icon-192.png" }); } catch (e) { navigator.serviceWorker && navigator.serviceWorker.ready.then(r => r.showNotification(i.t, { body: clock(i.time), icon: "icon-192.png" })); } }
  try { localStorage.setItem(RUNG, JSON.stringify(rung)); } catch (e) {}
  if (remind.d && remind.d !== d) { if (V.day === remind.d) V.day = d; paint(); } remind.d = d; // past midnight
}

// ---- Settings and account ----------------------------------------------------------------------------
acts.settings = () => { closeMore(); openForm("settings"); };
FORMS.settings = () => {
  const c = cfg(), note = SYNC.state === "synced" ? "Signed in as " + SYNC.email + ". Everything is synced." : SYNC.state === "setup" ? "Signed in as " + SYNC.email + ", but sync needs its one-time setup. Until then everything stays on this device." : SYNC.email ? "Signed in as " + SYNC.email + ". " + (SYNC.msg || "Syncing.") : "Not signed in. Your journal is only on this device. Sign in with your Ledger account to use it everywhere." + (SYNC.msg ? " " + SYNC.msg : "");
  return { title: "Settings", note, v: { name: c.name, template: template().join("\n"), lang: c.lang || "en-PH", key: getKey(), model: getModel() },
    extra: [...(SYNC.state === "setup" ? [["copySql", "Copy setup SQL", "copy"]] : []), SYNC.email ? ["signOut", "Sign out", "left"] : ["signIn", "Sign in", "people"], ["bellOn", "Allow notifications", "bell"], ["backupNow", "Back up", "copy"], ["restoreNow", "Restore", "undo"]],
    fields: [{ k: "name", l: "What should Dogear call you?" }, { k: "lang", l: "Speaking language", t: "select", o: [["en-PH", "English"], ["fil-PH", "Filipino"]] }, { k: "template", l: "Your diary format, one section per line", t: "area", rows: 5 }, { k: "key", l: "Claude API key (optional). Lets Dogear really talk. Kept on this device only, never synced or backed up. Messages are sent to Claude and billed to your key.", t: "password", wide: 1, ph: "sk-ant-…" }, { k: "model", l: "Claude model", t: "select", o: MODELS }],
    save: x => { if (x.key && !/^sk-ant-/.test(x.key)) return "A Claude key starts with sk-ant-. Create one at platform.claude.com."; try { x.key ? localStorage.setItem(KEY, x.key) : localStorage.removeItem(KEY); localStorage.setItem(MODELKEY, x.model); } catch (e) { return "This browser won't store the key."; } const t = [...new Set(x.template.split("\n").map(s => s.trim().slice(0, 60)).filter(Boolean))].slice(0, 12); if (x.name !== (c.name || "") || x.lang !== (c.lang || "en-PH") || t.join("\n") !== template().join("\n")) setCfg({ name: x.name, lang: x.lang, template: t }); toast("Settings saved."); } };
};
acts.signIn = () => sb ? openForm("signin") : toast("Sign-in couldn't load. Refresh and try again.");
FORMS.signin = () => ({ title: "Sign in", ok: "Sign in", note: "Use the same email and password as Ledger. What's already on this device moves into your account.", fields: [{ k: "email", l: "Email", t: "email", req: 1, wide: 1 }, { k: "pass", l: "Password", t: "password", req: 1, wide: 1 }], save: x => { const b = $("#dlg-form footer .main"); b.disabled = true; b.textContent = "Signing in…"; login(x.email, x.pass).then(bad => { if (bad) { b.disabled = false; b.textContent = "Sign in"; $("#f-err").textContent = bad; return; } closeForm(); entering.then(() => { if (SYNC.state === "setup") openForm("settings"); else toast("Signed in."); }); }); return false; } });
acts.signOut = async () => { closeForm(); await signOut(); toast("Signed out. This also signs you out of Ledger in this browser."); };
onLeave = () => { if (V.page) { edFlush(); V.page = null; ED.p = null; } if (T.ctl) T.ctl.abort(); T.undo = {}; form = null; const d = $("#dlg"); document.body.append($("#toasts")); if (d.open) d.close(); d.innerHTML = ""; if ($("#film").open) acts.closeFilm(); };
acts.copySql = async () => { const t = await (await fetch("setup.sql")).text(); await navigator.clipboard.writeText(t); toast("Copied. In Supabase open SQL Editor, paste, press Run, then come back here."); };
acts.bellOn = async () => { if (!("Notification" in window)) return toast("This browser can't show notifications. On iPhone, add Dogear to your Home Screen first."); toast(await Notification.requestPermission() === "granted" ? "On. They ring while Dogear is open. For closed-app reminders, use Phone calendar on a plan." : "Notifications are blocked. You can change that in the browser's site settings."); };
acts.backupNow = async () => { await backup(); toast("Backup saved to your downloads."); };
acts.restoreNow = () => { const i = document.createElement("input"); i.type = "file"; i.accept = ".json,application/json"; i.onchange = async () => { try { const n = await restore(i.files[0]); closeForm(); toast(`Restored ${n} items.`); } catch (e) { toast("That isn't a Dogear backup file."); } }; i.click(); };

// ---- Start ---------------------------------------------------------------------------------------------
if (TAB[location.hash.slice(1)]) V.view = location.hash.slice(1);
tabs(); document.body.classList.toggle("cover", !savedUser());
setInterval(() => ready && remind(), 20000);
openStore().then(() => { paint(true); remind(); if (SYNC.msg && SYNC.state !== "setup") toast(SYNC.msg, { stay: true }); }).catch(e => { console.error(e); toast("Something went wrong opening the journal. Refresh the page.", { stay: true }); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
