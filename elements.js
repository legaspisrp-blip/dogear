// elements.js: what the page editor can put on a page besides photos: fonts, photo looks, papers, shapes and drawings.
// Each one is described once, then used both on screen and when a page is saved as a picture (press.js).
const FONTS = [["Caveat", "Handwriting", "Caveat,cursive", 700], ["Familjen", "Clean", "'Familjen Grotesk',sans-serif", 700], ["Young", "Storybook", "'Young Serif',serif", 400], ["Pacifico", "Retro", "Pacifico,cursive", 400], ["Marker", "Marker", "'Permanent Marker',cursive", 400], ["Bebas", "Poster", "'Bebas Neue',sans-serif", 400], ["Elite", "Typewriter", "'Special Elite',monospace", 400], ["Playfair", "Magazine", "'Playfair Display',serif", 700], ["Bagel", "Bubble", "'Bagel Fat One',sans-serif", 400], ["Neon", "Neon sign", "'Tilt Neon',cursive", 400], ["Sacramento", "Signature", "Sacramento,cursive", 400]];
const fontOf = k => FONTS.find(f => f[0] === k) || FONTS[0];
const DARK = "#1b1a1f", STRING = "#8a8896";
const isDark = c => { const n = parseInt(colour(c, "#ffffff").slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 < 140; };
const contrast = c => isDark(c) ? "#ffffff" : DARK;

// Photo looks are colour matrices, so the screen and the saved picture match.
const sat = s => [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, 0, 0, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, 0, 0, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s, 0, 0];
const LOOKS = {
  none: ["Original"], warm: ["Warm", [1.1, .05, 0, 0, .02, .02, 1, 0, 0, .01, 0, 0, .82, 0, 0]], cool: ["Cool", [.88, 0, 0, 0, 0, 0, .99, .03, 0, 0, 0, .06, 1.1, 0, .03]], vivid: ["Vivid", sat(1.55)],
  faded: ["Faded", [.72, .08, .02, 0, .14, .04, .72, .04, 0, .13, .03, .08, .66, 0, .15]], bw: ["Black and white", [.33, .65, .12, 0, -.05, .33, .65, .12, 0, -.05, .33, .65, .12, 0, -.05]], old: ["Old photo", [.39, .74, .18, 0, 0, .34, .66, .16, 0, 0, .26, .51, .13, 0, 0]]
};
document.body.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(LOOKS).filter(([, l]) => l[1]).map(([k, l]) => `<filter id="lk-${k}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${l[1].join(" ")} 0 0 0 1 0"/></filter>`).join("")}</svg>`);

// Papers: [name, tile size in hundredths of the page, what is on the tile]. k is the ink: dark on light paper, white on dark.
const PATS = {
  none: ["Plain"], dots: ["Dots", 4, k => `<circle cx="50" cy="50" r="9" fill="${k}" opacity=".22"/>`], grid: ["Grid", 5, k => `<path d="M0 2h100M2 0v100" stroke="${k}" stroke-width="4" opacity=".13"/>`], lines: ["Lines", 5.5, k => `<path d="M0 2h100" stroke="${k}" stroke-width="4" opacity=".2"/>`],
  stripes: ["Stripes", 8, k => `<path d="M0 0h50v100H0z" fill="${k}" opacity=".08"/>`], checks: ["Picnic", 10, k => `<path d="M0 0h50v100H0zM0 0h100v50H0z" fill="${k}" opacity=".08"/>`],
  hearts: ["Hearts", 9, k => `<path d="M50 70C22 50 28 32 40 32q7 0 10 8 3-8 10-8c12 0 18 18-10 38z" fill="${k}" opacity=".14"/>`], stars: ["Stars", 12, k => `<g fill="${k}" opacity=".3"><path d="M28 14l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/><circle cx="76" cy="30" r="2.5"/><circle cx="60" cy="82" r="3"/><path d="M82 62l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/></g>`],
  confetti: ["Confetti", 20, () => `<g stroke-width="5" stroke-linecap="round" fill="none"><path d="M12 18l8 6" stroke="#ff5b45"/><path d="M58 10l-3 9" stroke="#2f7de1"/><path d="M84 34q6-6 10 2" stroke="#ffb52e"/><path d="M36 44l9-3" stroke="#1c9d5b"/><path d="M70 62l6 7" stroke="#ff7fb0"/><path d="M14 72q5-8 10 0" stroke="#8a5cf0"/><path d="M46 86l9 2" stroke="#ffb52e"/><path d="M90 88l-6 5" stroke="#1c9d5b"/></g>`]
};
const svgUrl = s => "data:image/svg+xml," + encodeURIComponent(s).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29");
const patSvg = (pat, ink) => `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${PATS[pat][2](ink)}</svg>`;

// Elements: [name, height for a width of 100, drawing]. c is the chosen colour; o is true for an outline only.
const shp = (d, c, o) => `<path d="${d}" fill="${o ? "none" : c}" stroke="${o ? c : "none"}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
const L = (d, c, w = 5, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const E = (d, c, w = 3) => `<path d="${d}" fill="${c}" stroke="${DARK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const SHAPES = {
  circle: ["Circle", 100, (c, o) => shp("M50 4a46 46 0 1 0 0 92 46 46 0 0 0 0-92z", c, o)], square: ["Box", 100, (c, o) => shp("M12 4h76q8 0 8 8v76q0 8-8 8H12q-8 0-8-8V12q0-8 8-8z", c, o)], bar: ["Strip", 32, (c, o) => shp("M8 4h84q4 0 4 4v16q0 4-4 4H8q-4 0-4-4V8q0-4 4-4z", c, o)],
  heart: ["Heart", 92, (c, o) => shp("M50 88C-8 48 6 6 29 6q15 0 21 17Q56 6 71 6c23 0 37 42-21 82z", c, o)], star: ["Star", 96, (c, o) => shp("M50 4l14 30 33 4-24 23 6 32-29-16-29 16 6-32L3 38l33-4z", c, o)], triangle: ["Triangle", 90, (c, o) => shp("M50 5l45 80H5z", c, o)],
  burst: ["Burst", 100, (c, o) => shp("M50 3l9 16 15-10 2 18 18-2-6 17 12 8-12 9 7 17-18-1-1 18-16-9-10 16-10-16-16 9-1-18-18 1 7-17L0 50l12-8-6-17 18 2 2-18 15 10z", c, o)], bubble: ["Speech", 84, (c, o) => shp("M16 4h68q12 0 12 12v34q0 12-12 12H46L24 80V62h-8Q4 62 4 50V16Q4 4 16 4z", c, o)],
  cloud: ["Cloud", 66, (c, o) => shp("M26 62a20 20 0 0 1-2-40 27 27 0 0 1 51-3 21 21 0 0 1-1 43z", c, o)], arch: ["Arch", 120, (c, o) => shp("M5 115V50a45 45 0 0 1 90 0v65z", c, o)], blob: ["Blob", 92, (c, o) => shp("M56 5c26-5 40 16 38 38s-4 41-30 44-52-2-58-26S22 11 56 5z", c, o)],
  diamond: ["Diamond", 100, (c, o) => shp("M50 4l46 46-46 46L4 50z", c, o)], hexagon: ["Hexagon", 88, (c, o) => shp("M27 4h46l23 40-23 40H27L4 44z", c, o)], pill: ["Pill", 40, (c, o) => shp("M20 4h60a16 16 0 0 1 0 32H20a16 16 0 0 1 0-32z", c, o)], half: ["Half circle", 52, (c, o) => shp("M4 48a46 46 0 0 1 92 0z", c, o)],
  quarter: ["Quarter", 100, (c, o) => shp("M4 4a92 92 0 0 1 92 92H4z", c, o)], plus: ["Plus", 100, (c, o) => shp("M36 4h28v32h32v28H64v32H36V64H4V36h32z", c, o)], moon: ["Moon", 100, (c, o) => shp("M62 6a46 46 0 1 0 32 60A40 40 0 0 1 62 6z", c, o)], scallop: ["Scallop", 100, (c, o) => shp("M50 4a18 18 0 0 1 17 11 18 18 0 0 1 18 18 18 18 0 0 1 0 34 18 18 0 0 1-18 18 18 18 0 0 1-34 0 18 18 0 0 1-18-18 18 18 0 0 1 0-34 18 18 0 0 1 18-18A18 18 0 0 1 50 4z", c, o)]
};
const LINES = {
  line: ["Line", 10, c => L("M3 5h94", c, 4)], dash: ["Dashes", 10, c => L("M3 5h94", c, 4, 'stroke-dasharray="7 9"')], wave: ["Wave", 18, c => L("M4 9q7.5-11 15 0t15 0 15 0 15 0 15 0 15 0", c, 4)], swash: ["Underline", 20, c => L("M4 9q44-8 92-4Q52 7 24 16", c, 4)],
  arrow: ["Arrow", 40, c => L("M4 20h90M74 5l20 15-20 15", c)], curl: ["Curly arrow", 70, c => L("M5 12C30 4 62 10 56 32S26 50 32 32s50-14 58 26M74 50l17 11 4-20", c)], ring: ["Ring around", 50, c => L("M62 5C30 0 4 10 5 26s30 21 56 19 36-14 34-25S70 4 40 8", c, 3)], rays: ["Rays", 60, c => L("M50 4v20M22 12l10 18M78 12L68 30M4 32l17 9M96 32l-17 9", c)],
  both: ["Double arrow", 30, c => L("M6 15h88M18 4L6 15l12 11M82 4l12 11-12 11", c, 4)], bend: ["Corner arrow", 78, c => L("M6 6v36q0 16 16 16h70M76 44l16 14-16 14", c)], dotline: ["Dotted", 10, c => L("M4 5h93", c, 6, 'stroke-dasharray=".1 10"')], zigzag: ["Zigzag", 20, c => L("M4 16l11-12 12 12 11-12 12 12 11-12 12 12 11-12 12 12", c, 4)],
  curve: ["Curve", 40, c => L("M5 36Q50-26 95 36", c, 4)], brackets: ["Brackets", 100, c => L("M26 4H8v92h18M74 4h18v92H74", c)], cross: ["Cross", 100, c => L("M10 10l80 80M90 10L10 90", c, 9)], tick: ["Tick", 88, c => L("M8 50l28 30L92 10", c, 9)]
};
const THINGS = {
  note: ["Sticky note", 96, c => `<path d="M6 5h88v64L72 91H6z" fill="${DARK}" opacity=".18" transform="translate(2 3)"/><path d="M5 3h89v64L72 91H5z" fill="${c}"/><path d="M94 67H72v24z" fill="${DARK}" opacity=".22"/>`], ticket: ["Ticket", 46, c => E("M4 3h92v12a8 8 0 0 0 0 16v12H4V31a8 8 0 0 0 0-16z", c) + L("M72 8v30", DARK, 2.5, 'stroke-dasharray="3 5"')],
  ribbon: ["Ribbon", 34, c => E("M3 11h20v20H3l8-10zM97 11H77v20h20l-8-10z", c) + E("M14 3h72v21H14z", c)], bow: ["Bow", 62, c => E("M44 26C26 2 6 4 5 14v22c2 12 24 8 39-8zM56 26C74 2 94 4 95 14v22c-2 12-24 8-39-8z", c) + E("M44 36L28 58l12-2 10-18 10 18 12 2-16-22z", c) + E("M43 20h14v17H43z", c)],
  clip: ["Paper clip", 200, c => L("M66 50v96a17 17 0 0 1-34 0V38a25 25 0 0 1 50 0v112a34 34 0 0 1-66 0V62", c, 8)], pin: ["Push pin", 124, c => `<path d="M50 76l-3 42" stroke="#7d7b88" stroke-width="5" stroke-linecap="round"/>` + E("M30 6h40l-5 9v23q18 8 18 24H17q0-16 18-24V15z", c)],
  flags: ["Party flags", 44, c => L("M2 6q48 20 96 0", STRING, 2.5) + [[6, 8, c], [25, 13, "#ffffff"], [43, 15, c], [61, 13, "#ffffff"], [79, 9, c]].map(([x, y, f]) => E(`M${x} ${y}h15l-7.5 22z`, f, 2.5)).join("")], balloon: ["Balloon", 180, c => L("M50 104q-14 20 2 38t-4 34", STRING, 2.5) + E("M50 4c26 0 42 20 42 44S68 98 50 98 8 72 8 48 24 4 50 4zM43 106l7-9 7 9z", c) + L("M26 42q2-18 16-24", "#ffffff", 6)],
  cake: ["Cake", 104, c => E("M10 62h80v38H10z", "#fff3e0") + E("M10 62q0-14 14-14h52q14 0 14 14v8q-7 10-14 0-6 10-13 0-6 10-13 0-7 10-13 0-7 10-13 0-7 10-14 0z", c) + [32, 50, 68].map(x => E(`M${x - 3} 28h6v20h-6z`, "#8ccbff", 2.5) + E(`M${x} 8q7 9 0 15-7-6 0-15z`, "#ffd02e", 2.5)).join("")], firework: ["Firework", 100, c => L("M50 36V8M50 64v28M36 50H8M64 50h28M40 40L20 20M60 40l20-20M40 60L20 80M60 60l20 20", c, 5) + `<g fill="${c}"><circle cx="34" cy="10" r="3.5"/><circle cx="66" cy="10" r="3.5"/><circle cx="34" cy="90" r="3.5"/><circle cx="66" cy="90" r="3.5"/><circle cx="10" cy="34" r="3.5"/><circle cx="10" cy="66" r="3.5"/><circle cx="90" cy="34" r="3.5"/><circle cx="90" cy="66" r="3.5"/></g>`],
  sparkle: ["Sparkles", 100, c => `<g fill="${c}"><path d="M40 14q4 32 34 38-30 6-34 38Q36 58 6 52q30-6 34-38z"/><path d="M78 4q2 13 15 16-13 3-15 16-2-13-15-16 13-3 15-16z"/><path d="M80 68q1 10 11 12-10 2-11 12-1-10-11-12 10-2 11-12z"/></g>`], glass: ["Cheers", 130, c => E("M28 6h44q6 52-22 54Q22 58 28 6z", "#ffffff") + `<path d="M28 27h44q0 30-22 31-22-1-22-31z" fill="${c}"/>` + L("M50 60v56M30 122q20-10 40 0z", STRING, 4) + L("M28 6h44q6 52-22 54Q22 58 28 6z", DARK, 3.5) + '<g fill="#fff"><circle cx="42" cy="40" r="3"/><circle cx="55" cy="34" r="2.5"/><circle cx="52" cy="48" r="2.5"/></g>'],
  note2: ["Music", 100, c => E("M34 20l50-12v56a12 10 0 1 1-8-9V28L42 36v42a12 10 0 1 1-8-9z", c)], place: ["Map pin", 128, c => E("M50 4a42 42 0 0 1 42 42c0 30-42 76-42 76S8 76 8 46A42 42 0 0 1 50 4z", c) + '<circle cx="50" cy="46" r="15" fill="#fff" stroke="#1b1a1f" stroke-width="3"/>'],
  plane: ["Paper plane", 82, c => E("M4 40L96 4 70 76 42 54z", c) + E("M42 54l54-50-64 46v28z", "#ffffff")], leaf: ["Leaf", 110, c => E("M50 106V84C10 74 12 30 50 4c38 26 40 70 0 80z", c) + L("M50 96V28M50 48l14-10M50 62l17-12M50 48L36 38M50 62L33 50", DARK, 2.5)],
  binder: ["Binder clip", 100, c => L("M34 48V20a16 16 0 0 1 32 0v28", STRING, 6) + E("M14 46h72l10 50H4z", c)], camera: ["Camera", 78, c => E("M4 18h24l8-12h28l8 12h24v54H4z", c) + '<circle cx="50" cy="44" r="18" fill="#fff" stroke="#1b1a1f" stroke-width="3"/><circle cx="50" cy="44" r="9" fill="#1b1a1f"/><circle cx="84" cy="28" r="3" fill="#fff"/>']
};
const ELS = { ...SHAPES, ...LINES, ...THINGS };
const elInner = (k, c, o) => { const e = ELS[k] || ELS.circle; return e[2](colour(c, "#ff5b45"), !!o); };
const elH = k => (ELS[k] || ELS.circle)[1];
const elSvg = (k, c, o) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 ${elH(k)}" preserveAspectRatio="none" aria-hidden="true" style="display:block;width:100%;height:100%;overflow:visible">${elInner(k, c, o)}</svg>`;
