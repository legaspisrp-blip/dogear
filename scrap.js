// scrap.js: scrapbook pages and mood boards. One editor for both. Fonts, papers and shapes are in elements.js.
// An item is placed by its centre; x, y, w, h are in hundredths of the page's width, so a page looks the same at any size.
const FRAMES = [["polaroid", "Polaroid"], ["plain", "Plain"], ["thick", "Border"], ["film", "Film"], ["torn", "Torn"], ["arch", "Arch"], ["round", "Round"]];
const BGS = [["#ffffff", "White"], ["#ffd02e", "Yellow"], ["#ff9ec4", "Pink"], ["#8ccbff", "Sky"], ["#8fe0b0", "Mint"], ["#c7b8ff", "Lilac"], ["#ff8a70", "Coral"], ["#1b1a1f", "Night"]];
const PH = { scrap: 125, board: 75 }, num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const TAPES = ["#ffd02e", "#ff9ec4", "#8ccbff", "#8fe0b0", "#c7b8ff", "#ff8a70"];
function itemHtml(i, n) {
  const w = num(i.w, 20), pos = `left:${num(i.x)}cqw;top:${num(i.y)}cqw;width:${w}cqw;transform:rotate(${num(i.r)}deg);z-index:${n + 1};${i.op != null && num(i.op, 100) < 100 ? `opacity:${num(i.op, 100) / 100};` : ""}`, at = `data-i="${esc(i.id)}"`;
  if (i.t === "photo") {
    const f = (FRAMES.find(f => f[0] === i.f) || FRAMES[1])[0], h = w / num(i.ratio, 1), look = (LOOKS[i.look] || [])[1], css = (look ? `filter:url(#lk-${i.look});` : "") + (i.flip ? "transform:scaleX(-1);" : "") + (i.px != null || i.py != null ? `object-position:${num(i.px, 50)}% ${num(i.py, 50)}%;` : ""), img = ph(i.photo, i.cap).replace("<img", `<img style="${css}"`);
    return `<div class="it f-${f}" ${at} style="${pos}${f === "polaroid" ? "" : `height:${h}cqw`}">${f === "polaroid" ? `<div style="aspect-ratio:${Math.max(.8, Math.min(1.25, num(i.ratio, 1)))}">${img}</div><span>${esc(i.cap)}</span>` : img}</div>`;
  }
  if (i.t === "text") { const f = fontOf(i.font), c = colour(i.c, DARK), l = contrast(c), look = { label: `background:${c};color:${l};padding:.18em .5em;border-radius:.25em;`, outline: `-webkit-text-stroke:.2em ${l};paint-order:stroke fill;`, shadow: `text-shadow:.07em .07em 0 ${l};`, glow: `color:#fff;text-shadow:0 0 .18em ${c},0 0 .5em ${c};` }[i.look] || ""; return `<div class="it txt" ${at} style="${pos}font-family:${f[2]};font-size:${num(i.s, 6)}cqw;font-weight:${f[3]};text-align:${["left", "right"].includes(i.al) ? i.al : "center"};color:${c};${look}">${esc(i.text) || "&nbsp;"}</div>`; }
  if (i.t === "emoji") return `<div class="it" ${at} style="${pos}font-size:${w * .82}cqw;line-height:${w}cqw;height:${w}cqw;text-align:center;white-space:nowrap">${esc(i.k)}</div>`;
  if (i.t === "el") return `<div class="it" ${at} style="${pos}height:${num(i.h, 5)}cqw">${elSvg(i.k, i.c, i.o)}</div>`;
  if (i.t === "tape") return `<div class="it tapeS" ${at} style="${pos}height:${num(i.h, 5)}cqw;background:${i.k === "stripe" ? `repeating-linear-gradient(45deg,${colour(i.c)} 0 1.4cqw,#fff 1.4cqw 2.8cqw)` : colour(i.c)}"></div>`;
  if (i.t === "swatch") return `<div class="it" ${at} style="${pos}height:${num(i.h, w)}cqw;background:${colour(i.c)}"></div>`;
  if (i.t === "ink") return `<svg class="it" ${at} style="${pos}height:${num(i.h, 5)}cqw;overflow:visible" viewBox="0 0 ${w} ${num(i.h, 5)}" preserveAspectRatio="none"><polyline points="${(i.p || []).map(p => num(p[0]) + "," + num(p[1])).join(" ")}" fill="none" stroke="${colour(i.c, "#1b1a1f")}" stroke-width="${num(i.sw, 1)}" stroke-linecap="round" stroke-linejoin="round" vector-effect="none"/></svg>`;
  return `<div class="it" ${at} style="${pos}">${sticker(i.k)}</div>`;
}
// Pens and words start dark on light paper and white on dark paper or a photo.
const pageInk = p => p.bgp && !p.soft ? "#ffffff" : contrast(colour(p.bg, "#ffffff"));
const bgOf = p => `background-color:${colour(p.bg, "#ffffff")}`, patOf = p => PATS[p.pat] && PATS[p.pat][2] ? `<div class="pap" style="background:url('${svgUrl(patSvg(p.pat, pageInk(p)))}') 0 0/${PATS[p.pat][1]}cqw"></div>` : "";
const sheet = p => `<div class="sheet" style="aspect-ratio:100/${PH[p.kind] || 125}"><div class="pap" style="${bgOf(p)}"></div>${p.bgp ? `<div class="pap">${ph(p.bgp)}</div>${p.soft ? `<div class="pap" style="${bgOf(p)};opacity:.6"></div>` : ""}` : ""}${patOf(p)}${(p.items || []).map(itemHtml).join("")}</div>`;

const ELC = ["#ff5b45", "#ffd02e", "#2f7de1", "#1c9d5b", "#ff9ec4", "#8a5cf0"];
const ED = { p: null, sel: null, hist: [], redo: [], pen: null, tool: "", save: 0 };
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
  if (!ED.p || ED.p.id !== p.id) Object.assign(ED, { p: copy(p), sel: null, hist: [], redo: [], pen: null, tool: "" });
  const t = (a, i, l) => btn(a, l, { icon: i });
  return `<section class="band" style="--tab:${TAB[V.view][2]};padding-block:14px"><div class="top" style="align-items:center"><div class="row" style="flex:1 1 250px;flex-wrap:nowrap">${btn("edBack", "", { icon: "left", name: "Back", cls: "btn icon" })}<input id="ptitle" aria-label="Page title" placeholder="Name this ${p.kind === "scrap" ? "page" : "board"}" value="${esc(ED.p.title)}" data-inp="edTitle" style="max-width:360px;font-weight:700;background:#fff;border-color:#1b1a1f;color:#1b1a1f"></div><div class="row">${btn("edUndo", "Undo", { icon: "undo" })}${btn("edRedo", "", { icon: "redo", name: "Redo", cls: "btn icon" })}${btn("edPic", "Save as picture", { icon: "save2", cls: "btn main" })}${btn("edDelete", "", { icon: "trash", name: "Delete page", cls: "btn icon" })}</div></div></section>
<div class="body"><div class="studio"><div class="stage" id="stage" style="position:relative;container-type:inline-size;max-width:${p.kind === "scrap" ? "min(620px,calc((100dvh - 130px)*.8))" : "940px"};min-width:min(100%,300px)" tabindex="0" aria-label="Page canvas. Select an item, then use arrow keys to move it and Delete to remove it."></div><div class="tools"><div class="grid">${t("edPhoto", "photo", "Photo")}${t("edText", "text", "Words")}${t("edStickers", "sticker", "Sticker")}${t("edEmoji", "smile", "Emoji")}${t("edEls", "shapes", "Elements")}${t("edTape", "tape", "Tape")}${t("edPen", "draw", "Pen")}${t("edPaper", "mood", "Paper")}${t("edLayout0", "layout", "Layout")}</div><div id="insp" style="display:grid;gap:12px"></div></div></div></div>`;
}
function edDraw() { const s = $("#stage"); if (!s) return; s.classList.toggle("drawing", !!ED.pen); s.innerHTML = sheet(ED.p) + '<div class="sel" hidden></div>'; selBox(); }
const edItem = () => ED.p.items.find(i => i.id === ED.sel);
function selBox() {
  const b = $("#stage .sel"), i = edItem(); if (!b) return; if (!i || ED.pen) { b.hidden = true; return; }
  const W = $("#stage").clientWidth, el = $(`#stage [data-i="${CSS.escape(i.id)}"]`); b.hidden = false;
  if (!b.firstChild) b.innerHTML = `<button type="button" aria-label="Resize and turn" data-h="1">${icon("size", 18)}</button>`;
  b.classList.toggle("locked", !!i.lock);
  b.style.cssText = `left:${i.x}cqw;top:${i.y}cqw;width:${i.w + 2}cqw;height:${(el.offsetHeight || i.h * W / 100) / W * 100 + 2 || i.h + 2}cqw;transform:rotate(${i.r || 0}deg)`;
}
const snap = () => JSON.stringify({ items: ED.p.items, bg: ED.p.bg, pat: ED.p.pat, bgp: ED.p.bgp || "", soft: !!ED.p.soft });
function edPush(s = snap()) { ED.hist.push(s); ED.redo = []; if (ED.hist.length > 60) ED.hist.shift(); }
function edSave() { clearTimeout(ED.save); ED.save = setTimeout(edFlush, 500); }
function edFlush() { if (!ED.save) return; clearTimeout(ED.save); ED.save = 0; if (ED.p && S.pages[ED.p.id]) put("pages", copy(ED.p)); }
function edChange(f) { edPush(); f(); edDraw(); edSave(); }
function edAdd(...its) { edChange(() => { for (const i of its) ED.p.items.push({ id: uid(), r: 0, x: 50, y: PH[ED.p.kind] / 2, ...i }); ED.sel = ED.p.items[ED.p.items.length - 1].id; ED.pen = null; ED.tool = ""; }); inspect(); }
const jig = n => (Math.random() - .5) * n;
acts.edBack = () => { edFlush(); V.page = null; ED.p = null; paint(true); }; acts.edTitle = e => { ED.p.title = e.value; edSave(); };
acts.edUndo = () => { const h = ED.hist.pop(); if (!h) return toast("Nothing to undo."); ED.redo.push(snap()); edBackTo(h); };
acts.edRedo = () => { const h = ED.redo.pop(); if (!h) return toast("Nothing to redo."); ED.hist.push(snap()); edBackTo(h); };
function edBackTo(h) { Object.assign(ED.p, JSON.parse(h)); ED.typing = null; if (!edItem()) ED.sel = null; edDraw(); inspect(); edSave(); }
acts.edDelete = () => { const id = ED.p.id; clearTimeout(ED.save); ED.save = 0; V.page = null; ED.p = null; paint(true); del("pages", id, "Page deleted."); };
acts.edPhoto = async () => { const ps = await pickPhotos(true); if (!ps.length || !ED.p) return; const n = ps.length, H = PH[ED.p.kind], w = n === 1 ? 54 : n < 4 ? 42 : 32; edAdd(...ps.map((p, i) => ({ t: "photo", photo: p.photo, ratio: p.ratio, f: ED.p.kind === "board" ? "plain" : "polaroid", cap: "", w: ED.p.kind === "board" ? w * .7 : w, x: 50 + (n > 1 ? jig(44) : 0), y: H / 2 + (n > 1 ? jig(H * .5) : 0), r: ED.p.kind === "board" ? 0 : jig(12) }))); if (n > 1) acts.edShake(); };
acts.edText = () => { edAdd({ t: "text", text: "", font: "Caveat", s: 9, w: 60, c: pageInk(ED.p) }); const a = $("#i-text"); if (a) a.focus(); };
acts.edStickers = () => tool("stickers"); acts.edTape = () => tool("tape"); acts.edPaper = () => tool("paper"); acts.edPen = () => { if (ED.pen) { ED.pen = null; return tool(""); } ED.pen = { c: pageInk(ED.p), sw: 1.1 }; tool("pen"); };
acts.edEmoji = () => tool("emoji"); acts.edEls = () => tool("els"); acts.edLayout0 = () => tool("layout");
function tool(t) { ED.tool = ED.tool === t ? "" : t; if (t !== "pen") ED.pen = null; ED.sel = null; edDraw(); inspect(); if (innerWidth < 1020) $("#insp").scrollIntoView({ block: "nearest" }); }
const swatches = (act, on, cs) => `<div class="row">${cs.map(c => `<button type="button" class="sw" style="--c:${c}" data-act="${act}" data-id="${c}" aria-label="Colour ${c}" aria-pressed="${c === on}"></button>`).join("")}</div>`, INKS = ["#1b1a1f", "#ffffff", "#ff5b45", "#2f7de1", "#1c9d5b", "#8a5cf0", "#ffd02e", "#ff9ec4"];
function inspect() {
  const b = $("#insp"), i = edItem(); if (!b) return;
  const chips = (act, on, os) => `<div class="chips">${os.map(([k, l]) => `<button type="button" class="chip" style="padding:0 11px" data-act="${act}" data-id="${k}" aria-pressed="${k === on}">${l}</button>`).join("")}</div>`;
  const slide = (k, l, v, a = 0, z = 100) => `<label class="slide"><span>${l}</span><input type="range" min="${a}" max="${z}" value="${v}" data-inp="iNum" data-k="${k}"></label>`, any = (act, v) => `<label class="row small">Any colour <input type="color" value="${colour(v, "#ffffff")}" data-inp="${act}" style="width:64px;padding:4px"></label>`, h3 = t => `<h3>${t}</h3>`;
  if (i) {
    const top = `<div class="row">${btn("iLock", i.lock ? "Unlock" : "Lock", { icon: i.lock ? "unlock" : "lock", cls: "btn sm" })}${i.lock ? "" : btn("iUp", "Front", { icon: "up", cls: "btn sm" }) + btn("iDown", "Back", { icon: "down", cls: "btn sm" }) + btn("iCopy", "Copy", { icon: "copy", cls: "btn sm" }) + btn("iDel", "Remove", { icon: "trash", cls: "btn sm" })}</div>`, fade = slide("op", "See-through", 100 - num(i.op, 100), 0, 90), or = num(i.or, num(i.ratio, 1));
    b.innerHTML = top + (i.lock ? `<p class="muted small">Locked, so it stays put while you work on top of it.</p>` :
      i.t === "photo" ? (i.f === "polaroid" ? `<input id="i-cap" aria-label="Caption" placeholder="Caption" value="${esc(i.cap)}" data-inp="iCap">` : "") + h3("Frame") + chips("iFrame", i.f, FRAMES) + h3("Look") + chips("iLook", i.look || "none", Object.entries(LOOKS).map(([k, l]) => [k, l[0]])) + h3("Crop") + chips("iCrop", i.crop || "full", [["full", "Full"], ["1", "Square"], ["1.6", "Wide"], ["0.7", "Tall"]]) + (or > num(i.ratio, 1) + .03 ? slide("px", "Move left or right", num(i.px, 50)) : or < num(i.ratio, 1) - .03 ? slide("py", "Move up or down", num(i.py, 50)) : "") + `<div class="row">${btn("iFlip", "Flip", { icon: "flip", cls: "btn sm" })}${btn("iPaper", "Use as paper", { icon: "mood", cls: "btn sm" })}</div>` :
      i.t === "text" ? `<textarea id="i-text" rows="3" aria-label="Words" placeholder="Write something" data-inp="iText">${esc(i.text)}</textarea>${h3("Font")}<div class="chips">${FONTS.map(f => `<button type="button" class="chip" style="padding:0 11px;font-family:${f[2]};font-weight:${f[3]}" data-act="iFont" data-id="${f[0]}" aria-pressed="${f[0] === fontOf(i.font)[0]}">${f[1]}</button>`).join("")}</div>${h3("Style")}${chips("iLook", i.look || "none", [["none", "Plain"], ["label", "Label"], ["outline", "Outline"], ["shadow", "Shadow"], ["glow", "Glow"]])}${chips("iAlign", i.al || "center", [["left", "Left"], ["center", "Middle"], ["right", "Right"]])}${swatches("iColor", i.c, INKS)}${any("iAny", i.c)}` :
      i.t === "el" ? (SHAPES[i.k] ? chips("iFill", i.o ? "o" : "f", [["f", "Filled"], ["o", "Outline"]]) : "") + swatches("iColor", i.c, INKS) + any("iAny", i.c) + slide("h", "Height", num(i.h, 10), 2, 125) :
      i.t === "swatch" ? swatches("iColor", i.c, COLORS) + any("iAny", i.c) + slide("h", "Height", num(i.h, 18), 2, 125) :
      i.t === "tape" || i.t === "ink" ? swatches("iColor", i.c, i.t === "tape" ? TAPES : INKS) + any("iAny", i.c) : "") + (i.lock ? "" : fade);
  }
  else if (ED.tool === "emoji") b.innerHTML = `<div class="tray emo">${EMOJI.map(k => `<button type="button" data-act="addEmoji" data-id="${k}" aria-label="Add ${k}">${k}</button>`).join("")}</div><form class="row" data-sub="ownEmoji" style="flex-wrap:nowrap"><input aria-label="Any emoji" placeholder="Or type any emoji" autocomplete="off"><button class="btn icon" aria-label="Add emoji">${icon("plus")}</button></form>`;
  else if (ED.tool === "els") b.innerHTML = [["Shapes", SHAPES], ["Lines and arrows", LINES], ["Little things", THINGS]].map(([t, g]) => h3(t) + `<div class="tray els">${Object.keys(g).map((k, n) => `<button type="button" data-act="addEl" data-id="${k}" data-c="${ELC[n % ELC.length]}" aria-label="Add ${esc(ELS[k][0].toLowerCase())}" title="${esc(ELS[k][0])}"><span style="aspect-ratio:100/${elH(k)};${elH(k) > 100 ? "height:100%" : "width:100%"}">${elSvg(k, ELC[n % ELC.length], false)}</span></button>`).join("")}</div>`).join("");
  else if (ED.tool === "layout") b.innerHTML = `<p class="small">Arrange every photo on the page at once. Words and stickers stay on top, and locked things don't move.</p><div class="chips">${[["grid", "Collage"], ["big", "One big"], ["strip", "Photo strip"]].map(([k, l]) => `<button type="button" class="chip" data-act="edLayout" data-id="${k}">${l}</button>`).join("")}<button type="button" class="chip" data-act="edShake">Scattered</button></div>`;
  else if (ED.tool === "stickers") { const open = openStickers(); b.innerHTML = `<div class="tray">${STICK_KEYS.map(k => open.includes(k) ? `<button type="button" data-act="addSticker" data-id="${k}" aria-label="Add ${k} sticker">${sticker(k)}</button>` : `<button type="button" class="lock" disabled aria-label="Locked sticker">${sticker(k)}</button>`).join("")}</div>${open.length < STICK_KEYS.length ? `<p class="muted small">Grey ones unlock as you log days.</p>` : ""}${btn("addDate", "Date stamp", { icon: "calendar", cls: "btn sm" })}`; }
  else if (ED.tool === "tape") b.innerHTML = `<div class="tray" style="grid-template-columns:repeat(2,1fr)">${TAPES.flatMap(c => ["plain", "stripe"].map(k => `<button type="button" style="aspect-ratio:auto;height:38px" data-act="addTape" data-id="${c}" data-k="${k}" aria-label="${k} tape"><span class="tapeS" style="display:block;height:24px;background:${k === "stripe" ? `repeating-linear-gradient(45deg,${c} 0 7px,#fff 7px 14px)` : c}"></span></button>`)).join("")}</div>`;
  else if (ED.tool === "pen") b.innerHTML = `<p class="small">Draw on the page. Tap Pen again to stop.</p>${swatches("penColor", ED.pen.c, INKS)}<div class="chips">${[[.6, "Fine"], [1.1, "Medium"], [2.6, "Marker"]].map(([k, l]) => `<button type="button" class="chip" data-act="penSize" data-id="${k}" aria-pressed="${ED.pen.sw === k}">${l}</button>`).join("")}</div>`;
  else if (ED.tool === "paper") b.innerHTML = swatches("paper", ED.p.bg, BGS.map(x => x[0])) + any("paperAny", ED.p.bg) + h3("Pattern") + `<div class="chips">${Object.entries(PATS).map(([k, x]) => `<button type="button" class="chip" style="padding:0 11px" data-act="pat" data-id="${k}" aria-pressed="${(ED.p.pat || "none") === k}">${x[0]}</button>`).join("")}</div>` + h3("Photo paper") + `<div class="row">${btn("paperPhoto", ED.p.bgp ? "Change photo" : "Use a photo", { icon: "photo", cls: "btn sm" })}${ED.p.bgp ? btn("paperSoft", ED.p.soft ? "Full colour" : "Soften", { icon: "draw", cls: "btn sm" }) + btn("paperNone", "Remove", { icon: "trash", cls: "btn sm" }) : ""}</div>${btn("addSwatch", "Colour block", { icon: "plus", cls: "btn sm" })}`;
  else b.innerHTML = `<p class="muted small">Tap anything on the page to move it. Drag the blue handle to resize and turn it.</p>`;
}
acts.addSticker = e => edAdd({ t: "sticker", k: e.dataset.id, w: 20, x: 50 + jig(40), y: PH[ED.p.kind] / 2 + jig(40), r: jig(30) }); acts.addTape = e => edAdd({ t: "tape", c: e.dataset.id, k: e.dataset.k, w: 34, h: 5.5, r: jig(20) }); acts.addEmoji = e => edAdd({ t: "emoji", k: e.dataset.id, w: 16, x: 50 + jig(30), y: PH[ED.p.kind] / 2 + jig(30), r: jig(16) });
acts.ownEmoji = f => { const i = $("input", f), t = i.value.trim(), k = t && window.Intl && Intl.Segmenter ? [...new Intl.Segmenter().segment(t)][0].segment : [...t].slice(0, 2).join(""); if (k) { i.value = ""; acts.addEmoji({ dataset: { id: k } }); } };
acts.addEl = e => { const k = e.dataset.id, H = elH(k), w = LINES[k] ? 40 : H > 100 ? 14 : 24; edAdd({ t: "el", k, c: LINES[k] ? pageInk(ED.p) : e.dataset.c, w, h: w * H / 100, x: 50 + jig(16), y: PH[ED.p.kind] / 2 + jig(16) }); };
acts.addDate = () => edAdd({ t: "text", text: fmt(ED.p.date || today(), { month: "short", day: "numeric", year: "numeric" }), font: "Elite", look: "label", c: "#ffd02e", s: 4.5, w: 38, r: jig(8) });
acts.addSwatch = () => edAdd({ t: "swatch", c: pick(COLORS), w: 18, h: 18 });
acts.penColor = e => { ED.pen.c = e.dataset.id; inspect(); }; acts.penSize = e => { ED.pen.sw = +e.dataset.id; inspect(); }; acts.paper = e => { edChange(() => { ED.p.bg = e.dataset.id; }); inspect(); };
acts.paperAny = e => { if (ED.typing !== e) { edPush(); ED.typing = e; } ED.p.bg = e.value; edDraw(); edSave(); };
acts.paperPhoto = async () => { const q = ED.p, [p] = await pickPhotos(); if (!p || ED.p !== q) return; edChange(() => { q.bgp = p.photo; }); inspect(); }; acts.paperSoft = () => { edChange(() => { ED.p.soft = !ED.p.soft; }); inspect(); }; acts.paperNone = () => { edChange(() => { ED.p.bgp = ""; }); inspect(); };
acts.iPaper = () => { const i = edItem(); edChange(() => { ED.p.bgp = i.photo; ED.p.items = ED.p.items.filter(x => x !== i); }); ED.sel = null; ED.tool = "paper"; selBox(); inspect(); };
acts.iLock = () => { edChange(() => { const i = edItem(); i.lock = !i.lock; }); inspect(); }; acts.iDown = () => edChange(() => { const i = edItem(); ED.p.items = [i, ...ED.p.items.filter(x => x !== i)]; }); acts.iFlip = () => edChange(() => { const i = edItem(); i.flip = !i.flip; });
acts.iLook = e => { edChange(() => { edItem().look = e.dataset.id; }); inspect(); }; acts.iAlign = e => { edChange(() => { edItem().al = e.dataset.id; }); inspect(); }; acts.iFill = e => { edChange(() => { edItem().o = e.dataset.id === "o"; }); inspect(); };
acts.iCrop = e => { edChange(() => { const i = edItem(), k = e.dataset.id; i.or = num(i.or, num(i.ratio, 1)); i.ratio = k === "full" ? i.or : +k; i.crop = k; }); inspect(); };
acts.iNum = e => { if (ED.typing !== e) { edPush(); ED.typing = e; } const k = e.dataset.k; edItem()[k] = k === "op" ? 100 - e.value : +e.value; edDraw(); edSave(); }; acts.pat = e => { edChange(() => { ED.p.pat = e.dataset.id; }); inspect(); };
acts.iUp = () => edChange(() => { const i = edItem(); ED.p.items = ED.p.items.filter(x => x !== i).concat(i); }); acts.iCopy = () => { const { id, lock, ...i } = edItem(); edAdd({ ...copy(i), x: i.x + 5, y: i.y + 5 }); }; acts.iDel = () => { edChange(() => { ED.p.items = ED.p.items.filter(i => i.id !== ED.sel); ED.sel = null; }); inspect(); };
acts.iFrame = e => { edChange(() => { edItem().f = e.dataset.id; }); inspect(); }; acts.iFont = e => { edChange(() => { edItem().font = e.dataset.id; }); inspect(); }; acts.iColor = e => { edChange(() => { edItem().c = e.dataset.id; }); inspect(); };
const live = k => e => { if (ED.typing !== e) { edPush(); ED.typing = e; } edItem()[k] = e.value; edDraw(); edSave(); }; acts.iCap = live("cap"); acts.iText = live("text"); acts.iAny = live("c");
// Shuffle: photos and stickers land on a loose grid, words stay readable on top.
acts.edShake = () => edChange(() => { const H = PH[ED.p.kind], its = ED.p.items.filter(i => !i.lock).filter(i => i.t === "photo" || i.t === "sticker" || i.t === "swatch" || i.t === "emoji").sort(() => Math.random() - .5), n = its.length; if (!n) return; const cols = Math.max(1, Math.round(Math.sqrt(n * 100 / H))), rows = Math.ceil(n / cols); its.forEach((i, k) => { i.x = (k % cols + .5) * 100 / cols + jig(8); i.y = (Math.floor(k / cols) + .5) * H / rows + jig(8); i.r = jig(ED.p.kind === "board" ? 4 : 18); }); });
// Layouts: each photo gets a cell [x, y, w, h], and is cropped to fill it.
const rowsOf = (n, x, y, w, h, g) => { const rows = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * h / w)))), out = []; let left = n; for (let r = 0; r < rows; r++) { const k = Math.floor(left / (rows - r)), ch = (h - g * (rows - 1)) / rows, cw = (w - g * (k - 1)) / k; left -= k; for (let c = 0; c < k; c++) out.push([x + c * (cw + g), y + r * (ch + g), cw, ch]); } return out; };
function cells(kind, n, H, top) {
  const m = 3, g = 2, w = 100 - 2 * m, h = H - m - top, tall = h > w;
  if (kind === "strip") return Array.from({ length: n }, (_, i) => { if (tall) { const ch = (h - g * (n - 1)) / n, cw = Math.min(w, ch * 1.4); return [50 - cw / 2, top + i * (ch + g), cw, ch]; } const cw = (w - g * (n - 1)) / n, ch = Math.min(h, cw * 1.4); return [m + i * (cw + g), top + (h - ch) / 2, cw, ch]; });
  if (kind === "big" && n > 1) return tall ? [[m, top, w, h * .64], ...rowsOf(n - 1, m, top + h * .64 + g, w, h * .36 - g, g)] : [[m, top, w * .62, h], ...rowsOf(n - 1, m + w * .62 + g, top, w * .38 - g, h, g)];
  return rowsOf(n, m, top, w, h, g);
}
acts.edLayout = e => {
  const ps = ED.p.items.filter(i => i.t === "photo" && !i.lock), H = PH[ED.p.kind]; if (!ps.length) return toast("Add some photos first.");
  // Words near the top keep their space.
  const top = Math.max(3, ...ED.p.items.filter(i => i.t === "text").map(i => { const el = $(`#stage [data-i="${CSS.escape(i.id)}"]`); return i.y < H * .2 && el ? Math.min(H * .32, i.y + el.offsetHeight / $("#stage").clientWidth * 50 + 2) : 0; }));
  edChange(() => { cells(e.dataset.id, ps.length, H, top).forEach(([x, y, w, h], n) => { const i = ps[n]; i.or = num(i.or, num(i.ratio, 1)); Object.assign(i, { x: x + w / 2, y: y + h / 2, w, ratio: w / h, r: 0, f: "plain", crop: "cell" }); }); ED.p.items = [...ED.p.items.filter(i => i.lock && i.t !== "text"), ...ps, ...ED.p.items.filter(i => !ps.includes(i) && !(i.lock && i.t !== "text"))]; });
};
AFTER.editor = () => {
  edDraw(); inspect(); const st = $("#stage"); let d = null;
  const at = e => { const r = st.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.width * 100]; };
  st.onpointerdown = e => {
    if (e.button) return; const [x, y] = at(e); ED.typing = null;
    if (ED.pen) { d = { ink: [[x, y]] }; st.setPointerCapture(e.pointerId); const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("viewBox", "0 0 100 " + PH[ED.p.kind]); s.style.cssText = "position:absolute;inset:0;width:100%;height:100%;z-index:998"; s.innerHTML = `<polyline fill="none" stroke="${ED.pen.c}" stroke-width="${ED.pen.sw}" stroke-linecap="round" stroke-linejoin="round"/>`; st.append(s); d.line = s.firstChild; return; }
    const h = e.target.closest("[data-h]"), el = e.target.closest("[data-i]");
    if (h) { const i = edItem(); d = { i, turn: 1, a: Math.atan2(y - i.y, x - i.x), l: Math.hypot(x - i.x, y - i.y), o: { ...i } }; }
    else if (el) { if (ED.sel !== el.dataset.i) { ED.sel = el.dataset.i; ED.tool = ""; selBox(); inspect(); } const i = edItem(); if (i.lock) return st.focus({ preventScroll: true }); d = { i, x: x - i.x, y: y - i.y }; }
    else { ED.sel = null; selBox(); inspect(); return; }
    d.before = snap(); st.setPointerCapture(e.pointerId); st.focus({ preventScroll: true });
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
    if (q.moved) { edPush(q.before); edSave(); if (q.turn && $("#insp [data-k=h]")) inspect(); }
  };
  st.onkeydown = e => { const i = edItem(); if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return e.shiftKey ? acts.edRedo() : acts.edUndo(); } if ((e.ctrlKey || e.metaKey) && e.key === "y") { e.preventDefault(); return acts.edRedo(); } if (!i || i.lock && e.key !== "Escape") return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (m) { e.preventDefault(); edChange(() => { i.x += m[0]; i.y += m[1]; }); } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); acts.iDel(); } else if (e.key === "Escape") { ED.sel = null; selBox(); inspect(); } };
};
