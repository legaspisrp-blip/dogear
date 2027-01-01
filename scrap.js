// scrap.js: what a scrapbook page or mood board is, and how it is drawn. The editor is in studio.js.
// An item is placed by its centre; x, y, w, h are in hundredths of a page's width, so things look the same at any size.
// A scrapbook page has edges (100 by 125). A mood board has none: it is as big as what's on it.
const MASKS = ["heart", "star", "scallop", "blob", "burst", "cloud", "hexagon", "moon"];
const FRAMES = [["bare", "No frame"], ["polaroid", "Polaroid"], ["plain", "Plain"], ["thick", "Border"], ["film", "Film"], ["torn", "Torn"], ["arch", "Arch"], ["round", "Round"], ...MASKS.map(k => ["m-" + k, SHAPES[k][0]])];
const BGS = [["#ffffff", "White"], ["#ffd02e", "Yellow"], ["#ff9ec4", "Pink"], ["#8ccbff", "Sky"], ["#8fe0b0", "Mint"], ["#c7b8ff", "Lilac"], ["#ff8a70", "Coral"], ["#e9dfd0", "Sand"], ["#1b1a1f", "Night"]];
const PAGE_H = 125, num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
const TAPES = ["#ffd02e", "#ff9ec4", "#8ccbff", "#8fe0b0", "#c7b8ff", "#ff8a70"], INKS = ["#1b1a1f", "#ffffff", "#ff5b45", "#2f7de1", "#1c9d5b", "#8a5cf0", "#ffd02e", "#ff9ec4"];
const frameOf = i => (FRAMES.find(f => f[0] === i.f) || FRAMES[2])[0];
// Type: what a text item looks like, shared by the screen and the saved picture.
const weightOf = i => i.b == null ? fontOf(i.font)[3] : i.b ? 700 : 400, lineOf = i => num(i.lh, 110) / 100;
const shownText = i => { let t = String(i.text || ""); if (i.up) t = t.toUpperCase(); return i.li ? t.split("\n").map((l, n) => (i.li === "num" ? n + 1 + ". " : "• ") + l).join("\n") : t; };
const noteH = i => i.nh || num(i.w, 20) * .92;
const maskSvg = k => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${elH(k)}" preserveAspectRatio="none">${elInner(k, "#000000")}</svg>`;
function itemHtml(i, n) {
  const w = num(i.w, 20), pos = `left:${num(i.x)}cqw;top:${num(i.y)}cqw;width:${w}cqw;transform:rotate(${num(i.r)}deg);z-index:${n + 1};${i.op != null && num(i.op, 100) < 100 ? `opacity:${num(i.op, 100) / 100};` : ""}`, at = `data-i="${esc(i.id)}"`;
  if (i.t === "photo") {
    const f = frameOf(i), h = w / num(i.ratio, 1), look = (LOOKS[i.look] || [])[1], css = (look ? `filter:url(#lk-${i.look});` : "") + (i.flip ? "transform:scaleX(-1);" : "") + (i.px != null || i.py != null ? `object-position:${num(i.px, 50)}% ${num(i.py, 50)}%;` : ""), img = i.photo ? ph(i.photo, i.cap).replace("<img", `<img style="${css}"`) : `<div class="slot">${icon("photo", 24)}</div>`;
    const m = f.slice(0, 2) === "m-" ? `-webkit-mask:url('${svgUrl(maskSvg(f.slice(2)))}') 0 0/100% 100% no-repeat;mask:url('${svgUrl(maskSvg(f.slice(2)))}') 0 0/100% 100% no-repeat;` : "";
    return `<div class="it f-${f}" ${at} style="${pos}${m}${f === "polaroid" ? "" : `height:${h}cqw`}">${f === "polaroid" ? `<div style="aspect-ratio:${Math.max(.8, Math.min(1.25, num(i.ratio, 1)))}">${img}</div><span>${esc(i.cap)}</span>` : img}</div>`;
  }
  if (i.t === "text") {
    const f = fontOf(i.font), c = colour(i.c, DARK), l = contrast(c), deco = [i.u && "underline", i.st && "line-through"].filter(Boolean).join(" ");
    const look = { label: `background:${c};color:${l};padding:.18em .5em;border-radius:.25em;`, outline: `-webkit-text-stroke:.2em ${l};paint-order:stroke fill;`, shadow: `text-shadow:.07em .07em 0 ${l};`, glow: `color:#fff;text-shadow:0 0 .18em ${c},0 0 .5em ${c};`, lift: "text-shadow:0 .06em .2em #0009;", hollow: `color:transparent;-webkit-text-stroke:.03em ${c};`, echo: `text-shadow:.07em .07em 0 ${c}88,.14em .14em 0 ${c}44;`, note: `background:${c};color:${l};padding:.7em;min-height:${noteH(i)}cqw;box-shadow:0 .9cqw 1.6cqw -.5cqw #0006;` }[i.look] || "";
    return `<div class="it txt" ${at} style="${pos}font-family:${f[2]};font-size:${num(i.s, 6)}cqw;font-weight:${weightOf(i)};text-align:${["left", "right"].includes(i.al) ? i.al : "center"};color:${c};line-height:${lineOf(i)};${i.i ? "font-style:italic;" : ""}${i.ls ? `letter-spacing:${num(i.ls) / 100}em;` : ""}${deco ? `text-decoration:${deco};` : ""}${look}">${esc(shownText(i)) || "&nbsp;"}</div>`;
  }
  if (i.t === "table") { const rows = rowsIn(i), c = colour(i.c, "#ffd02e"); return `<div class="it tbl" ${at} style="${pos}grid-template-columns:repeat(${rows[0].length},minmax(0,1fr));font-size:${num(i.s, 3)}cqw">${rows.map((r, y) => r.map(v => `<div style="${y ? "" : `background:${c};color:${contrast(c)};font-weight:700`}">${esc(v) || "&nbsp;"}</div>`).join("")).join("")}</div>`; }
  if (i.t === "emoji") return `<div class="it" ${at} style="${pos}font-size:${w * .82}cqw;line-height:${w}cqw;height:${w}cqw;text-align:center;white-space:nowrap">${esc(i.k)}</div>`;
  if (i.t === "el") return `<div class="it" ${at} style="${pos}height:${num(i.h, 5)}cqw">${elSvg(i.k, i.c, i.o)}</div>`;
  if (i.t === "tex") return `<div class="it" ${at} style="${pos}height:${num(i.h, w)}cqw;background:url(${texture(TEXTURES[i.k] ? i.k : "grain", colour(i.c, DARK))}) 0 0/100% 100%"></div>`;
  if (i.t === "tape") return `<div class="it tapeS" ${at} style="${pos}height:${num(i.h, 5)}cqw;background:${i.k === "stripe" ? `repeating-linear-gradient(45deg,${colour(i.c)} 0 1.4cqw,#fff 1.4cqw 2.8cqw)` : colour(i.c)}"></div>`;
  if (i.t === "swatch") return `<div class="it" ${at} style="${pos}height:${num(i.h, w)}cqw;background:${colour(i.c)}"></div>`;
  if (i.t === "ink") return `<svg class="it" ${at} style="${pos}height:${num(i.h, 5)}cqw;overflow:visible" viewBox="0 0 ${w} ${num(i.h, 5)}" preserveAspectRatio="none"><polyline points="${(i.p || []).map(p => num(p[0]) + "," + num(p[1])).join(" ")}" fill="none" stroke="${colour(i.c, "#1b1a1f")}" stroke-width="${num(i.sw, 1)}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `<div class="it" ${at} style="${pos}">${sticker(i.k)}</div>`;
}
const rowsIn = i => { const r = Array.isArray(i.rows) && i.rows.length && Array.isArray(i.rows[0]) && i.rows[0].length ? i.rows : [[""]]; return r.map(x => r[0].map((_, n) => String((x || [])[n] || ""))); };
// How tall an item is. Words and tables are measured by the editor (th); before that it's a fair guess.
function itemH(i) {
  const w = num(i.w, 20);
  if (i.t === "photo") return frameOf(i) === "polaroid" ? 12.5 + Math.max(1, w - 7) / Math.max(.8, Math.min(1.25, num(i.ratio, 1))) : w / num(i.ratio, 1);
  if (i.t === "text") { const s = num(i.s, 6); return i.th || Math.max(i.look === "note" ? noteH(i) : 0, s * lineOf(i) * shownText(i).split("\n").reduce((a, l) => a + Math.max(1, Math.ceil(l.length * s * .46 / w)), 0)); }
  if (i.t === "table") return i.th || rowsIn(i).length * num(i.s, 3) * 2;
  return i.t === "emoji" || i.t === "sticker" || !i.t ? w : num(i.h, i.t === "swatch" || i.t === "tex" ? w : 5);
}
// The rectangle that holds some items, turned or not: [left, top, right, bottom].
const boxOf = its => its.reduce((b, i) => { const a = num(i.r) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = num(i.w, 20), h = itemH(i), x = (w * c + h * s) / 2, y = (w * s + h * c) / 2; return [Math.min(b[0], num(i.x) - x), Math.min(b[1], num(i.y) - y), Math.max(b[2], num(i.x) + x), Math.max(b[3], num(i.y) + y)]; }, [Infinity, Infinity, -Infinity, -Infinity]);
// The part of a page that gets shown on its card and saved as a picture.
function areaOf(p) {
  if (p.kind !== "board") return { x: 0, y: 0, w: 100, h: PAGE_H };
  if (!(p.items || []).length) return { x: 0, y: 0, w: 100, h: 75 };
  const b = boxOf(p.items), m = Math.max(3, (b[2] - b[0] + b[3] - b[1]) * .02); let w = b[2] - b[0] + 2 * m, h = b[3] - b[1] + 2 * m, x = b[0] - m, y = b[1] - m;
  if (w < h * .8) { x -= (h * .8 - w) / 2; w = h * .8; } if (h < w * .5) { y -= (w * .5 - h) / 2; h = w * .5; } return { x, y, w, h };
}
// Pens and words start dark on light paper and white on dark paper or a photo.
const pageInk = p => p.bgp && !p.soft ? "#ffffff" : contrast(colour(p.bg, "#ffffff"));
const paperOf = (p, size, at) => `<div class="pap" style="background-color:${colour(p.bg, "#ffffff")}"></div>${p.bgp ? `<div class="pap">${ph(p.bgp)}</div>${p.soft ? `<div class="pap" style="background-color:${colour(p.bg, "#ffffff")};opacity:.6"></div>` : ""}` : ""}${PATS[p.pat] && PATS[p.pat][2] ? `<div class="pap" style="background:url('${svgUrl(patSvg(p.pat, pageInk(p)))}');background-size:${size(PATS[p.pat][1])};background-position:${at}"></div>` : ""}`;
const sheet = p => { const a = areaOf(p), k = 100 / a.w; return `<div class="sheet" style="aspect-ratio:${a.w}/${a.h}">${paperOf(p, t => t * k + "cqw", `${-a.x * k}cqw ${-a.y * k}cqw`)}<div class="plane" style="left:${-a.x * k}%;top:${-a.y / a.h * 100}%;width:${100 * k}%">${(p.items || []).map(itemHtml).join("")}</div></div>`; };

const copy = o => JSON.parse(JSON.stringify(o));
acts.pageOpen = e => { V.page = e.dataset.id; ED.p = null; paint(true); };
const newPage = (kind, items = [], extra = {}) => { const p = put("pages", { kind, title: "", date: today(), bg: "#ffffff", pat: kind === "scrap" ? "dots" : "none", items, ...extra }); go(kind === "scrap" ? "journal" : "mood"); V.page = p.id; ED.p = null; paint(true); };
acts.newScrap = () => newPage("scrap"); acts.newBoard = () => newPage("board");
acts.toScrap = e => {
  const d = S.diary[e.dataset.id], m = S.memories[d.id], best = (d.sections || []).find(s => /best|thank/i.test(s.name)) || (d.sections || [])[0], it = [{ t: "text", text: fmt(d.id, { month: "long", day: "numeric" }), font: "Familjen", s: 9, x: 50, y: 13, w: 84, r: -2 }];
  if (m && m.photo) it.push({ t: "photo", photo: m.photo, f: "polaroid", cap: m.text || "", ratio: 1, x: 48, y: 55, w: 56, r: 3 }, { t: "tape", c: "#ffd02e", x: 48, y: 25, w: 24, h: 5, r: -5 });
  if (best) it.push({ t: "text", text: best.text.slice(0, 220), font: "Caveat", s: 6, x: 50, y: m && m.photo ? 107 : 60, w: 82, r: 0 }); it.push({ t: "sticker", k: { great: "sun", good: "star", okay: "cloud", low: "moon", rough: "ghost" }[d.mood] || "heart", x: 85, y: 27, w: 17, r: 12 });
  V.jtab = "scrap"; newPage("scrap", it.map(i => ({ id: uid(), ...i })), { title: fmt(d.id, { month: "long", day: "numeric" }), date: d.id });
};
