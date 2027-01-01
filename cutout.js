// cutout.js: takes the background out of a photo. It runs inside the browser, so photos are never sent anywhere.
// The model (U2-Net small) and its engine are about 15 MB and are fetched from this site the first time they're needed.
const CUT = { ready: null, busy: false, i: null };
const cutPane = () => { const i = edItem(), on = i && i.t === "photo" && i.photo; return ["Cut out", `<p>Keeps the person or thing in your photo and takes the background away.</p>${on ? btn("iCut", i.cutOf ? "Fix this cut-out" : "Cut out this photo", { icon: "cut", cls: "btn main" }) + (i.cutOf ? btn("iUncut", "Put the background back", { icon: "undo" }) : "") : ""}${btn("cutNew", "Choose a photo", { icon: "photo", cls: on ? "btn" : "btn main" })}<p class="small muted">It works best when one thing stands out. Your photos stay on this device while it works. The first time takes a little longer.</p>`]; };
function cutEngine() {
  return CUT.ready = CUT.ready || (async () => {
    if (!window.ort) await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/cutout/ort.wasm.min.js"; s.onload = ok; s.onerror = no; document.head.append(s); });
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("vendor/cutout/", document.baseURI).href; return ort.InferenceSession.create("vendor/cutout/u2netp.onnx", { executionProviders: ["wasm"] });
  })().catch(e => { CUT.ready = null; throw e; });
}
// Returns a canvas the size of the photo, white where the subject is and clear elsewhere.
async function cutMask(img) {
  const s = await cutEngine(), N = 320, c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = N; g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data, x = new Float32Array(3 * N * N), M = [.485, .456, .406], D = [.229, .224, .225]; let top = 1; for (let n = 0; n < d.length; n++) if (n % 4 < 3 && d[n] > top) top = d[n];
  for (let n = 0; n < N * N; n++) for (let k = 0; k < 3; k++) x[k * N * N + n] = (d[n * 4 + k] / top - M[k]) / D[k];
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, N, N]) }), y = out[s.outputNames[0]].data; let lo = Infinity, hi = -Infinity; for (let n = 0; n < N * N; n++) { lo = Math.min(lo, y[n]); hi = Math.max(hi, y[n]); }
  const o = g.createImageData(N, N); for (let n = 0; n < N * N; n++) { const v = (y[n] - lo) / (hi - lo || 1), t = Math.max(0, Math.min(1, (v - .18) / .64)); o.data[n * 4] = o.data[n * 4 + 1] = o.data[n * 4 + 2] = 255; o.data[n * 4 + 3] = t * t * (3 - 2 * t) * 255; } g.putImageData(o, 0, 0);
  const m = document.createElement("canvas"); m.width = img.width; m.height = img.height; const q = m.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(c, 0, 0, m.width, m.height); return m;
}
const applyMask = (img, mask) => { const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = img.width; c.height = img.height; g.drawImage(mask, 0, 0, c.width, c.height); g.globalCompositeOperation = "source-in"; g.drawImage(img, 0, 0); return c; };
// Trims the empty edges and saves. Returns the new photo and the part of the old one it covers.
async function saveCut(c) {
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, e = -1, f = -1; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < a) a = x; if (x > e) e = x; if (y < b) b = y; if (y > f) f = y; }
  if (e < a) return null; const w = e - a + 1, h = f - b + 1, t = document.createElement("canvas"); t.width = w; t.height = h; t.getContext("2d").drawImage(c, -a, -b); const blob = await new Promise(r => t.toBlob(r, "image/webp", .9)).then(x => x && x.type === "image/webp" ? x : new Promise(r => t.toBlob(r, "image/png")));
  const id = "p" + uid(); await keepPhoto(id, blob); return { photo: id, ratio: w / h, x: (a + w / 2) / c.width, y: (b + h / 2) / c.height, w: w / c.width };
}
// First the automatic cut, then a window to check it and touch it up with a brush.
async function startCut(src) {
  if (CUT.busy) return; CUT.busy = true; toast("Cutting it out...", { id: "cut" });
  try { const u = await photoUrl(src.id), img = u && await loadImg(u); if (!img) return toast("That photo isn't on this device yet."); const mask = await cutMask(img); Object.assign(CUT, { img, mask, src, rub: true, size: 7 }); cutWindow(); }
  catch (e) { console.error(e); toast(navigator.onLine === false ? "Cutting out needs the internet the first time." : "That didn't work. Try again in a moment."); } finally { CUT.busy = false; }
}
function cutWindow() {
  form = null; const d = $("#dlg"); d.innerHTML = `<div class="picview cutview"><header><h2>Check the cut-out</h2>${btn("memShut", "", { icon: "x", name: "Close", cls: "btn icon" })}</header><canvas id="cutc" aria-label="Your cut-out. Paint to fix it."></canvas><div class="row between"><div class="chips">${[["1", "Erase"], ["", "Bring back"]].map(([k, l]) => `<button type="button" class="chip" data-act="cutBrush" data-id="${k}" aria-pressed="${CUT.rub === !!k}">${l}</button>`).join("")}</div><label class="slide" style="width:150px"><span>Brush</span><input type="range" min="2" max="20" value="${CUT.size}" data-inp="cutSize"></label>${btn("cutDone", "Use this", { icon: "check", cls: "btn main" })}</div></div>`; if (!d.open) d.showModal();
  const c = $("#cutc"), g = c.getContext("2d"), q = CUT.mask.getContext("2d"), show = () => { g.clearRect(0, 0, c.width, c.height); g.globalAlpha = CUT.rub ? 0 : .28; g.drawImage(CUT.img, 0, 0); g.globalAlpha = 1; g.drawImage(applyMask(CUT.img, CUT.mask), 0, 0); }; c.width = CUT.img.width; c.height = CUT.img.height; CUT.show = show; show(); let last = null, due = 0;
  const paintAt = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * c.width, y = (e.clientY - r.top) / r.height * c.height, s = CUT.size / 100 * Math.max(c.width, c.height); q.globalCompositeOperation = CUT.rub ? "destination-out" : "source-over"; q.strokeStyle = "#fff"; q.lineWidth = s; q.lineCap = "round"; q.beginPath(); q.moveTo(...(last || [x - .1, y])); q.lineTo(x, y); q.stroke(); q.globalCompositeOperation = "source-over"; last = [x, y]; cancelAnimationFrame(due); due = requestAnimationFrame(show); };
  c.onpointerdown = e => { c.setPointerCapture(e.pointerId); last = null; paintAt(e); c.onpointermove = paintAt; }; c.onpointerup = c.onpointercancel = () => { c.onpointermove = null; };
}
acts.cutBrush = e => { CUT.rub = !!e.dataset.id; for (const b of $$(".cutview .chip")) b.setAttribute("aria-pressed", !!b.dataset.id === CUT.rub); CUT.show(); }; acts.cutSize = e => { CUT.size = +e.value; };
acts.cutDone = async () => {
  const { src } = CUT, r = await saveCut(applyMask(CUT.img, CUT.mask)); closeMore(); CUT.img = CUT.mask = null; if (!r) return toast("There was nothing left to keep."); if (!ED.p) return; const i = ED.p.items.find(x => x.id === src.item);
  if (!i) { const got = edAdd({ t: "photo", photo: r.photo, ratio: r.ratio, f: "bare", cap: "", w: 40 * Math.min(1, r.ratio + .2), cutOf: src.id }); return got; }
  // The cut-out stays exactly where it was in the photo.
  edChange(() => { const o = i.cutWas || { ratio: num(i.ratio, 1), or: num(i.or, num(i.ratio, 1)), f: i.f, crop: i.crop || "full", w: i.w, px: num(i.px, 50), py: num(i.py, 50), x: i.x, y: i.y }, moved = [i.x - num(i.cutAt && i.cutAt[0], i.x), i.y - num(i.cutAt && i.cutAt[1], i.y)], k = i.cutW ? i.w / i.cutW : 1, H = o.w / o.ratio, full = o.or > o.ratio ? [H * o.or, H] : [o.w, o.w / o.or], lx = (o.w - full[0]) * o.px / 100 - o.w / 2, ly = (H - full[1]) * o.py / 100 - H / 2; let dx = lx + r.x * full[0]; const dy = ly + r.y * full[1], a = num(i.r) * Math.PI / 180; if (i.flip) dx = -dx;
    Object.assign(i, { photo: r.photo, ratio: r.ratio, or: r.ratio, crop: "full", f: "bare", px: null, py: null, w: r.w * full[0] * k, x: o.x + moved[0] + (dx * Math.cos(a) - dy * Math.sin(a)) * k, y: o.y + moved[1] + (dx * Math.sin(a) + dy * Math.cos(a)) * k, cutOf: src.id, cutWas: o }); i.cutAt = [i.x, i.y]; i.cutW = i.w; }); edUI();
};
acts.iCut = () => { const i = edItem(); if (i && i.photo) return startCut({ id: i.cutOf || i.photo, item: i.id }); };
acts.iUncut = () => { const i = edItem(), o = i.cutWas; edChange(() => { i.photo = i.cutOf; if (o) Object.assign(i, { ratio: o.ratio, or: o.or, f: o.f, crop: o.crop, w: o.w, px: o.px, py: o.py }); else i.f = "plain"; delete i.cutOf; delete i.cutWas; delete i.cutAt; delete i.cutW; }); edUI(); };
acts.cutNew = async () => { const p = ED.p, [n] = await pickPhotos(); if (n && ED.p === p) return startCut({ id: n.photo }); };
