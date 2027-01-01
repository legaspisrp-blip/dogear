// studio.js: the editor for scrapbook pages and mood boards. Tools on the left, their panel beside them, the page in the
// middle, and a bar on top for whatever is selected. ED.v is the view: where the page's corner is, and pixels per unit.
const ED = { p: null, sel: [], hist: [], redo: [], pen: null, tool: "", pop: "", edit: null, tap: null, clip: null, cat: "all", q: "", v: { x: 0, y: 0, u: 6, auto: true }, save: 0, typing: null };
const ELC = ["#ff5b45", "#ffd02e", "#2f7de1", "#1c9d5b", "#ff9ec4", "#8a5cf0"];
const RAIL = [["templates", "templates", "Templates"], ["els", "shapes", "Elements"], ["text", "text", "Text"], ["photos", "photo", "Photos"], ["paper", "drop", "Paper"], ["pen", "draw", "Draw"], ["cut", "cut", "Cut out"]];
const isBoard = () => ED.p.kind === "board", midY = () => isBoard() ? 37.5 : PAGE_H / 2, narrow = () => innerWidth <= 820;
const sels = () => ED.p ? ED.p.items.filter(i => ED.sel.includes(i.id)) : [], edItem = () => { const s = sels(); return s.length === 1 ? s[0] : null; };
const jig = n => (Math.random() - .5) * n, nodeOf = i => $(`#stage [data-i="${CSS.escape(i.id)}"]`);

function editorView() {
  const p = S.pages[V.page]; if (!p) { V.page = null; return VIEW[V.view](); }
  if (!ED.p || ED.p.id !== p.id) { const q = copy(p); q.items = q.items || []; Object.assign(ED, { p: q, sel: [], hist: [], redo: [], pen: null, pop: "", edit: null, tap: null, q: "", tool: q.items.length || narrow() ? "" : "templates", v: { x: 0, y: 0, u: 6, auto: true } }); }
  const t = (a, i, n) => btn(a, "", { icon: i, name: n, cls: "btn icon" });
  return `<section class="cv" style="--tab:${TAB[V.view][2]}"><header class="cvtop">${t("edBack", "left", "Back")}<input id="ptitle" aria-label="Title" placeholder="Name this ${p.kind === "scrap" ? "page" : "board"}" value="${esc(ED.p.title)}" data-inp="edTitle">${t("edUndo", "undo", "Undo")}${t("edRedo", "redo", "Redo")}<i class="sp"></i>${btn("edPic", "Save as picture", { icon: "save2", cls: "btn main" })}${t("edDelete", "trash", p.kind === "scrap" ? "Delete page" : "Delete board")}</header>
<div class="cvmain"><div class="rail" role="toolbar" aria-label="Tools">${RAIL.map(([k, i, l]) => `<button type="button" data-act="edTool" data-id="${k}" aria-pressed="false">${icon(i, 22)}<span>${l}</span></button>`).join("")}</div><aside class="pane" id="insp" aria-label="Options" hidden></aside>
<div class="cvdesk"><div class="stage" id="stage" tabindex="0" aria-label="${p.kind === "scrap" ? "Page" : "Board"}. Select an item, then use arrow keys to move it and Delete to remove it. Drag the empty space to move around."></div><div id="tbar"></div><div class="zoom">${t("zoomOut", "minus", "Zoom out")}<output id="zpc"></output>${t("zoomIn", "plus", "Zoom in")}${t("zoomFit", "fit", "See everything")}</div></div></div></section>`;
}

// ---- Drawing the stage ------------------------------------------------------------------------------------
function edDraw() {
  const s = $("#stage"); if (!s || !ED.p) return; s.classList.toggle("drawing", !!ED.pen); const p = ED.p, its = p.items.map(itemHtml).join("");
  s.innerHTML = (isBoard() ? paperOf(p, t => `calc(var(--vw)*${t / 100})`, "var(--vx) var(--vy)") + `<div class="plane">${its}</div>` : `<div class="sheet">${paperOf(p, t => t + "cqw", "0 0")}${its}</div>`) + (p.items.length || ED.pen ? "" : `<div class="hint" style="color:${pageInk(p)}"><b>Start anywhere</b><span>Pick a template, drop in some photos, or add words.</span></div>`) + `<div class="guides"></div><div class="sel" hidden></div><div class="qbar" hidden></div>`;
  measure(); selBox();
}
function measure() { const u = ED.v.u; for (const i of ED.p.items) if ((i.t === "text" || i.t === "table") && (u >= 2.5 || !i.th)) { const e = nodeOf(i); if (e && e.offsetHeight) i.th = Math.round(e.offsetHeight / u * 100) / 100; } }
function setView() {
  const s = $("#stage"), v = ED.v; if (!s) return; s.style.setProperty("--vx", v.x + "px"); s.style.setProperty("--vy", v.y + "px"); s.style.setProperty("--vw", v.u * 100 + "px"); const z = $("#zpc"); if (z) z.textContent = Math.round(v.u / 7 * 100) + "%"; selBox();
}
function fitBox(b) {
  const s = $("#stage"); if (!s) return; const W = s.clientWidth, H = s.clientHeight, top = 66, side = narrow() ? 12 : 34, low = narrow() ? 14 : 34, w = Math.max(1, b[2] - b[0]), h = Math.max(1, b[3] - b[1]);
  ED.v.u = Math.max(.4, Math.min(isBoard() ? 11 : 20, (W - 2 * side) / w, (H - top - low) / h)); ED.v.x = W / 2 - (b[0] + w / 2) * ED.v.u; ED.v.y = top + (H - top - low) / 2 - (b[1] + h / 2) * ED.v.u; setView();
}
function fitAll() { ED.v.auto = true; fitBox(!isBoard() ? [0, 0, 100, PAGE_H] : ED.p.items.length ? boxOf(ED.p.items) : [0, 0, 100, 75]); }
function zoomAt(k, x, y) { const v = ED.v, u = Math.max(.4, Math.min(60, v.u * k)), q = u / v.u; v.x = x - (x - v.x) * q; v.y = y - (y - v.y) * q; v.u = u; v.auto = false; setView(); }
const zoomMid = k => { const s = $("#stage"); zoomAt(k, s.clientWidth / 2, s.clientHeight / 2); };
acts.zoomIn = () => zoomMid(1.25); acts.zoomOut = () => zoomMid(.8); acts.zoomFit = fitAll;
function edResize() { if (!$("#stage") || !ED.p) return; ED.v.auto ? fitAll() : selBox(); }

// The box around what's selected, its handles, and the small bar above it.
const sidesOf = i => i.t === "text" || i.t === "table" ? "ew" : i.t === "photo" ? frameOf(i) === "polaroid" ? "" : "nsew" : ["el", "swatch", "tex", "tape"].includes(i.t) ? "nsew" : "";
function selBox() {
  const b = $("#stage .sel"), q = $("#stage .qbar"), its = sels(); if (!b) return; if (!its.length || ED.pen || ED.edit) { b.hidden = q.hidden = true; if (ED.edit) { const i = ED.p.items.find(x => x.id === ED.edit); if (i) measure(); } return; }
  const v = ED.v, one = its.length === 1 && its[0], lock = its.every(i => i.lock), B = boxOf(its), cx = one ? one.x : (B[0] + B[2]) / 2, cy = one ? one.y : (B[1] + B[3]) / 2, w = one ? num(one.w, 20) : B[2] - B[0], h = one ? itemH(one) : B[3] - B[1];
  const key = lock + (one ? sidesOf(one) + one.id : its.length); b.hidden = false;
  if (b.dataset.key !== key) { b.dataset.key = key; b.classList.toggle("locked", lock); b.innerHTML = lock ? "" : ["nw", "ne", "sw", "se"].map(k => `<i class="h ${k}" data-h="${k}"></i>`).join("") + [...(one ? sidesOf(one) : "")].map(k => `<i class="h ${k}" data-h="${k}"></i>`).join("") + (one ? `<button type="button" class="turn" data-h="rot" aria-label="Turn">${icon("rotate", 17)}</button>` : ""); q.innerHTML = lock ? btn("iLock", "Unlock", { icon: "unlock", cls: "btn sm" }) : [["iCopy", "copy", "Copy"], ["iLock", "lock", "Lock"], ["iDel", "trash", "Remove"]].map(([a, i, n]) => btn(a, "", { icon: i, name: n, cls: "btn sm icon" })).join(""); }
  const W = w * v.u + 4, H = h * v.u + 4; b.style.cssText = `left:${v.x + cx * v.u}px;top:${v.y + cy * v.u}px;width:${W}px;height:${H}px;transform:translate(-50%,-50%) rotate(${one ? num(one.r) : 0}deg)`; b.classList.toggle("tiny", Math.min(W, H) < 34);
  const s = $("#stage"), top = v.y + B[1] * v.u - 52; q.hidden = false; q.style.left = Math.max(70, Math.min(s.clientWidth - 70, v.x + cx * v.u)) + "px"; q.style.top = Math.max(64, Math.min(s.clientHeight - 50, top)) + "px";
}

// ---- History and saving -----------------------------------------------------------------------------------
const snap = () => JSON.stringify({ items: ED.p.items, bg: ED.p.bg, pat: ED.p.pat, bgp: ED.p.bgp || "", soft: !!ED.p.soft });
function edPush(s = snap()) { ED.hist.push(s); ED.redo = []; if (ED.hist.length > 60) ED.hist.shift(); }
function edSave() { clearTimeout(ED.save); ED.save = setTimeout(edFlush, 500); }
function edFlush() { if (!ED.save) return; clearTimeout(ED.save); ED.save = 0; if (ED.p && S.pages[ED.p.id]) put("pages", copy(ED.p)); }
function edChange(f) { edPush(); f(); ED.typing = null; edDraw(); edSave(); }
// Sliders and colour pickers fire many times: one step in the history for each go.
const slide = (e, f) => { if (ED.typing !== e) { edPush(); ED.typing = e; } f(); edDraw(); edSave(); };
const scaleBy = (i, o, k) => { for (const q of ["w", "h", "s", "nh", "sw", "th"]) if (o[q] != null) i[q] = o[q] * k; if (o.p) i.p = o.p.map(p => [p[0] * k, p[1] * k]); return i; };
// On a board, new things land in the middle of what you're looking at, sized to suit the zoom.
function spot() { if (!isBoard()) return { x: 50, y: PAGE_H / 2, k: 1 }; const s = $("#stage"), v = ED.v; return { x: (s.clientWidth / 2 - v.x) / v.u, y: (s.clientHeight / 2 + 20 - v.y) / v.u, k: Math.max(.25, Math.min(8, s.clientWidth / v.u / (narrow() ? 100 : 135))) }; }
function edAdd(...its) {
  const s = spot(), g = its.length > 1 && its[0].g, add = its.map(i => { const n = { id: uid(), r: 0, x: 50, y: midY(), ...i }; scaleBy(n, n, s.k); n.x = s.x + (n.x - 50) * s.k; n.y = s.y + (n.y - midY()) * s.k; return n; });
  ED.pen = null; if (ED.tool === "pen" || narrow()) ED.tool = ""; edChange(() => { ED.p.items.push(...add); ED.sel = g ? add.map(i => i.id) : [add[add.length - 1].id]; }); edUI(); return add;
}
acts.edBack = () => { stopTyping(); edFlush(); V.page = null; ED.p = null; paint(true); }; acts.edTitle = e => { ED.p.title = e.value; edSave(); };
function edBackTo(h) { Object.assign(ED.p, JSON.parse(h)); ED.typing = null; ED.sel = ED.sel.filter(id => ED.p.items.some(i => i.id === id)); edDraw(); edUI(); edSave(); }
acts.edUndo = () => { stopTyping(); const h = ED.hist.pop(); if (!h) return toast("Nothing to undo."); ED.redo.push(snap()); edBackTo(h); };
acts.edRedo = () => { stopTyping(); const h = ED.redo.pop(); if (!h) return toast("Nothing to redo."); ED.hist.push(snap()); edBackTo(h); };
acts.edDelete = () => { const p = ED.p; clearTimeout(ED.save); ED.save = 0; if (S.pages[p.id]) put("pages", copy(p)); V.page = null; ED.p = null; paint(true); del("pages", p.id, p.kind === "scrap" ? "Page deleted." : "Board deleted."); };

// ---- Typing straight on the page ----------------------------------------------------------------------------
function stopTyping() { if (ED.edit) { const e = $("#stage .typing"); if (e) e.blur(); } }
function editText(i) {
  const el = i && nodeOf(i); if (!el || i.t !== "text" || i.lock) return; ED.sel = [i.id]; ED.edit = i.id; const was = i.text, before = snap(); el.textContent = i.text; try { el.contentEditable = "plaintext-only"; } catch (e) { el.contentEditable = "true"; }
  el.classList.add("typing"); el.setAttribute("role", "textbox"); el.setAttribute("aria-label", "Words"); el.focus({ preventScroll: true }); const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); selBox(); edBar();
  el.oninput = () => { i.text = el.innerText.replace(/\n$/, ""); edSave(); };
  el.onpaste = e => { e.preventDefault(); e.stopPropagation(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); };
  el.onblur = () => { if (ED.edit !== i.id) return; ED.edit = null; if (!ED.p || !ED.p.items.includes(i)) return; if (i.text !== was) edPush(before); if (!i.text.trim() && i.look !== "note") { ED.p.items = ED.p.items.filter(x => x !== i); ED.sel = []; } edDraw(); edUI(); edSave(); };
}

// ---- The side panel -----------------------------------------------------------------------------------------
const swatches = (act, on, cs) => `<div class="row sws">${cs.map(c => `<button type="button" class="sw" style="--c:${c}" data-act="${act}" data-id="${c}" aria-label="Colour ${c}" aria-pressed="${c === on}"></button>`).join("")}</div>`;
const chips = (act, on, os) => `<div class="chips">${os.map(([k, l]) => `<button type="button" class="chip" data-act="${act}" data-id="${k}" aria-pressed="${k === on}">${l}</button>`).join("")}</div>`;
const slideBar = (k, l, v, a = 0, z = 100, st = 1) => `<label class="slide"><span>${l}</span><input type="range" min="${a}" max="${z}" step="${st}" value="${v}" data-inp="iNum" data-k="${k}"></label>`;
const anyColour = (act, v) => `<label class="row small">Any colour <input type="color" value="${colour(v, "#ffffff")}" data-inp="${act}" style="width:64px;padding:4px"></label>`;
const h3 = (t, more = "") => `<h3>${t}${more}</h3>`, tile = (key, name, act, html, x = "") => ({ key, name, html: `<button type="button" data-act="${act}" data-key="${key}" data-id="${esc(key.slice(key.indexOf(":") + 1))}" aria-label="Add ${esc(name.toLowerCase())}" title="${esc(name)}"${x}>${html}</button>` });
const boardPic = (items, bg = "#ffffff") => sheet({ kind: "board", bg, items });
const elTile = (k, n) => { const c = ELC[n % ELC.length]; return tile("el:" + k, ELS[k][0], "addEl", `<span style="aspect-ratio:100/${elH(k)};${elH(k) > 100 ? "height:100%" : "width:100%"}">${elSvg(k, c, false)}</span>`, ` data-c="${c}"`); };
const gridCells = (n, H = 75) => cells("grid", n, H, 3).map(([x, y, w, h]) => slot(x + w / 2, y + h / 2, w, h));
const CATS = {
  shapes: ["Shapes", () => Object.keys(SHAPES).map(elTile)], lines: ["Lines and arrows", () => Object.keys(LINES).map(elTile)], things: ["Little things", () => Object.keys(THINGS).map(elTile)],
  stickers: ["Stickers", () => { const o = openStickers(); return STICK_KEYS.map(k => o.includes(k) ? tile("sticker:" + k, k + " sticker", "addSticker", sticker(k)) : tile("sticker:" + k, "Locked sticker", "addSticker", sticker(k), ' disabled class="lock"')); }],
  emoji: ["Emoji", () => EMOJI.map(([k, w]) => tile("emoji:" + k, w, "addEmoji", `<b>${k}</b>`))], frames: ["Frames", () => FRAMES.filter(f => f[0] !== "bare").map(([k, l]) => tile("frame:" + k, l + " frame photo", "addFrame", boardPic([slot(50, 50, 60, ["round", "arch"].includes(k) ? 76 : 60, k)])))],
  grids: ["Photo grids", () => [2, 3, 4, 5, 6, 9].map(n => tile("grid:" + n, n + " photo grid collage", "addGrid", boardPic(gridCells(n))))], textures: ["Textures", () => Object.entries(TEXTURES).map(([k, l]) => tile("tex:" + k, l + " texture overlay", "addTex", `<span style="width:100%;height:100%;background:url(${texture(k, DARK)}) 0 0/100% 100%"></span>`))],
  tape: ["Tape", () => TAPES.flatMap(c => ["plain", "stripe"].map(k => tile("tape:" + k + c, (k === "stripe" ? "striped " : "") + "tape", "addTape", `<span class="tapeS" style="width:100%;height:16px;background:${k === "stripe" ? `repeating-linear-gradient(45deg,${c} 0 5px,#fff 5px 10px)` : c}"></span>`)))],
  notes: ["Notes and tables", () => [...["#ffd02e", "#ff9ec4", "#8ccbff", "#8fe0b0"].map(c => tile("note:" + c, "sticky note words", "addNote", `<span style="width:82%;aspect-ratio:1;background:${c};box-shadow:0 4px 6px -3px #0006"></span>`)), tile("table:1", "Table", "addTable", icon("calendar", 34)), tile("block:1", "Colour block", "addSwatch", `<span style="width:82%;aspect-ratio:1;background:#8a5cf0"></span>`)]]
};
const USED = "dogear:used", usedKeys = () => { try { return JSON.parse(localStorage.getItem(USED)) || []; } catch (e) { return []; } };
const remember = e => { const k = e && e.dataset && e.dataset.key; if (k) try { localStorage.setItem(USED, JSON.stringify([k, ...usedKeys().filter(x => x !== k)].slice(0, 10))); } catch (x) {} };
const tray = ts => `<div class="tray els">${ts.map(t => t.html).join("")}</div>`;
function elsHtml() {
  const q = ED.q.trim().toLowerCase(), every = () => Object.values(CATS).flatMap(c => c[1]());
  if (q) { const hit = every().filter(t => q.split(/\s+/).every(w => (t.name + " " + t.key + " " + (ALSO[t.key.split(":")[1]] || "")).toLowerCase().includes(w))); return hit.length ? tray(hit) : `<p class="muted small">Nothing called "${esc(ED.q)}". Try a simpler word, like heart, arrow or beach.</p>`; }
  if (ED.cat !== "all") return tray(CATS[ED.cat][1]()) + (ED.cat === "emoji" ? `<form class="row" data-sub="ownEmoji" style="flex-wrap:nowrap"><input aria-label="Any emoji" placeholder="Or type any emoji" autocomplete="off"><button class="btn icon" aria-label="Add emoji">${icon("plus")}</button></form>` : ED.cat === "stickers" && openStickers().length < STICK_KEYS.length ? `<p class="muted small">Grey ones unlock as you log days.</p>` : "");
  const used = usedKeys(), all = used.length ? every() : [], u = used.map(k => all.find(t => t.key === k)).filter(Boolean).slice(0, 5);
  return (u.length ? h3("Recently used") + tray(u) : "") + Object.entries(CATS).map(([k, [l, f]]) => h3(l, `<button type="button" class="see" data-act="elCat" data-id="${k}">See all</button>`) + tray(f().slice(0, k === "frames" || k === "textures" ? 5 : 10))).join("");
}
const myPhotos = () => { const s = new Map(), add = (id, at) => { if (id && (!s.has(id) || s.get(id) < at)) s.set(id, at); }; for (const p of [...list("pages"), ED.p]) { add(p.bgp, p.date || ""); for (const i of p.items || []) if (i.t === "photo") add(i.photo, p.date || ""); } for (const m of list("memories")) add(m.photo, m.id || ""); for (const l of list("logs")) add(l.photo, l.date || ""); return [...s].sort((a, b) => b[1].localeCompare(a[1])).map(x => x[0]).slice(0, 90); };
const PANES = {
  templates: () => ["Templates", `<p class="small muted">${isBoard() ? "A template lands beside what's already on your board." : "Your photos move into the template."} Tap a grey box to add a photo.</p>${h3("Arrange my photos")}<div class="chips">${[["grid", "Collage"], ["big", "One big"], ["strip", "Photo strip"]].map(([k, l]) => `<button type="button" class="chip" data-act="edLayout" data-id="${k}">${l}</button>`).join("")}<button type="button" class="chip" data-act="edShake">Scattered</button></div>${h3("Ready-made")}<div class="temps">${TEMPLATES.map(([n, bg, f], k) => `<button type="button" data-act="useTemplate" data-id="${k}">${sheet({ kind: "scrap", bg, items: f() })}<span>${n}</span></button>`).join("")}</div>`],
  els: () => ["Elements", `<input id="elq" type="search" aria-label="Search elements" placeholder="Search elements" value="${esc(ED.q)}" data-inp="elFind"><div class="chips slim">${[["all", "All"], ...Object.entries(CATS).map(([k, c]) => [k, c[0]])].map(([k, l]) => `<button type="button" class="chip" data-act="elCat" data-id="${k}" aria-pressed="${ED.cat === k}">${l}</button>`).join("")}</div><div id="elres">${elsHtml()}</div>`],
  text: () => ["Text", `${btn("edText", "Add a text box", { icon: "text", cls: "btn main" })}<button type="button" class="txb" style="font-size:26px;font-weight:700" data-act="addText" data-id="h">Add a heading</button><button type="button" class="txb" style="font-size:19px;font-weight:600" data-act="addText" data-id="s">Add a subheading</button><button type="button" class="txb" style="font-size:15px" data-act="addText" data-id="b">Add a little body text</button><div class="row">${btn("addDate", "Date stamp", { icon: "calendar", cls: "btn sm" })}${btn("addNote", "Sticky note", { icon: "edit", cls: "btn sm", id: "#ffd02e" })}</div>${h3("Text styles")}<div class="temps wideT">${COMBOS.map(([n, f], k) => `<button type="button" data-act="useCombo" data-id="${k}" aria-label="Add ${esc(n)}">${boardPic(f())}</button>`).join("")}</div>`],
  photos: () => { const ps = myPhotos(); return ["Photos", `${btn("edPhoto", "Upload photos", { icon: "photo", cls: "btn main" })}<p class="small muted">You can also drop photos on the ${isBoard() ? "board" : "page"}, or paste them.</p>${ps.length ? h3("From your journal") + `<div class="shots">${ps.map(id => `<button type="button" data-act="addShot" data-id="${esc(id)}" aria-label="Add this photo">${ph(id)}</button>`).join("")}</div>` : ""}`]; },
  paper: () => ["Paper", swatches("paper", ED.p.bg, BGS.map(x => x[0])) + anyColour("paperAny", ED.p.bg) + `<div id="pcol" data-for="paper"></div>` + h3("Pattern") + chips("pat", ED.p.pat || "none", Object.entries(PATS).map(([k, x]) => [k, x[0]])) + h3("Photo paper") + `<div class="row">${btn("paperPhoto", ED.p.bgp ? "Change photo" : "Use a photo", { icon: "photo", cls: "btn sm" })}${ED.p.bgp ? btn("paperSoft", ED.p.soft ? "Full colour" : "Soften", { icon: "draw", cls: "btn sm" }) + btn("paperNone", "Remove", { icon: "trash", cls: "btn sm" }) : ""}</div>`],
  pen: () => ["Draw", `<p class="small muted">Draw on the ${isBoard() ? "board" : "page"}. Close this panel to stop.</p>${chips("penKind", ED.pen.k, [["pen", "Pen"], ["marker", "Marker"], ["glow", "Highlighter"], ["rub", "Eraser"]])}${ED.pen.k === "rub" ? `<p class="small">Rub over a drawing to remove it. Photos and words are safe.</p>` : swatches("penColor", ED.pen.c, INKS) + anyColour("penAny", ED.pen.c) + `<label class="slide"><span>Thickness</span><input type="range" min=".3" max="6" step=".1" value="${ED.pen.sw}" data-inp="penSize"></label>`}`],
  cut: () => cutPane(),
  font: i => ["Font", `<div class="fonts">${FONTS.map(f => `<button type="button" style="font-family:${f[2]};font-weight:${f[3]}" data-act="iFont" data-id="${f[0]}" aria-pressed="${f[0] === fontOf(i.font)[0]}">${f[1]}</button>`).join("")}</div>`],
  effects: i => ["Effects", `<div class="fx">${[["none", "None"], ["label", "Label"], ["note", "Sticky note"], ["outline", "Outline"], ["shadow", "Shadow"], ["lift", "Lift"], ["glow", "Neon"], ["hollow", "Hollow"], ["echo", "Echo"]].map(([k, l]) => `<button type="button" data-act="iLook" data-id="${k}" aria-pressed="${(i.look || "none") === k}">${sheet({ kind: "scrap", bg: "#eceaf2", items: [{ t: "text", text: "Ag", font: i.font, s: 34, w: k === "note" ? 76 : 84, x: 50, y: 50, c: k === "note" ? "#ffd02e" : "#8a5cf0", look: k, id: "x", lh: 100, nh: 72 }] })}<span>${l}</span></button>`).join("")}</div>`],
  color: () => { const c = (sels().find(i => i.c) || {}).c; return ["Colour", swatches("iColor", c, INKS) + anyColour("iAny", c) + h3("On this " + (isBoard() ? "board" : "page")) + swatches("iColor", c, [...new Set([ED.p.bg, ...ED.p.items.map(i => i.c)].filter(x => x && colour(x, "") === x))].slice(0, 12)) + `<div id="pcol" data-for="iColor"></div>`]; },
  frame: i => ["Frame", `<div class="fx">${FRAMES.map(([k, l]) => `<button type="button" data-act="iFrame" data-id="${k}" aria-pressed="${frameOf(i) === k}">${boardPic([slot(50, 50, 60, ["round", "arch"].includes(k) ? 76 : 60, k)])}<span>${l}</span></button>`).join("")}</div>${i.f === "polaroid" ? `<input id="i-cap" aria-label="Caption" placeholder="Caption" value="${esc(i.cap)}" data-inp="iCap">` : ""}`],
  look: i => ["Photo look", `<div class="fx">${Object.entries(LOOKS).map(([k, l]) => `<button type="button" data-act="iLook" data-id="${k}" aria-pressed="${(i.look || "none") === k}">${boardPic([{ ...slot(50, 50, 60, 60), photo: i.photo, look: k }])}<span>${l[0]}</span></button>`).join("")}</div>`],
  crop: i => { const or = num(i.or, num(i.ratio, 1)); return ["Crop", chips("iCrop", i.crop || "full", [["full", "Full photo"], ["1", "Square"], ["1.6", "Wide"], ["0.7", "Tall"]]) + `<p class="small muted">Or drag the sides of the photo.</p>` + (or > num(i.ratio, 1) + .03 ? slideBar("px", "Move left or right", num(i.px, 50)) : or < num(i.ratio, 1) - .03 ? slideBar("py", "Move up or down", num(i.py, 50)) : "")]; },
  table: i => { const r = rowsIn(i); return ["Table", `<div class="tedit" style="grid-template-columns:repeat(${r[0].length},minmax(74px,1fr))">${r.map((x, y) => x.map((v, n) => `<input aria-label="Row ${y + 1}, column ${n + 1}" value="${esc(v)}" data-inp="tCell" data-y="${y}" data-x="${n}">`).join("")).join("")}</div><div class="row">${btn("tSize", "Row", { icon: "plus", cls: "btn sm", id: "r+" })}${btn("tSize", "Row", { icon: "minus", cls: "btn sm", id: "r-" })}${btn("tSize", "Column", { icon: "plus", cls: "btn sm", id: "c+" })}${btn("tSize", "Column", { icon: "minus", cls: "btn sm", id: "c-" })}</div>`]; },
  position: () => { const s = sels(), n = s.length; return ["Position", (n ? `<div class="two">${[["iUp", "Bring to front"], ["iFwd", "Forward"], ["iDown", "Send to back"], ["iBwd", "Backward"]].map(([a, l]) => btn(a, l, { cls: "btn sm" })).join("")}</div>${n > 1 || !isBoard() ? h3(n > 1 ? "Line them up" : "Line up with the page") + `<div class="two three">${[["l", "Left"], ["c", "Centre"], ["r", "Right"], ["t", "Top"], ["m", "Middle"], ["b", "Bottom"]].map(([k, l]) => btn("iLine", l, { id: k, cls: "btn sm" })).join("")}</div>` : ""}${n === 1 ? slideBar("r", "Turn", Math.round(num(s[0].r)), -180, 180) : ""}` : "") + h3("Layers") + `<div class="layers">${[...ED.p.items].reverse().map(i => `<button type="button" data-act="pickLayer" data-id="${esc(i.id)}" aria-pressed="${ED.sel.includes(i.id)}">${i.lock ? icon("lock", 15) : ""}<span>${esc(nameOf(i))}</span></button>`).join("") || `<p class="muted small">Nothing here yet.</p>`}</div>`]; }
};
const nameOf = i => i.t === "text" ? (i.text || "Words").slice(0, 40) : i.t === "el" ? ELS[i.k] ? ELS[i.k][0] : "Shape" : i.t === "emoji" ? i.k : ({ photo: i.photo ? "Photo" : "Empty photo", tape: "Tape", swatch: "Colour block", ink: "Drawing", table: "Table", tex: TEXTURES[i.k] + " texture" })[i.t] || i.k + " sticker";
const NEEDS = { font: i => i.t === "text", effects: i => i.t === "text", frame: i => i.t === "photo", look: i => i.t === "photo" && i.photo, crop: i => i.t === "photo" && i.photo, table: i => i.t === "table" };
function edPane() {
  const b = $("#insp"), i = edItem(); if (!b) return; if (NEEDS[ED.tool] && !(i && NEEDS[ED.tool](i)) || ED.tool === "color" && !sels().some(x => x.c)) ED.tool = ""; if (ED.tool === "pen" && !ED.pen) ED.tool = "";
  for (const r of $$(".rail button")) r.setAttribute("aria-pressed", r.dataset.id === ED.tool); const was = b.dataset.tool, top = b.scrollTop, hid = b.hidden; b.hidden = !ED.tool; b.dataset.tool = ED.tool;
  if (ED.tool) { const [t, html] = PANES[ED.tool](i); b.innerHTML = `<div class="phead"><h2>${t}</h2>${btn("edShut", "", { icon: "x", name: "Close panel", cls: "btn sm icon" })}</div>${html}`; b.scrollTop = was === ED.tool ? top : 0; if ($("#pcol")) photoColours(); } else b.innerHTML = "";
  if (hid !== b.hidden) edResize();
}
acts.edTool = e => { const k = e.dataset.id; stopTyping(); ED.tool = ED.tool === k ? "" : k; ED.pop = ""; if (k === "pen" && ED.tool) { ED.pen = { k: "pen", c: pageInk(ED.p), sw: .9 }; ED.sel = []; } else ED.pen = null; edDraw(); edUI(); };
acts.edShut = () => { ED.tool = ""; ED.pen = null; edDraw(); edUI(); };
acts.elFind = e => { ED.q = e.value; $("#elres").innerHTML = elsHtml(); }; acts.elCat = e => { ED.cat = e.dataset.id; ED.q = ""; edPane(); $("#insp").scrollTop = 0; };

// ---- The bar on top -------------------------------------------------------------------------------------------
const tb = (act, ic, label, o = {}) => `<button type="button" class="tb${o.word ? " word" : ""}" data-act="${act}"${o.id ? ` data-id="${o.id}"` : ""} aria-label="${label}" title="${label}"${o.on != null ? ` aria-pressed="${!!o.on}"` : ""}>${o.word ? label : o.html || icon(ic, 19)}</button>`;
function edBar() {
  const b = $("#tbar"), its = sels(), i = edItem(); if (!b) return; if (!its.length || ED.pen || its.every(x => x.lock)) { b.innerHTML = ""; ED.pop = ""; return; }
  const c = (its.find(x => x.c) || {}).c, tool = (k, l) => tb("tbTool", "", l, { word: 1, id: k, on: ED.tool === k }), dot = c ? tb("tbTool", "", "Colour", { id: "color", on: ED.tool === "color", html: `<i class="dot" style="background:${c}"></i>` }) : ""; let h = "";
  if (i && i.t === "text") h = `<button type="button" class="tb word font" data-act="tbTool" data-id="font" aria-label="Font">${fontOf(i.font)[1]}</button><span class="size">${tb("iSize", "minus", "Smaller", { id: "-" })}<input id="tsize" inputmode="numeric" aria-label="Text size" value="${Math.round(num(i.s, 6) * 5)}" data-inp="iSizeTo">${tb("iSize", "plus", "Bigger", { id: "+" })}</span>${dot}` + [["b", "<b>B</b>", "Bold", weightOf(i) > 500], ["i", "<i class='em'>I</i>", "Italic", i.i], ["u", "<u>U</u>", "Underline", i.u], ["st", "<s>S</s>", "Strike through", i.st], ["up", "<span>aA</span>", "Capitals", i.up]].map(([k, t, l, on]) => tb("iTog", "", l, { id: k, html: t, on })).join("") + tb("iAlign", "al_" + (i.al || "center"), "Line up: " + ({ left: "left", right: "right" }[i.al] || "middle")) + tb("iList", "list", "List", { on: i.li }) + tb("tbPop", "space", "Spacing", { id: "space", on: ED.pop === "space" }) + tool("effects", "Effects");
  else if (i && i.t === "photo") h = (i.photo ? tb("iSwap", "", "Replace", { word: 1 }) : tb("iSwap", "", "Add photo", { word: 1 })) + tool("frame", "Frame") + (i.photo ? tool("look", "Look") + tool("crop", "Crop") + tb("iCut", "", i.cutOf ? "Fix cut-out" : "Cut out", { word: 1 }) + tb("iFlip", "flip", "Flip") + tb("iPalette", "", "Colours", { word: 1 }) + tb("iPaper", "", "Use as paper", { word: 1 }) : "");
  else h = dot + (i && i.t === "el" && SHAPES[i.k] ? tb("iFill", "", i.o ? "Fill in" : "Outline only", { word: 1 }) : "") + (i && i.t === "table" ? tool("table", "Edit table") + `<span class="size">${tb("iSize", "minus", "Smaller text", { id: "-" })}${tb("iSize", "plus", "Bigger text", { id: "+" })}</span>` : "");
  if (its.length > 1) h += its.every(x => x.g && x.g === its[0].g) ? tb("iUngroup", "", "Ungroup", { word: 1 }) : tb("iGroup", "", "Group", { word: 1 });
  h += tb("tbPop", "", "See-through", { id: "op", on: ED.pop === "op", html: `<i class="checker"></i>` }) + tool("position", "Position"); const bar = $(".tbars", b), x = bar ? bar.scrollLeft : 0;
  b.innerHTML = `<div class="tbars" role="toolbar" aria-label="Change what's selected">${h}</div>${ED.pop === "op" ? `<div class="pop">${slideBar("op", "See-through", 100 - num(its[0].op, 100), 0, 90)}</div>` : ED.pop === "space" && i && i.t === "text" ? `<div class="pop">${slideBar("ls", "Letter spacing", num(i.ls), -10, 80)}${slideBar("lh", "Line spacing", num(i.lh, 110), 70, 250)}</div>` : ""}`; $(".tbars", b).scrollLeft = x;
}
const edUI = () => { edBar(); edPane(); };
acts.tbTool = e => { const k = e.dataset.id; ED.tool = ED.tool === k ? "" : k; ED.pop = ""; edUI(); }; acts.tbPop = e => { ED.pop = ED.pop === e.dataset.id ? "" : e.dataset.id; edBar(); };

// ---- Adding things --------------------------------------------------------------------------------------------
const addAs = f => e => { remember(e); return edAdd(...[].concat(f(e.dataset ? e.dataset.id : "", e))); };
acts.addSticker = addAs(k => ({ t: "sticker", k, w: 20, x: 50 + jig(20), y: midY() + jig(20), r: jig(30) })); acts.addEmoji = addAs(k => ({ t: "emoji", k, w: 16, x: 50 + jig(20), y: midY() + jig(20), r: jig(16) }));
acts.ownEmoji = f => { const i = $("input", f), t = i.value.trim(), k = t && window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(t)][0].segment : [...t].slice(0, 2).join(""); if (k) { i.value = ""; acts.addEmoji({ dataset: { id: k } }); } };
acts.addEl = addAs((k, e) => { const H = elH(k), w = LINES[k] ? 40 : H > 100 ? 14 : 24; return { t: "el", k, c: LINES[k] ? pageInk(ED.p) : e.dataset.c, w, h: w * H / 100, x: 50 + jig(12), y: midY() + jig(12) }; });
acts.addTape = addAs(v => ({ t: "tape", k: v.slice(0, -7), c: v.slice(-7), w: 34, h: 5.5, r: jig(20) })); acts.addTex = addAs(k => ({ t: "tex", k, c: pageInk(ED.p), w: 70, h: 52, op: 60 }));
acts.addFrame = addAs(k => { const m = k.slice(0, 2) === "m-" ? elH(k.slice(2)) / 100 : 1; return slot(50, midY(), 40, k === "arch" ? 50 : 40 * m, k); }); acts.addGrid = addAs(n => { const g = uid(); return gridCells(+n).map(i => ({ ...i, y: i.y - 37.5 + midY(), g })); });
acts.addNote = e => { remember(e); const [i] = edAdd({ t: "text", text: "", font: "Caveat", look: "note", c: e.dataset.id, s: 5.5, w: 32, r: jig(6) }); editText(i); }; acts.addTable = addAs(() => ({ t: "table", rows: [["Plan", "When"], ["", ""], ["", ""]], c: "#ffd02e", s: 3.4, w: 60 })); acts.addSwatch = addAs(() => ({ t: "swatch", c: pick(COLORS), w: 18, h: 18 }));
acts.edText = () => { const [i] = edAdd({ t: "text", text: "", font: "Caveat", s: 9, w: 60, c: pageInk(ED.p) }); editText(i); };
acts.addText = e => { const [i] = edAdd({ t: "text", font: "Familjen", c: pageInk(ED.p), w: 60, ...{ h: { text: "Heading", s: 11 }, s: { text: "Subheading", s: 6.4 }, b: { text: "A little body text", s: 3.6, b: false } }[e.dataset.id] }); editText(i); };
acts.addDate = () => edAdd({ t: "text", text: fmt(isBoard() ? today() : ED.p.date || today(), { month: "short", day: "numeric", year: "numeric" }), font: "Elite", look: "label", c: "#ffd02e", s: 4.5, w: 38, r: jig(8) });
acts.useCombo = e => { const g = uid(); edAdd(...COMBOS[e.dataset.id][1]().map(i => ({ ...i, y: i.y - 20 + midY(), g }))); };
acts.useTemplate = e => {
  const [name, bg, f] = TEMPLATES[e.dataset.id], g = uid(), its = f().map(i => ({ id: uid(), ...i })), had = ED.p.items; if (narrow()) ED.tool = "";
  if (!isBoard()) {
    const ps = had.filter(i => i.t === "photo" && i.photo); edChange(() => { for (const s of its) if (s.t === "photo" && ps.length) fillSlot(s, ps.shift()); ED.p.items = [...its, ...ps.map((p, n) => ({ ...p, w: 18, r: jig(8), x: 12 + n % 5 * 19, y: 113 - Math.floor(n / 5) * 16 }))]; ED.p.bg = bg; ED.p.pat = "none"; ED.p.bgp = ""; ED.sel = []; }); edUI();
    if (had.length) toast(`${name} replaced your page. Your photos moved in.`, { undo: () => ED.p && acts.edUndo() }); return;
  }
  const b = had.length ? boxOf(had) : null, dx = b ? b[2] + 8 : 0, dy = b ? b[1] : 0, all = [{ id: uid(), ...block(50, 62.5, 100, 125, bg) }, ...its].map(i => ({ ...i, x: i.x + dx, y: i.y + dy, g })); edChange(() => { ED.p.items.push(...all); ED.sel = []; }); edUI(); ED.v.auto = !b; fitBox(boxOf(all));
};
const fillSlot = (s, p) => { s.photo = p.photo; s.or = num(p.or, num(p.ratio, 1)); s.px = s.py = null; if (p.cap) s.cap = p.cap; if (s.crop === "full" || !s.crop) { s.ratio = s.or; } return s; };
function placePhotos(ps, at) {
  const i = edItem(); if (ps.length === 1 && i && i.t === "photo" && !i.photo && !i.lock) { edChange(() => fillSlot(i, ps[0])); return edUI(); }
  const n = ps.length, b = isBoard(), cols = Math.ceil(Math.sqrt(n * (b ? 1.6 : .9))), w = n === 1 ? b ? 44 : 54 : Math.min(40, 88 / cols), rows = Math.ceil(n / cols), got = edAdd(...ps.map((p, k) => ({ t: "photo", photo: p.photo, ratio: p.ratio, f: b ? "plain" : "polaroid", cap: "", w, x: n === 1 ? 50 : 50 + (k % cols - (cols - 1) / 2) * (w + 3), y: midY() + (Math.floor(k / cols) - (rows - 1) / 2) * (w + 3), r: b ? 0 : jig(10) })));
  if (at && n === 1) { got[0].x = at[0]; got[0].y = at[1]; edDraw(); } if (n > 1) { ED.sel = got.map(x => x.id); selBox(); edUI(); }
}
acts.edPhoto = async () => { const p = ED.p, ps = await pickPhotos(true); if (ps.length && ED.p === p) placePhotos(ps); };
acts.addShot = async e => { const id = e.dataset.id, p = ED.p, u = await photoUrl(id), im = u && await loadImg(u); if (!im) return toast("That photo isn't on this device yet."); if (ED.p === p) placePhotos([{ photo: id, ratio: im.width / im.height }]); };
acts.iSwap = async () => { const i = edItem(), p = ED.p, [n] = await pickPhotos(); if (!n || ED.p !== p || !p.items.includes(i)) return; edChange(() => { fillSlot(i, n); delete i.cutOf; }); edUI(); };
async function dropFiles(files, at) { const p = ED.p, ps = []; for (const f of files) if (/^image\//.test(f.type)) { const x = await savePhoto(f); if (x) ps.push(x); } if (ps.length && ED.p === p) placePhotos(ps, at); }

// ---- Changing what's selected ----------------------------------------------------------------------------------
const each = f => edChange(() => sels().forEach(f)), then = f => e => { f(e); edUI(); };
acts.iColor = then(e => each(i => { if (i.c) i.c = e.dataset.id; })); acts.iAny = e => { slide(e, () => sels().forEach(i => { if (i.c) i.c = e.value; })); edBar(); };
acts.iFont = then(e => each(i => { i.font = e.dataset.id; delete i.b; })); acts.iLook = then(e => each(i => { i.look = e.dataset.id; })); acts.iFrame = then(e => each(i => { i.f = e.dataset.id; })); acts.iCap = e => slide(e, () => { edItem().cap = e.value; });
acts.iTog = then(e => each(i => { const k = e.dataset.id; i[k] = k === "b" ? weightOf(i) <= 500 : !i[k]; })); acts.iAlign = then(() => each(i => { i.al = { left: "center", right: "left" }[i.al] || "right"; })); acts.iList = then(() => each(i => { i.li = i.li === "dot" ? "num" : i.li ? "" : "dot"; if (i.li) i.al = "left"; }));
acts.iSize = then(e => each(i => { i.s = Math.max(.4, num(i.s, 6) * (e.dataset.id === "+" ? 1.12 : 1 / 1.12)); })); acts.iSizeTo = e => { const n = parseFloat(e.value); if (n > 0) slide(e, () => sels().forEach(i => { i.s = Math.min(400, n / 5); })); };
acts.iNum = e => slide(e, () => sels().forEach(i => { const k = e.dataset.k; i[k] = k === "op" ? 100 - e.value : +e.value; }));
acts.iFill = then(() => each(i => { i.o = !i.o; })); acts.iFlip = () => each(i => { i.flip = !i.flip; }); acts.iCrop = then(e => each(i => { const k = e.dataset.id; i.or = num(i.or, num(i.ratio, 1)); i.ratio = k === "full" ? i.or : +k; i.crop = k; }));
acts.iLock = then(() => { const on = !sels().every(i => i.lock); each(i => { i.lock = on; }); }); acts.iDel = then(() => edChange(() => { ED.p.items = ED.p.items.filter(i => !ED.sel.includes(i.id) || i.lock); ED.sel = []; }));
function pasteItems(its, d = 5) { const g = {}; its = its.map(({ id, lock, ...i }) => ({ ...copy(i), id: uid(), x: i.x + d, y: i.y + d, ...(i.g ? { g: g[i.g] = g[i.g] || uid() } : {}) })); edChange(() => { ED.p.items.push(...its); ED.sel = its.map(i => i.id); }); edUI(); }
acts.iCopy = () => pasteItems(sels()); acts.iGroup = then(() => { const g = uid(); each(i => { i.g = g; }); }); acts.iUngroup = then(() => each(i => { delete i.g; }));
const reorder = f => then(() => edChange(() => { ED.p.items = f(ED.p.items, i => ED.sel.includes(i.id)); }));
acts.iUp = reorder((a, s) => [...a.filter(i => !s(i)), ...a.filter(s)]); acts.iDown = reorder((a, s) => [...a.filter(s), ...a.filter(i => !s(i))]);
acts.iFwd = reorder((a, s) => { a = [...a]; for (let n = a.length - 2; n >= 0; n--) if (s(a[n]) && !s(a[n + 1])) [a[n], a[n + 1]] = [a[n + 1], a[n]]; return a; }); acts.iBwd = reorder((a, s) => { a = [...a]; for (let n = 1; n < a.length; n++) if (s(a[n]) && !s(a[n - 1])) [a[n], a[n - 1]] = [a[n - 1], a[n]]; return a; });
acts.iLine = then(e => { const k = e.dataset.id, its = sels(), B = its.length > 1 ? boxOf(its) : [0, 0, 100, PAGE_H]; each(i => { const b = boxOf([i]); if (k === "l") i.x += B[0] - b[0]; if (k === "r") i.x += B[2] - b[2]; if (k === "c") i.x = (B[0] + B[2]) / 2; if (k === "t") i.y += B[1] - b[1]; if (k === "b") i.y += B[3] - b[3]; if (k === "m") i.y = (B[1] + B[3]) / 2; }); });
acts.pickLayer = e => { ED.sel = [e.dataset.id]; selBox(); edUI(); };
acts.tCell = e => slide(e, () => { const i = edItem(); i.rows = rowsIn(i); i.rows[e.dataset.y][e.dataset.x] = e.value; }); acts.tSize = then(e => each(i => { const r = rowsIn(i), k = e.dataset.id; if (k === "r+" && r.length < 30) r.push(r[0].map(() => "")); if (k === "r-" && r.length > 1) r.pop(); if (k === "c+" && r[0].length < 10) r.forEach(x => x.push("")); if (k === "c-" && r[0].length > 1) r.forEach(x => x.pop()); i.rows = r; }));
// Paper
acts.paper = then(e => edChange(() => { ED.p.bg = e.dataset.id; })); acts.pat = then(e => edChange(() => { ED.p.pat = e.dataset.id; })); acts.paperAny = e => slide(e, () => { ED.p.bg = e.value; });
acts.paperPhoto = async () => { const q = ED.p, [p] = await pickPhotos(); if (!p || ED.p !== q) return; edChange(() => { q.bgp = p.photo; }); edUI(); }; acts.paperSoft = then(() => edChange(() => { ED.p.soft = !ED.p.soft; })); acts.paperNone = then(() => edChange(() => { ED.p.bgp = ""; }));
acts.iPaper = then(() => { const i = edItem(); edChange(() => { ED.p.bgp = i.photo; ED.p.items = ED.p.items.filter(x => x !== i); ED.sel = []; }); ED.tool = "paper"; });
// The main colours in a photo, so a board's palette can come from its pictures.
const palMade = {};
async function paletteOf(id) {
  if (palMade[id]) return palMade[id]; const u = await photoUrl(id), im = u && await loadImg(u); if (!im) return []; const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = 48; g.drawImage(im, 0, 0, 48, 48); const d = g.getImageData(0, 0, 48, 48).data, m = {};
  for (let n = 0; n < d.length; n += 4) { if (d[n + 3] < 200) continue; const k = (d[n] >> 5) + "," + (d[n + 1] >> 5) + "," + (d[n + 2] >> 5), q = m[k] = m[k] || [0, 0, 0, 0]; q[0] += d[n]; q[1] += d[n + 1]; q[2] += d[n + 2]; q[3]++; }
  const out = []; for (const q of Object.values(m).map(q => [q[0] / q[3], q[1] / q[3], q[2] / q[3], q[3] * (1 + (Math.max(q[0], q[1], q[2]) - Math.min(q[0], q[1], q[2])) / q[3] / 90)]).sort((a, b) => b[3] - a[3])) if (out.every(o => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) > 52) && out.push(q) === 5) break;
  return palMade[id] = out.map(q => "#" + q.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, "0")).join(""));
}
async function photoColours() { const s = new Set(), ids = [...new Set(ED.p.items.filter(i => i.photo).map(i => i.photo))].slice(0, 6); for (const id of ids) (await paletteOf(id)).slice(0, 4).forEach(c => s.add(c)); const b = $("#pcol"); if (b && s.size) b.innerHTML = h3("From your photos") + swatches(b.dataset.for, "", [...s].slice(0, 18)); }
acts.iPalette = async () => { const i = edItem(), cs = await paletteOf(i.photo), g = uid(); if (!cs.length || !ED.p || !ED.p.items.includes(i)) return; const w = i.w / cs.length, B = boxOf([i]); edChange(() => { const add = cs.map((c, n) => ({ id: uid(), ...block(i.x - i.w / 2 + w * (n + .5), B[3] + w * .6, w, w, c), g })); ED.p.items.push(...add); ED.sel = add.map(x => x.id); }); edUI(); };

// ---- Layouts: each photo gets a cell [x, y, w, h], and is cropped to fill it ---------------------------------------
const rowsOf = (n, x, y, w, h, g) => { const rows = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * h / w)))), out = []; let left = n; for (let r = 0; r < rows; r++) { const k = Math.floor(left / (rows - r)), ch = (h - g * (rows - 1)) / rows, cw = (w - g * (k - 1)) / k; left -= k; for (let c = 0; c < k; c++) out.push([x + c * (cw + g), y + r * (ch + g), cw, ch]); } return out; };
function cells(kind, n, H, top) {
  const m = 3, g = 2, w = 100 - 2 * m, h = H - m - top, tall = h > w;
  if (kind === "strip") return Array.from({ length: n }, (_, i) => { if (tall) { const ch = (h - g * (n - 1)) / n, cw = Math.min(w, ch * 1.4); return [50 - cw / 2, top + i * (ch + g), cw, ch]; } const cw = (w - g * (n - 1)) / n, ch = Math.min(h, cw * 1.4); return [m + i * (cw + g), top + (h - ch) / 2, cw, ch]; });
  if (kind === "big" && n > 1) return tall ? [[m, top, w, h * .64], ...rowsOf(n - 1, m, top + h * .64 + g, w, h * .36 - g, g)] : [[m, top, w * .62, h], ...rowsOf(n - 1, m + w * .62 + g, top, w * .38 - g, h, g)];
  return rowsOf(n, m, top, w, h, g);
}
const loose = () => { const s = sels().filter(i => i.t === "photo" && !i.lock); return s.length > 1 ? s : ED.p.items.filter(i => i.t === "photo" && !i.lock && (!i.g || !isBoard())); };
// On a board the photos keep their place: the new arrangement is centred where they already are.
const region = (ps, H) => { if (!isBoard()) return { k: 1, x: 0, y: 0 }; const B = boxOf(ps), k = Math.max(.6, Math.sqrt(ps.length / 5)); return { k, x: (B[0] + B[2]) / 2 - 50 * k, y: (B[1] + B[3]) / 2 - H / 2 * k }; };
acts.edLayout = e => {
  const ps = loose(), H = isBoard() ? 75 : PAGE_H; if (!ps.length) return toast("Add some photos first."); const q = region(ps, H);
  const top = isBoard() ? 3 : Math.max(3, ...ED.p.items.filter(i => i.t === "text" && i.y < H * .2).map(i => Math.min(H * .32, i.y + itemH(i) / 2 + 2))); // words near the top keep their space
  edChange(() => { cells(e.dataset.id, ps.length, H, top).forEach(([x, y, w, h], n) => { const i = ps[n]; i.or = num(i.or, num(i.ratio, 1)); Object.assign(i, { x: q.x + (x + w / 2) * q.k, y: q.y + (y + h / 2) * q.k, w: w * q.k, ratio: w / h, r: 0, f: "plain", crop: "cell" }); }); const low = i => i.lock && i.t !== "text"; ED.p.items = [...ED.p.items.filter(low), ...ps, ...ED.p.items.filter(i => !ps.includes(i) && !low(i))]; }); if (ED.v.auto) fitAll();
};
acts.edShake = () => { const ps = loose(), H = isBoard() ? 75 : PAGE_H, n = ps.length; if (!n) return toast("Add some photos first."); const q = region(ps, H), cols = Math.max(1, Math.round(Math.sqrt(n * 100 / H))), rows = Math.ceil(n / cols); edChange(() => [...ps].sort(() => Math.random() - .5).forEach((i, k) => { i.x = q.x + ((k % cols + .5) * 100 / cols + jig(8)) * q.k; i.y = q.y + ((Math.floor(k / cols) + .5) * H / rows + jig(8)) * q.k; i.r = jig(isBoard() ? 10 : 18); })); if (ED.v.auto) fitAll(); };
// Pen
const PENS = { pen: [.9, 100], marker: [2.4, 100], glow: [4.5, 40], rub: [2, 100] };
acts.penKind = e => { ED.pen.k = e.dataset.id; ED.pen.sw = PENS[ED.pen.k][0]; if (ED.pen.k === "glow") ED.pen.c = "#ffd02e"; edPane(); }; acts.penColor = e => { ED.pen.c = e.dataset.id; edPane(); }; acts.penAny = e => { ED.pen.c = e.value; }; acts.penSize = e => { ED.pen.sw = +e.value; };
const rubAt = (x, y, r) => i => { if (i.t !== "ink" || i.lock) return false; const a = -num(i.r) * Math.PI / 180, dx = x - i.x, dy = y - i.y, lx = dx * Math.cos(a) - dy * Math.sin(a) + i.w / 2, ly = dx * Math.sin(a) + dy * Math.cos(a) + i.h / 2; return i.p.some((p, n) => { const q = i.p[n + 1] || p, vx = q[0] - p[0], vy = q[1] - p[1], t = Math.max(0, Math.min(1, ((lx - p[0]) * vx + (ly - p[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(lx - p[0] - vx * t, ly - p[1] - vy * t) < r + num(i.sw, 1) / 2; }); };

// ---- Hands on the stage -------------------------------------------------------------------------------------------
AFTER.editor = () => {
  const st = $("#stage"), pts = new Map(); let d = null, pinch = null; scrollTo(0, 0); edDraw(); edUI(); edResize(); document.fonts.ready.then(() => { if (ED.p && !ED.edit && $("#stage") === st) { measure(); edResize(); } });
  const local = e => { const r = st.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, unit = ([x, y]) => [(x - ED.v.x) / ED.v.u, (y - ED.v.y) / ED.v.u], at = e => unit(local(e));
  const pickUp = id => { const i = ED.p.items.find(x => x.id === id); return i.g ? ED.p.items.filter(x => x.g === i.g).map(x => x.id) : [id]; };
  const choose = ids => { ED.sel = ids; ED.pop = ""; selBox(); edUI(); };
  const begin = its => { d.its = its; d.o = copy(its); d.box = boxOf(its); d.before = snap(); };
  function lines() { const xs = [], ys = []; if (!isBoard()) { xs.push(0, 50, 100); ys.push(0, PAGE_H / 2, PAGE_H); } for (const i of ED.p.items.filter(i => !ED.sel.includes(i.id)).slice(-80)) { const b = boxOf([i]); xs.push(b[0], (b[0] + b[2]) / 2, b[2]); ys.push(b[1], (b[1] + b[3]) / 2, b[3]); } return [xs, ys]; }
  const guide = (gx, gy) => { const g = $("#stage .guides"), v = ED.v; if (g) g.innerHTML = (gx != null ? `<i style="left:${v.x + gx * v.u}px;top:0;bottom:0;width:1px"></i>` : "") + (gy != null ? `<i style="top:${v.y + gy * v.u}px;left:0;right:0;height:1px"></i>` : ""); };
  const redraw = its => { for (const i of its) { const el = nodeOf(i); if (!el) continue; const t = document.createElement("template"); t.innerHTML = itemHtml(i, ED.p.items.indexOf(i)); el.replaceWith(t.content.firstChild); } measure(); selBox(); };
  st.onpointerdown = e => {
    if (e.target.closest(".qbar") || ED.edit && e.target.closest(".typing")) return; stopTyping(); const L = local(e), [x, y] = unit(L); pts.set(e.pointerId, L); ED.typing = null; ED.tap = null;
    if (pts.size === 2) { if (d && d.before && d.moved) edBackTo(d.before); if (d && d.line) d.line.parentNode.remove(); d = null; const [a, b] = [...pts.values()]; pinch = { l: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; return; }
    if (e.button > 1) return; try { st.setPointerCapture(e.pointerId); } catch (x) {} const pan = () => ({ pan: L, vx: ED.v.x, vy: ED.v.y }); st.focus({ preventScroll: true }); if (e.button === 1) { e.preventDefault(); d = pan(); return; }
    if (ED.pen) {
      const k = spot().k; if (ED.pen.k === "rub") { d = { rub: ED.pen.sw * k / 2 + .6 * k, before: snap() }; return st.onpointermove(e); }
      d = { ink: [[x, y]], sw: ED.pen.sw * k }; const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.style.cssText = `position:absolute;inset:0;width:100%;height:100%;z-index:998;opacity:${PENS[ED.pen.k][1] / 100}`; s.innerHTML = `<polyline fill="none" stroke="${ED.pen.c}" stroke-width="${d.sw * ED.v.u}" stroke-linecap="round" stroke-linejoin="round"/>`; st.append(s); d.line = s.firstChild; return;
    }
    const h = e.target.closest("[data-h]"), el = e.target.closest("[data-i]"), i = el && ED.p.items.find(q => q.id === el.dataset.i);
    if (h) { d = { h: h.dataset.h, x, y }; begin(sels()); d.H = itemH(d.its[0]); return; }
    if (i) {
      const had = ED.sel.includes(i.id);
      if (e.shiftKey) { const ids = pickUp(i.id); choose(had ? ED.sel.filter(q => !ids.includes(q)) : [...new Set([...ED.sel, ...ids])]); return; }
      if (!had) choose(pickUp(i.id)); d = i.lock ? pan() : { x, y }; d.hit = i; d.had = had; if (!i.lock) { begin(sels().filter(q => !q.lock)); d.snap = lines(); } return;
    }
    d = e.shiftKey ? { rope: [x, y] } : { ...pan(), empty: 1 };
  };
  st.onpointermove = e => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, local(e));
    if (pinch && pts.size >= 2) { const [a, b] = [...pts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; ED.v.x += m[0] - pinch.m[0]; ED.v.y += m[1] - pinch.m[1]; zoomAt(l / (pinch.l || 1), m[0], m[1]); pinch = { l, m }; return; }
    if (!d) return; const L = local(e), [x, y] = unit(L), v = ED.v;
    if (d.pan) { if (!d.moved && Math.hypot(L[0] - d.pan[0], L[1] - d.pan[1]) < 4) return; d.moved = true; v.x = d.vx + L[0] - d.pan[0]; v.y = d.vy + L[1] - d.pan[1]; v.auto = false; return setView(); }
    if (d.rub) { const hit = ED.p.items.filter(rubAt(x, y, d.rub)); if (hit.length) { d.moved = true; ED.p.items = ED.p.items.filter(i => !hit.includes(i)); edDraw(); } return; }
    if (d.ink) { const l = d.ink[d.ink.length - 1]; if (Math.hypot(x - l[0], y - l[1]) * v.u > 2.5) d.ink.push([x, y]); d.line.setAttribute("points", d.ink.map(p => `${v.x + p[0] * v.u},${v.y + p[1] * v.u}`).join(" ")); return; }
    if (d.rope) { const g = $("#stage .guides"), a = d.rope; d.to = [x, y]; g.innerHTML = `<b style="left:${v.x + Math.min(a[0], x) * v.u}px;top:${v.y + Math.min(a[1], y) * v.u}px;width:${Math.abs(x - a[0]) * v.u}px;height:${Math.abs(y - a[1]) * v.u}px"></b>`; return; }
    let dx = x - d.x, dy = y - d.y; if (!d.moved && Math.hypot(dx, dy) * v.u < 4) return; d.moved = true;
    if (!d.h) {
      if (d.snap && !e.altKey) { const near = (vals, a) => { let best = null; for (const p of vals) for (const q of a) { const k = q - p; if (Math.abs(k) * v.u < 6 && (!best || Math.abs(k) < Math.abs(best[0]))) best = [k, q]; } return best; }, B = d.box, gx = near([B[0] + dx, (B[0] + B[2]) / 2 + dx, B[2] + dx], d.snap[0]), gy = near([B[1] + dy, (B[1] + B[3]) / 2 + dy, B[3] + dy], d.snap[1]); if (gx) dx += gx[0]; if (gy) dy += gy[0]; guide(gx && gx[1], gy && gy[1]); }
      d.its.forEach((i, n) => { i.x = d.o[n].x + dx; i.y = d.o[n].y + dy; if (!isBoard()) { i.x = Math.max(0, Math.min(100, i.x)); i.y = Math.max(0, Math.min(PAGE_H, i.y)); } const el = nodeOf(i); if (el) { el.style.left = i.x + "cqw"; el.style.top = i.y + "cqw"; } }); return selBox();
    }
    const o = d.o[0], i = d.its[0];
    if (d.h === "rot") { let r = num(o.r) + (Math.atan2(y - o.y, x - o.x) - Math.atan2(d.y - o.y, d.x - o.x)) * 180 / Math.PI; r = (r + 540) % 360 - 180; if (e.shiftKey) r = Math.round(r / 15) * 15; else if (Math.abs(r % 90) < 3 || Math.abs(r % 90) > 87) r = Math.round(r / 90) * 90; i.r = r; return redraw([i]); }
    // Resizing keeps the opposite corner or side where it is.
    const hx = d.h.includes("e") ? 1 : d.h.includes("w") ? -1 : 0, hy = d.h.includes("s") ? 1 : d.h.includes("n") ? -1 : 0;
    if (d.its.length > 1) { const B = d.box, w = B[2] - B[0], h = B[3] - B[1], ax = hx > 0 ? B[0] : B[2], ay = hy > 0 ? B[1] : B[3], k = Math.max(.05, ((x - d.x + hx * w) * hx * w + (y - d.y + hy * h) * hy * h + 0 * (ax + ay)) / (w * w + h * h)); d.its.forEach((i, n) => { scaleBy(i, d.o[n], k); i.x = ax + (d.o[n].x - ax) * k; i.y = ay + (d.o[n].y - ay) * k; }); return redraw(d.its); }
    const a = num(o.r) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), w = num(o.w, 20), h = d.H, mx = dx * cs + dy * sn, my = -dx * sn + dy * cs; let W = w, Hh = h;
    if (hx && hy) { const k = Math.max(2 / Math.max(w, h), ((w * hx + mx) * hx * w + (h * hy + my) * hy * h) / (w * w + h * h)); scaleBy(i, o, k); i.w = W = w * k; Hh = h * k; if (i.t === "photo") Hh = itemH(i); }
    else if (hx) { W = Math.max(1, w + mx * hx); i.w = W; if (i.t === "photo") { i.or = num(o.or, num(o.ratio, 1)); i.ratio = W / h; i.crop = "cell"; } else if (i.t === "swatch" && o.h == null) i.h = h; }
    else { Hh = Math.max(1, h + my * hy); if (i.t === "photo") { i.or = num(o.or, num(o.ratio, 1)); i.ratio = w / Hh; i.crop = "cell"; } else i.h = Hh; }
    if (i.t === "text" || i.t === "table") { i.x = o.x; i.y = o.y; redraw([i]); Hh = itemH(i); } const sx = hx * (W - w) / 2, sy = (hy || (Hh !== h ? 1 : 0)) * (Hh - h) / 2; i.x = o.x + sx * cs - sy * sn; i.y = o.y + sx * sn + sy * cs; redraw([i]);
  };
  const end = e => {
    pts.delete(e.pointerId); if (pinch) { if (pts.size < 2) pinch = null; return; } const q = d; d = null; if (!q) return; guide();
    if (q.ink) { const xs = q.ink.map(p => p[0]), ys = q.ink.map(p => p[1]), a = Math.min(...xs), b = Math.min(...ys), w = Math.max(.1, Math.max(...xs) - a), h = Math.max(.1, Math.max(...ys) - b), r2 = n => Math.round(n * 100) / 100; if (q.ink.length === 1) q.ink.push([q.ink[0][0] + .01, q.ink[0][1]]); edChange(() => ED.p.items.push({ id: uid(), t: "ink", x: a + w / 2, y: b + h / 2, w, h, r: 0, c: ED.pen.c, sw: q.sw, op: PENS[ED.pen.k][1], p: q.ink.map(p => [r2(p[0] - a), r2(p[1] - b)]) })); return; }
    if (q.rope) { if (q.to) { const B = [Math.min(q.rope[0], q.to[0]), Math.min(q.rope[1], q.to[1]), Math.max(q.rope[0], q.to[0]), Math.max(q.rope[1], q.to[1])]; choose([...new Set(ED.p.items.filter(i => { const b = boxOf([i]); return !i.lock && b[0] < B[2] && b[2] > B[0] && b[1] < B[3] && b[3] > B[1]; }).flatMap(i => pickUp(i.id)))]); } return; }
    if (q.moved && q.before) { edPush(q.before); edSave(); edBar(); return; } if (q.moved) return; if (q.empty) { if (ED.sel.length) choose([]); return; }
    // A second tap on something already selected opens it: words to type, an empty slot to fill, one thing inside a group.
    const i = q.hit; if (i && q.had && !i.lock && e.type === "pointerup") ED.tap = () => { if (i.t === "photo" && !i.photo) { ED.sel = [i.id]; selBox(); edUI(); return acts.iSwap(); } if (ED.sel.length > 1) return choose([i.id]); if (i.t === "text") editText(i); else if (i.t === "table") { ED.tool = "table"; edUI(); } };
  };
  st.onpointerup = st.onpointercancel = end; st.onclick = () => { const f = ED.tap; ED.tap = null; if (f) f(); };
  st.ondblclick = e => { const el = document.elementFromPoint(e.clientX, e.clientY), t = el && el.closest("[data-i]"), i = t && ED.p.items.find(q => q.id === t.dataset.i); if (i && i.t === "text" && !ED.edit && !ED.pen) editText(i); };
  st.onwheel = e => { e.preventDefault(); const k = e.deltaMode ? 30 : 1; if (e.ctrlKey || e.metaKey) { const [x, y] = local(e); return zoomAt(Math.exp(-e.deltaY * k * .004), x, y); } ED.v.x -= (e.shiftKey ? e.deltaY : e.deltaX) * k; ED.v.y -= (e.shiftKey ? 0 : e.deltaY) * k; ED.v.auto = false; setView(); };
  st.ondragover = e => { if ([...e.dataTransfer.types].includes("Files")) e.preventDefault(); }; st.ondrop = e => { if (e.dataTransfer.files.length) { e.preventDefault(); dropFiles([...e.dataTransfer.files], at(e)); } };
};
// Leaving the words redraws the bar and panel. Without this, the button under the finger would be replaced before its tap lands.
addEventListener("mousedown", e => { if (!ED.edit || !e.target.closest(".cv") || e.target.closest("#stage")) return; const f = e.target.closest("input"); e.preventDefault(); if (f) { stopTyping(); const g = f.id && document.getElementById(f.id); if (g) { g.focus(); g.select(); } } }, true);
addEventListener("click", e => { if (ED.edit && e.target.closest(".cv") && !e.target.closest("#stage")) stopTyping(); }, true);
const inField = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(range|color|checkbox)$/.test(t.type));
addEventListener("keydown", e => {
  if (!V.page || !ED.p || !$("#stage") || $("#dlg").open) return; if (ED.edit) { if (e.key === "Escape") { stopTyping(); $("#stage").focus(); } return; } if (inField(e.target)) return;
  const k = e.key.toLowerCase(), its = sels().filter(i => !i.lock), m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], no = f => { e.preventDefault(); f(); };
  if (e.ctrlKey || e.metaKey) { if (k === "z") return no(e.shiftKey ? acts.edRedo : acts.edUndo); if (k === "y") return no(acts.edRedo); if (k === "a") return no(() => { ED.sel = ED.p.items.filter(i => !i.lock).map(i => i.id); selBox(); edUI(); }); if (k === "c" && its.length) ED.clip = copy(its); if (k === "x" && its.length) { ED.clip = copy(its); acts.iDel(); } if (k === "d" && its.length) return no(acts.iCopy); if (k === "g" && its.length > 1) return no(acts.iGroup); if (k === "0") return no(fitAll); if (k === "=" || k === "+") return no(acts.zoomIn); if (k === "-") return no(acts.zoomOut); return; }
  if (e.key === "Escape") { if (ED.pen || ED.tool) return acts.edShut(); ED.sel = []; selBox(); edUI(); return; } if (!its.length || e.target.type === "range") return;
  if (m) no(() => { const s = (e.shiftKey ? 10 : 2) / ED.v.u; edChange(() => its.forEach(i => { i.x += m[0] * s; i.y += m[1] * s; })); }); else if (e.key === "Delete" || e.key === "Backspace") no(acts.iDel); else if (e.key === "Enter" && e.target.id === "stage" && edItem() && edItem().t === "text") no(() => editText(edItem()));
});
addEventListener("paste", e => {
  if (!V.page || !ED.p || !$("#stage") || $("#dlg").open || ED.edit || inField(e.target)) return; const fs = [...e.clipboardData.files], t = e.clipboardData.getData("text/plain").trim(); e.preventDefault();
  if (fs.length) dropFiles(fs); else if (ED.clip) pasteItems(ED.clip); else if (t) edAdd({ t: "text", text: t.slice(0, 2000), font: "Familjen", b: false, s: 4, w: 60, c: pageInk(ED.p) });
});
