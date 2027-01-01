// press.js: turns a page into a picture. Everything is drawn again on a canvas, in the same units as on screen
// (hundredths of the page's width), because browsers can't photograph their own pages.
// 20 pixels to a unit on a page; a board is drawn as large as fits in 2600.
const pressU = a => Math.min(a.w === 100 ? 20 : 40, 2600 / Math.max(a.w, a.h));
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const svgImg = (s, w, h) => loadImg(svgUrl(s.replace(/ width="100" height="100"/, "").replace(/^<svg(?: xmlns="[^"]*")?/, `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}"`)));
const polyOf = s => s.split(",").map(p => p.trim().split(/\s+/).map(parseFloat));
const TORN = polyOf("0 3%,7% 0,15% 3%,26% 1%,38% 3%,50% 0,63% 2%,75% 0,88% 3%,100% 1%,98% 16%,100% 32%,98% 48%,100% 66%,98% 82%,100% 98%,87% 97%,74% 100%,60% 97%,47% 100%,33% 97%,20% 100%,9% 97%,0 99%,2% 80%,0 62%,2% 45%,0 28%,2% 14%"), TAPED = polyOf("0 0,2% 20%,0 40%,2% 60%,0 80%,2% 100%,98% 100%,100% 80%,98% 60%,100% 40%,98% 20%,100% 0");
const clipPoly = (g, ps, w, h) => { g.beginPath(); ps.forEach(([x, y], n) => g[n ? "lineTo" : "moveTo"](-w / 2 + x / 100 * w, -h / 2 + y / 100 * h)); g.closePath(); g.clip(); };
// A photo cropped to fill a box, with its look, flip and focus.
function cropped(img, w, h, i) {
  const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  if (!img) { g.fillStyle = "#dddde6"; g.fillRect(0, 0, c.width, c.height); return c; }
  const k = Math.max(c.width / img.width, c.height / img.height), iw = img.width * k, ih = img.height * k; if (i.flip) { g.translate(c.width, 0); g.scale(-1, 1); }
  g.drawImage(img, (c.width - iw) * num(i.px, 50) / 100, (c.height - ih) * num(i.py, 50) / 100, iw, ih);
  const m = (LOOKS[i.look] || [])[1]; if (m) { const d = g.getImageData(0, 0, c.width, c.height), a = d.data; for (let n = 0; n < a.length; n += 4) { const r = a[n], e = a[n + 1], b = a[n + 2]; a[n] = m[0] * r + m[1] * e + m[2] * b + m[4] * 255; a[n + 1] = m[5] * r + m[6] * e + m[7] * b + m[9] * 255; a[n + 2] = m[10] * r + m[11] * e + m[12] * b + m[14] * 255; } g.putImageData(d, 0, 0); }
  return c;
}
// Breaks words into lines the way the page does.
function wrapText(g, text, w) {
  const out = [], fits = s => g.measureText(s.trimEnd()).width <= w + .1;
  for (const para of text.split("\n")) { let l = ""; for (const t of para.split(/(?<=[\s-])/)) { if (fits(l + t)) { l += t; continue; } if (l) out.push(l); l = t; while (!fits(l)) { const cs = [...l]; let n = cs.length; while (n > 1 && !fits(cs.slice(0, n).join(""))) n--; if (n === cs.length) break; out.push(cs.slice(0, n).join("")); l = cs.slice(n).join(""); } } out.push(l); }
  return out.map(s => s.trimEnd());
}
// Puts a line of type where CSS would: the font's own box centred in the line.
const baseline = (g, lh) => { const m = g.measureText("x"); return (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent; };
const shade = (g, c, b, x, y) => { g.shadowColor = c; g.shadowBlur = b; g.shadowOffsetX = x; g.shadowOffsetY = y; }, noShade = g => shade(g, "transparent", 0, 0, 0);

async function drawItem(g, i, u) {
  const w = num(i.w, 20) * u;
  if (i.t === "photo") {
    if (!i.photo) return; const f = frameOf(i), img = await photoUrl(i.photo).then(x => x ? loadImg(x) : null), h = w / num(i.ratio, 1);
    if (f === "polaroid") {
      const p = 3.5 * u, pw = w - 2 * p, phh = pw / Math.max(.8, Math.min(1.25, num(i.ratio, 1))), H = p + phh + 9 * u; shade(g, "#00000055", 1.6 * u, 0, .3 * u); g.fillStyle = "#fff"; g.fillRect(-w / 2, -H / 2, w, H); noShade(g); g.drawImage(cropped(img, pw, phh, i), -pw / 2, -H / 2 + p, pw, phh);
      if (i.cap) { g.save(); g.beginPath(); g.rect(-pw / 2, H / 2 - 9 * u, pw, 9 * u); g.clip(); g.font = `500 ${5.4 * u}px Caveat,cursive`; g.fillStyle = DARK; g.textAlign = "center"; const ls = wrapText(g, i.cap, pw), lh = 5.4 * u, top = H / 2 - 4.5 * u - ls.length * lh / 2; ls.forEach((l, n) => g.fillText(l, 0, top + n * lh + baseline(g, lh))); g.restore(); } return;
    }
    if (f === "film") { g.fillStyle = DARK; g.fillRect(-w / 2, -h / 2, w, h); g.drawImage(cropped(img, w - 2.4 * u, h - 8 * u, i), -w / 2 + 1.2 * u, -h / 2 + 4 * u); g.fillStyle = "#fff"; for (let x = -w / 2 + u; x < w / 2 - u; x += 4 * u) for (const y of [-h / 2 + 1.1 * u, h / 2 - 2.8 * u]) g.fillRect(x, y, Math.min(2 * u, w / 2 - u - x), 1.7 * u); return; }
    if (f === "thick") { const b = 1.6 * u, o = .35 * u; g.fillStyle = DARK; g.fillRect(-w / 2 - o, -h / 2 - o, w + 2 * o, h + 2 * o); g.fillStyle = "#fff"; g.fillRect(-w / 2, -h / 2, w, h); g.drawImage(cropped(img, w - 2 * b, h - 2 * b, i), -w / 2 + b, -h / 2 + b); return; }
    if (f === "torn") clipPoly(g, TORN, w, h);
    if (f === "round") { g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 7); g.clip(); }
    if (f === "arch") { const r = Math.min(w / 2, h); g.beginPath(); g.moveTo(-w / 2, h / 2); g.lineTo(-w / 2, -h / 2 + r); g.arc(0, -h / 2 + r, r, Math.PI, 0); g.lineTo(w / 2, h / 2); g.closePath(); g.clip(); }
    if (f.slice(0, 2) === "m-") { const c = document.createElement("canvas"), q = c.getContext("2d"), k = f.slice(2), m = await svgImg(maskSvg(k), w, h); c.width = Math.ceil(w); c.height = Math.ceil(h); q.drawImage(cropped(img, w, h, i), 0, 0, c.width, c.height); q.globalCompositeOperation = "destination-in"; if (m) q.drawImage(m, 0, 0, c.width, c.height); g.drawImage(c, -w / 2, -h / 2, w, h); return; }
    if (f === "plain") shade(g, "#00000044", 1.2 * u, 0, .2 * u); g.drawImage(cropped(img, w, h, i), -w / 2, -h / 2, w, h); return;
  }
  if (i.t === "emoji") { const z = w * .82; g.font = `400 ${z}px 'Familjen Grotesk',sans-serif`; g.textAlign = "center"; g.fillStyle = DARK; g.fillText(i.k, 0, -w / 2 + baseline(g, w)); return; }
  if (i.t === "text") {
    const s = num(i.s, 6) * u, f = fontOf(i.font), c = colour(i.c, DARK), l = contrast(c), lk = i.look, pad = lk === "label" ? [.18 * s, .5 * s] : lk === "note" ? [.7 * s, .7 * s] : [0, 0], lh = lineOf(i) * s, sp = num(i.ls) / 100 * s; if ("textRendering" in g) g.textRendering = "geometricPrecision"; g.font = `${i.i ? "italic " : ""}${weightOf(i)} ${s}px ${f[2]}`; if (sp && "letterSpacing" in g) g.letterSpacing = sp + "px";
    const ls = wrapText(g, shownText(i), w - 2 * pad[1]), text = ls.length * lh, H = Math.max(text + 2 * pad[0], lk === "note" ? noteH(i) * u : 0), al = i.al || "center", top = -text / 2;
    if (lk === "label" || lk === "note") { if (lk === "note") shade(g, "#00000066", 1.6 * u, 0, .9 * u); g.fillStyle = c; g.beginPath(); lk === "note" ? g.rect(-w / 2, -H / 2, w, H) : g.roundRect(-w / 2, -H / 2, w, H, .25 * s); g.fill(); noShade(g); }
    g.textAlign = al; const x = al === "left" ? -w / 2 + pad[1] : al === "right" ? w / 2 - pad[1] : 0, base = baseline(g, lh), ink = lk === "label" || lk === "note" ? l : lk === "glow" ? "#ffffff" : c; g.lineJoin = "round";
    ls.forEach((t, n) => {
      const y = top + n * lh + base, put = (col, d = 0) => { g.fillStyle = col; g.fillText(t, x + d, y + d); };
      if (lk === "hollow") { g.strokeStyle = c; g.lineWidth = .03 * s; g.strokeText(t, x, y); return; } if (lk === "outline") { g.strokeStyle = l; g.lineWidth = .2 * s; g.strokeText(t, x, y); } if (lk === "shadow") put(l, .07 * s); if (lk === "echo") { put(c + "44", .14 * s); put(c + "88", .07 * s); }
      if (lk === "glow") for (const b of [.5, .18]) { shade(g, c, b * s, 0, 0); put(ink); } if (lk === "lift") shade(g, "#00000099", .2 * s, 0, .06 * s); put(ink); noShade(g);
      if (i.u || i.st) { const m = g.measureText(t).width, x0 = al === "left" ? x : al === "right" ? x - m : x - m / 2, k = Math.max(1, s * .06); if (i.u) g.fillRect(x0, y + s * .1, m, k); if (i.st) g.fillRect(x0, y - s * .28, m, k); }
    }); return;
  }
  if (i.t === "table") {
    const rows = rowsIn(i), n = rows[0].length, s = num(i.s, 3) * u, b = .25 * u, cw = (w - b * (n + 1)) / n, lh = 1.25 * s, font = y => `${y ? 500 : 700} ${s}px 'Familjen Grotesk',sans-serif`, hs = rows.map((r, y) => { g.font = font(y); return Math.max(1, ...r.map(v => wrapText(g, v, cw - s).length)) * lh + .8 * s; }), H = hs.reduce((a, v) => a + v + b, b); g.fillStyle = DARK; g.fillRect(-w / 2, -H / 2, w, H); g.textAlign = "left"; let y = -H / 2 + b;
    rows.forEach((r, q) => { r.forEach((v, k) => { const x = -w / 2 + b + k * (cw + b), c = q ? "#ffffff" : colour(i.c, "#ffd02e"); g.fillStyle = c; g.fillRect(x, y, cw, hs[q]); g.font = font(q); g.fillStyle = contrast(c); wrapText(g, v, cw - s).forEach((t, m) => g.fillText(t, x + .5 * s, y + .4 * s + m * lh + baseline(g, lh))); }); y += hs[q] + b; }); return;
  }
  if (i.t === "tex") { const h = num(i.h, 20) * u, im = await loadImg(texture(TEXTURES[i.k] ? i.k : "grain", colour(i.c, DARK))); if (im) g.drawImage(im, -w / 2, -h / 2, w, h); return; }
  const h = num(i.h, i.t === "swatch" ? num(i.w, 20) : 5) * u;
  if (i.t === "tape") { g.globalAlpha *= .86; clipPoly(g, TAPED, w, h); g.fillStyle = i.k === "stripe" ? "#fff" : colour(i.c); g.fillRect(-w / 2, -h / 2, w, h); if (i.k === "stripe") { g.fillStyle = colour(i.c); const p = 2.8 * u * Math.SQRT2; for (let x = -w / 2 - h; x < w / 2 + h; x += p) { g.beginPath(); g.moveTo(x, -h / 2); g.lineTo(x + p / 2, -h / 2); g.lineTo(x + p / 2 + h, h / 2); g.lineTo(x + h, h / 2); g.fill(); } } return; }
  if (i.t === "swatch") { g.fillStyle = colour(i.c); g.fillRect(-w / 2, -h / 2, w, h); return; }
  if (i.t === "ink") { g.strokeStyle = colour(i.c, DARK); g.lineWidth = num(i.sw, 1) * u; g.lineCap = g.lineJoin = "round"; g.beginPath(); (i.p || []).forEach((p, n) => g[n ? "lineTo" : "moveTo"](num(p[0]) * u - w / 2, num(p[1]) * u - h / 2)); g.stroke(); return; }
  // Stickers and elements spill a little past their box, so they are drawn with a margin.
  const el = i.t === "el", H = el ? h : w, vb = el ? elH(i.k) : 100, m = 12, W2 = w * (1 + 2 * m / 100), H2 = H * (1 + 2 * m / vb), inner = el ? elInner(i.k, i.c, i.o) : sticker(i.k).replace(/^<svg[^>]*>|<\/svg>$/g, "");
  const im = await svgImg(`<svg viewBox="${-m} ${-m} ${100 + 2 * m} ${vb + 2 * m}" preserveAspectRatio="none">${inner}</svg>`, W2, H2); if (im) g.drawImage(im, -W2 / 2, -H2 / 2, W2, H2);
}
async function pagePic(p) {
  const a = areaOf(p), u = pressU(a), PRESS = Math.round(a.w * u), H = Math.round(a.h * u), mk = () => { const c = document.createElement("canvas"); c.width = PRESS; c.height = H; return c; }, c = mk(), g = c.getContext("2d");
  const used = (p.items || []).filter(i => i.t === "text").map(i => [weightOf(i), fontOf(i.font)[2]]); await Promise.all([...used, [500, "Caveat"], [500, "'Familjen Grotesk'"], [700, "'Familjen Grotesk'"]].map(([w, f]) => document.fonts.load(`${w} 40px ${f}`).catch(() => {})));
  g.fillStyle = colour(p.bg, "#ffffff"); g.fillRect(0, 0, PRESS, H);
  if (p.bgp) { const u2 = await photoUrl(p.bgp), im = u2 && await loadImg(u2); if (im) g.drawImage(cropped(im, PRESS, H, {}), 0, 0); if (p.soft) { g.globalAlpha = .6; g.fillRect(0, 0, PRESS, H); g.globalAlpha = 1; } }
  if (PATS[p.pat] && PATS[p.pat][2]) { const t = PATS[p.pat][1] * u, im = await svgImg(patSvg(p.pat, pageInk(p)), t, t); if (im) for (let y = -((a.y * u % t + t) % t); y < H; y += t) for (let x = -((a.x * u % t + t) % t); x < PRESS; x += t) g.drawImage(im, x, y, t, t); }
  for (const i of p.items || []) {
    const op = num(i.op, 100) / 100, t = op < 1 ? mk() : c, q = t.getContext("2d"); q.save(); q.translate((num(i.x) - a.x) * u, (num(i.y) - a.y) * u); q.rotate(num(i.r) * Math.PI / 180); await drawItem(q, i, u); q.restore();
    if (op < 1) { g.globalAlpha = op; g.drawImage(t, 0, 0); g.globalAlpha = 1; }
  }
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("No picture")), "image/jpeg", .92));
}
// The picture is shown first. Saving or sharing is then its own tap, which phones insist on.
acts.edPic = async () => {
  if (PIC.busy || !ED.p) return; PIC.busy = true; toast("Making your picture..."); stopTyping(); ED.sel = []; selBox(); edUI();
  try {
    const name = (ED.p.title || "dogear " + (isBoard() ? "board" : "page")).replace(/[^\p{L}\p{N} _-]+/gu, "").trim().slice(0, 60) || "dogear", blob = await pagePic(copy(ED.p)); if (!ED.p) return; PIC.file = new File([blob], name + ".jpg", { type: "image/jpeg" }); if (PIC.url) URL.revokeObjectURL(PIC.url); PIC.url = URL.createObjectURL(blob);
    const can = navigator.canShare && navigator.canShare({ files: [PIC.file] }); form = null; const d = $("#dlg"); d.innerHTML = `<div class="picview"><header><h2>Your picture</h2>${btn("memShut", "", { icon: "x", name: "Close", cls: "btn icon" })}</header><img src="${PIC.url}" alt="The finished page"><div class="row">${btn("picSave", "Save picture", { icon: "save2", cls: "btn main" })}${can ? btn("picShare", "Share", { icon: "link" }) : ""}</div></div>`; if (!d.open) d.showModal();
  } catch (e) { toast("That page couldn't be made into a picture. Try again in a moment."); } finally { PIC.busy = false; }
};
const PIC = { busy: false, url: "", file: null };
acts.picSave = () => saveFile(PIC.file.name, PIC.file, "image/jpeg");
acts.picShare = () => navigator.share({ files: [PIC.file] }).catch(() => {});
