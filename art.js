// art.js: the Dogear character, icons and stickers. All drawn as SVG strings.
const MOODS = [["great", "Great"], ["good", "Good"], ["okay", "Okay"], ["low", "Low"], ["rough", "Rough"]];
const MOUTH = {
  great: '<path d="M40 66q12 18 24 0z" fill="#1b1a1f"/><path d="M46 73q6 5 12 0" stroke="#ff6b6b" stroke-width="4"/>',
  good: '<path d="M41 67q11 11 22 0"/>', okay: '<path d="M43 70h18"/>', low: '<path d="M42 73q10-8 20 0"/>',
  rough: '<path d="M41 72q5-6 10 0t11 0"/>', wow: '<ellipse cx="52" cy="71" rx="6" ry="8" fill="#1b1a1f"/>',
  think: '<path d="M47 71q6 3 11-2"/>', sleep: '<ellipse cx="52" cy="71" rx="4" ry="3" fill="#1b1a1f"/>'
};
// The buddy: a sheet of paper with one folded corner. mood is a key of MOUTH.
function buddy(mood = "good", cls = "") {
  const shut = mood === "sleep";
  const eye = x => shut ? `<path d="M${x - 5} 53q5 5 10 0"/>` : `<g class="eye"><ellipse cx="${x}" cy="52" rx="4.6" ry="6.4" fill="#1b1a1f" stroke="none"/><circle cx="${x + 1.6}" cy="${mood === "think" ? 48 : 49.5}" r="1.7" fill="#fff" stroke="none"/></g>`;
  return `<svg class="buddy ${cls}" viewBox="0 0 104 124" aria-hidden="true" fill="none" stroke="#1b1a1f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">
<g class="legs"><path d="M38 100v13h-7M66 100v13h7"/></g>
<g class="body"><path class="arm" d="${mood === "great" || mood === "wow" ? "M16 66L4 52M88 66l12-14" : "M16 68L6 80M88 68l10 12"}"/>
<path d="M22 12h44l22 22v60a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8V18a6 6 0 0 1 6-6z" fill="#fff"/>
<path d="M66 12v15a7 7 0 0 0 7 7h15z" fill="#ff5b45"/>
<path d="M27 88h30M27 94h18" stroke="#c9cbd6" stroke-width="2.4"/>
${eye(40)}${eye(64)}<g>${MOUTH[mood] || MOUTH.good}</g>
<circle cx="31" cy="64" r="4" fill="#ffb3a7" stroke="none"/><circle cx="73" cy="64" r="4" fill="#ffb3a7" stroke="none"/></g></svg>`;
}
const face = mood => `<svg class="face" viewBox="22 40 60 44" aria-hidden="true" fill="none" stroke="#1b1a1f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="40" cy="52" rx="4" ry="5.5" fill="#1b1a1f" stroke="none"/><ellipse cx="64" cy="52" rx="4" ry="5.5" fill="#1b1a1f" stroke="none"/>${MOUTH[mood] || MOUTH.good}</svg>`;

const IC = {
  today: "M4 11l8-7 8 7v9H4zM10 20v-6h4v6", talk: "M4 5h16v11H11l-5 4v-4H4z", calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  journal: "M5 4h11l3 3v13H5zM9 9h6M9 13h6", mood: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z", memory: "M4 5h16v14H4zM4 15l5-5 4 4 3-2 4 4",
  work: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z", wins: "M7 4h10v6a5 5 0 0 1-10 0zM7 6H4q0 5 4 5M17 6h3q0 5-4 5M12 15v5M8 20h8", people: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20q1-6 8-6t8 6",
  money: "M4 7h16v12H4zM4 7l10-3v3M15 13h5", x: "M6 6l12 12M18 6L6 18", size: "M20 13v7h-7M4 11V4h7M20 20L4 4", save: "M4 12a7 6 0 0 1 7-6h4l3-2v4q2 1 2.5 3H22v4h-2q-1 2-3 3v2h-3v-1h-4v1H7v-3q-3-2-3-5zM10 9h4M16.5 11.5h.01", more: "M4 7h16M4 12h16M4 17h10", plus: "M12 5v14M5 12h14", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", check: "M5 12l5 5 9-10",
  trash: "M5 7h14M10 4h4M7 7l1 13h8l1-13", edit: "M5 19l1-4L16 5l3 3L9 18z", mic: "M12 4a3 3 0 0 0-3 3v4a3 3 0 0 0 6 0V7a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v3", send: "M5 12h13M13 6l6 6-6 6", stop: "M7 7h10v10H7z",
  gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4", search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20", play: "M8 5l11 7-11 7z", pause: "M8 5v14M16 5v14", photo: "M4 7h4l2-3h4l2 3h4v12H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  text: "M5 6h14M12 6v13", sticker: "M12 4l2.4 5 5.6.7-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.6-.7z", tape: "M4 15L15 4l5 5L9 20z", draw: "M4 18q4-10 7-4t9-9", undo: "M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3", up: "M12 19V6M6 12l6-6 6 6", copy: "M8 8h11v12H8zM5 16V4h10", shuffle: "M4 7h4l8 10h4M4 17h4l2-3M14 9l2-2h4M18 5l2 2-2 2M18 15l2 2-2 2",
  redo: "M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3", down: "M12 5v13M6 12l6 6 6-6", lock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3", unlock: "M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.5-2", flip: "M12 4v16M9 7L4 17h5zM15 7l5 10h-5z", smile: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9 10h.01M15 10h.01M9 14q3 3 6 0", shapes: "M4 13h7v7H4zM16.5 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 3l4 7H8z", layout: "M4 4h16v16H4zM4 11h16M12 11v9", save2: "M12 4v11M7 10l5 5 5-5M4 20h16",
  minus: "M5 12h14", templates: "M4 4h16v16H4zM4 9h16M10 9v11", cut: "M9 9l11 9M9 15l11-9M6.5 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", rotate: "M19 8a8 8 0 1 0 1 6M20 4v5h-5", group: "M4 4h9v9H4zM11 11h9v9h-9z", fit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", drop: "M12 4q6 7 6 11a6 6 0 0 1-12 0q0-4 6-11z", al_left: "M4 6h16M4 11h10M4 16h16M4 21h10", al_center: "M4 6h16M7 11h10M4 16h16M7 21h10", al_right: "M4 6h16M10 11h10M4 16h16M10 21h10", list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01", space: "M4 5v14M20 5v14M8 12h8M10 9l-3 3 3 3M14 9l3 3-3 3",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4", star: "M12 4l2.4 5 5.6.7-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.6-.7z", link: "M14 5h5v5M19 5l-9 9M10 6H5v13h13v-5", sound: "M4 10v4h4l5 4V6L8 10zM16 9q3 3 0 6"
};
const icon = (k, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`;

// Stickers: [silhouette, colour, inner details]. The silhouette also makes the white die-cut edge.
const eyes = (x1, x2, y) => `<circle cx="${x1}" cy="${y}" r="3.4" fill="#1b1a1f"/><circle cx="${x2}" cy="${y}" r="3.4" fill="#1b1a1f"/>`, line = d => `<path d="${d}" fill="none" stroke="#1b1a1f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
const STICK = {
  star: ["M50 12l11 25 27 3-20 18 6 27-24-14-24 14 6-27-20-18 27-3z", "#ffd02e", eyes(42, 58, 50) + line("M44 59q6 6 12 0")],
  heart: ["M50 84C10 56 14 22 34 22q12 0 16 13 4-13 16-13c20 0 24 34-16 62z", "#ff5b7a", '<path d="M28 38q2-8 9-8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>'],
  sun: ["M50 10l8 14 15-6 0 16 17 2-9 14 9 14-17 2 0 16-15-6-8 14-8-14-15 6 0-16-17-2 9-14-9-14 17-2 0-16 15 6z", "#ff9f2e", '<circle cx="50" cy="50" r="19" fill="#ffd02e"/>' + eyes(43, 57, 48) + line("M44 55q6 6 12 0")],
  cloud: ["M28 74a17 17 0 0 1-2-34 24 24 0 0 1 46-4 19 19 0 0 1 2 38z", "#8ccbff", eyes(43, 59, 54) + line("M47 62q4 3 8 0")],
  coffee: ["M24 34h46v6h6a13 13 0 0 1 0 28h-7q-3 16-16 16H40q-16 0-16-18zM36 14q7 6 0 14M50 14q7 6 0 14", "#fff3e8", '<path d="M29 40h36v8H29z" fill="#8a4b2d"/>' + eyes(40, 55, 58) + line("M43 66q5 4 9 0M36 14q6 6 0 13M50 14q6 6 0 13M71 47q9 0 9 7t-9 7")],
  flower: ["M50 38C40 6 74 8 62 36 88 18 98 48 66 52 96 62 76 90 58 66 62 98 30 94 42 66 20 88 2 58 34 52 2 42 20 14 40 36z", "#ff9ec4", '<circle cx="51" cy="51" r="12" fill="#ffd02e"/>'],
  bolt: ["M58 8L22 56h22l-6 36 40-50H54z", "#ffd02e", ""],
  moon: ["M62 12a40 40 0 1 0 26 56A34 34 0 0 1 62 12z", "#b7a6ff", line("M34 52q5 5 10 0M54 62q5 5 10 0")],
  car: ["M12 66V52l12-4 10-16h30l14 16 12 4v14h-8a9 9 0 0 1-18 0H40a9 9 0 0 1-18 0z", "#ff5b45", '<path d="M36 47l6-10h8v10zM55 37h7l8 10H55z" fill="#d9f0ff"/><circle cx="31" cy="67" r="7" fill="#1b1a1f"/><circle cx="73" cy="67" r="7" fill="#1b1a1f"/>'],
  tapeCas: ["M12 26h76v50H12z", "#8fe0b0", '<path d="M22 34h56v24H22z" fill="#fff"/><circle cx="37" cy="46" r="7" fill="#1b1a1f"/><circle cx="63" cy="46" r="7" fill="#1b1a1f"/>' + line("M34 76l4-10h24l4 10")],
  plane: ["M10 50L88 14 62 86 46 62z", "#8ccbff", line("M88 14L46 62v18l8-11")],
  cherry: ["M52 14q26-4 30 12-18 8-28-4 2 20 14 32a16 16 0 1 1-14 4q-10-14-6-34-14 10-18 26a16 16 0 1 1-10-2q6-24 32-34z", "#ff5b7a", '<path d="M54 18q18-4 26 8-16 6-26-8z" fill="#3db873"/>'],
  bubble: ["M14 18h72v46H50L32 82V64H14z", "#fff", '<text x="50" y="51" font-family="Familjen Grotesk,sans-serif" font-weight="700" font-size="25" text-anchor="middle" fill="#1b1a1f">yay</text>'],
  crown: ["M14 74l-4-46 22 18 18-30 18 30 22-18-4 46z", "#ffd02e", '<circle cx="50" cy="60" r="6" fill="#ff5b7a"/><circle cx="30" cy="62" r="4" fill="#8ccbff"/><circle cx="70" cy="62" r="4" fill="#8ccbff"/>'],
  ghost: ["M22 86V44a28 28 0 0 1 56 0v42l-10-8-9 8-9-8-9 8-9-8z", "#fff", eyes(41, 59, 44) + '<ellipse cx="50" cy="56" rx="4" ry="5" fill="#1b1a1f"/><circle cx="33" cy="53" r="4" fill="#ffb3a7"/><circle cx="67" cy="53" r="4" fill="#ffb3a7"/>'],
  rocket: ["M50 8q22 18 20 46l12 14v14l-20-8H38l-20 8V68l12-14Q28 26 50 8zM42 76h16l-8 18z", "#ff5b45", '<circle cx="50" cy="40" r="10" fill="#d9f0ff" stroke="#1b1a1f" stroke-width="3"/><path d="M42 76h16l-8 17z" fill="#ffd02e"/>']
};
const STICK_KEYS = Object.keys(STICK);
const sticker = k => { const s = STICK[k] || STICK.star; return `<svg class="stk" viewBox="0 0 100 100" aria-hidden="true"><path d="${s[0]}" fill="#fff" stroke="#1b1a1f" stroke-opacity=".16" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/><path d="${s[0]}" fill="#fff" stroke="#fff" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/><path d="${s[0]}" fill="${s[1]}" stroke="#1b1a1f" stroke-width="3.4" stroke-linejoin="round"/>${s[2]}</svg>`; };
