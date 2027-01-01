// holidays.js: public holidays for the Philippines, the US and Australia, worked out here so they show offline.
// PH follows Proclamation 1427 for 2027; later years use the same pattern until theirs is signed. US is the federal list with
// its days off. AU is the national list, plus King's Birthday where most states keep it. Holidays of a single state are left out.
const LANDS = [["PH", "Philippines"], ["US", "United States"], ["AU", "Australia"]];
const LUNAR = { 2026: "02-17", 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03", 2031: "01-23", 2032: "02-11" };
function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return `${y}-${pad2(Math.floor(n / 31))}-${pad2(n % 31 + 1)}`; }
// The nth weekday w of month m; n = -1 is the last one.
function nth(y, m, w, n) { if (n < 0) { const e = new Date(y, m, 0); return isoOf(new Date(y, m - 1, e.getDate() - (e.getDay() - w + 7) % 7)); } const f = new Date(y, m - 1, 1).getDay(); return isoOf(new Date(y, m - 1, 1 + (w - f + 7) % 7 + 7 * (n - 1))); }
// Eid follows the moon and is only confirmed shortly before, so these are marked as expected.
function eids(y) { const out = []; try { const f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { month: "numeric", day: "numeric" }); for (let d = y + "-01-01"; d.slice(0, 4) === String(y); d = plusDays(d, 1)) { const p = f.formatToParts(dayOf(d)), g = t => +(p.find(x => x.type === t) || {}).value; if (g("month") === 10 && g("day") === 1) out.push([d, "Eid'l Fitr (expected)"]); if (g("month") === 12 && g("day") === 10) out.push([d, "Eid'l Adha (expected)"]); } } catch (e) {} return out; }
const HOLS = {};
function holsIn(y) {
  if (HOLS[y]) return HOLS[y];
  const by = HOLS[y] = {}, E = easter(y), wd = d => dayOf(d).getDay();
  const add = (c, d, n) => { if (d.slice(0, 4) !== String(y)) return; const l = by[d] = by[d] || [], o = l.find(x => x.n === n); o ? o.by.push(c) : l.push({ n, by: [c] }); }, at = (c, l) => l.forEach(([d, n]) => add(c, d.length === 5 ? y + "-" + d : d, n));
  at("PH", [["01-01", "New Year's Day"], ...(LUNAR[y] ? [[LUNAR[y], "Chinese New Year"]] : []), [plusDays(E, -3), "Maundy Thursday"], [plusDays(E, -2), "Good Friday"], [plusDays(E, -1), "Black Saturday"], ["04-09", "Araw ng Kagitingan"], ["05-01", "Labor Day"], ["06-12", "Independence Day"], ["08-21", "Ninoy Aquino Day"], [nth(y, 8, 1, -1), "National Heroes Day"], ["11-01", "All Saints' Day"], ["11-02", "All Souls' Day"], ["11-30", "Bonifacio Day"], ["12-08", "Immaculate Conception"], ["12-24", "Christmas Eve"], ["12-25", "Christmas Day"], ["12-30", "Rizal Day"], ["12-31", "Last day of the year"], ...eids(y)]);
  const us = (d, n) => { add("US", d, n); const w = wd(d); if (w === 6) add("US", plusDays(d, -1), n + " (day off)"); if (w === 0) add("US", plusDays(d, 1), n + " (day off)"); };
  us(y + "-01-01", "New Year's Day"); us(y + 1 + "-01-01", "New Year's Day"); us(y + "-06-19", "Juneteenth"); us(y + "-07-04", "Independence Day"); us(y + "-11-11", "Veterans Day"); us(y + "-12-25", "Christmas Day");
  at("US", [[nth(y, 1, 1, 3), "Martin Luther King Jr. Day"], [nth(y, 2, 1, 3), "Presidents' Day"], [nth(y, 5, 1, -1), "Memorial Day"], [nth(y, 9, 1, 1), "Labor Day"], [nth(y, 10, 1, 2), "Columbus Day"], [nth(y, 11, 4, 4), "Thanksgiving"]]);
  const au = (d, n) => { add("AU", d, n); const w = wd(d); if (w === 6 || w === 0) add("AU", plusDays(d, w ? 2 : 1), n + " (day off)"); };
  au(y + "-01-01", "New Year's Day"); au(y + "-01-26", "Australia Day");
  at("AU", [[plusDays(E, -2), "Good Friday"], [plusDays(E, 1), "Easter Monday"], ["04-25", "Anzac Day"], [nth(y, 6, 1, 2), "King's Birthday (most states)"], ["12-25", "Christmas Day"], ["12-26", "Boxing Day"]]);
  const x = wd(y + "-12-25"); if (x === 6 || x === 0) add("AU", y + "-12-27", "Christmas Day (day off)"); if (x === 5 || x === 6) add("AU", y + "-12-28", "Boxing Day (day off)");
  return by;
}
const calShows = k => !((cfg().calHide || []).includes(k));
const holidays = d => (holsIn(+d.slice(0, 4))[d] || []).map(h => ({ n: h.n, by: h.by.filter(calShows) })).filter(h => h.by.length).map(h => ({ k: "holiday", id: d + h.n, t: h.n, time: "", c: "#d5d0e4", by: h.by, sub: "Holiday in " + h.by.map(c => ({ PH: "the Philippines", US: "the US", AU: "Australia" })[c]).join(" and ").replace(/ and (?=.* and )/, ", ") }));
