// kit.js: ready-made things for the page editor: templates, text styles, textures, emoji and the words search looks for.
// Templates are drawn on a 100 by 125 page. Photo slots are empty photos: tapping one picks a picture.
const slot = (x, y, w, h, f = "plain", r = 0) => ({ t: "photo", photo: "", cap: "", ratio: w / h, crop: "cell", f, x, y, w, r });
const word = (text, x, y, w, s, font, c = "#1b1a1f", o = {}) => ({ t: "text", text, x, y, w, s, font, c, r: 0, ...o });
const thing = (k, x, y, w, c, o = {}) => ({ t: "el", k, x, y, w, h: w * elH(k) / 100, c, r: 0, ...o });
const block = (x, y, w, h, c) => ({ t: "swatch", x, y, w, h, c, r: 0 });
const strip = (x, y, w, c, r = 0, k = "plain") => ({ t: "tape", k, x, y, w, h: 5, c, r });
const TEMPLATES = [
  ["Mood grid", "#ffffff", () => [slot(26, 27, 46, 48), slot(74, 19, 44, 32), slot(74, 54, 44, 34), slot(26, 76, 46, 46), slot(74, 96, 44, 46), block(13.5, 111, 21, 20, "#c6a58b"), block(38, 111, 22, 20, "#2f3b35")]],
  ["Polaroid wall", "#e9dfd0", () => [word("Little moments", 50, 10, 90, 10, "Pacifico", "#3c2f2a"), slot(28, 44, 42, 42, "polaroid", -5), slot(72, 42, 42, 42, "polaroid", 4), slot(28, 94, 42, 42, "polaroid", 3), slot(72, 95, 42, 42, "polaroid", -4), strip(28, 22, 18, "#ff9ec4", -8), strip(72, 20, 18, "#8ccbff", 6), strip(28, 72, 18, "#8fe0b0", 5), strip(72, 73, 18, "#ffd02e", -6)]],
  ["Magazine cover", "#d9d4cb", () => [slot(50, 62.5, 100, 125, "bare"), word("MOOD", 50, 17, 98, 27, "Playfair", "#ffffff"), word("The new year issue", 30, 92, 50, 7, "Playfair", "#ffffff", { al: "left", i: true }), word("What I'm wearing, watching and wishing for", 30, 107, 50, 3.6, "Familjen", "#ffffff", { al: "left" })]],
  ["Clipboard", "#a8a63a", () => [slot(50, 68, 66, 82, "polaroid", -2), thing("binder", 50, 17, 22, "#3a3a3a"), word("good vibes only", 50, 116, 80, 8, "Sacramento", "#1b1a1f")]],
  ["Big idea", "#f3eee6", () => [block(46, 60, 84, 70, "#ffffff"), word("How I want this year to feel", 42, 50, 68, 10.5, "Familjen", "#1b1a1f", { al: "left" }), word("Because small steps still count.", 38, 82, 60, 4, "Familjen", "#5d5b68", { al: "left", b: false }), thing("clip", 80, 24, 7, "#ff5b45", { r: 8 }), word("Dogear", 22, 12, 30, 3.6, "Familjen", "#1b1a1f", { al: "left" })]],
  ["Three frames", "#8a9490", () => [slot(50, 26, 58, 32), slot(50, 62.5, 58, 32), slot(50, 99, 58, 32), word("quiet days", 50, 120, 80, 5, "Elite", "#ffffff")]],
  ["Vision board", "#1b1a1f", () => [word("2027", 50, 15, 90, 22, "Bebas", "#ffd02e"), slot(25, 48, 42, 42, "m-heart"), slot(74, 46, 42, 36, "round"), slot(26, 92, 42, 44, "arch"), slot(74, 90, 42, 48, "m-blob"), word("Go", 50, 69, 30, 12, "Pacifico", "#ff9ec4", { look: "glow" }), thing("sparkle", 52, 33, 12, "#ffffff"), word("dream it, save for it, do it", 50, 120, 90, 4, "Elite", "#ffffff")]],
  ["Film strip", "#ffffff", () => [slot(30, 24, 52, 40, "film", -3), slot(70, 62, 52, 40, "film", 3), slot(30, 100, 52, 40, "film", -2), word("roll 01", 76, 22, 40, 12, "Marker", "#ff5b45", { r: 6 }), word("shot on a good day", 22, 62, 32, 5, "Caveat"), thing("curl", 20, 76, 20, "#1b1a1f")]],
  ["Week plan", "#fff6dc", () => [word("This week", 32, 11, 54, 11, "Bagel", "#ff5b45", { al: "left" }), ...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, n) => word(d + "\n", 27 + n % 2 * 46, 31 + Math.floor(n / 2) * 26, 42, 4.5, "Familjen", ["#ffd02e", "#ff9ec4", "#8ccbff", "#8fe0b0"][n % 4], { look: "note", nh: 21 })), thing("arrow", 73, 113, 26, "#ff5b45", { r: -8 })]],
  ["Colour story", "#ffffff", () => [slot(50, 42, 92, 76), ...["#2f3b35", "#7d8f69", "#d9c7a3", "#c97b4a", "#8c3b2a"].map((c, n) => block(13.2 + n * 18.4, 95, 18.4, 22, c)), word("Colour story", 30, 115, 52, 8, "Young", "#1b1a1f", { al: "left" })]]
];
// Text styles: a few pieces of type that already look good together.
const COMBOS = [
  ["Let's party!", () => [word("Let's", 40, 14, 46, 15, "Bagel", "#ff5b45", { look: "outline", r: -6 }), word("party!", 56, 29, 66, 20, "Bagel", "#ff5b45", { look: "outline", r: -4 })]],
  ["creating magic", () => [word("creating", 50, 12, 70, 11, "Sacramento", "#8a5cf0"), word("MAGIC", 50, 26, 80, 20, "Neon", "#8a5cf0", { look: "glow" })]],
  ["The weekend edit", () => [word("the weekend", 50, 10, 90, 7, "Elite", "#1b1a1f"), word("EDIT", 50, 27, 80, 30, "Bebas", "#1b1a1f", { ls: 6 })]],
  ["Slow mornings", () => [word("Slow", 50, 13, 80, 18, "Playfair", "#3c2f2a", { i: true }), word("MORNINGS", 50, 28, 90, 6, "Familjen", "#3c2f2a", { ls: 40 })]],
  ["good day", () => [word("good day", 50, 14, 90, 20, "Pacifico", "#2f7de1", { look: "echo" })]],
  ["SALE", () => [word("NEW YEAR", 50, 9, 90, 8, "Marker", "#1b1a1f"), word("new me", 50, 24, 60, 13, "Marker", "#ffd02e", { look: "label", r: -3 })]],
  ["Hollow", () => [word("DREAM", 50, 12, 96, 24, "Bebas", "#ff5b45", { look: "hollow" }), word("DREAM", 50, 31, 96, 24, "Bebas", "#ff5b45")]],
  ["Dear diary", () => [word("Dear diary,", 50, 12, 90, 15, "Caveat", "#1b1a1f"), thing("swash", 50, 22, 60, "#ff9ec4")]]
];
// Textures are made here, once, from a fixed seed, so they always look the same and need no downloads.
const TEXTURES = { grain: "Grain", dust: "Dust", scratches: "Scratches", smoke: "Smoke", crumple: "Crumpled", halftone: "Halftone" }, texMade = {};
function texture(k, c) {
  const key = k + c; if (texMade[key]) return texMade[key];
  const N = 420, cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.width = cv.height = N; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, n = parseInt(c.slice(1), 16), R = n >> 16, G = n >> 8 & 255, B = n & 255;
  if (k === "scratches" || k === "halftone" || k === "dust") {
    g.fillStyle = g.strokeStyle = c;
    if (k === "halftone") for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) { g.beginPath(); g.arc((x + (y % 2 ? .75 : .25)) * 14, (y + .5) * 14, 6.6 * (y + 1) / 30, 0, 7); g.fill(); }
    if (k === "scratches") for (let i = 0; i < 90; i++) { g.globalAlpha = .15 + rnd() * .6; g.lineWidth = .4 + rnd() * 1.1; const x = rnd() * N, y = rnd() * N, l = 20 + rnd() * 160, a = 1.35 + rnd() * .5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + 4, y + Math.sin(a) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    if (k === "dust") for (let i = 0; i < 620; i++) { g.globalAlpha = .2 + rnd() * .7; g.beginPath(); g.arc(rnd() * N, rnd() * N, rnd() < .04 ? 2 + rnd() * 2.5 : .4 + rnd() * .9, 0, 7); g.fill(); }
  } else {
    const d = g.createImageData(N, N), grid = Array.from({ length: 65 * 65 }, rnd), at = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (i, j) => grid[(j & 63) * 65 + (i & 63)]; return (q(a, b) * (1 - s) + q(a + 1, b) * s) * (1 - t) + (q(a, b + 1) * (1 - s) + q(a + 1, b + 1) * s) * t; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let v = 0; if (k === "grain") v = rnd() < .5 ? rnd() * .55 : 0; else { const f = (z, o) => at(x * z + o, y * z + o), a = f(.012, 3) * .5 + f(.027, 9) * .28 + f(.06, 21) * .14 + f(.13, 40) * .08; v = k === "smoke" ? Math.max(0, a - .42) * 3.2 * Math.min(1, x / 70, (N - x) / 70, y / 70, (N - y) / 70) : Math.max(0, 1 - Math.abs(a - .5) * 22) * .5 + Math.max(0, .5 - a) * .9; }
      const o = (y * N + x) * 4; d.data[o] = R; d.data[o + 1] = G; d.data[o + 2] = B; d.data[o + 3] = Math.min(1, v) * 255;
    } g.putImageData(d, 0, 0);
  }
  return texMade[key] = cv.toDataURL();
}
const EMOJI = "🎉 party confetti,🥳 party birthday,🎂 cake birthday,🎁 gift present,🎈 balloon,✨ sparkle magic,🔥 fire hot,❤️ heart love red,💛 heart yellow,💙 heart blue,💚 heart green,💜 heart purple,🤍 heart white,💕 hearts love,😂 laugh funny,😍 love eyes,🥰 love smile,😎 cool sunglasses,🥹 touched tears,😴 sleep tired,🤩 wow star,😭 cry sad,😊 smile happy,🤔 think,🙏 pray thanks,👏 clap,💪 strong gym,👍 thumbs yes,✌️ peace,🫶 heart hands,🍕 pizza food,🍜 noodles food,🍚 rice food,🍔 burger food,🍟 fries food,🍦 ice cream,🍓 strawberry fruit,🥭 mango fruit,🍹 drink juice,🍷 wine drink,🧋 milk tea boba,☕ coffee,🏖️ beach summer,🏊 swim,🏝️ island,⛰️ mountain hike,🌊 wave sea,🌙 moon night,⭐ star,☀️ sun,🌈 rainbow,☁️ cloud,🌸 flower blossom,🌻 sunflower,🌹 rose,🌿 leaf plant,🌴 palm tree,🐶 dog,🐱 cat,🦋 butterfly,🎵 music,🎧 music headphones,🎬 film movie,📷 camera photo,🎮 game,🎨 art paint,📚 books read,✏️ pencil write,💻 laptop work,📱 phone,✈️ plane travel,🚗 car,🏠 house home,🛏️ bed,💼 work bag,💰 money savings,🪙 coin money,📈 chart up growth,🎯 target goal,🏆 trophy win,📌 pin,✅ check done,❌ cross no,⏰ alarm time,📅 calendar,💡 idea light,🔑 key,💎 diamond gem,👑 crown,🎄 christmas tree,🎆 fireworks new year,🇵🇭 philippines flag,🇺🇸 america flag,🇦🇺 australia flag".split(",").map(x => [x.slice(0, x.indexOf(" ")), x.slice(x.indexOf(" ") + 1)]);
const ALSO = { circle: "round dot", square: "box rectangle", bar: "strip rectangle", heart: "love", burst: "badge sale", bubble: "chat speech talk", blob: "organic", pill: "button", scallop: "flower badge", swash: "underline", ring: "circle around", clip: "paperclip", binder: "clipboard clip", flags: "party banner bunting", note2: "music song", place: "location map travel", plane: "paper send travel", leaf: "plant nature", firework: "new year", sparkle: "magic shine stars", glass: "wine champagne cheers drink", ticket: "movie coupon", ribbon: "banner", bow: "gift", tick: "check done yes", cross: "x no wrong", camera: "photo", curl: "arrow loop", bend: "arrow corner", both: "arrow double" };
