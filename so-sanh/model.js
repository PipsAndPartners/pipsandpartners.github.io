/* Pure calculations for the comparison page (v2), on top of calc.js (copied unchanged from mib-pitch).
   Works in the browser (window.BidModel) and in node (require).
   inp = { lotsFx, lotsGold, deposit, share, swapFee } is shared by every tab. */
(function (root) {
  const C = root.MIBCalc || (typeof require === "function" ? require("./calc.js") : null);

  const iso = (d) => d.toISOString().slice(0, 10);
  const tmAcc = (D) => D.accounts.find((a) => a.name === D.pitchAccount);
  const brokerById = (D, id) => D.brokers.find((b) => b.id === id);
  const stdRate = (b) => C.rebateRate(b.std);
  const r2 = (v) => Math.round(v * 100) / 100;

  function median(arr) {
    const s = arr.filter((v) => Number.isFinite(v)).slice().sort((a, b) => a - b);
    if (!s.length) return 0;
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  // ---------- Q4 ECN boost ----------
  const ecnActive = (D, today) => iso(today) <= D.ecn.period.to;
  function ecnDaysLeft(D, today) {
    return Math.max(0, Math.ceil((Date.parse(D.ecn.period.to + "T23:59:59Z") - today.getTime()) / 86400000));
  }
  function ecnLadder(D) {
    return D.ecn.tiers.map((t) => ({ min: t.min, fx: C.ecnRate(D.ecn.base.fx, t.fxUp), gold: C.ecnRate(D.ecn.base.gold, t.goldUp), fxUp: t.fxUp, goldUp: t.goldUp }));
  }
  // Edge rebate per lot right now: boosted at the net deposit's tier while Q4 runs, else the base rate.
  function edgeRate(D, deposit, today) {
    const i = C.ecnTier(D.ecn.tiers, deposit);
    if (!ecnActive(D, today) || i < 0) return { fx: D.ecn.base.fx, gold: D.ecn.base.gold, boosted: false };
    const l = ecnLadder(D)[i];
    return { fx: l.fx, gold: l.gold, boosted: true };
  }

  // ---------- time-limited TMGM items ----------
  const competitionActive = (D, today) => iso(today) >= D.competition.start && iso(today) <= D.competition.regTo;
  const daysTo = (day, today) => Math.max(0, Math.ceil((Date.parse(day + "T23:59:59Z") - today.getTime()) / 86400000));
  // TMGM's extras on a date: the 50% credit ends on its until date (then nothing is claimed about credit).
  function tmgmNow(D, today) {
    const c = D.tmgm.credit;
    return { ...D.tmgm, credit: c && c.until && iso(today) > c.until ? null : c };
  }

  // Monthly swap rebate to the IB wallet: pct of the direct clients' swap once net deposit is OVER a tier.
  // Rivals give 0: their clients trade swap-free, or they don't pay swap back to IBs.
  function swapBack(D, fee, nd) {
    let pct = 0;
    for (const t of D.swapTiers) if (nd > t.nd) pct = t.pct;
    return { pct, amount: (Math.max(0, Number(fee) || 0) * pct) / 100 };
  }

  // ---------- rebates ----------
  // Rebate-only month on standard accounts (no sharing, no rewards): the number on each tab.
  function rebateMonth(D, b, inp) {
    const a = tmAcc(D), r = stdRate(b);
    const tm = inp.lotsFx * a.fx + inp.lotsGold * a.gold;
    const rv = inp.lotsFx * r.fx + inp.lotsGold * r.gold;
    return { tm, rv, diff: tm - rv, pct: rv > 0 ? ((tm - rv) / rv) * 100 : null };
  }

  // Rebate per lot for every broker, TMGM first; key = "fx" | "gold". Sorted high to low.
  function rebateRank(D, key) {
    const a = tmAcc(D);
    const rows = [{ id: "tmgm", tm: true, value: a[key] }].concat(D.brokers.map((b) => ({ id: b.id, value: stdRate(b)[key], est: !!b.est })));
    rows.sort((x, y) => y.value - x.value || (y.tm ? 1 : 0) - (x.tm ? 1 : 0));
    const rank = rows.findIndex((r) => r.tm) + 1;
    return { rows, rank, n: rows.length, median: median(D.brokers.map((b) => stdRate(b)[key])) };
  }

  // Cents of every USD the client pays (spread + fee) that go back to the IB. key = "fx" | "gold".
  const shareOf = (rate, cost) => (cost > 0 ? (rate / cost) * 100 : 0);
  function shareBack(D, b, key) {
    const K = key === "fx" ? "costFx" : "costGold";
    if (!b) { const a = tmAcc(D); return shareOf(a[key], a[K]); }
    return shareOf(stdRate(b)[key], b.std[K]);
  }
  // Client's gold cost per lot when the IB passes the whole rebate back.
  const netGold = (D, b) => (b ? b.std.costGold - stdRate(b).gold : tmAcc(D).costGold - tmAcc(D).gold);

  // ---------- rebate by account type ----------
  // One row per TMGM account (Edge, Classic, Prime, STD) against the rival account of the same kind.
  // rv: { acc, fx, gold } | "none" (rival has no such account: only = true) | null (no usable number: hidden).
  // fxWin / goldWin: TMGM pays more per lot. show: at least one win, or only. Edge uses the Q4 rate while it runs.
  function accountPairs(D, b, inp, today) {
    const edge = edgeRate(D, inp.deposit, today);
    return D.accounts.map((a) => {
      const tm = a.kind === "raw" ? { name: a.name, fx: edge.fx, gold: edge.gold } : { name: a.name, fx: a.fx, gold: a.gold };
      let rv = null;
      if (a.kind === "raw" || a.kind === "std") {
        const r = b[a.kind] && C.rebateRate(b[a.kind]);
        rv = r ? { acc: b[a.kind].acc, fx: r2(r.fx), gold: r2(r.gold) } : null;
      } else if (b.accs) rv = b.accs[a.kind];
      if (rv === undefined) rv = null;
      const only = rv === "none";
      const fxWin = !!rv && !only && tm.fx > rv.fx, goldWin = !!rv && !only && tm.gold > rv.gold;
      return { kind: a.kind, tm, rv: only ? null : rv, only, q4: a.kind === "raw" && edge.boosted, fxWin, goldWin, show: only || fxWin || goldWin };
    });
  }

  // Monthly rewards only (no rebate): TMGM = MIB tier + swap rebate, rival = its own rewards.
  function promoMonth(D, b, inp) {
    const m = month(D, b, inp);
    return { tm: m.tm.promo + m.tm.swap, rv: m.rv.promo };
  }

  // ---------- monthly income (rebate kept + rewards + swap rebate) ----------
  function month(D, b, inp) {
    const p = { lotsFx: inp.lotsFx, lotsGold: inp.lotsGold, deposit: inp.deposit, share: inp.share };
    const ctx = { mibTiers: D.mibTiers, ecn: null };
    const t = C.compareMonth(p, { name: "TMGM", tiers: "mib", std: tmAcc(D) }, "std", ctx);
    const sw = swapBack(D, inp.swapFee, inp.deposit);
    const r = C.compareMonth(p, b, "std", ctx);
    return {
      tm: { keep: t.keep, promo: t.promo, swap: sw.amount, total: t.total + sw.amount },
      rv: { keep: r.keep, promo: r.promo, swap: 0, total: r.total },
    };
  }

  // Income as total lots grow (same FX/gold mix, deposit and share). rivals = brokers to draw.
  // winsFrom = smallest lot count from which TMGM stays at or above every rival to the end (0 = always, null = never).
  function curves(D, rivals, inp, max, step) {
    const tot = inp.lotsFx + inp.lotsGold, g = tot ? inp.lotsGold / tot : 0.5;
    const tm = [], rv = rivals.map(() => []);
    for (let x = 0; x <= max; x += step) {
      // clients' swap grows with volume: scale the swap input from the current lot count
      const lg = Math.round(x * g), q = { ...inp, lotsFx: x - lg, lotsGold: lg, swapFee: tot ? (inp.swapFee * x) / tot : 0 };
      tm.push([x, month(D, rivals[0] || D.brokers[0], q).tm.total]);
      rivals.forEach((b, i) => rv[i].push([x, month(D, b, q).rv.total]));
    }
    let winsFrom = null;
    for (let i = tm.length - 1; i >= 0; i--) {
      const ok = rv.every((s) => tm[i][1] >= s[i][1] - 0.005);
      if (!ok) break;
      winsFrom = tm[i][0];
    }
    if (winsFrom != null && winsFrom <= step) winsFrom = 0;
    return { tm, rv, winsFrom };
  }

  // ---------- extras beyond the rebate ----------
  // Credit (USD) for a deposit. c = { bands: [[pct, upTo?], ...], max }.
  function creditAt(c, dep) {
    if (!c) return 0;
    let left = dep, from = 0, got = 0;
    for (const [pct, upTo] of c.bands) {
      const span = upTo == null ? left : Math.max(0, Math.min(left, upTo - from));
      got += (span * pct) / 100;
      left -= span;
      from += span;
      if (left <= 0) break;
    }
    return Math.min(got, c.max);
  }
  // Is TMGM's credit better? Rival has none, or it can be lost, or TMGM is at least as high on rate and cap.
  function creditWins(tm, r) {
    if (r === false) return true;
    if (!r) return false;
    if (r.losable) return true;
    const tp = tm.bands[0][0], rp = r.bands[0][0];
    return tp >= rp && tm.max >= r.max && (tp > rp || tm.max > r.max);
  }
  function pointsWin(tm, r) {
    if (r === false) return true;
    if (!r) return false;
    return !r.cash || r.usd < tm.usd;
  }

  // Every measure for one rival. win = TMGM ahead. pct = how much better (for the scorecard), null = yes/no measure.
  function metrics(D, b, inp, today = new Date()) {
    const a = tmAcc(D), r = stdRate(b), T = tmgmNow(D, today);
    const more = (x, y) => (y > 0 ? ((x - y) / y) * 100 : null);
    const less = (x, y) => (y > 0 ? ((y - x) / y) * 100 : null);
    const shTm = shareBack(D, null, "gold"), shRv = shareBack(D, b, "gold");
    const ngTm = netGold(D, null), ngRv = netGold(D, b);
    const m = month(D, b, inp);
    return [
      { key: "rebFx", win: a.fx > r.fx, tm: a.fx, rv: r2(r.fx), pct: more(a.fx, r.fx) },
      { key: "rebGold", win: a.gold > r.gold, tm: a.gold, rv: r2(r.gold), pct: more(a.gold, r.gold) },
      { key: "share", win: Math.round(shTm) > Math.round(shRv), tm: Math.round(shTm), rv: Math.round(shRv), pct: more(shTm, shRv) },
      { key: "income", win: m.tm.total > m.rv.total, tm: m.tm.total, rv: m.rv.total, pct: more(m.tm.total, m.rv.total) },
      { key: "netGold", win: ngTm < ngRv - 0.05, tm: r2(ngTm), rv: r2(ngRv), pct: less(ngTm, ngRv) },
      { key: "mib", win: b.mib === false, feature: true },
      { key: "swap", win: true, feature: true },
      { key: "ibPay", win: ["life", "first2", "none"].includes(b.ibPay), feature: true },
      { key: "credit", win: !!T.credit && creditWins(T.credit, b.credit), feature: true },
      { key: "points", win: pointsWin(T.points, b.points), feature: true },
      { key: "contest", win: competitionActive(D, today) && (b.contest === "none" || b.contest === "demo"), feature: true },
    ];
  }

  // The 3 wins for the verdict card: the broker's own order first, then the rest in default order (rewards first).
  const DEFAULT_PICK = ["mib", "ibPay", "swap", "contest", "credit", "points", "rebGold", "rebFx", "share", "netGold"];
  function topWins(D, b, inp, today = new Date(), n = 3) {
    const ms = metrics(D, b, inp, today), byKey = Object.fromEntries(ms.map((x) => [x.key, x]));
    const order = (b.pick || []).concat(DEFAULT_PICK.filter((k) => !(b.pick || []).includes(k)));
    return order.map((k) => byKey[k]).filter((x) => x && x.win).slice(0, n);
  }

  // ---------- the long game ----------
  // a = longevity assumptions; tm / rv = { costFx, costGold, fx, gold } per lot; w = FX share of lots.
  function longevity(D, tm, rv, a, w) {
    const N = Math.max(1, Math.round(a.clients)), M = Math.max(1, Math.round(a.months));
    const deps = Array.from({ length: N }, (_, i) => a.depMin + ((a.depMax - a.depMin) * (i + 0.5)) / N);
    const nd = deps.reduce((s, d) => s + d, 0);
    const keep = Math.min(99, Math.max(0, a.stop)) / 100;
    const side = (x, bonus) => {
      const cost = w * x.costFx + (1 - w) * x.costGold, reb = w * x.fx + (1 - w) * x.gold;
      const drain = (d) => a.lots * cost - (a.gross / 100) * d;
      const alive = (d, m) => drain(d) <= 0 || d - m * drain(d) >= keep * d;
      const active = [], income = [];
      for (let m = 1; m <= M; m++) {
        const act = deps.filter((d) => alive(d, m)).length, lots = act * a.lots;
        let reward = 0;
        if (bonus && act >= D.ibMinActive) for (const t of D.ibTiers) if (nd >= t.deposit && lots >= t.lots) reward = t.reward;
        active.push(act);
        income.push(lots * reb + reward);
      }
      return { active, income, total: income.reduce((s, v) => s + v, 0) };
    };
    return { tm: side(tm, true), rv: side(rv, false), months: M, clients: N };
  }

  // Best TMGM account against the rival's standard (then raw) account: keeps more clients AND pays the IB more
  // over the period; among those, the one that keeps the most. null when no account does both.
  function longPair(D, b, inp) {
    const a = D.longevity, tot = inp.lotsFx + inp.lotsGold, w = tot ? inp.lotsFx / tot : 0.5;
    for (const cls of ["std", "raw"]) {
      const r = b[cls] && C.rebateRate(b[cls]);
      if (!r) continue;
      const k = a.rvCost || 1; // rival cost factor, long game only
      const rv = { costFx: b[cls].costFx * k, costGold: b[cls].costGold * k, fx: r.fx, gold: r.gold };
      let best = null;
      for (const nm of D.longCandidates) {
        const res = longevity(D, D.accounts.find((x) => x.name === nm), rv, a, w), end = res.months - 1;
        const ok = res.tm.active[end] > res.rv.active[end] && res.tm.total > res.rv.total;
        if (ok && (!best || res.tm.active[end] > best.res.tm.active[end] || (res.tm.active[end] === best.res.tm.active[end] && res.tm.total > best.res.tm.total))) {
          best = { cls, tmName: nm, rvName: b.name + " " + b[cls].acc, res };
        }
      }
      if (best) return best;
    }
    return null;
  }

  const api = {
    median, tmAcc, brokerById, stdRate, ecnActive, ecnDaysLeft, ecnLadder, edgeRate, swapBack,
    competitionActive, daysTo, tmgmNow, accountPairs, promoMonth,
    rebateMonth, rebateRank, shareBack, netGold, month, curves, creditAt, creditWins, pointsWin,
    metrics, topWins, longevity, longPair,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BidModel = api;
})(this);
