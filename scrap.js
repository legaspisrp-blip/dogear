// scrap.js: scrapbook pages and mood boards. One editor for both.
// An item is placed by its centre; x, y, w, h are in hundredths of the page's width, so a page looks the same at any size.
const FRAMES = [["polaroid", "Polaroid"], ["plain", "Plain"], ["thick", "Border"], ["film", "Film"], ["torn", "Torn"], ["arch", "Arch"], ["round", "Round"]];
const FONTS = [["Caveat", "Handwriting", "Caveat,cursive"], ["Familjen", "Clean", "'Familjen Grotesk',sans-serif"], ["Young", "Storybook", "'Young Serif',serif"]];
const BGS = [["#ffffff", "White"], ["#ffd02e", "Yellow"], ["#ff9ec4", "Pink"], ["#8ccbff", "Sky"], ["#8fe0b0", "Mint"], ["#c7b8ff", "Lilac"], ["#ff8a70", "Coral"], ["#1b1a1f", "Night"]];
const PATS = { none: "", dots: "radial-gradient(#1b1a1f38 .35cqw,transparent .4cqw) 0 0/4cqw 4cqw", grid: "linear-gradient(#1b1a1f1f .2cqw,transparent .2cqw) 0 0/5cqw 5cqw,linear-gradient(90deg,#1b1a1f1f .2cqw,transparent .2cqw) 0 0/5cqw 5cqw", lines: "linear-gradient(#1b1a1f2e .2cqw,transparent .2cqw) 0 0/100% 5.5cqw" };
const PH = { scrap: 125, board: 75 }, num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const TAPES = ["#ffd02e", "#ff9ec4", "#8ccbff", "#8fe0b0", "#c7b8ff", "#ff8a70"];
function itemHtml(i, n) {
  const w = num(i.w, 20), pos = `left:${num(i.x)}cqw;top:${num(i.y)}cqw;width:${w}cqw;transform:rotate(${num(i.r)}deg);z-index:${n + 1};`, at = `data-i="${esc(i.id)}"`;
  if (i.t === "photo") { const f = (FRAMES.find(f => f[0] === i.f) || FRAMES[1])[0], h = w / num(i.ratio, 1); return `<div class="it f-${f}" ${at} style="${pos}${f === "polaroid" ? "" : `height:${h}cqw`}">${f === "polaroid" ? `<div style="aspect-ratio:${Math.max(.8, Math.min(1.25, num(i.ratio, 1)))}">${ph(i.photo, i.cap)}</div><span>${esc(i.cap)}</span>` : ph(i.photo)}</div>`; }
  if (i.t === "text") return `<div class="it txt" ${at} style="${pos}font-family:${(FONTS.find(f => f[0] === i.font) || FONTS[0])[2]};font-size:${num(i.s, 6)}cqw;color:${colour(i.c, "#1b1a1f")};font-weight:700;text-align:center">${esc(i.text) || "&nbsp;"}</div>`;
  if (i.t === "tape") return `<div class="it tapeS" ${at} style="${pos}height:${num(i.h, 5)}cqw;background:${i.k === "stripe" ? `repeating-linear-gradient(45deg,${colour(i.c)} 0 1.4cqw,#fff 1.4cqw 2.8cqw)` : colour(i.c)}"></div>`;
  if (i.t === "swatch") return `<div class="it" ${at} style="${pos}height:${num(i.h, w)}cqw;background:${colour(i.c)}"></div>`;
  if (i.t === "ink") return `<svg class="it" ${at} style="${pos}height:${num(i.h, 5)}cqw;overflow:visible" viewBox="0 0 ${w} ${num(i.h, 5)}" preserveAspectRatio="none"><polyline points="${(i.p || []).map(p => num(p[0]) + "," + num(p[1])).join(" ")}" fill="none" stroke="${colour(i.c, "#1b1a1f")}" stroke-width="${num(i.sw, 1)}" stroke-linecap="round" stroke-linejoin="round" vector-effect="none"/></svg>`;
  return `<div class="it" ${at} style="${pos}">${sticker(i.k)}</div>`;
}
const bgOf = p => `background:${PATS[p.pat] ? PATS[p.pat] + "," : ""}${colour(p.bg, "#ffffff")}`;
const sheet = p => `<div class="sheet" style="aspect-ratio:100/${PH[p.kind] || 125}"><div style="position:absolute;inset:0;${bgOf(p)}"></div>${(p.items || []).map(itemHtml).join("")}</div>`;

const ED = { p: null, sel: null, hist: [], pen: null, tool: "", save: 0 };
const copy = o => JSON.parse(JSON.stringify(o));
acts.pageOpen = e => { V.page = e.dataset.id; ED.p = null; paint(true); scrollTo(0, 0); };
const newPage = (kind, items = [], extra = {}) => { const p = put("pages", { kind, title: "", date: today(), bg: "#ffffff", pat: kind === "scrap" ? "dots" : "none", items, ...extra }); go(kind === "scrap" ? "journal" : "mood"); V.page = p.id; ED.p = null; paint(true); };
acts.newScrap = () => newPage("scrap"); acts.newBoard = () => newPage("board");
acts.toScrap = e => {
  const d = S.diary[e.dataset.id], m = S.memories[d.id], best = (d.sections || []).find(s => /best|thank/i.test(s.name)) || (d.sections || [])[0], it = [{ t: "text", text: fmt(d.id, { month: "long", day: "numeric" }), font: "Familjen", s: 9, x: 50, y: 13, w: 84, r: -2 }];
  if (m && m.photo) it.push({ t: "photo", photo: m.photo, f: "polaroid", cap: m.text || "", ratio: 1, x: 48, y: 55, w: 56, r: 3 }, { t: "tape", c: "#ffd02e", x: 48, y: 25, w: 24, h: 5, r: -5 });
  if (best) it.push({ t: "text", text: best.text.slice(0, 220), font: "Caveat", s: 6, x: 50, y: m && m.photo ? 107 : 60, w: 82, r: 0 }); it.push({ t: "sticker", k: { great: "sun", good: "star", okay: "cloud", low: "moon", rough: "ghost" }[d.mood] || "heart", x: 85, y: 27, w: 17, r: 12 });
  V.jtab = "scrap"; newPage("scrap", it.map(i => ({ id: uid(), ...i })), { title: fmt(d.id, { month: "long", day: "numeric" }), date: d.id });
};
function editorView() {
  const p = S.pages[V.page]; if (!p) { V.page = null; return VIEW[V.view](); }
  if (!ED.p || ED.p.id !== p.id) Object.assign(ED, { p: copy(p), sel: null, hist: [], pen: null, tool: "" });
  const t = (a, i, l) => btn(a, l, { icon: i });
  return `<section class="band" style="--tab:${TAB[V.view][2]};padding-block:14px"><div class="top" style="align-items:center"><div class="row" style="flex:1 1 250px;flex-wrap:nowrap">${btn("edBack", "", { icon: "left", name: "Back", cls: "btn icon" })}<input id="ptitle" aria-label="Page title" placeholder="Name this ${p.kind === "scrap" ? "page" : "board"}" value="${esc(ED.p.title)}" data-inp="edTitle" style="max-width:360px;font-weight:700;background:#fff;border-color:#1b1a1f;color:#1b1a1f"></div><div class="row">${btn("edUndo", "Undo", { icon: "undo" })}${btn("edShake", "Shuffle", { icon: "shuffle" })}${btn("edDelete", "", { icon: "trash", name: "Delete page", cls: "btn icon" })}</div></div></section>
<div class="body"><div class="studio"><div class="stage" id="stage" style="position:relative;container-type:inline-size;max-width:${p.kind === "scrap" ? "min(620px,calc((100dvh - 130px)*.8))" : "940px"};min-width:min(100%,300px)" tabindex="0" aria-label="Page canvas. Select an item, then use arrow keys to move it and Delete to remove it."></div><div class="tools"><div class="grid">${t("edPhoto", "photo", "Photo")}${t("edText", "text", "Words")}${t("edStickers", "sticker", "Sticker")}${t("edTape", "tape", "Tape")}${t("edPen", "draw", "Pen")}${t("edPaper", "mood", "Paper")}</div><div id="insp" style="display:grid;gap:12px"></div></div></div></div>`;
}
function edDraw() { const s = $("#stage"); if (!s) return; s.classList.toggle("drawing", !!ED.pen); s.innerHTML = sheet(ED.p) + '<div class="sel" hidden></div>'; selBox(); }
const edItem = () => ED.p.items.find(i => i.id === ED.sel);
function selBox() {
  const b = $("#stage .sel"), i = edItem(); if (!b) return; if (!i || ED.pen) { b.hidden = true; return; }
  const W = $("#stage").clientWidth, el = $(`#stage [data-i="${CSS.escape(i.id)}"]`); b.hidden = false;
  if (!b.firstChild) b.innerHTML = `<button type="button" aria-label="Resize and turn" data-h="1">${icon("size", 18)}</button>`;
  b.style.cssText = `left:${i.x}cqw;top:${i.y}cqw;width:${i.w + 2}cqw;height:${(el.offsetHeight || i.h * W / 100) / W * 100 + 2 || i.h + 2}cqw;transform:rotate(${i.r || 0}deg)`;
}
function edPush() { ED.hist.push(JSON.stringify({ items: ED.p.items, bg: ED.p.bg, pat: ED.p.pat })); if (ED.hist.length > 60) ED.hist.shift(); }
function edSave() { clearTimeout(ED.save); ED.save = setTimeout(edFlush, 500); }
function edFlush() { if (!ED.save) return; clearTimeout(ED.save); ED.save = 0; if (ED.p && S.pages[ED.p.id]) put("pages", copy(ED.p)); }
function edChange(f) { edPush(); f(); edDraw(); edSave(); }
function edAdd(...its) { edChange(() => { for (const i of its) ED.p.items.push({ id: uid(), r: 0, x: 50, y: PH[ED.p.kind] / 2, ...i }); ED.sel = ED.p.items[ED.p.items.length - 1].id; ED.pen = null; ED.tool = ""; }); inspect(); }
const jig = n => (Math.random() - .5) * n;
acts.edBack = () => { edFlush(); V.page = null; ED.p = null; paint(true); }; acts.edTitle = e => { ED.p.title = e.value; edSave(); };
acts.edUndo = () => { const h = ED.hist.pop(); if (!h) return toast("Nothing to undo."); Object.assign(ED.p, JSON.parse(h)); if (!edItem()) ED.sel = null; edDraw(); inspect(); edSave(); };
acts.edDelete = () => { const id = ED.p.id; clearTimeout(ED.save); ED.save = 0; V.page = null; ED.p = null; paint(true); del("pages", id, "Page deleted."); };
acts.edPhoto = async () => { const ps = await pickPhotos(true); if (!ps.length || !ED.p) return; const n = ps.length, H = PH[ED.p.kind], w = n === 1 ? 54 : n < 4 ? 42 : 32; edAdd(...ps.map((p, i) => ({ t: "photo", photo: p.photo, ratio: p.ratio, f: ED.p.kind === "board" ? "plain" : "polaroid", cap: "", w: ED.p.kind === "board" ? w * .7 : w, x: 50 + (n > 1 ? jig(44) : 0), y: H / 2 + (n > 1 ? jig(H * .5) : 0), r: ED.p.kind === "board" ? 0 : jig(12) }))); if (n > 1) acts.edShake(); };
acts.edText = () => { edAdd({ t: "text", text: "", font: "Caveat", s: 9, w: 60, c: ED.p.bg === "#1b1a1f" ? "#ffffff" : "#1b1a1f" }); const a = $("#i-text"); if (a) a.focus(); };
acts.edStickers = () => tool("stickers"); acts.edTape = () => tool("tape"); acts.edPaper = () => tool("paper"); acts.edPen = () => { if (ED.pen) { ED.pen = null; return tool(""); } ED.pen = { c: ED.p.bg === "#1b1a1f" ? "#ffffff" : "#1b1a1f", sw: 1.1 }; tool("pen"); };
function tool(t) { ED.tool = ED.tool === t ? "" : t; if (t !== "pen") ED.pen = null; ED.sel = null; edDraw(); inspect(); if (innerWidth < 1020) $("#insp").scrollIntoView({ block: "nearest" }); }
const swatches = (act, on, cs) => `<div class="row">${cs.map(c => `<button type="button" class="sw" style="--c:${c}" data-act="${act}" data-id="${c}" aria-label="Colour ${c}" aria-pressed="${c === on}"></button>`).join("")}</div>`, INKS = ["#1b1a1f", "#ffffff", "#ff5b45", "#2f7de1", "#1c9d5b", "#8a5cf0", "#ffd02e", "#ff9ec4"];
function inspect() {
  const b = $("#insp"), i = edItem(); if (!b) return;
  const chips = (act, on, os) => `<div class="chips">${os.map(([k, l]) => `<button type="button" class="chip" style="padding:0 11px" data-act="${act}" data-id="${k}" aria-pressed="${k === on}">${l}</button>`).join("")}</div>`;
  if (i) b.innerHTML = `<div class="row">${btn("iUp", "Front", { icon: "up", cls: "btn sm" })}${btn("iCopy", "Copy", { icon: "copy", cls: "btn sm" })}${btn("iDel", "Remove", { icon: "trash", cls: "btn sm" })}</div>` + (i.t === "photo" ? chips("iFrame", i.f, FRAMES) + (i.f === "polaroid" ? `<input id="i-cap" aria-label="Caption" placeholder="Caption" value="${esc(i.cap)}" data-inp="iCap">` : "") : i.t === "text" ? `<textarea id="i-text" rows="3" aria-label="Words" placeholder="Write something" data-inp="iText">${esc(i.text)}</textarea>${chips("iFont", i.font, FONTS)}${swatches("iColor", i.c, INKS)}` : i.t === "swatch" ? swatches("iColor", i.c, COLORS) + `<label class="row small">Any colour <input type="color" id="i-any" value="${colour(i.c)}" data-inp="iAny" style="width:64px;padding:4px"></label>` : i.t === "tape" || i.t === "ink" ? swatches("iColor", i.c, i.t === "tape" ? TAPES : INKS) : "");
  else if (ED.tool === "stickers") { const open = openStickers(); b.innerHTML = `<div class="tray">${STICK_KEYS.map(k => open.includes(k) ? `<button type="button" data-act="addSticker" data-id="${k}" aria-label="Add ${k} sticker">${sticker(k)}</button>` : `<button type="button" class="lock" disabled aria-label="Locked sticker">${sticker(k)}</button>`).join("")}</div>${open.length < STICK_KEYS.length ? `<p class="muted small">Grey ones unlock as you log days.</p>` : ""}`; }
  else if (ED.tool === "tape") b.innerHTML = `<div class="tray" style="grid-template-columns:repeat(2,1fr)">${TAPES.flatMap(c => ["plain", "stripe"].map(k => `<button type="button" style="aspect-ratio:auto;height:38px" data-act="addTape" data-id="${c}" data-k="${k}" aria-label="${k} tape"><span class="tapeS" style="display:block;height:24px;background:${k === "stripe" ? `repeating-linear-gradient(45deg,${c} 0 7px,#fff 7px 14px)` : c}"></span></button>`)).join("")}</div>`;
  else if (ED.tool === "pen") b.innerHTML = `<p class="small">Draw on the page. Tap Pen again to stop.</p>${swatches("penColor", ED.pen.c, INKS)}<div class="chips">${[[.6, "Fine"], [1.1, "Medium"], [2.6, "Marker"]].map(([k, l]) => `<button type="button" class="chip" data-act="penSize" data-id="${k}" aria-pressed="${ED.pen.sw === k}">${l}</button>`).join("")}</div>`;
  else if (ED.tool === "paper") b.innerHTML = swatches("paper", ED.p.bg, BGS.map(x => x[0])) + `<div class="chips">${Object.keys(PATS).map(k => `<button type="button" class="chip" data-act="pat" data-id="${k}" aria-pressed="${(ED.p.pat || "none") === k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join("")}</div>${btn("addSwatch", "Colour block", { icon: "plus" })}`;
  else b.innerHTML = `<p class="muted small">Tap anything on the page to move it. Drag the blue handle to resize and turn it.</p>`;
}
acts.addSticker = e => edAdd({ t: "sticker", k: e.dataset.id, w: 20, x: 50 + jig(40), y: PH[ED.p.kind] / 2 + jig(40), r: jig(30) }); acts.addTape = e => edAdd({ t: "tape", c: e.dataset.id, k: e.dataset.k, w: 34, h: 5.5, r: jig(20) }); acts.addSwatch = () => edAdd({ t: "swatch", c: pick(COLORS), w: 18, h: 18 });
acts.penColor = e => { ED.pen.c = e.dataset.id; inspect(); }; acts.penSize = e => { ED.pen.sw = +e.dataset.id; inspect(); }; acts.paper = e => { edChange(() => { ED.p.bg = e.dataset.id; }); inspect(); }; acts.pat = e => { edChange(() => { ED.p.pat = e.dataset.id; }); inspect(); };
acts.iUp = () => edChange(() => { const i = edItem(); ED.p.items = ED.p.items.filter(x => x !== i).concat(i); }); acts.iCopy = () => { const { id, ...i } = edItem(); edAdd({ ...copy(i), x: i.x + 5, y: i.y + 5 }); }; acts.iDel = () => { edChange(() => { ED.p.items = ED.p.items.filter(i => i.id !== ED.sel); ED.sel = null; }); inspect(); };
acts.iFrame = e => { edChange(() => { edItem().f = e.dataset.id; }); inspect(); }; acts.iFont = e => { edChange(() => { edItem().font = e.dataset.id; }); inspect(); }; acts.iColor = e => { edChange(() => { edItem().c = e.dataset.id; }); inspect(); };
const live = k => e => { if (ED.typing !== e) { edPush(); ED.typing = e; } edItem()[k] = e.value; edDraw(); edSave(); }; acts.iCap = live("cap"); acts.iText = live("text"); acts.iAny = live("c");
// Shuffle: photos and stickers land on a loose grid, words stay readable on top.
acts.edShake = () => edChange(() => { const H = PH[ED.p.kind], its = ED.p.items.filter(i => i.t === "photo" || i.t === "sticker" || i.t === "swatch").sort(() => Math.random() - .5), n = its.length; if (!n) return; const cols = Math.max(1, Math.round(Math.sqrt(n * 100 / H))), rows = Math.ceil(n / cols); its.forEach((i, k) => { i.x = (k % cols + .5) * 100 / cols + jig(8); i.y = (Math.floor(k / cols) + .5) * H / rows + jig(8); i.r = jig(ED.p.kind === "board" ? 4 : 18); }); });
AFTER.editor = () => {
  edDraw(); inspect(); const st = $("#stage"); let d = null;
  const at = e => { const r = st.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.width * 100]; };
  st.onpointerdown = e => {
    if (e.button) return; const [x, y] = at(e); ED.typing = null;
    if (ED.pen) { d = { ink: [[x, y]] }; st.setPointerCapture(e.pointerId); const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 100 " + PH[ED.p.kind]); s.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:998"; s.innerHTML = `<polyline fill="none" stroke="${ED.pen.c}" stroke-width="${ED.pen.sw}" stroke-linecap="round" stroke-linejoin="round"/>`; st.append(s); d.line = s.firstChild; return; }
    const h = e.target.closest("[data-h]"), el = e.target.closest("[data-i]");
    if (h) { const i = edItem(); d = { i, turn: 1, a: Math.atan2(y - i.y, x - i.x), l: Math.hypot(x - i.x, y - i.y), o: { ...i } }; }
    else if (el) { if (ED.sel !== el.dataset.i) { ED.sel = el.dataset.i; ED.tool = ""; selBox(); inspect(); } const i = edItem(); d = { i, x: x - i.x, y: y - i.y }; }
    else { ED.sel = null; selBox(); inspect(); return; }
    d.before = JSON.stringify({ items: ED.p.items, bg: ED.p.bg, pat: ED.p.pat }); st.setPointerCapture(e.pointerId); st.focus({ preventScroll: true });
  };
  st.onpointermove = e => {
    if (!d) return; const [x, y] = at(e);
    if (d.ink) { const l = d.ink[d.ink.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > .5) d.ink.push([x, y]); d.line.setAttribute("points", d.ink.map(p => p.join()).join(" ")); return; }
    d.moved = true; const i = d.i;
    if (d.turn) { const k = Math.max(4 / d.o.w, Math.min(180 / d.o.w, Math.hypot(x - i.x, y - i.y) / d.l)); i.w = d.o.w * k; if (d.o.h) i.h = d.o.h * k; if (d.o.s) i.s = d.o.s * k; let r = (d.o.r || 0) + (Math.atan2(y - i.y, x - i.x) - d.a) * 180 / Math.PI; if (Math.abs(r % 90) < 3 || Math.abs(r % 90) > 87) r = Math.round(r / 90) * 90; i.r = r; }
    else { i.x = Math.max(0, Math.min(100, x - d.x)); i.y = Math.max(0, Math.min(PH[ED.p.kind], y - d.y)); }
    const el = $(`#stage [data-i="${CSS.escape(i.id)}"]`), n = ED.p.items.indexOf(i);
    if (d.turn) { const t = document.createElement("template"); t.innerHTML = itemHtml(i, n); el.replaceWith(t.content.firstChild); } else { el.style.left = i.x + "cqw"; el.style.top = i.y + "cqw"; } selBox();
  };
  st.onpointerup = st.onpointercancel = () => {
    const q = d; d = null; if (!q) return;
    if (q.ink) { const xs = q.ink.map(p => p[0]), ys = q.ink.map(p => p[1]), a = Math.min(...xs), b = Math.min(...ys), w = Math.max(1, Math.max(...xs) - a), h = Math.max(1, Math.max(...ys) - b), r2 = n => Math.round(n * 100) / 100; if (q.ink.length === 1) q.ink.push([q.ink[0][0] + .01, q.ink[0][1]]); edChange(() => ED.p.items.push({ id: uid(), t: "ink", x: a + w / 2, y: b + h / 2, w, h, r: 0, c: ED.pen.c, sw: ED.pen.sw, p: q.ink.map(p => [r2(p[0] - a), r2(p[1] - b)]) })); return; }
    if (q.moved) { ED.hist.push(q.before); edSave(); }
  };
  st.onkeydown = e => { const i = edItem(); if ((e.ctrlKey || e.metaKey) && e.key === "z") { e.preventDefault(); return acts.edUndo(); } if (!i) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { e.preventDefault(); edChange(() => { i.x += m[0]; i.y += m[1]; }); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); acts.iDel(); } else if (e.key === "Escape") { ED.sel = null; selBox(); inspect(); } };
};
