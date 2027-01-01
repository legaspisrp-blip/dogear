// film.js: "Play the month". motion/memory.html is a HyperFrames composition that reads window.DOGEAR_FILM from this page.
// The player (1.1 MB with its runtime) loads only when someone presses play.
function filmStuff(m) {
  const all = [...Object.keys(S.memories).filter(d => d.slice(0, 7) === m).map(d => ({ d, photo: S.memories[d].photo, text: S.memories[d].text || "" })), ...list("logs").filter(l => l.win && l.photo && l.date.slice(0, 7) === m).map(l => ({ d: l.date, photo: l.photo, text: l.title, win: l.sticker || "star" }))].sort((a, b) => a.d.localeCompare(b.d));
  if (all.length <= 14) return all; return Array.from({ length: 14 }, (_, i) => all[Math.round(i * (all.length - 1) / 13)]); // spread over the month
}
let player = null;
const loadPlayer = () => player = player || new Promise((ok, no) => { if (customElements.get("hyperframes-player")) return ok(); const s = document.createElement("script"); s.src = "vendor/hyperframes-player.global.js"; s.onload = ok; s.onerror = () => { player = null; s.remove(); no(); }; document.head.append(s); });
acts.playFilm = async () => {
  const m = V.mmonth, its = filmStuff(m); if (!its.length) return;
  const dl = $("#film"); dl.innerHTML = `<div class="fctl"><b style="flex:1">${fmt(m + "-01", { month: "long", year: "numeric" })}</b>${btn("closeFilm", "Close")}</div><div class="stagebox" id="filmbox"><p style="padding:24px;color:#1b1a1f">Rolling the film…</p></div>`; dl.showModal();
  try {
    const scenes = await Promise.all(its.map(async i => ({ url: i.photo ? await photoUrl(i.photo) : "", text: i.text, date: fmt(i.d, { weekday: "short", month: "short", day: "numeric" }), stamp: i.win ? sticker(i.win) : "" })));
    const days = new Set([...Object.keys(S.memories), ...Object.keys(S.diary)].filter(d => d.slice(0, 7) === m)).size, wins = list("logs").filter(l => l.win && l.photo && l.date.slice(0, 7) === m).length;
    window.DOGEAR_FILM = { month: fmt(m + "-01", { month: "long" }), year: m.slice(0, 4), scenes, days, wins, buddy: buddy("great") };
    await loadPlayer(); if (!dl.open) return; const p = document.createElement("hyperframes-player");
    for (const [k, v] of Object.entries({ src: "motion/memory.html?m=" + m + "&t=" + Date.now(), width: 1280, height: 720, controls: "", "audio-locked": "" })) p.setAttribute(k, v); if (!calm()) p.setAttribute("autoplay", "");
    p.style.cssText = "display:block;width:100%;height:100%"; p.addEventListener("error", filmFail); $("#filmbox").replaceChildren(p);
  } catch (e) { filmFail(); }
};
const filmFail = () => { const b = $("#filmbox"); if (b) b.innerHTML = `<p style="padding:24px;color:#1b1a1f">The film couldn't load. Refresh the page and try again.</p>`; };
acts.closeFilm = () => { document.body.append($("#toasts")); $("#film").close(); $("#film").innerHTML = ""; };
