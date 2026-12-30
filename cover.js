// cover.js: the front cover. It shows whenever nobody is signed in and this browser has no journal of its own,
// so being signed out never looks like an empty journal.
const flag = (k, v) => { try { if (v === undefined) return localStorage.getItem("dogear:" + k); v == null ? localStorage.removeItem("dogear:" + k) : localStorage.setItem("dogear:" + k, v); } catch (e) {} return null; };
const onCover = () => !me && !flag("guest") && !LISTS.some(l => list(l).length);
const known = () => !!flag("known"); // someone has signed in on this browser before
const BITS = (() => {
  const pic = (a, b, c) => `<svg viewBox="0 0 100 80" style="display:block;width:100%" aria-hidden="true"><path fill="${a}" d="M0 0h100v80H0z"/><circle cx="70" cy="26" r="13" fill="${b}"/><path fill="${c}" d="M0 80V58q24-18 50 0t50-4v26z"/></svg>`;
  return [
    ["#ff9ec4", "Talk, and it writes the diary", "Tell Dogear about your day. It sorts what you say into your own diary format, and sets the reminders you mention.",
      `<div class="fchat"><p class="msg u">Finished the reel! So tired. Remind me tomorrow 9am to send the invoice</p><p class="msg a">You did it. What was the best bit?</p><div class="saved"><span class="btn sm">${icon("check", 16)}Diary updated</span><span class="btn sm">${icon("check", 16)}Invoice, 9 am</span></div></div>`],
    ["#ff8a70", "Photos go in with tape", "Scrapbook pages and mood boards with stickers, handwriting and a pen. A month of memories plays back as a film.",
      `<div class="fpics"><figure>${pic("#8ccbff", "#ffd02e", "#1c9d5b")}<figcaption>beach at 6 am</figcaption></figure><figure>${pic("#c7b8ff", "#fff", "#ff5b45")}<figcaption>the long way home</figcaption></figure><i>${sticker("star")}</i><i>${sticker("coffee")}</i></div>`],
    ["#ffb35c", "Work stays on its own desk", "One coloured board per client, with deadlines on the same calendar as your birthdays, bills and paydays.",
      `<div class="fdesks"><div style="--c:#c7b8ff"><b>Client one</b><span>Send first cut</span><span>Thumbnails</span></div><div style="--c:#8fe0b0"><b>Client two</b><span>Approve captions</span></div></div>`],
    ["#c6e35a", "Proof that you did it", "Money earned, weight lost, and something new to try every Saturday, Sunday or Monday. Wins go on the wall with a photo.",
      `<div class="fwins">${["crown", "rocket", "heart", "bolt"].map(s => `<i>${sticker(s)}</i>`).join("")}</div>`]
  ];
})();
function coverHtml() {
  const back = known();
  return `<div class="front"><section class="fcover"><div class="fhead"><p class="fname">Dogear</p><h1>${back ? "You're signed out." : "The journal that talks back."}</h1><p class="flead">${back ? "Your journal is safe. Sign in and it opens right where you left it." : "Planner, diary, scrapbook and to-do list, kept by a small piece of paper who asks good questions."}</p>${buddy(back ? "good" : "great")}</div>
<form class="flabel" data-sub="coverIn"><h2>This journal belongs to</h2><label for="c-email">Email</label><input id="c-email" type="email" autocomplete="username" required><label for="c-pass">Password</label><input id="c-pass" type="password" autocomplete="current-password" required><p class="err" id="c-err" role="alert"></p><button class="btn main">Open my journal</button><p class="small">Same email and password as Ledger.</p><div class="row">${btn("coverLink", "Email me a link instead", { cls: "btn quiet sm" })}${btn("guest", "Use without signing in", { cls: "btn quiet sm" })}</div></form></section>
${BITS.map(([c, h, p, art]) => `<section class="fpage" style="--tab:${c}"><div><h2>${h}</h2><p>${p}</p></div>${art}</section>`).join("")}</div>`;
}
// Signs in and reports a problem as a sentence, or "" when it worked.
async function login(email, pass) {
  if (!sb) return "Sign-in couldn't load. Refresh the page and try again.";
  try {
    const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
    if (error) return /invalid login/i.test(error.message) ? "That email and password don't match a Ledger account." : /fetch/i.test(error.message) ? "Can't reach the server. Check your connection." : error.message;
    enter(data.user).catch(x => { console.error(x); toast("Something went wrong opening your journal. Refresh the page."); }); return "";
  } catch (e) { return "Can't reach the server. Check your connection."; }
}
acts.coverIn = async f => { const b = $(".main", f), er = $("#c-err"); er.textContent = ""; b.disabled = true; b.textContent = "Opening…"; const bad = await login($("#c-email").value.trim(), $("#c-pass").value); if (bad) { b.disabled = false; b.textContent = "Open my journal"; er.textContent = bad; } };
acts.coverLink = async () => {
  const e = $("#c-email"), er = $("#c-err"); if (!e.reportValidity()) return; if (!sb) { er.textContent = "Sign-in couldn't load. Refresh the page and try again."; return; }
  const { error } = await sb.auth.signInWithOtp({ email: e.value.trim(), options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
  er.textContent = !error ? "" : /rate limit|security purposes/i.test(error.message) ? "Supabase only sends a few emails an hour. Wait a while, or use your password." : /signups not allowed|not found/i.test(error.message) ? "No Ledger account uses that email." : error.message;
  if (!error) toast("Check your email, and open the link in this browser.", { stay: true });
};
acts.guest = () => { flag("guest", "1"); paint(true); };
// The strip above every page while someone uses the journal without signing in.
function notice() {
  const n = $("#notice"), show = ready && !me && !onCover(); n.hidden = !show; document.body.classList.toggle("noticed", show);
  if (show && !n.firstChild) n.innerHTML = `<p>${known() ? "<b>You're signed out.</b> Your journal is safe. Sign in to see it." : "<b>Not signed in.</b> This journal is only on this device."}</p>${btn("signIn", "Sign in", { cls: "btn sm" })}`; if (!show) n.innerHTML = "";
}
