// ui.js: escaping, toasts, dialogs and the shared form builder.
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const colour = (c, d = "#c9cbd6") => /^#[0-9a-f]{6}$/i.test(c || "") ? c : d;
const fmt = (d, o) => dayOf(d).toLocaleDateString("en-PH", o);
const nice = d => d === today() ? "Today" : d === plusDays(today(), 1) ? "Tomorrow" : d === plusDays(today(), -1) ? "Yesterday" : fmt(d, { weekday: "short", month: "short", day: "numeric", ...(d.slice(0, 4) !== today().slice(0, 4) && { year: "numeric" }) });
const clock = t => { if (!/^\d\d:\d\d/.test(t || "")) return ""; const [h, m] = t.split(":").map(Number); return (h % 12 || 12) + (m ? ":" + pad2(m) : "") + (h < 12 ? " am" : " pm"); };
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const pick = a => a[Math.floor(Math.random() * a.length)];
const btn = (act, label, o = {}) => `<button type="button" class="${o.cls || "btn"}" data-act="${act}"${o.id != null ? ` data-id="${esc(o.id)}"` : ""}${o.x || ""}${o.icon && !label ? ` aria-label="${esc(o.name)}" title="${esc(o.name)}"` : ""}>${o.icon ? icon(o.icon) : ""}${label ? `<span>${label}</span>` : ""}</button>`;

function toast(msg, o = {}) {
  const t = document.createElement("div"); t.className = "toast"; const s = document.createElement("span"); s.textContent = msg; t.append(s);
  if (o.undo) { const b = document.createElement("button"); b.textContent = "Undo"; b.onclick = () => { t.remove(); o.undo(); }; t.append(b); }
  if (o.stay) { const b = document.createElement("button"); b.textContent = "Got it"; b.onclick = () => t.remove(); t.append(b); }
  const box = $("#toasts"), open = $("dialog[open]"); (open || document.body).append(box); // stay above an open dialog
  box.append(t); while (box.children.length > 2) box.firstChild.remove();
  if (!o.stay) setTimeout(() => t.remove(), o.undo ? 7000 : Math.max(1800, msg.length * 75));
}
function confetti() {
  if (calm() || !document.body.animate) return;
  const cols = ["#ffd02e", "#ff5b45", "#8ccbff", "#8fe0b0", "#ff9ec4", "#b7a6ff"], host = $("dialog[open]") || document.body;
  for (let i = 0; i < 46; i++) {
    const p = document.createElement("i"); p.className = "bit"; p.style.background = pick(cols); p.style.left = 50 + (Math.random() - .5) * 30 + "vw"; host.append(p);
    p.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 70}vw,${-20 - Math.random() * 45}vh) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: .4, easing: "ease-in" }, { transform: `translate(${(Math.random() - .5) * 90}vw,60vh) rotate(${Math.random() * 1100}deg)`, opacity: 0 }], { duration: 1500 + Math.random() * 1100, easing: "cubic-bezier(.1,.7,.3,1)" }).onfinish = () => p.remove();
  }
}

// Forms are named and rebuilt from plain data, so an update of the page can reopen one half-filled.
const FORMS = {}; let form = null;
function field(f, v) {
  const id = "f-" + f.k, req = f.req ? " required" : "", lab = `<label for="${id}">${f.l}</label>`;
  if (f.t === "area") return `<div class="fld wide">${lab}<textarea id="${id}" rows="${f.rows || 4}" placeholder="${esc(f.ph)}">${esc(v)}</textarea></div>`;
  if (f.t === "select") return `<div class="fld">${lab}<select id="${id}">${f.o.map(([a, b]) => `<option value="${esc(a)}"${a === (v || "") ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></div>`;
  if (f.t === "check") return `<label class="chk wide"><input type="checkbox" id="${id}"${v ? " checked" : ""}><span>${f.l}</span></label>`;
  if (f.t === "pick") return `<fieldset class="fld wide" id="${id}"><legend>${f.l}</legend><div class="row">${f.o.map(([a, h]) => `<label class="opt"><input type="radio" name="${id}" value="${esc(a)}"${a === v ? " checked" : ""}><span>${h}</span></label>`).join("")}</div></fieldset>`;
  if (f.t === "photo") return `<div class="fld wide"><span class="lab">${f.l}</span><div class="phbox" id="${id}" data-v="${esc(v)}">${v ? ph(v, "Attached photo") : ""}<button type="button" class="btn" data-act="formPhoto" data-id="${f.k}">${icon("photo")}<span>${v ? "Change photo" : "Add a photo"}</span></button>${v ? `<button type="button" class="btn quiet" data-act="formNoPhoto" data-id="${f.k}">Remove</button>` : ""}</div></div>`;
  return `<div class="fld${f.wide ? " wide" : ""}">${lab}<input id="${id}" type="${f.t || "text"}" value="${esc(v)}" placeholder="${esc(f.ph)}"${f.step ? ` step="${f.step}"` : ""}${f.t === "number" ? ' inputmode="decimal"' : ""}${f.max ? ` max="${f.max}"` : ""}${req} autocomplete="off"></div>`;
}
const formVals = () => Object.fromEntries(form.spec.fields.map(f => { const e = $("#f-" + f.k); return [f.k, f.t === "check" ? e.checked : f.t === "pick" ? (e.querySelector(":checked") || {}).value || "" : f.t === "photo" ? e.dataset.v : f.t === "number" ? (e.value === "" ? "" : Number(e.value)) : e.value.trim()]; }));
function openForm(name, ctx = {}, vals) {
  const spec = FORMS[name](ctx); form = { name, ctx, spec }; drawForm(vals || spec.v || {});
  const d = $("#dlg"); if (!d.open) d.showModal();
  if (!vals && matchMedia("(pointer:fine)").matches) { const a = $("input:not([type=radio]):not([type=checkbox]),textarea", d); if (a) a.focus(); }
}
function drawForm(v) {
  const s = form.spec;
  $("#dlg").innerHTML = `<form id="dlg-form"><header><h2>${esc(s.title)}</h2>${btn("closeForm", "", { cls: "btn icon", icon: "x", name: "Close" })}</header>${s.note ? `<p class="muted">${esc(s.note)}</p>` : ""}${s.html || ""}<div class="flds">${s.fields.map(f => field(f, v[f.k])).join("")}</div><p class="err" id="f-err" role="alert"></p><footer>${s.del ? btn("formDelete", "Delete", { cls: "btn quiet", icon: "trash" }) : ""}${(s.extra || []).map(([a, l, i]) => btn(a, l, { cls: "btn", icon: i })).join("")}<button class="btn main">${esc(s.ok || "Save")}</button></footer></form>`;
  $("#dlg-form").onsubmit = e => { e.preventDefault(); const vals = formVals(), bad = s.save(vals); if (typeof bad === "string") { $("#f-err").textContent = bad; return; } if (bad !== false) closeForm(); };
}
function closeForm() { form = null; const d = $("#dlg"); document.body.append($("#toasts")); if (d.open) d.close(); d.innerHTML = ""; onData(); }

// A small line chart for weight and earnings, redrawn at its real width.
function drawLine(svg, pts, o) {
  const W = svg.clientWidth, H = svg.clientHeight; if (!W || !pts.length) return;
  const vals = pts.map(p => p.v).concat(o.goal != null ? [o.goal] : []), lo = Math.min(...vals, ...(o.zero ? [0] : [])), hi = Math.max(...vals), sp = hi - lo || 1, t0 = dayOf(pts[0].d).getTime(), t1 = dayOf(pts[pts.length - 1].d).getTime() || 1;
  const X = d => pts.length < 2 || t1 === t0 ? W / 2 : 14 + (dayOf(d).getTime() - t0) / (t1 - t0) * (W - 28), Y = v => 30 + (hi - v) / sp * (H - 66);
  const line = pts.map((p, i) => (i ? "L" : "M") + X(p.d).toFixed(1) + " " + Y(p.v).toFixed(1)).join(""), last = pts[pts.length - 1], first = pts[0];
  svg.innerHTML = (o.goal != null ? `<path d="M0 ${Y(o.goal)}H${W}" stroke="currentColor" stroke-dasharray="3 6" stroke-width="2" opacity=".5"/><text x="2" y="${Y(o.goal) + (Y(o.goal) > H - 50 ? -8 : 18)}" font-size="13" fill="currentColor">Goal ${esc(o.f(o.goal))}</text>` : "") +
    `<path d="${line}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>` + pts.map(p => `<circle cx="${X(p.d)}" cy="${Y(p.v)}" r="${p === last ? 7 : 4}" fill="${p === last ? "#ff5b45" : "currentColor"}"><title>${esc(nice(p.d) + ": " + o.f(p.v))}</title></circle>`).join("") +
    `<text x="${W - 2}" y="${Math.max(16, Y(last.v) - 14)}" text-anchor="end" font-size="15" font-weight="700" fill="currentColor">${esc(o.f(last.v))}</text>` + (pts.length > 1 ? `<text x="2" y="${H - 6}" font-size="13" fill="currentColor">${esc(fmt(first.d, { month: "short", day: "numeric" }))}</text><text x="${W - 2}" y="${H - 6}" text-anchor="end" font-size="13" fill="currentColor">${esc(fmt(last.d, { month: "short", day: "numeric" }))}</text>` : "");
}
