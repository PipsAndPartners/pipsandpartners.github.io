/* "More Detail" page of the deck's Compare slide: TMGM vs each broker, one tab per broker, EN / VI / 中文.
   A block is hidden when TMGM is not ahead on it. ?mode=public = anonymised overview only (for ads).
   Rival data + MIB/IB tiers come from ../locked.js (open mode: window.PP_OPEN; locked: key saved by the deck, "pp-key").
   Hidden figures (like the deck): MIB reward amounts stay blurred until the view code
   (SHA-256 of "pp-peek:" + code = MIB.meta.peekCode, remembered as "pp-peek"); TMGM's bars still show it is higher. */
(function () {
  const D = window.BID, M = window.BidModel, CH = window.Charts, esc = CH.esc;
  const LANGS = [["en", "EN"], ["vi", "VI"], ["zh", "中文"]];
  const LOCALE = { en: "en-US", vi: "vi-VN", zh: "zh-CN" };
  const HTML_LANG = { en: "en", vi: "vi", zh: "zh-Hans" };
  const LETTERS = "ABCDEFGHIJ";
  const today = new Date();
  const PUBLIC = new URLSearchParams(location.search).get("mode") === "public";
  const MIB = window.MIB || null, P = (MIB && MIB.presenter) || {};
  const PEEK_HASH = (MIB && MIB.meta && MIB.meta.peekCode) || "";
  const st = { lang: "en", vs: "overview", inp: { ...D.defaults }, ready: false, peek: false, hp: 0, key: "top", calcOpen: null };
  const isDesk = () => !!(window.matchMedia && window.matchMedia("(min-width: 761px)").matches);
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  // ---------- text and numbers ----------
  const t = (o) => (o && typeof o === "object" ? o[st.lang] || o.en : o);
  const fill = (s, map) => s.replace(/\{(\w+)\}/g, (m, k) => (k in map ? map[k] : m));
  // English counts: "1 account types" -> "1 account type" (VI/ZH have no plural)
  const one = (s) => (st.lang === "en" ? s.replace(/(?<![\d.,])1 (account type|reward|measure|pair|month|group|winner|broker|client)s\b/g, "1 $1") : s);
  const L = (k, map) => one(fill(t(D.ui[k]), map || {}));
  const E = (k, map) => esc(L(k, map));
  const n = (v, d = 0) => new Intl.NumberFormat(LOCALE[st.lang], { maximumFractionDigits: d }).format(v);
  const usd = (v) => n(Math.round(v));
  const pctS = (v) => (v >= 0 ? "+" : "−") + n(Math.abs(Math.round(v))) + "%";
  const lots = () => st.inp.lotsFx + st.inp.lotsGold;
  const nm = (b) => (PUBLIC ? L("anon", { x: LETTERS[D.brokers.indexOf(b)] }) : b.name);
  const mono = (b) => (PUBLIC ? LETTERS[D.brokers.indexOf(b)] : b.mono);
  const nmEst = (b) => nm(b) + (b.est ? "*" : "");
  const tmLabel = "TMGM " + D.pitchAccount;
  const icon = (id) => `<svg class="ic" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
  };
  st.peek = !!PEEK_HASH && store.get("pp-peek") === PEEK_HASH;
  const masked = () => !st.peek;
  const $ = (id) => document.getElementById(id);
  const set = (id, html) => { const el = $(id); if (el) el.innerHTML = html; };
  const cnt = (v, d = 0) => `<span class="cnt" data-count="${v}" data-dec="${d}">${n(v, d)}</span>`;

  // ---------- routing ----------
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    const lang = h.get("lang") || store.get("bid-lang") || "en";
    st.lang = LOCALE[lang] ? lang : "en";
    const vs = h.get("vs");
    // no tab in the link (the deck's "More Detail" button): open the default tab from locked.js (data.bidding.defaultTab)
    const dflt = D.defaultTab && M.brokerById(D, D.defaultTab) ? D.defaultTab : "overview";
    st.vs = PUBLIC ? "overview" : vs === "overview" ? "overview" : vs && M.brokerById(D, vs) ? vs : dflt;
  }
  const writeHash = () => history.replaceState(null, "", location.pathname + location.search + "#vs=" + st.vs + "&lang=" + st.lang);

  // ---------- shared pieces ----------
  const head = (bk, r, i) => `<p class="sec-eb"><i aria-hidden="true"></i>${String(i).padStart(2, "0")} · ${E(bk.toc)}</p><h2><span>${esc(r.title)}</span></h2>` +
    (r.note ? `<p class="note">${esc(r.note)}</p>` : "");
  const panel = (title, body, cls) => `<div class="panel${cls ? " " + cls : ""}">${title ? `<h3>${esc(title)}</h3>` : ""}${body}</div>`;
  const kpi = (label, value, sub, cls) => `<div class="kpi${cls ? " " + cls : ""}"><div class="k-l">${esc(label)}</div><div class="k-v">${value}</div>${sub ? `<div class="k-d">${esc(sub)}</div>` : ""}</div>`;

  function calcSum() { return L("calcSum", { fx: usd(st.inp.lotsFx), gold: usd(st.inp.lotsGold) }); }
  function calcForm() {
    const f = (k, v) => (k === "share" ? v + "%" : usd(v));
    const open = !!st.calcOpen;
    const fields = Object.keys(D.sliders).map((k) => {
      const sl = D.sliders[k];
      return `<label class="fld"><span class="fld-l">${E(k)} <output id="o-${k}">${f(k, st.inp[k])}</output></span>` +
        `<input type="range" name="${k}" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${st.inp[k]}"></label>`;
    }).join("");
    return `<details class="calc-fold" id="calcFold"${open ? " open" : ""}><summary><span class="cf-l">${icon("edit")}${E("calcEdit")}</span>` +
      `<span class="cf-v" id="calcSum">${esc(calcSum())}</span></summary>` +
      `<form class="calc" id="calc" onsubmit="return false">${fields}<button type="button" class="btn ghost" id="reset">${E("reset")}</button></form></details>`;
  }
  function syncOutputs() {
    for (const k of Object.keys(D.sliders)) {
      const o = $("o-" + k), i = document.querySelector(`#calc [name="${k}"]`);
      if (o) o.textContent = k === "share" ? st.inp[k] + "%" : usd(st.inp[k]);
      if (i && Number(i.value) !== st.inp[k]) i.value = st.inp[k];
    }
    const cs = $("calcSum");
    if (cs) cs.textContent = calcSum();
  }

  // Reply: message the BDM (WhatsApp / Telegram from the deck's presenter); never a call.
  function cta(b) {
    const mail = D.contact && D.contact.email;
    const rival = b ? nm(b) : L("ctaAll");
    const msg = encodeURIComponent(L("ctaMsg", { rival }));
    const btns = [
      P.whatsappLink && `<a class="btn light" href="https://wa.me/${esc(P.whatsappLink)}?text=${msg}" target="_blank" rel="noopener">${icon("whatsapp")}WhatsApp</a>`,
      P.telegram && `<a class="btn ghost-d" href="https://t.me/${esc(P.telegram)}" target="_blank" rel="noopener">${icon("send")}Telegram</a>`,
      mail && `<a class="btn ghost-d" href="${esc("mailto:" + mail + "?subject=" + encodeURIComponent(L("mailSubject", { rival })))}">${icon("send")}${E("reply")}</a>`,
    ].filter(Boolean).join("");
    return `<div class="cta"><div><p class="cta-h">${E("ctaTitle")}</p><p class="cta-t">${E("ctaText")}</p></div><div class="cta-b">${btns}` +
      `<button type="button" class="btn ghost-d" id="pdf">${icon("download")}${E("pdf")}</button>` +
      `<button type="button" class="btn ghost-d" id="copyLink">${icon("link")}<span>${E("copyLink")}</span></button></div></div>`;
  }
  function conds(list) {
    return `<details class="conds"><summary>${E("conds")}</summary><ul>` +
      list.map((s) => `<li>${esc(s)}</li>`).join("") + `</ul></details>`;
  }
  const generalConds = () => D.ui.condGeneral.map((x) => fill(t(x), { date: D.updated }))
    .concat(M.competitionActive(D, today) ? [L("cDeposit", { sea: D.competition.depSea, dep: D.competition.dep })] : [])
    .concat([L("medianFoot"), L("rebFine"), L("onlyFoot"), L("promoBarsNote"),
      L("b5Assume", { c: D.longevity.clients, l: D.longevity.lots, s: D.longevity.stop }), L("b6Note"), L("contestFoot"), L("estFoot")])
    .concat(masked() ? [] : [t(D.ui.condMib)], M.competitionActive(D, today) ? D.ui.cConds.map((x) => t(x)) : []);

  // Short texts for the extras. b = null → TMGM (time-limited items checked against today). Returns { lv, text }.
  function feature(key, b) {
    const x = b || M.tmgmNow(D, today), U = (k, m) => L(k, m);
    if (key === "mib") return x.mib === true ? { lv: "good", text: U("yes") } : x.mib === false ? { lv: "weak", text: U("no") } : { lv: "mid", text: U("unknown") };
    if (key === "swap") return !b ? { lv: "good", text: U("swapTm") } : { lv: "weak", text: U(b.swapFree ? "swap0" : "swapNo") };
    if (key === "ibPay") {
      const p = x.ibPay;
      return p === "month" ? { lv: "good", text: U("payMonth") } : p === "life" ? { lv: "mid", text: U("payLife") }
        : p === "first2" ? { lv: "mid", text: U("payFirst2") } : p === "none" ? { lv: "weak", text: U("no") } : { lv: "mid", text: U("unknown") };
    }
    if (key === "contest") {
      if (!b) return { lv: "good", text: U("usdV", { v: usd(D.competition.pool) }) };
      return b.contest === "none" ? { lv: "weak", text: U("contestNone") } : b.contest === "demo" ? { lv: "mid", text: U("contestDemo") } : { lv: "mid", text: U("unknown") };
    }
    if (key === "credit") {
      const c = x.credit;
      if (c === false || (!b && !c)) return { lv: "weak", text: U("no") };
      if (!c) return { lv: "mid", text: U("unknown") };
      return { lv: c.losable ? "mid" : "good", text: U("creditV", { p: c.bands[0][0], m: usd(c.max) }) + ", " + U(c.losable ? "losable" : "keepable") };
    }
    const p = x.points;
    if (p === false) return { lv: "weak", text: U("no") };
    if (!p) return { lv: "mid", text: U("unknown") };
    if (!p.cash) return { lv: "mid", text: U("pointsCredit") };
    return { lv: p.usd >= D.tmgm.points.usd ? "good" : "mid", text: U("pointsV", { v: n(p.usd, 1) }) };
  }
  const FEATURES = [["mib", "fMib", "users"], ["ibPay", "fIbPay", "calendar"], ["swap", "fSwap", "repeat"], ["contest", "fContest", "trophy"], ["credit", "fCredit", "gift"], ["points", "fPoints", "star"]];
  // The trading competition row is shown only while registration is open.
  const features = () => FEATURES.filter(([k]) => k !== "contest" || M.competitionActive(D, today));
  const MARK = { good: "✓", mid: "•", weak: "✗" };
  const CHIP_ICON = { rebFx: "coins", rebGold: "coins", share: "coins", netGold: "candles", mib: "users", swap: "repeat", ibPay: "calendar", credit: "gift", points: "star", contest: "trophy", income: "chart" };
  const KIND = { raw: "kRaw", low: "kLow", mid: "kMid", std: "kStd" };
  const LEVELS = () => ({ good: L("lvGood"), mid: L("lvMid"), weak: L("lvWeak") });
  const isoDay = (d) => d.toISOString().slice(0, 10);
  const DATE_LOCALE = { en: "en-GB", vi: "vi-VN", zh: "zh-CN" };
  const dayFmt = (day, year) => new Intl.DateTimeFormat(DATE_LOCALE[st.lang], { day: "2-digit", month: "2-digit", year: year ? "numeric" : undefined, timeZone: "UTC" }).format(Date.parse(day + "T00:00:00Z"));
  const regDays = () => M.daysTo(D.competition.regTo, today);

  function chipText(m, b) {
    const rival = nm(b);
    switch (m.key) {
      case "rebFx": return L("cRebFx", { tm: n(m.tm, 1), rv: n(m.rv, 1) });
      case "rebGold": return L("cRebGold", { tm: n(m.tm, 1), rv: n(m.rv, 1) });
      case "share": return L("cShare", { tm: m.tm, rv: m.rv, rival });
      case "netGold": return L("cNetGold", { tm: n(m.tm, 1), rv: n(m.rv, 1), rival });
      case "mib": return L("cMib", { rival });
      case "swap": return L("cSwap", { rival });
      case "ibPay": return L("cIbPay", { rival, how: L(b.ibPay === "life" ? "hLife" : b.ibPay === "first2" ? "hFirst2" : "hNone") });
      case "contest": return L("cContest", { v: usd(D.competition.pool), rival, how: L(b.contest === "demo" ? "hContestDemo" : "hContestNone") });
      case "credit": {
        const c = b.credit;
        const how = c === false ? L("hNone") : c.losable ? L("hLosable", { p: c.bands[0][0] }) : L("hLower", { p: c.bands[0][0], m: usd(c.max) });
        return L("cCredit", { rival, how });
      }
      case "points": {
        const p = b.points;
        return L("cPoints", { rival, how: p === false ? L("hNone") : !p.cash ? L("hPointsCredit") : L("hPointsLow", { v: n(p.usd, 1) }) });
      }
      default: return "";
    }
  }

  // How many reward types TMGM has in full (a) and the most any rival has (b).
  function promoCount() {
    const count = (b) => features().filter(([k]) => feature(k, b).lv === "good").length;
    return { a: count(null), b: Math.max(...D.brokers.map(count)) };
  }

  function payRow(label, p, tm) {
    if (p == null) return null;
    const cells = Array.from({ length: 12 }, (_, i) => (p === "month" ? "paid" : p === "first2" ? (i < 2 ? "paid" : "") : p === "life" ? "life" : ""));
    return { label, tm, cells, text: L(p === "month" ? "payMonth" : p === "life" ? "payLife" : p === "first2" ? "payFirst2" : "no") };
  }

  function incomeChart(rivals, c, best) {
    const x = lots();
    const series = rivals.map((b, i) => ({ cls: b === best ? "rv" : "rvx", name: b === best ? nm(best) : "", pts: c.rv[i] }))
      .sort((p, q) => (p.cls === "rv") - (q.cls === "rv"))
      .concat([{ cls: "tm", name: "TMGM", area: true, pts: c.tm }]);
    return CH.lines(series, {
      fmtX: (v) => n(v), fmtY: (v) => (masked() ? "" : usd(v)), yTitle: masked() ? L("axisHidden") : L("axisUsd"),
      hereX: x <= D.curveMax ? x : null, hereText: L("here", { x: n(x) }),
      marks: c.winsFrom > 0 ? [{ x: c.winsFrom, text: n(c.winsFrom), cls: "mk" }] : [], title: L("o4Note"),
    });
  }

  // Trading competition: big number, date strip, deposit line; overview adds 4 prize tiles, a broker tab adds the rival line.
  function contestBody(b) {
    const c = D.competition;
    const strip = CH.span({
      from: c.start, to: c.end, today: isoDay(today), todayText: L("spToday"), title: L("cNote", { reg: dayFmt(c.regTo, true) }),
      marks: [[c.start, "spStart"], [c.regTo, "spReg"], [c.end, "spEnd"]].map(([at, k]) => ({ at, text: dayFmt(at, true) + " · " + L(k) })),
    });
    const big = `<div class="c-big"><span class="c-v">${usd(c.pool)} <small>USD</small></span><span class="c-left">${icon("hourglass")}${E("regLeft", { d: regDays() })}</span></div>`;
    const rival = b && b.contest ? `<p class="c-rival">${icon("x")}<span>${E("cRival", { rival: nm(b), how: L(b.contest === "demo" ? "hContestDemo" : "hContestNone") })}</span></p>` : "";
    const tiles = b ? "" : `<div class="kpis four">` +
      kpi(L("cElite"), usd(c.eliteFirst) + ` <span>USD</span>`, L("cEliteD")) +
      kpi(L("cStd"), usd(c.stdFirst) + ` <span>USD</span>`, L("cStdD", { n: c.stdGroups, sea: c.depSea })) +
      kpi(L("cWeekly"), usd(c.weekly) + ` <span>USD</span>`, L("cWeeklyD", { n: c.weeklyWinners })) +
      kpi(L("cMonthly"), usd(c.monthly) + ` <span>USD</span>`, L("cMonthlyD")) + `</div>`;
    return panel("", big + strip + rival, "contest" + (b ? " compact" : "")) + tiles;
  }
  function contestBlock(b) {
    if (!M.competitionActive(D, today)) return null;
    return { title: L("cTitle", { v: usd(D.competition.pool) }), note: L("cNoteShort", { reg: dayFmt(D.competition.regTo), sea: usd(D.competition.depSea) }), body: contestBody(b) };
  }

  // ---------- overview blocks ----------
  function oHero() {
    const inp = st.inp, N = D.brokers.length + 1;
    const gold = M.rebateRank(D, "gold"), acc = M.tmAcc(D);
    const reb = D.brokers.map((b) => ({ b, r: M.rebateMonth(D, b, inp) }));
    const tmMonth = reb.length ? reb[0].r.tm : 0;
    const order = [{ mono: "TM", label: "TMGM", tm: true, v: tmMonth }].concat(reb.map((x) => ({ mono: mono(x.b), label: nm(x.b), v: x.r.rv })))
      .sort((x, y) => y.v - x.v || (y.tm ? 1 : 0) - (x.tm ? 1 : 0));
    if (!order[0].tm) return null;
    const pc = promoCount();
    const shTm = M.shareBack(D, null, "gold"), shTop = Math.max(...D.brokers.map((b) => M.shareBack(D, b, "gold")));
    const stats = [
      pc.a > pc.b && [cnt(pc.a) + "/" + pc.a, L("kPromo"), L("kPromoD", { b: pc.b })],
      M.competitionActive(D, today) ? [cnt(D.competition.pool) + " USD", L("kContest"), L("kContestD", { d: regDays() })]
        : Math.round(shTm) > Math.round(shTop) && [cnt(Math.round(shTm)) + "¢", L("k2"), L("k2d", { n: N })],
      [cnt(acc.gold) + " USD", L("k1"), L("k1d", { r: gold.rank, n: gold.n })],
    ].filter(Boolean);
    return {
      body: `<div class="ban"><div class="ban-l"><p class="ban-k">${E("eyebrow")}</p>` +
        `<div class="face">${TM_LOGO}<span class="vs">VS</span><span class="stack">${D.brokers.map((b) => `<span class="mono">${esc(mono(b))}</span>`).join("")}</span></div>` +
        `<h1>${E("o1Title", { n: N })}</h1><p class="sub">${E("o1Sub")}</p>${banCtas()}</div>` +
        `<div class="ban-r"><div class="v-pct">#1</div><p class="v-pl">${E("banRank", { n: N })}</p>` +
        `<div class="v-bars">${CH.hbars(order.slice(0, 3).map((x) => ({ label: x.label, value: x.v, text: usd(x.v) + " USD", tm: x.tm, sel: x.tm })), { cls: "wide", title: L("dotsCap") })}</div>` +
        `<ul class="chips">${stats.map(([v, l, dd]) => `<li>${icon("check")}<span><b>${v}</b> ${esc(l)} · ${esc(dd)}</span></li>`).join("")}</ul></div></div>`,
    };
  }

  function oPromo() {
    const pc = promoCount();
    if (pc.a <= pc.b) return null;
    const cols = [{ label: "TMGM", tm: true }].concat(D.brokers.map((b) => ({ label: nmEst(b) })));
    const rows = features().map(([k, lab]) => ({
      label: L(lab), cells: [null].concat(D.brokers).map((b) => { const f = feature(k, b); return { lv: f.lv, text: MARK[f.lv] + " " + f.text }; }),
    }));
    const pm = D.brokers.filter((b) => b.ibPay != null).map((b) => ({ b, p: M.promoMonth(D, b, st.inp) }));
    const tmP = M.promoMonth(D, D.brokers[0], st.inp).tm;
    const beat = pm.filter((x) => x.p.rv < x.p.tm).sort((x, y) => y.p.rv - x.p.rv);
    const bars = beat.length ? panel(L("promoBars"), CH.hbars([{ label: "TMGM", value: tmP, text: usd(tmP), tm: true, sel: true, mask: masked() }]
      .concat(beat.map((x) => ({ label: nm(x.b), value: x.p.rv, text: usd(x.p.rv) }))), { cls: "wide", title: L("promoBars"), maskText: L("hiddenVal") })) : "";
    const pay = [payRow("TMGM", "month", true)].concat(D.brokers.map((b) => payRow(nm(b), b.ibPay))).filter(Boolean);
    const strip = D.tmgm.ibPay === "month" ? panel(L("o6Title"), CH.legend([{ cls: "tl-paid", label: L("lgPaid") }, { cls: "tl-life", label: L("lgLife") }]) +
      CH.timeline(pay, { title: L("o6Title") })) : "";
    return {
      title: L("o5Title", { a: pc.a, b: pc.b }), note: "",
      body: CH.heat(cols, rows, LEVELS()) + CH.heatPick(cols, rows, LEVELS(), { tmCol: true, sel: st.hp, pickLabel: L("pickBroker") }) +
        (M.competitionActive(D, today) ? `<p class="fine">${E("contestFoot")}</p>` : "") + (bars || strip ? `<div class="grid2 mt">${bars}${strip}</div>` : ""),
    };
  }

  function pairCell(p) {
    if (p.only) return { lv: "good", text: L("onlyTm") };
    if (!p.show) return { lv: "mid", text: "—" };
    return { lv: "good", text: (p.q4 ? "Q4 " : "") + "✓ " + [p.fxWin && L("fx"), p.goldWin && L("gold")].filter(Boolean).join(" + ") };
  }
  function oRebate() {
    const pick = ["gold", "fx"].map((k) => ({ k, r: M.rebateRank(D, k) })).find((x) => x.r.rank === 1);
    if (!pick) return null;
    const lab = (row) => (row.tm ? tmLabel : nmEst(M.brokerById(D, row.id)));
    const chart = (k) => {
      const r = M.rebateRank(D, k);
      return panel(L(k === "fx" ? "fxPerLot" : "goldPerLot"),
        CH.hbars(r.rows.map((x) => ({ label: lab(x), value: x.value, text: n(x.value, 1), tm: x.tm, sel: x.tm })), { median: r.median, title: L(k === "fx" ? "fxPerLot" : "goldPerLot") }) +
        `<p class="med">${E("median", { v: n(r.median, 1) })}</p>`);
    };
    const all = D.brokers.map((b) => M.accountPairs(D, b, st.inp, today));
    const pairsN = all.flat().filter((p) => p.show && !p.only).length;
    const rows = D.accounts.map((a, i) => ({ label: a.name + " · " + L(KIND[a.kind]), cells: all.map((ps) => pairCell(ps[i])) }));
    const pcols = D.brokers.map((b) => ({ label: nmEst(b) }));
    const table = panel(L("pairsTitle"), `<p class="pairs-sum">${E("pairsSum", { n: pairsN })}</p>` +
      CH.heat(pcols, rows, LEVELS()) + CH.heatPick(pcols, rows, LEVELS(), { tmCol: false, sel: st.hp, pickLabel: L("pickBroker") }), "mt");
    return {
      title: L("o2Title", { v: n(M.tmAcc(D)[pick.k], 1), r: 1, n: pick.r.n }),
      note: "",
      body: `<div class="grid2">${chart("gold")}${chart("fx")}</div>` + table,
    };
  }

  function oShare() {
    const tm = M.shareBack(D, null, "gold");
    const rows = [{ label: tmLabel, tm: true, v: tm }].concat(D.brokers.map((b) => ({ label: nmEst(b), v: M.shareBack(D, b, "gold") })))
      .sort((x, y) => y.v - x.v);
    if (!rows[0].tm || Math.round(rows[0].v) <= Math.round(rows[1].v)) return null;
    const v = Math.round(tm);
    return {
      title: L("o3Title", { v }),
      note: "",
      body: `<div class="grid2 wide-r">` +
        panel("", `<div class="coin-hero">${CH.coins(tm, { tm: true, label: "TMGM", text: L("coinsOf", { v }) })}</div>` +
          CH.legend([{ cls: "coin-on", label: L("toYou") }, { cls: "coin-off", label: L("toBroker") }])) +
        panel("", CH.legend([{ cls: "tm", label: L("toYou") }, { cls: "rs", label: L("toBroker") }]) +
          CH.stacked(rows.map((r) => ({ label: r.label, tm: r.tm, text: Math.round(r.v) + "¢", parts: [{ cls: r.tm ? "tm" : "rm", value: r.v, name: L("toYou") }, { cls: "rs", value: 100 - r.v, name: L("toBroker") }] })), { max: 100, title: L("o3Note") })) +
        `</div>`,
    };
  }

  function oIncome() {
    const c = M.curves(D, D.brokers, st.inp, D.curveMax, 50);
    const now = D.brokers.map((b) => ({ b, m: M.month(D, b, st.inp) })).sort((x, y) => y.m.rv.total - x.m.rv.total);
    const best = now[0].b;
    const title = c.winsFrom === 0 ? L("o4All") : c.winsFrom != null ? L("o4From", { x: n(c.winsFrom) }) : L("o4None");
    return {
      title, note: "",
      body: panel("", CH.legend([{ cls: "rvx", label: L("others") }]) + incomeChart(D.brokers, c, best)),
    };
  }

  function o7() {
    const cards = PUBLIC ? "" : `<div class="vs-grid">` + D.brokers.map((b) => {
      const r = M.rebateMonth(D, b, st.inp);
      return `<button type="button" class="vs-card" data-vs="${b.id}"><span class="mono">${esc(mono(b))}</span>` +
        `<span class="vs-name">${esc(nmEst(b))}</span><span class="vs-num">${E("cardMore", { v: usd(r.diff) })}</span>` +
        `<span class="vs-pct">${pctS(r.pct)}</span><span class="vs-go">${E("cardCta")} ${icon("arrow")}</span></button>`;
    }).join("") + `</div>`;
    const notes = generalConds().concat(PUBLIC ? [] : D.brokers.map((b) => t(b.note)));
    return {
      title: PUBLIC ? L("ctaTitle") : L("o7Title"), note: "",
      body: cards + cta(null) + conds(notes),
    };
  }

  // ---------- broker blocks ----------
  function bHero(b) {
    const r = M.rebateMonth(D, b, st.inp);
    if (!(r.diff > 0)) return null;
    const wins = M.topWins(D, b, st.inp, today);
    const title = esc(L("banTitle", { v: "\u0001" })).replace("\u0001", `<em>${esc(L("amt", { v: usd(r.diff) }))}</em>`);
    return {
      body: `<div class="ban"><div class="ban-l"><p class="ban-k">${E("banKick")}${b.est ? ` <span class="tag">${E("est")}</span>` : ""}</p>` +
        `<div class="face">${TM_LOGO}<span class="vs">VS</span><span class="face-rv"><span class="mono">${esc(mono(b))}</span><span>${esc(nm(b))}</span></span></div>` +
        `<h1>${title}</h1><p class="sub">${E("b1Sub", { fx: n(st.inp.lotsFx), gold: n(st.inp.lotsGold) })}</p>${banCtas()}</div>` +
        `<div class="ban-r"><div class="v-pct">${pctS(r.pct)}</div><p class="v-pl">${E("banPct", { rival: nm(b) })}</p>` +
        `<div class="v-bars">${CH.hbars([
          { label: tmLabel, value: r.tm, text: usd(r.tm) + " USD", tm: true, sel: true },
          { label: nm(b) + " " + b.std.acc, value: r.rv, text: usd(r.rv) + " USD" },
        ], { cls: "wide", title: L("b1Title", { rival: nm(b), v: usd(r.diff) }) })}</div>` +
        `<ul class="chips">${wins.map((m) => `<li>${icon(CHIP_ICON[m.key])}<span>${esc(chipText(m, b))}</span></li>`).join("")}</ul></div></div>`,
    };
  }

  function bPromo(b) {
    const ms = M.metrics(D, b, st.inp, today).filter((m) => m.feature && m.win);
    const list = features().map(([k]) => ms.find((m) => m.key === k)).filter(Boolean);
    if (!list.length) return null;
    const rows = list.map((m) => {
      const f = FEATURES.find(([k]) => k === m.key), us = feature(m.key, null), th = feature(m.key, b);
      return `<li class="ck"><span class="ck-ic">${icon(f[2])}</span><span class="ck-l">${E(f[1])}</span>` +
        `<span class="ck-us">${icon("check")}${esc(us.text)}</span><span class="ck-th">${icon("x")}${esc(th.text)}</span></li>`;
    }).join("");
    const check = `<div class="panel"><div class="ck-head"><span></span><span></span><span>TMGM</span><span>${esc(nm(b))}</span></div><ul class="cklist">${rows}</ul>${list.some((m) => m.key === "contest") && b.contest === "none" ? `<p class="fine">${E("contestFoot")}</p>` : ""}</div>`;
    const p = b.ibPay != null ? M.promoMonth(D, b, st.inp) : null;
    const bars = p && p.tm > p.rv ? panel(L("promoBars"), CH.hbars([
      { label: "TMGM", value: p.tm, text: usd(p.tm) + " USD", tm: true, sel: true, mask: masked() },
      { label: nm(b), value: p.rv, text: usd(p.rv) + " USD" },
    ], { cls: "wide", title: L("promoBars"), maskText: L("hiddenVal") })) : "";
    return {
      title: L("b4Title", { n: list.length, rival: nm(b) }), note: "",
      body: bars ? `<div class="grid2 mix">${check}${bars}</div>` : check,
    };
  }

  function bRebate(b) {
    const ps = M.accountPairs(D, b, st.inp, today).filter((p) => p.show);
    if (!ps.length) return null;
    const pairsN = ps.filter((p) => !p.only).length, onlyN = ps.filter((p) => p.only).length;
    const hide = (p) => masked() && !!(D.accounts.find((a) => a.name === p.tm.name) || {}).peek;
    // scale per symbol; a hidden figure is drawn full length, the rest use their own scale (largest = 72%)
    const mx = {};
    for (const k of ["fx", "gold"]) {
      const open = ps.filter((p) => !hide(p)).map((p) => Math.max(p.tm[k], p.rv ? p.rv[k] : 0));
      mx[k] = Math.max(1, ...open) / (ps.some(hide) ? 0.72 : 1);
    }
    const rows = ps.map((p) => ({
      kind: L(KIND[p.kind]), tm: p.tm.name,
      tags: [p.q4 && { cls: "q4", text: L("q4Tag", { d: M.ecnDaysLeft(D, today) }) }, p.only && { cls: "only", text: L("onlyTm") }].filter(Boolean),
      rv: p.only ? null : PUBLIC ? nm(b) : p.rv.acc,
      cells: [["fx", p.fxWin], ["gold", p.goldWin]].map(([k, w]) => ({
        show: p.only || w, mask: hide(p), tm: p.tm[k], rv: p.only ? null : p.rv[k],
        tmText: hide(p) ? "" : n(p.tm[k], 1), rvText: p.only ? "" : n(p.rv[k], 1), max: mx[k],
        delta: !p.only && w && !hide(p) && p.rv[k] > 0 ? pctS(((p.tm[k] - p.rv[k]) / p.rv[k]) * 100) : "",
      })),
    }));
    const title = pairsN ? L("rebTitle", { rival: nm(b), n: pairsN }) + (onlyN ? " " + L("rebOnly", { m: onlyN }) : "") : L("rebOnlyAlone", { m: onlyN });
    return {
      title, note: "",
      body: panel("", 
        CH.ladder(rows, { kindHead: L("kindHead"), rvHead: nm(b), cols: [L("fx"), L("gold")], noneText: L("noSuch"), maskText: L("hiddenVal"), title })),
    };
  }

  function bIncome(b) {
    const c = M.curves(D, [b], st.inp, D.curveMax, 50);
    if (c.winsFrom == null) return null;
    const m = M.month(D, b, st.inp), diff = m.tm.total - m.rv.total, hid = masked();
    const ahead = diff > 0 && (c.winsFrom === 0 || lots() >= c.winsFrom);
    const title = ahead ? (hid ? L("b3WinHidden", { lots: n(lots()), rival: nm(b) }) : L("b3Win", { lots: n(lots()), v: usd(diff) })) : L("b3From", { x: n(c.winsFrom) });
    // with MIB amounts hidden the split by part would give them away: show the two totals only
    const now = hid
      ? CH.hbars([
        { label: "TMGM", value: m.tm.total, text: "", tm: true, sel: true, mask: true },
        { label: nm(b), value: m.rv.total, text: usd(m.rv.total) + " USD" },
      ], { cls: "wide", title: L("incomeNow"), maskText: L("hiddenVal") })
      : CH.legend([{ cls: "tm", label: L("partKeep") }, { cls: "te", label: L("partPromo") }, { cls: "tw", label: L("partSwap") }, { cls: "rm", label: nm(b) }]) +
        CH.stacked([
          { label: "TMGM", tm: true, text: usd(m.tm.total) + " USD", parts: [{ cls: "tm", value: m.tm.keep, name: L("partKeep") }, { cls: "te", value: m.tm.promo, name: L("partPromo") }, { cls: "tw", value: m.tm.swap, name: L("partSwap") }] },
          { label: nm(b), text: usd(m.rv.total) + " USD", parts: [{ cls: "rm", value: m.rv.keep, name: L("partKeep") }, { cls: "rs", value: m.rv.promo, name: L("partPromo") }] },
        ], { title: L("incomeNow") });
    return {
      title, note: "",
      body: `<div class="grid2 mix">` +
        panel("", incomeChart([b], c, b)) +
        panel(L("incomeNow"), now) +
        `</div>`,
    };
  }

  function bLong(b) {
    const lp = M.longPair(D, b, st.inp);
    if (!lp) return null;
    const r = lp.res, end = r.months - 1, a = D.longevity, rvL = PUBLIC ? nm(b) : lp.rvName, tmL = "TMGM " + lp.tmName;
    const ticks = [0, 1, 2, 3, 4].map((i) => Math.round((r.months * i) / 4));
    const series = (arr) => [r.clients].concat(arr).map((v, m) => [m, v]);
    return {
      title: L("b5Title", { m: r.months, tm: r.tm.active[end], c: r.clients, rival: nm(b), rv: r.rv.active[end] }),
      note: "",
      body: `<div class="grid2 mix">` +
        panel(L("b5Active"), CH.legend([{ cls: "tm", label: tmL }, { cls: "rv", label: rvL }]) +
          CH.lines([{ cls: "rv", pts: series(r.rv.active) }, { cls: "tm", pts: series(r.tm.active) }], { xTicks: ticks, fmtX: (m) => (m === ticks[ticks.length - 1] ? L("monthN", { m }) : String(m)), fmtY: (y) => n(y), title: L("b5Active") })) +
        panel(L("b5Income", { m: r.months }), CH.hbars([
          { label: tmL, value: r.tm.total, text: usd(r.tm.total) + " USD", tm: true, sel: true },
          { label: rvL, value: r.rv.total, text: usd(r.rv.total) + " USD" },
        ], { cls: "wide" }) + `<p class="delta">${pctS(((r.tm.total - r.rv.total) / r.rv.total) * 100)}</p>`) +
        `</div>`,
    };
  }

  function bClients(b) {
    const ms = M.metrics(D, b, st.inp, today), by = Object.fromEntries(ms.map((m) => [m.key, m]));
    const showCredit = by.credit.win && b.credit !== null, showNet = by.netGold.win;
    if (!showCredit && !showNet) return null;
    const parts = [];
    let title = "";
    if (showCredit) {
      const dep = 10000, tmC = M.creditAt(D.tmgm.credit, dep), rvC = M.creditAt(b.credit || null, dep);
      title = L("b6Credit", { d: usd(dep), v: usd(tmC) });
      const xs = Array.from({ length: 51 }, (_, i) => i * 500);
      const rvCls = "rv" + (b.credit && b.credit.losable ? " dash" : "");
      parts.push(panel(L("creditTitle"),
        CH.legend([{ cls: "tm", label: "TMGM" }, { cls: b.credit && b.credit.losable ? "rv-dash" : "rv", label: nm(b) + " · " + feature("credit", b).text }]) +
        CH.lines([{ cls: rvCls, pts: xs.map((x) => [x, M.creditAt(b.credit || null, x)]) }, { cls: "tm", pts: xs.map((x) => [x, M.creditAt(D.tmgm.credit, x)]) }],
          { xTicks: [0, 5000, 10000, 15000, 20000, 25000], fmtX: (v) => usd(v), fmtY: (v) => usd(v), hereX: dep, hereText: L("depAxis", { v: usd(dep) }), title: L("creditTitle") }) +
        CH.hbars([{ label: "TMGM", value: tmC, text: usd(tmC) + " USD", tm: true, sel: true }, { label: nm(b), value: rvC, text: usd(rvC) + " USD" }], { cls: "wide" }) +
        ""));
    }
    if (showNet) {
      const m = by.netGold;
      if (!title) title = L("b6Net", { tm: n(m.tm, 1), rv: n(m.rv, 1), rival: nm(b) });
      parts.push(panel(L("netTitle"), CH.hbars([
        { label: tmLabel, value: m.tm, text: n(m.tm, 1) + " USD", tm: true, sel: true },
        { label: nm(b) + " " + b.std.acc, value: m.rv, text: n(m.rv, 1) + " USD" },
      ], { cls: "wide" }) + `<p class="delta">${pctS(-m.pct)}</p>`));
    }
    return { title, note: "", body: `<div class="grid2 mix">${parts.join("")}</div>` };
  }

  function bScore(b) {
    const ms = M.metrics(D, b, st.inp, today).filter((m) => m.win && m.pct != null && Number.isFinite(m.pct));
    const lab = { rebFx: "mRebFx", rebGold: "mRebGold", share: "mShare", income: "mIncome", netGold: "mNetGold" };
    // monthly income includes MIB rewards: while hidden, say "higher" instead of the %
    const rows = ms.map((m) => (m.key === "income" && masked()
      ? { label: L(lab[m.key]), value: 50, text: L("higher") }
      : { label: L(lab[m.key]), value: Math.min(m.pct, 300), text: pctS(m.pct) }));
    const notes = generalConds().concat(PUBLIC ? [] : [t(b.note)]);
    return {
      title: L("b7Title", { rival: nm(b), n: ms.length }), note: "",
      body: (rows.length ? panel("", CH.diverge(rows, { title: L("b7Title", { rival: nm(b), n: ms.length }) })) : "") + cta(b) + conds(notes),
    };
  }

  // ---------- page ----------
  // Rewards first (v3): promotions, then the trading competition, then rebates by account type.
  // key = same section on every tab (kept when you switch broker); toc = label in the section nav; fold = chart behind a toggle on phones.
  const OVERVIEW = [
    { id: "o1", key: "top", hero: true, fill: oHero },
    { id: "o2", tone: "lime", key: "promo", toc: "tocPromo", icon: "gift", fill: oPromo },
    { id: "o3", tone: "amber", key: "contest", toc: "tocContest", icon: "trophy", fill: () => contestBlock(null) },
    { id: "o4", tone: "blue", key: "reb", toc: "tocReb", icon: "coins", fill: oRebate },
    { id: "o5", tone: "blue", key: "share", toc: "tocShare", icon: "coins", fill: oShare },
    { id: "o6", tone: "sky", key: "income", toc: "tocIncome", icon: "chart", form: true, fill: oIncome },
    { id: "o7", tone: "navy", key: "brokers", toc: "tocBrokers", icon: "arrow", fill: o7 },
  ];
  const BROKER = [
    { id: "b1", key: "top", hero: true, fill: bHero },
    { id: "b2", tone: "lime", key: "promo", toc: "tocPromo", icon: "gift", fill: bPromo },
    { id: "b3", tone: "amber", key: "contest", toc: "tocContest", icon: "trophy", tight: true, fill: contestBlock },
    { id: "b4", tone: "blue", key: "reb", toc: "tocReb", icon: "coins", fill: bRebate },
    { id: "b5", tone: "sky", key: "income", toc: "tocIncome", icon: "chart", form: true, fill: bIncome },
    { id: "b6", tone: "navy", key: "long", toc: "tocLong", icon: "hourglass", fold: true, fill: bLong },
    { id: "b7", tone: "teal", key: "clients", toc: "tocClients", icon: "user", fold: true, fill: bClients },
    { id: "b8", tone: "score", key: "score", toc: "tocScore", icon: "star", fill: bScore },
  ];
  let blocks = OVERVIEW, cur = null;

  // Hidden figures notice with the view-code form (same code and check as the deck's slides 5 and 9)
  function peekBar() {
    if (!masked()) return "";
    const wa = P.whatsappLink ? `<a class="btn light" href="https://wa.me/${esc(P.whatsappLink)}?text=${encodeURIComponent(L("ctaMsg", { rival: cur ? nm(cur) : L("ctaAll") }))}" target="_blank" rel="noopener">${icon("whatsapp")}${E("contactBdm")}</a>` : "";
    const form = PEEK_HASH ? `<form class="peek-form" onsubmit="return false"><label class="sr" for="peekIn">${E("peekLabel")}</label>` +
      `<input id="peekIn" type="text" autocomplete="off" spellcheck="false" maxlength="20" placeholder="${esc(L("peekPlaceholder"))}">` +
      `<button type="submit" class="btn" id="peekGo">${E("peekSubmit")}</button></form>` : "";
    return `<div class="peek-bar" id="peekPop" hidden><div class="wrap"><p class="peek-t">${icon("shield")}<span><b>${E("peekTitle")}</b></span></p>` +
      `<div class="peek-act">${form}${wa}</div><p class="peek-msg" id="peekMsg" role="alert"></p></div></div>`;
  }
  async function tryPeek() {
    const box = $("peekIn"), msg = $("peekMsg");
    const say = (k) => { if (msg) msg.textContent = L(k); };
    const code = String(box ? box.value : "").replace(/\s+/g, "").toUpperCase();
    if (!code || !PEEK_HASH) return say("peekWrong");
    if (!(window.crypto && window.crypto.subtle)) return say("peekUnsupported");
    let h = "";
    try {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(`pp-peek:${code}`));
      h = Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, "0")).join("");
    } catch (e) { return say("peekUnsupported"); }
    if (h !== PEEK_HASH) return say("peekWrong");
    st.peek = true;
    store.set("pp-peek", PEEK_HASH);
    render();
  }

  const q4Chip = () => (M.ecnActive(D, today) ? `<span class="chip chip--q4" title="${E("ecnBanner")}">${icon("zap")}<span>${E("q4Tag", { d: M.ecnDaysLeft(D, today) })}</span></span>` : "");
  const peekBtn = (cls) => (masked() ? `<button type="button" class="peek-tg ${cls}" aria-expanded="false" aria-controls="peekPop">${icon("shield")}<span>${E("peekChip")}</span></button>` : "");
  const TM_LOGO = `<img class="face-logo" src="../img/logo-tmgm-white.webp" alt="TMGM">`;
  // Banner buttons: get the sheet (jumps to the contact box), see the details, the Q4 countdown; on phones also "show figures"
  const banCtas = () => `<div class="ban-cta"><button type="button" class="btn" data-go="cta">${E("getSheet")}</button>` +
    `<button type="button" class="btn ban-gh" data-go="first">${E("seeMore")}${icon("chevron")}</button>${q4Chip()}${peekBtn("on-ban")}</div>`;
  // The code form opens at the top of the page, under the header
  const topStrip = () => (masked() ? peekBar() : "");

  // Previous / next broker at the end of a broker tab
  function pager() {
    if (PUBLIC || !cur) return "";
    const list = [{ id: "overview", name: L("tabOverview") }].concat(D.brokers.map((b) => ({ id: b.id, name: nmEst(b) })));
    const i = list.findIndex((x) => x.id === cur.id), prev = list[i - 1], next = list[i + 1];
    const btn = (x, dir) => (x ? `<button type="button" class="pg pg--${dir}" data-vs="${x.id}">${dir === "prev" ? icon("left") : ""}<span><small>${E(dir === "prev" ? "pagerPrev" : "pagerNext")}</small><b>${esc(x.name)}</b></span>${dir === "next" ? icon("right") : ""}</button>` : "<span></span>");
    return `<div class="wrap pager-wrap"><nav class="pager" aria-label="${esc(L("tabsLabel"))}">${btn(prev, "prev")}${btn(next, "next")}</nav></div>`;
  }

  const brokerItems = () => [["overview", L("tabOverview"), ""]].concat(D.brokers.map((b) => [b.id, nm(b), pctS(M.rebateMonth(D, b, st.inp).pct)]));
  // Chosen broker as a select: phones show it in the header, every screen in the bar that sticks after the banner
  function pickHTML() {
    if (PUBLIC) return "";
    return `<label class="pick-sel"><span class="sr">${E("pickBroker")}</span><select class="pick-s">` +
      brokerItems().map(([id, lab, p]) => `<option value="${id}"${id === st.vs ? " selected" : ""}>${esc(lab)}${p ? " · " + p : ""}</option>`).join("") + `</select></label>`;
  }
  function tabsHTML() {
    if (PUBLIC) return "";
    return `<div class="tab-list" role="tablist">` + brokerItems().map(([id, lab, p]) =>
      `<button type="button" role="tab" data-vs="${id}" aria-selected="${id === st.vs}"><span class="t-n">${esc(lab)}</span>${p ? `<span class="t-p" data-p="${id}">${p}</span>` : ""}</button>`).join("") + `</div>`;
  }

  // Section bar: fixed, slides in once the banner has scrolled away; blocks stop under it (--hdr)
  const tocH = () => ($("toc").hidden ? 0 : $("toc").offsetHeight);
  function setHdrVar() {
    document.documentElement.style.setProperty("--hdr", tocH() + "px");
  }
  function updateToc() {
    const toc = $("toc"), box = $("tocIn");
    const items = blocks.filter((bk) => !bk.hero && bk.toc && $(bk.id) && !$(bk.id).hidden);
    toc.hidden = !items.length;
    const html = items.map((bk) => `<a href="#${bk.id}" data-sec="${bk.id}" class="tone-${bk.tone || "navy"}">${esc(L(bk.toc))}</a>`).join("");
    if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; st.tocOn = null; }
    setHdrVar();
    spy();
  }
  function spy() {
    if (!st.ready) return;
    const hero = document.querySelector("#main .block.hero:not([hidden])");
    $("toc").classList.toggle("show", hero ? hero.getBoundingClientRect().bottom < 64 : window.scrollY > $("hdr").offsetHeight);
    const top = tocH() + 40;
    let act = null;
    for (const bk of blocks) {
      const sec = $(bk.id);
      if (!sec || sec.hidden || bk.hero) continue;
      if (sec.getBoundingClientRect().top <= top) act = bk;
    }
    st.key = act ? act.key : "top";
    const box = $("tocIn");
    box.querySelectorAll("a").forEach((a) => {
      const on = !!act && a.dataset.sec === act.id;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    const on = box.querySelector("a.on");
    if (on && st.tocOn !== on.dataset.sec) { st.tocOn = on.dataset.sec; box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2; }
    $("toTop").hidden = window.scrollY < window.innerHeight * 1.5;
  }

  function updateBadges() {
    for (const b of D.brokers) {
      const el = document.querySelector(`[data-p="${b.id}"]`);
      if (el) el.textContent = pctS(M.rebateMonth(D, b, st.inp).pct);
    }
  }

  function refresh() {
    const open = [...document.querySelectorAll("details.conds")].map((d) => d.open);
    const desk = isDesk();
    let vis = 0;
    for (const bk of blocks) {
      const sec = $(bk.id);
      const prev = sec.querySelector("details.blk-fold");
      const wasOpen = prev ? prev.open : desk;
      const r = bk.fill(cur);
      sec.hidden = !r;
      if (!r) continue;
      sec.classList.toggle("tight", !!bk.tight);
      if (!bk.hero) {
        sec.classList.toggle("alt", vis % 2 === 0);
        vis++;
        set("h-" + bk.id, head(bk, r, vis));
      }
      set("b-" + bk.id, bk.fold
        ? `<details class="blk-fold"${wasOpen ? " open" : ""}><summary><span class="fo-c">${E("showChart")}</span><span class="fo-o">${E("hideChart")}</span>${icon("chevron")}</summary>${r.body}</details>`
        : r.body);
    }
    document.querySelectorAll("details.conds").forEach((d, i) => { d.open = !!open[i]; });
    updateBadges();
    syncOutputs();
    updateToc();
  }

  function countUp() {
    if (!window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = [...document.querySelectorAll(".cnt")], t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3);
      for (const el of els) el.textContent = n(Number(el.dataset.count) * e, Number(el.dataset.dec));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function langsHTML() {
    return LANGS.map(([k, lab]) => `<button type="button" data-lang="${k}" aria-pressed="${k === st.lang}">${lab}</button>`).join("") +
      `<select class="lang-sel" aria-label="${esc(L("langLabel"))}">` + LANGS.map(([k, lab]) => `<option value="${k}"${k === st.lang ? " selected" : ""}>${lab}</option>`).join("") + `</select>`;
  }
  function setLang(k) {
    st.lang = k;
    store.set("bid-lang", k);
    writeHash();
    render();
  }
  function backLink() {
    const bk = $("back");
    if (bk) {
      bk.href = "../?lang=" + st.lang + "#so-sanh";
      bk.innerHTML = `<span class="back-a" aria-hidden="true">←</span><span class="back-t">${esc(L("back"))}</span>`;
      bk.setAttribute("aria-label", L("back"));
      bk.title = L("back");
    }
    const br = $("brand");
    if (br) br.href = "../?lang=" + st.lang;
    const sub = $("brandSub");
    if (sub) sub.textContent = L("hdrTitle");
  }
  // No rival data (locked mode, no saved key): send the reader back to the deck to enter the access code
  function lockedView() {
    document.documentElement.lang = HTML_LANG[st.lang];
    set("langs", langsHTML());
    set("pickSlot", "");
    set("hdrAct", "");
    $("tabs").hidden = true;
    $("toc").hidden = true;
    backLink();
    $("main").innerHTML = `<section class="block hero"><div class="wrap"><div class="lock-card">${icon("shield")}<h1>${E("lockedTitle")}</h1>` +
      `<p class="sub">${E("lockedText")}</p><a class="btn" href="../?lang=${st.lang}#so-sanh">← ${E("back")}</a></div></div></section>`;
    $("disclaimer").textContent = L("disclaimer");
  }

  // bars grow in once when a page is drawn (not on every slider move); off for reduced motion in the CSS
  function animate() {
    const m = $("main");
    m.classList.add("anim");
    clearTimeout(st.animT);
    st.animT = setTimeout(() => m.classList.remove("anim"), 900);
  }

  function render() {
    if (!st.ready) return lockedView();
    document.documentElement.lang = HTML_LANG[st.lang];
    backLink();
    cur = st.vs === "overview" ? null : M.brokerById(D, st.vs);
    blocks = cur ? BROKER : OVERVIEW;
    document.title = (cur ? "TMGM vs " + nm(cur) : L("title", { n: D.brokers.length })) + " · Pips&Partners";
    set("langs", langsHTML());
    $("langs").setAttribute("aria-label", L("langLabel"));
    $("tabs").setAttribute("aria-label", L("tabsLabel"));
    $("tabs").hidden = PUBLIC;
    $("toc").setAttribute("aria-label", L("tocLabel"));
    $("toTop").setAttribute("aria-label", L("toTop"));
    set("pickSlot", pickHTML());
    set("tabsInner", tabsHTML());
    set("hdrAct", peekBtn("on-hdr"));
    set("tocPick", pickHTML());
    set("tocCta", `<button type="button" class="btn" data-go="cta">${E("getSheet")}</button>`);
    $("main").innerHTML = topStrip() + blocks.map((bk) =>
      `<section class="block${bk.hero ? " hero" : ""}${bk.tone ? " tone-" + bk.tone : ""}" id="${bk.id}" data-key="${bk.key}"><div class="wrap">` +
      (bk.hero ? "" : `<div class="sec-head" id="h-${bk.id}"></div>`) + (bk.form ? calcForm() : "") +
      `<div id="b-${bk.id}"></div></div></section>`).join("") + pager();
    $("disclaimer").textContent = L("disclaimer");
    refresh();
    countUp();
    animate();
    const tab = document.querySelector('.tab-list [aria-selected="true"]');
    if (tab && tab.scrollIntoView) tab.scrollIntoView({ block: "nearest", inline: "center" });
  }

  // keep = stay on the same section (Rewards, Rebate…) when you switch broker
  function go(vs, keep) {
    const key = keep ? st.key : "top";
    st.vs = vs;
    writeHash();
    render();
    const target = key !== "top" ? document.querySelector(`#main section[data-key="${key}"]:not([hidden])`) : null;
    if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-vs],[data-lang],[data-sec],[data-go],.hp-tab,.peek-tg,#reset,#pdf,#copyLink,#peekGo,#toTop");
    if (!el) return;
    if (el.dataset.go) {
      const tg = el.dataset.go === "cta" ? document.querySelector("#main .cta") : document.querySelector("#main .block:not(.hero):not([hidden])");
      if (tg) tg.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: el.dataset.go === "cta" ? "center" : "start" });
      return;
    }
    if (el.dataset.sec) {
      ev.preventDefault();
      const sec = $(el.dataset.sec);
      if (sec) sec.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth", block: "start" });
      return;
    }
    if (el.classList.contains("hp-tab")) {
      st.hp = Number(el.dataset.hp);
      document.querySelectorAll(".hp-tab").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.hp) === st.hp)));
      document.querySelectorAll(".hp-pane").forEach((p) => { p.hidden = Number(p.dataset.hp) !== st.hp; });
      return;
    }
    if (el.dataset.vs) return go(el.dataset.vs, !el.closest(".vs-card"));
    if (el.dataset.lang) return setLang(el.dataset.lang);
    if (el.id === "reset") { st.inp = { ...D.defaults }; return refresh(); }
    if (el.id === "pdf") return window.print();
    if (el.id === "peekGo") return void tryPeek();
    if (el.classList.contains("peek-tg")) {
      const pop = $("peekPop");
      if (pop) {
        pop.hidden = !pop.hidden;
        document.querySelectorAll(".peek-tg").forEach((x) => x.setAttribute("aria-expanded", String(!pop.hidden)));
        if (!pop.hidden) {
          pop.scrollIntoView({ block: "nearest" });
          if ($("peekIn")) $("peekIn").focus();
        }
      }
      return;
    }
    if (el.id === "toTop") return void window.scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
    if (el.id === "copyLink") {
      const lab = el.querySelector("span");
      const done = () => { lab.textContent = L("copied"); setTimeout(() => { lab.textContent = L("copyLink"); }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, () => {});
    }
  });
  document.addEventListener("input", (ev) => {
    const i = ev.target;
    if (i.closest && i.closest("#calc") && i.name in D.sliders) {
      st.inp[i.name] = Number(i.value);
      refresh();
    }
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.classList && ev.target.classList.contains("pick-s")) go(ev.target.value, true);
    if (ev.target.classList && ev.target.classList.contains("lang-sel")) setLang(ev.target.value);
  });
  window.addEventListener("hashchange", () => { readHash(); render(); });

  let scrollTick = false;
  window.addEventListener("scroll", () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => { scrollTick = false; spy(); });
  }, { passive: true });
  let wasDesk = isDesk();
  window.addEventListener("resize", () => {
    if (!st.ready) return;
    setHdrVar();
    spy();
    const d = isDesk();
    // phone -> desktop: folded charts and sliders would stay hidden, so open them
    if (d && !wasDesk) document.querySelectorAll("details.blk-fold").forEach((x) => { x.open = true; });
    wasDesk = d;
  });
  document.addEventListener("toggle", (ev) => { if (ev.target && ev.target.id === "calcFold") st.calcOpen = ev.target.open; }, true);
  // print / PDF: show everything that is folded, then put it back
  let printState = [];
  window.addEventListener("beforeprint", () => {
    printState = [...document.querySelectorAll("details")].map((x) => [x, x.open]);
    printState.forEach(([x]) => { x.open = true; });
  });
  window.addEventListener("afterprint", () => { printState.forEach(([x, o]) => { x.open = o; }); printState = []; });

  // Rival data and reward tiers from the deck's locked.js
  function applyPayload(p) {
    const d = (p && p.data) || {};
    if (!d.bidding || !Array.isArray(d.bidding.brokers) || !d.bidding.brokers.length) return false;
    D.brokers = d.bidding.brokers;
    D.mibTiers = (d.mibTiers || []).map((x) => ({ deposit: x.deposit, lots: x.lots, mib: x.mib }));
    D.ibTiers = d.ibTiers || [];
    D.defaultTab = d.bidding.defaultTab || "";
    return true;
  }
  async function boot() {
    let ok = window.PP_OPEN ? applyPayload(window.PP_OPEN) : false;
    if (!ok && window.PPLock && window.PP_LOCKED) {
      try {
        const data = await window.PPLock.restore();
        // opened with an access code (locked mode): hidden figures are shown, as in the deck
        if (data && applyPayload(data)) { ok = true; st.peek = true; }
      } catch (e) { /* no saved key or browser without crypto */ }
    }
    st.ready = ok;
    readHash();
    if (ok) writeHash();
    render();
  }
  boot();
})();
