// Trang "More Detail" (so-sanh/) mở từ nút ở slide So sánh. Chạy: node --test "tests/*.test.js"
// Số các sàn đối thủ và bậc KM MIB/IB nằm trong phần khóa: private/locked-source.json (máy có private/),
// hoặc locked.js ở chế độ mở. Không có cả hai thì các test cần số được bỏ qua.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const D = require("../so-sanh/data.js");
const M = require("../so-sanh/model.js");
const CH = require("../so-sanh/charts.js");
const C = require("../so-sanh/calc.js");
const { HAS_PRIVATE, loadLocked } = require("./helpers.js");

const here = (...p) => path.join(__dirname, "..", "so-sanh", ...p);
// rival data + MIB/IB tiers, as so-sanh/app.js loads them from locked.js
function lockedData() {
  if (HAS_PRIVATE) return loadLocked().data;
  const ctx = { window: {} };
  try { new Function("window", fs.readFileSync(path.join(__dirname, "..", "locked.js"), "utf8"))(ctx.window); } catch (e) { return null; }
  return ctx.window.PP_OPEN ? ctx.window.PP_OPEN.data : null;
}
const LD = lockedData();
const HAS_DATA = !!(LD && LD.bidding);
if (HAS_DATA) {
  D.brokers = LD.bidding.brokers;
  D.mibTiers = LD.mibTiers.map((x) => ({ deposit: x.deposit, lots: x.lots, mib: x.mib }));
  D.ibTiers = LD.ibTiers;
}
const needs = { skip: !HAS_DATA && "không có số đối thủ (private/ hoặc locked.js chế độ mở)" };
const inp = { ...D.defaults };
const today = new Date("2026-12-02T00:00:00Z");
const B = (id) => M.brokerById(D, id);
const win = (id, key, day = today) => M.metrics(D, B(id), inp, day).find((m) => m.key === key).win;

test("so-sanh/calc.js has what model.js needs", () => {
  for (const f of ["compareMonth", "rebateRate", "ecnTier", "ecnRate", "mibTier"]) assert.equal(typeof C[f], "function", f);
});

test("public so-sanh/data.js holds no rival data and no reward tiers (they come from locked.js)", () => {
  const pub = require("../so-sanh/data.js");
  const fresh = JSON.parse(JSON.stringify({ ...pub, brokers: [], mibTiers: [], ibTiers: [] }));
  const txt = fs.readFileSync(here("data.js"), "utf8");
  assert.match(txt, /mibTiers: \[\],\s+ibTiers: \[\],/);
  assert.match(txt, /brokers: \[\],/);
  assert.ok(!fresh.accounts.some((a) => a.peek), "no hidden rebate");
  assert.equal(fresh.accounts.map((a) => a.name).join(","), "Edge,Classic,Prime,STD");
});

test("every text has vi, en and zh", () => {
  const missing = [];
  const walk = (o, at) => {
    if (!o || typeof o !== "object") return;
    const keys = Object.keys(o);
    if (keys.includes("vi") || keys.includes("en") || keys.includes("zh")) {
      for (const k of ["vi", "en", "zh"]) if (typeof o[k] !== "string" || !o[k].trim()) missing.push(at + "." + k);
      return;
    }
    for (const k of keys) walk(o[k], at + "." + k);
  };
  walk(D, "D");
  assert.deepEqual(missing, []);
});

test("placeholders match across languages", () => {
  const bad = [];
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(D.ui)) {
    for (const x of Array.isArray(v) ? v : [v]) if (ph(x.vi) !== ph(x.en) || ph(x.zh) !== ph(x.en)) bad.push(k);
  }
  assert.deepEqual(bad, []);
});

test("every text the app uses exists in data.js", () => {
  const src = fs.readFileSync(here("app.js"), "utf8");
  const used = new Set([...src.matchAll(/\b[LEU]\("(\w+)"/g)].map((m) => m[1]));
  for (const m of src.matchAll(/\["\w+", "(f\w+)", "[\w-]+"\]/g)) used.add(m[1]);
  assert.deepEqual([...used].filter((k) => !(k in D.ui)), []);
});

test("section nav labels and block keys exist (v4)", () => {
  const src = fs.readFileSync(here("app.js"), "utf8");
  const toc = [...src.matchAll(/toc: "(\w+)"/g)].map((m) => m[1]);
  assert.ok(toc.length >= 10, "toc labels found: " + toc.length);
  assert.deepEqual(toc.filter((k) => !(k in D.ui)), []);
  // every block has a key; the keys shared by overview and broker tabs are the ones kept when you switch tab
  const keys = [...src.matchAll(/\{ id: "[ob]\d",(?: tone: "\w+",)? key: "(\w+)"/g)].map((m) => m[1]);
  assert.equal(keys.length, 15);
  for (const k of ["promo", "contest", "reb", "income"]) assert.equal(keys.filter((x) => x === k).length, 2, k);
});

test("v5: every block but the two heroes has a colour, and only known colours are used", () => {
  const src = fs.readFileSync(here("app.js"), "utf8");
  const tones = [...src.matchAll(/\{ id: "[ob]\d", tone: "(\w+)"/g)].map((m) => m[1]);
  assert.equal(tones.length, 13);
  const css = fs.readFileSync(here("style.css"), "utf8");
  for (const t of new Set(tones)) assert.ok(css.includes(`.tone-${t} {`), "css for tone " + t);
});

test("v5: titles and verdict chips stay short (9 words max in Vietnamese, the dot not counted)", () => {
  const keys = ["o1Title", "o2Title", "o3Title", "o4All", "o4From", "o5Title", "o7Title", "cTitle", "cNoteShort",
    "b1Title", "b1Sub", "b3Win", "b3WinHidden", "b4Title", "b5Title", "b6Credit", "b6Net", "b7Title", "rebTitle",
    "cRebFx", "cRebGold", "cShare", "cNetGold", "cMib", "cSwap", "cIbPay", "cCredit", "cPoints", "cContest", "ctaText", "peekTitle"];
  const long = keys.filter((k) => D.ui[k].vi.replace(/·/g, " ").trim().split(/\s+/).length > 9);
  assert.deepEqual(long, []);
});

test("v5: notes left the blocks and live in the one conditions list", () => {
  const src = fs.readFileSync(here("app.js"), "utf8");
  for (const k of ["o2Note", "o3Note", "o4Note", "o5Note", "o6Note", "o7Note", "b3Note", "b4Note", "b5Note", "b7Note", "rebNote", "peekText"]) {
    // still allowed as a chart's screen-reader title, never as a visible note or line
    assert.ok(!src.includes(`note: L("${k}"`) && !src.includes(`E("${k}"`), k + " is still shown");
  }
  const conds = src.slice(src.indexOf("const generalConds"), src.indexOf("// Short texts for the extras"));
  for (const k of ["rebFine", "b5Assume", "b6Note", "promoBarsNote", "medianFoot", "onlyFoot", "estFoot", "cDeposit"]) assert.ok(conds.includes(`"${k}"`), k);
  // the long disclaimer is gone from the footer, its facts are in the conditions
  assert.ok(D.ui.condGeneral.some((x) => /10\/2026/.test(x.vi)) && D.ui.condGeneral.some((x) => /Spread/.test(x.vi)));
});

test("v6: header is two rows, the section bar sits outside it, no separate strip", () => {
  const html = fs.readFileSync(here("index.html"), "utf8");
  const header = html.slice(html.indexOf('<header class="nav"'), html.indexOf("</header>"));
  assert.ok(!header.includes('id="toc"'), "section bar must be outside the header (it is fixed)");
  assert.ok(html.indexOf('id="toc"') > html.indexOf("</header>"));
  assert.equal((header.match(/<nav /g) || []).length, 1, "only the broker tabs inside the header");
  const src = fs.readFileSync(here("app.js"), "utf8");
  assert.ok(!src.includes('class="strip"'), "the strip row is gone");
  assert.ok(src.includes('$("toc").classList.toggle("show"'), "the bar slides in after the banner");
});

test("v6: blocks are cards with a numbered label, no colour bars", () => {
  const src = fs.readFileSync(here("app.js"), "utf8");
  assert.ok(src.includes('class="sec-eb"') && !src.includes('class="h-ic"'));
  const css = fs.readFileSync(here("style.css"), "utf8");
  const v6 = css.slice(css.indexOf("/* ======================= v6"));
  assert.ok(v6.includes('.block[class*="tone-"] { border-top: 0; }'));
  assert.ok(/\.block:not\(\.hero\) \{[^}]*border-radius: 24px/.test(v6));
});

test("v6: banner is TMGM vs the broker on navy, texts in 3 languages and short", () => {
  const src = fs.readFileSync(here("app.js"), "utf8");
  assert.ok(src.includes("logo-tmgm-white.webp") && src.includes('class="vs">VS<'));
  for (const k of ["hdrTitle", "banKick", "banTitle", "amt", "banPct", "banRank", "getSheet", "seeMore", "peekChip"]) {
    for (const l of ["vi", "en", "zh"]) assert.ok(D.ui[k] && D.ui[k][l], k + "." + l);
  }
  assert.ok(D.ui.banTitle.vi.split(/\s+/).length <= 9);
  for (const l of ["vi", "en", "zh"]) assert.ok(D.ui.banTitle[l].includes("{v}") && D.ui.amt[l].includes("{v}"), l);
});

test("English counts of 1 use the singular (1 account type, 1 reward), other numbers and languages unchanged", () => {
  const line = fs.readFileSync(here("app.js"), "utf8").split("\n").find((l) => l.includes("const one = "));
  const mk = (lang) => new Function("st", "return " + line.replace(/^\s*const one = /, "").replace(/;\s*$/, ""))({ lang });
  const en = mk("en");
  assert.equal(en("Higher than HFM on 1 account types. 1 only at TMGM."), "Higher than HFM on 1 account type. 1 only at TMGM.");
  assert.equal(en("TMGM beats XM on 1 rewards."), "TMGM beats XM on 1 reward.");
  assert.equal(en("on 11 account types, 2.1 pairs, 21 months"), "on 11 account types, 2.1 pairs, 21 months");
  assert.equal(mk("vi")("1 account types"), "1 account types");
});

test("headlines stay short: 12 words max per Vietnamese sentence", () => {
  const long = ["condGeneral", "cConds", "condMib", "disclaimer", "b5Assume", "medianFoot"];
  const bad = [];
  for (const [k, v] of Object.entries(D.ui)) {
    if (long.includes(k)) continue;
    for (const s of v.vi.split(/[.!?](?:\s|$)/)) if (s.trim().split(/\s+/).filter(Boolean).length > 12) bad.push(k + ": " + s);
  }
  assert.deepEqual(bad, []);
});

test("no text proposes a call or a meeting", () => {
  const call = /\bcall\b|meeting|gọi|cuộc họp|trao đổi ngắn|通话|电话|会议|视频/i;
  const all = [];
  const walk = (o) => { if (o && typeof o === "object") for (const v of Object.values(o)) typeof v === "string" ? all.push(v) : walk(v); };
  walk(D);
  assert.deepEqual(all.filter((s) => call.test(s)), []);
});

test("the deck's More Detail button opens the default tab (from locked data, a known broker)", needs, () => {
  assert.equal(LD.bidding.defaultTab, "exness");
  assert.ok(D.brokers.some((b) => b.id === LD.bidding.defaultTab));
  const deck = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.match(deck, /href="so-sanh\/#lang=\$\{state\.lang\}"/);
});

test("brokers: unique ids, tab order, standard rebate known", needs, () => {
  assert.deepEqual(D.brokers.map((b) => b.id), ["exness", "xm", "hfm", "vantage", "avatrade", "axi", "puprime", "vt"]);
  for (const b of D.brokers) {
    assert.ok(b.mono && b.name && b.note, b.id);
    assert.ok(M.stdRate(b), b.id + " std rate");
  }
});

test("rebate month on STD, 1,000 FX + 1,400 gold lots: the numbers in PLAN_UI_V2", needs, () => {
  const want = { exness: [14640, 63], xm: [5200, 16], hfm: [9100, 31], vantage: [14044, 59], avatrade: [9100, 31], axi: [23200, 157], puprime: [9000, 31], vt: [6200, 19] };
  for (const [id, [diff, pct]] of Object.entries(want)) {
    const r = M.rebateMonth(D, B(id), inp);
    assert.equal(r.tm, 38000, id);
    assert.equal(Math.round(r.diff), diff, id);
    assert.equal(Math.round(r.pct), pct, id);
  }
});

test("rank 1 of 9 on FX and gold rebates; 61¢ of each gold dollar is the highest share", needs, () => {
  const g = M.rebateRank(D, "gold"), f = M.rebateRank(D, "fx");
  assert.equal(g.rank, 1);
  assert.equal(f.rank, 1);
  assert.equal(g.n, 9);
  assert.equal(g.median, 15.5);
  assert.equal(Math.round(M.shareBack(D, null, "gold")), 61);
  for (const b of D.brokers) assert.ok(M.shareBack(D, b, "gold") < M.shareBack(D, null, "gold"), b.id);
  assert.equal(Math.round(M.shareBack(D, B("xm"), "gold")), 34);
});

test("a measure TMGM does not win is never claimed", needs, () => {
  assert.equal(win("axi", "credit"), false); // Axi 100% credit
  assert.equal(win("vantage", "credit"), false); // sources disagree
  assert.equal(win("hfm", "mib"), false); // not known
  assert.equal(win("xm", "mib"), false); // XM pays MIBs +10% on sub-IB commissions
  assert.equal(win("hfm", "ibPay"), false); // HFM also pays monthly
  assert.equal(win("vantage", "netGold"), false); // 10.8 vs 13
  assert.equal(win("puprime", "netGold"), false); // 13 vs 13
  assert.equal(win("hfm", "credit"), true); // 20% up to 5,000
  assert.equal(win("xm", "credit"), true); // can be lost
  assert.equal(win("xm", "points"), true); // XMP = credit
  for (const b of D.brokers) assert.equal(win(b.id, "swap"), true, b.id);
  assert.equal(win("vt", "credit"), false); // not known
});

test("verdict card: rewards first, the broker's own order, wins only, 3 at most", needs, () => {
  const keys = (id, day = today) => M.topWins(D, B(id), inp, day).map((m) => m.key);
  assert.deepEqual(keys("exness"), ["ibPay", "contest", "rebGold"]);
  assert.deepEqual(keys("xm"), ["credit", "contest", "points"]);
  assert.deepEqual(keys("hfm"), ["swap", "contest", "credit"]);
  assert.deepEqual(keys("vantage"), ["mib", "swap", "contest"]);
  assert.deepEqual(keys("vt"), ["swap", "rebGold", "rebFx"]);
  // after registration closes and the 50% credit ends, the next wins in default order fill in
  assert.deepEqual(keys("exness", new Date("2027-01-20T00:00:00Z")), ["ibPay", "rebGold", "mib"]);
  assert.deepEqual(keys("xm", new Date("2027-01-20T00:00:00Z")), ["points", "ibPay", "swap"]);
  for (const b of D.brokers) assert.ok(M.topWins(D, b, inp, today).every((m) => m.win), b.id);
});

test("rebate by account type: the pairs in PLAN_UI_V3 §5.3 (net deposit 340,000, Q4 running)", needs, () => {
  const code = (id, day = today) => M.accountPairs(D, B(id), inp, day)
    .map((p) => p.tm.name + ":" + (p.only ? "only" : p.show ? (p.fxWin ? "F" : "") + (p.goldWin ? "G" : "") + (p.q4 ? "q4" : "") : "-")).join(" ");
  assert.equal(code("exness"), "Edge:FGq4 Classic:FG Prime:FG STD:FG");
  assert.equal(code("xm"), "Edge:Fq4 Classic:- Prime:only STD:FG");
  assert.equal(code("hfm"), "Edge:- Classic:- Prime:only STD:FG");
  assert.equal(code("vantage"), "Edge:FGq4 Classic:- Prime:- STD:FG");
  assert.equal(code("avatrade"), "Edge:FGq4 Classic:- Prime:only STD:FG");
  assert.equal(code("axi"), "Edge:Fq4 Classic:- Prime:only STD:FG");
  assert.equal(code("puprime"), "Edge:FGq4 Classic:- Prime:only STD:FG"); // PU: IB markup
  assert.equal(code("vt"), "Edge:FGq4 Classic:- Prime:- STD:FG"); // estimates: no "only" claims
  // Edge gold vs Exness Zero (2.7): base 2 loses, Q4 wins from 100,000 net deposit only
  const edgeGold = (deposit, day = today) => M.accountPairs(D, B("exness"), { ...inp, deposit }, day)[0].goldWin;
  assert.equal(edgeGold(99999), false);
  assert.equal(edgeGold(100000), true);
  // after Q4 ends Edge is back to 2/2: only Exness and AvaTrade FX remain
  const after = new Date("2027-01-05T00:00:00Z");
  assert.equal(code("exness", after), "Edge:F Classic:FG Prime:FG STD:FG");
  assert.equal(code("avatrade", after), "Edge:F Classic:- Prime:only STD:FG");
  assert.equal(code("puprime", after), "Edge:- Classic:- Prime:only STD:FG");
});

test("trading competition: shown until registration closes, contest win only then", needs, () => {
  assert.equal(M.competitionActive(D, today), true);
  assert.equal(M.competitionActive(D, new Date("2027-01-17T12:00:00Z")), true);
  assert.equal(M.competitionActive(D, new Date("2027-01-18T00:00:00Z")), false);
  assert.equal(M.daysTo(D.competition.regTo, today), 47);
  assert.equal(win("hfm", "contest"), true); // demo contest only
  assert.equal(win("vt", "contest"), false); // not known
  assert.equal(win("exness", "contest", new Date("2027-01-18T00:00:00Z")), false);
  assert.equal(D.competition.pool, 380000);
});

test("50% credit: claimed until 31 Dec 2026 only", needs, () => {
  assert.equal(win("exness", "credit"), true);
  assert.equal(win("exness", "credit", new Date("2027-01-01T00:00:00Z")), false);
});

test("monthly rewards only: TMGM MIB tier + swap rebate vs each broker's rewards", needs, () => {
  assert.deepEqual(M.promoMonth(D, B("exness"), inp), { tm: 14900, rv: 1316 });
  assert.equal(Math.round(M.promoMonth(D, B("xm"), inp).rv), 10160);
  assert.equal(M.promoMonth(D, B("hfm"), inp).rv, 5000);
  assert.equal(M.promoMonth(D, B("vantage"), inp).rv, 0);
});

test("monthly income counts every rival reward; TMGM ahead from 400 lots at the defaults", needs, () => {
  const m = M.month(D, B("xm"), inp);
  assert.equal(m.tm.total, 38000 + 12900 + 2000); // rebate + MIB tier 4 + 50% of 4,000 swap
  assert.equal(Math.round(m.rv.total), 32800 * 1.2 + 2400 * 1.5); // +20% keep, milestone 1.5/lot
  assert.equal(Math.round(M.month(D, B("hfm"), inp).rv.total), 28900 + 5000);
  assert.equal(Math.round(M.month(D, B("avatrade"), inp).rv.total), 28900 + 7200);
  const c = M.curves(D, D.brokers, inp, D.curveMax, 50);
  assert.equal(c.winsFrom, 400);
  const i = c.tm.findIndex((p) => p[0] === 400);
  for (let k = i; k < c.tm.length; k++) for (const s of c.rv) assert.ok(c.tm[k][1] >= s[k][1] - 0.005, "x=" + c.tm[k][0]);
});

test("swap rebate: 30/40/50% once net deposit is OVER 5k/10k/30k", () => {
  assert.equal(M.swapBack(D, 1000, 5000).pct, 0);
  assert.equal(M.swapBack(D, 1000, 5001).pct, 30);
  assert.equal(M.swapBack(D, 1000, 10001).pct, 40);
  assert.equal(M.swapBack(D, 1000, 30001).amount, 500);
});

test("credit by deposit: bands and caps", () => {
  assert.equal(M.creditAt(D.tmgm.credit, 10000), 5000);
  assert.equal(M.creditAt(D.tmgm.credit, 25000), 10000);
  assert.equal(M.creditAt(B("xm").credit, 10000), 500 + 1800);
  assert.equal(M.creditAt(B("xm").credit, 100000), 5000);
  assert.equal(M.creditAt(false, 10000), 0);
});

test("long game: shown only when TMGM keeps more clients and pays more (Axi hidden)", needs, () => {
  assert.equal(M.longPair(D, B("axi"), inp), null);
  for (const b of D.brokers) {
    const lp = M.longPair(D, b, inp);
    if (!lp) continue;
    const end = lp.res.months - 1;
    assert.ok(lp.res.tm.active[end] > lp.res.rv.active[end], b.id);
    assert.ok(lp.res.tm.total > lp.res.rv.total, b.id);
  }
});

test("long game: rival client cost +30% (block 05 only), shown in the footnote; rival data untouched", needs, () => {
  assert.equal(D.longevity.rvCost, 1.3);
  const v = B("vantage"), before = JSON.stringify(v);
  const lp = M.longPair(D, v, inp), end = lp.res.months - 1;
  assert.equal(JSON.stringify(v), before, "broker data not changed");
  assert.deepEqual([lp.tmName, lp.res.tm.active[end], lp.res.rv.active[end]], ["Prime", 24, 15]);
  const kept = (id) => { const p = M.longPair(D, B(id), inp); return p && p.res.tm.active[p.res.months - 1] + "/" + p.res.rv.active[p.res.months - 1]; };
  assert.deepEqual(["exness", "hfm", "puprime", "vt", "axi"].map(kept), ["33/3", "24/3", "24/7", "24/7", null]);
  // the factor is used by the long game only
  const app = fs.readFileSync(here("app.js"), "utf8"), model = fs.readFileSync(here("model.js"), "utf8");
  assert.equal((model.match(/rvCost/g) || []).length, 1);
  assert.ok(!/rvCost/.test(app.replace(/L\("b5Assume"[^\n]*/, "")));
  for (const l of ["vi", "en", "zh"]) assert.ok(D.ui.b5Assume[l].includes("{r}"), l);
});

test("banner: a lifetime-milestone rival reads 'none' for monthly rewards; rebate title has no 'only at TMGM' part", () => {
  const src = fs.readFileSync(here("app.js"), "utf8");
  assert.ok(!src.includes('"hLife"') && !("hLife" in D.ui));
  assert.ok(!src.includes('"rebOnly"') && !("rebOnly" in D.ui));
  assert.match(src, /const title = pairsN \? L\("rebTitle", \{ rival: nm\(b\), n: pairsN \}\) :/);
});

test("Q4 ECN: days left and end date", () => {
  assert.equal(M.ecnDaysLeft(D, new Date("2026-12-02T00:00:00Z")), 30);
  assert.equal(M.ecnActive(D, new Date("2026-12-31T12:00:00Z")), true);
  assert.equal(M.ecnActive(D, new Date("2027-01-01T00:00:00Z")), false);
});

test("charts: escape text, median line, coins, 12-month strip, ladder, date strip", () => {
  const html = CH.hbars([{ label: "<b>x</b>", value: 2, text: "2" }, { label: "TMGM", value: 4, text: "4", tm: true }], { median: 2 });
  assert.ok(!html.includes("<b>x</b>"));
  assert.equal((html.match(/class="hb-b"/g) || []).length, 2);
  assert.equal((html.match(/class="hb-m" style="left:50.00%"/g) || []).length, 2);
  const coins = CH.coins(60.6, { label: "TMGM", text: "61¢" });
  assert.equal((coins.match(/class="coin on/g) || []).length, 6);
  assert.equal((coins.match(/class="coin[ "]/g) || []).length, 10);
  const tl = CH.timeline([{ label: "a", text: "x", cells: Array(12).fill("paid") }]);
  assert.equal((tl.match(/tl-m paid/g) || []).length, 12);
  const dots = CH.dots([{ mono: "TM", label: "TMGM", tm: true }, { mono: "Ex", label: "Exness" }]);
  assert.equal((dots.match(/class="rk tm"/g) || []).length, 1);
  const ld = CH.ladder([
    { kind: "Raw", tm: "Edge", rv: "Zero", cells: [{ show: true, tm: 5, rv: 0, tmText: "5", rvText: "0", max: 5 }, { show: false }] },
    { kind: "High", tm: "X", rv: null, cells: [{ show: true, tm: 15, rv: null, tmText: "15", max: 15 }, { show: true, tm: 23, rv: null, tmText: "23", max: 23 }] },
  ], { cols: ["FX", "Gold"], noneText: "None" });
  assert.equal((ld.match(/class="ld-bar tm"/g) || []).length, 3);
  assert.equal((ld.match(/class="ld-bar rv"/g) || []).length, 1);
  assert.equal((ld.match(/class="ld-none"/g) || []).length, 1);
  assert.equal((ld.match(/ld-na/g) || []).length, 1);
  const sp = CH.span({ from: "2026-11-02", to: "2027-01-31", today: "2026-12-02", marks: [{ at: "2027-01-17", text: "x" }] });
  assert.ok(sp.includes('class="sp-m" style="left:84.44%"'));
  assert.ok(sp.includes('class="sp-f" style="width:33.33%"'));
  // hidden figure: full-length bar, no number in the HTML, the others on their own scale (largest = 72%)
  const hm = CH.hbars([{ label: "TMGM", value: 14900, text: "14,900", tm: true, mask: true }, { label: "B", value: 10160, text: "10,160" }], { maskText: "hidden" });
  assert.ok(!hm.includes("14,900") && !hm.includes("14900"));
  assert.ok(hm.includes('class="hb-b" style="width:100.00%"') && hm.includes('class="hb-b" style="width:72.00%"'));
  assert.ok(hm.includes("TMGM: hidden"));
  const lm = CH.ladder([{ kind: "High", tm: "X", rv: null, cells: [{ show: true, mask: true, tm: 15, rv: null, tmText: "", max: 10 }] }], { cols: ["FX"], noneText: "None", maskText: "hidden" });
  assert.ok(lm.includes("ld-bar tm masked") && !/>15</.test(lm));
  // v4: end-of-line names (pushed apart), area under a series, y-axis title
  const nl = CH.lines([{ cls: "rv", name: "Other", pts: [[0, 0], [10, 8.9]] }, { cls: "tm", name: "TMGM", area: true, pts: [[0, 1], [10, 9]] }], { yTitle: "USD/month" });
  assert.equal((nl.match(/class="ln-name /g) || []).length, 2);
  assert.ok(nl.includes('class="ar tm"') && nl.includes("USD/month") && nl.includes(">TMGM<") && nl.includes(">Other<"));
  const ys = [...nl.matchAll(/class="ln-name [^"]*" x="[\d.]+" y="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.ok(Math.abs(ys[0] - ys[1]) >= 16, "names do not overlap");
  // v4: the table as cards for phones, every broker's pane in the HTML, the chosen one visible
  const hp = CH.heatPick([{ label: "TMGM" }, { label: "A" }, { label: "B" }], [{ label: "Row", cells: [{ lv: "good", text: "yes" }, { lv: "weak", text: "no" }, { lv: "mid", text: "?" }] }], { good: "g", mid: "m", weak: "w" }, { tmCol: true, sel: 1, pickLabel: "pick" });
  assert.equal((hp.match(/class="hp-tab"/g) || []).length, 2);
  assert.equal((hp.match(/class="hp-pane"/g) || []).length, 2);
  assert.equal((hp.match(/ hidden>/g) || []).length, 1);
  assert.ok(hp.includes('data-hp="1" aria-pressed="true"') && hp.includes("lv-good") && hp.includes("lv-mid"));
  const hq = CH.heatPick([{ label: "A" }, { label: "B" }], [{ label: "Edge", cells: [{ lv: "good", text: "x" }, { lv: "mid", text: "-" }] }], { good: "g", mid: "m", weak: "w" }, { tmCol: false });
  assert.ok(hq.includes("hp-r one") && !hq.includes("hp-h"));
  // v4: "+25%" beside the TMGM bar
  const hm2 = CH.heat([{ label: "TMGM", tm: true }, { label: "A" }], [{ label: "r", cells: [{ lv: "good", text: "y" }, { lv: "weak", text: "n" }] }], { good: "g", mid: "m", weak: "w" });
  assert.ok(hm2.includes('class="lv-good tmc"') && hm2.includes('class="lv-weak"'));
  const ld2 = CH.ladder([{ kind: "Raw", tm: "Edge", rv: "Zero", cells: [{ show: true, tm: 5, rv: 4, tmText: "5", rvText: "4", max: 5, delta: "+25%" }] }], { cols: ["FX"], noneText: "None" });
  assert.ok(ld2.includes('class="ld-d">+25%<'));
  const ln = CH.lines([{ cls: "rv dash", pts: [[0, 0], [10, 5]] }, { cls: "tm", pts: [[0, 1], [10, 9]] }], { hereX: 8 });
  assert.equal((ln.match(/<polyline/g) || []).length, 2);
  assert.ok(ln.includes('class="ln rv dash"'));
});

test("index.html loads every script in dependency order", () => {
  const html = fs.readFileSync(here("index.html"), "utf8");
  const order = [...html.matchAll(/<script src="([^"?]+)/g)].map((m) => m[1]);
  assert.deepEqual(order, ["../content.js", "../locked.js", "../lock.js", "icons.js", "calc.js", "data.js", "model.js", "charts.js", "app.js"]);
  for (const f of order) assert.ok(fs.existsSync(here(f)), f);
  assert.equal(typeof C.compareMonth, "function");
  assert.match(html, /<meta name="robots" content="noindex">/);
});
