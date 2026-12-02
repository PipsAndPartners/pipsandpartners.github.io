/* Small chart helpers that return HTML/SVG strings (no library). Values always appear as text next to the mark.
   Works in the browser (window.Charts) and in node (require). */
(function (root) {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pct = (v, max) => (max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0).toFixed(2);
  const aria = (rows) => rows.map((r) => r.label + ": " + r.text).join("; ");

  // A hidden figure: blurred placeholder, never the real number (screen readers hear o.maskText).
  const MASK = `<span class="pk" aria-hidden="true">00 000</span>`;

  // Horizontal bars. rows: [{ label, value, text, tm, sel, mask }]; o.median = value drawn as a dashed line on every track.
  // mask = the figure is hidden: its bar is drawn full length (it is the highest) and the other bars use their own
  // scale (largest = 72%), so the gap shows without giving away the hidden number. o.maskText = words for a hidden value.
  function hbars(rows, o = {}) {
    const anyMask = rows.some((r) => r.mask);
    const open = rows.filter((r) => !r.mask);
    const max = anyMask ? Math.max(1, ...open.map((r) => r.value)) / 0.72 : o.max || Math.max(1, ...rows.map((r) => r.value));
    const med = o.median != null ? `<span class="hb-m" style="left:${pct(o.median, max)}%"></span>` : "";
    const body = rows.map((r) =>
      `<div class="hb-row${r.tm ? " tm" : ""}${r.sel ? " sel" : ""}${r.mask ? " masked" : ""}"><span class="hb-l">${esc(r.label)}</span>` +
      `<span class="hb-t"><span class="hb-b" style="width:${r.mask ? "100.00" : pct(r.value, max)}%"></span>${med}</span>` +
      `<span class="hb-v">${r.mask ? MASK : esc(r.text)}</span></div>`
    ).join("");
    const label = rows.map((r) => r.label + ": " + (r.mask ? o.maskText || "" : r.text)).join("; ");
    return `<div class="hb${o.cls ? " " + o.cls : ""}" role="img" aria-label="${esc(o.title ? o.title + ". " : "")}${esc(label)}">${body}</div>`;
  }

  // Diverging bars around 0. rows: [{ label, value (signed %), text }]; positive = better for TMGM.
  function diverge(rows, o = {}) {
    const m = Math.max(10, ...rows.map((r) => Math.abs(r.value)));
    const body = rows.map((r) => {
      const side = r.value >= 0 ? "left" : "right", w = ((Math.abs(r.value) / m) * 50).toFixed(2);
      return `<div class="dv-row ${r.value >= 0 ? "pos" : "neg"}"><span class="dv-l">${esc(r.label)}</span>` +
        `<span class="dv-t"><span class="dv-b" style="${side}:50%;width:${w}%"></span></span><span class="dv-v">${esc(r.text)}</span></div>`;
    }).join("");
    return `<div class="dv" role="img" aria-label="${esc(o.title ? o.title + ". " : "")}${esc(aria(rows))}">${body}</div>`;
  }

  // Stacked bars. rows: [{ label, tm, text, parts: [{ cls, value, name }] }].
  function stacked(rows, o = {}) {
    const sum = (r) => r.parts.reduce((s, p) => s + Math.max(0, p.value), 0);
    const max = o.max || Math.max(1, ...rows.map(sum));
    const body = rows.map((r) =>
      `<div class="st-row${r.tm ? " tm" : ""}"><span class="st-l">${esc(r.label)}</span><span class="st-t">` +
      r.parts.filter((p) => p.value > 0).map((p) => `<span class="sg ${p.cls}" style="width:${pct(p.value, max)}%" title="${esc(p.name)}"></span>`).join("") +
      `</span><span class="st-v">${esc(r.text)}</span></div>`
    ).join("");
    return `<div class="st" role="img" aria-label="${esc(o.title ? o.title + ". " : "")}${esc(aria(rows))}">${body}</div>`;
  }

  // Legend. items: [{ cls, label }].
  function legend(items) {
    return `<div class="lg">${items.map((i) => `<span class="lg-i"><span class="sw ${i.cls}"></span>${esc(i.label)}</span>`).join("")}</div>`;
  }

  // Donut. parts: [{ cls, value, label, text }]; center/sub = text in the hole.
  function donut(parts, o = {}) {
    const ok = parts.filter((p) => p.value > 0), total = ok.reduce((s, p) => s + p.value, 0);
    let at = 0;
    const arcs = ok.map((p) => {
      const pc = (p.value / total) * 100;
      const s = `<circle class="arc ${p.cls}" r="15.9155" cx="21" cy="21" fill="none" stroke-width="6" stroke-dasharray="${pc.toFixed(3)} ${(100 - pc).toFixed(3)}" stroke-dashoffset="${(25 - at).toFixed(3)}"></circle>`;
      at += pc;
      return s;
    }).join("");
    const label = (o.title ? o.title + ". " : "") + parts.map((p) => p.label + ": " + p.text).join("; ");
    return `<svg class="donut" viewBox="0 0 42 42" role="img" aria-label="${esc(label)}">` +
      `<circle class="d-bg" r="15.9155" cx="21" cy="21" fill="none" stroke-width="6"></circle>${arcs}` +
      `<text class="d-v" x="21" y="21">${esc(o.center || "")}</text><text class="d-s" x="21" y="26">${esc(o.sub || "")}</text></svg>`;
  }

  // A round upper bound for an axis.
  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1))));
    for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
    return 10 * p;
  }

  // Line chart. series: [{ name, cls, pts: [[x, y]] }]; o: { fmtX, fmtY, xTicks, markX, markText, hereX, hereText, title }.
  function lines(series, o = {}) {
    const named = series.some((s) => s.name);
    const W = 720, H = 300, P = { l: 72, r: named ? 120 : 20, t: o.yTitle ? 32 : 20, b: 44 };
    const xMax = Math.max(1, ...series[0].pts.map((p) => p[0]));
    const yMax = niceMax(Math.max(1, ...series.flatMap((s) => s.pts.map((p) => p[1]))));
    const X = (x) => P.l + (x / xMax) * (W - P.l - P.r), Y = (y) => H - P.b - (y / yMax) * (H - P.t - P.b);
    const fx = o.fmtX || String, fy = o.fmtY || String;
    let g = "";
    for (let i = 0; i <= 4; i++) {
      const y = (yMax * i) / 4;
      g += `<line class="grid" x1="${P.l}" x2="${W - P.r}" y1="${Y(y).toFixed(1)}" y2="${Y(y).toFixed(1)}"></line>` +
        `<text class="ax ay" x="${P.l - 10}" y="${(Y(y) + 5).toFixed(1)}">${esc(fy(y))}</text>`;
    }
    if (o.yTitle) g += `<text class="ax ayt" x="6" y="16">${esc(o.yTitle)}</text>`;
    for (const x of o.xTicks || [0, 1, 2, 3, 4, 5].map((i) => (xMax * i) / 5)) {
      g += `<text class="ax axx" x="${X(x).toFixed(1)}" y="${H - P.b + 26}"${x >= xMax ? ' style="text-anchor:end"' : ""}>${esc(fx(x))}</text>`;
    }
    // labels near the right edge are drawn to the left of their line so they stay inside the chart
    const mark = (x, cls, text, dy) => {
      if (x == null) return "";
      const right = X(x) > W - 200;
      return `<line class="${cls}" x1="${X(x).toFixed(1)}" x2="${X(x).toFixed(1)}" y1="${P.t}" y2="${H - P.b}"></line>` +
        `<text class="mk-t ${cls}-t" x="${(X(x) + (right ? -6 : 6)).toFixed(1)}" y="${P.t + dy}"${right ? ' text-anchor="end"' : ""}>${esc(text || "")}</text>`;
    };
    const paths = series.map((s) =>
      `<polyline class="ln ${s.cls}" fill="none" points="${s.pts.map((p) => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ")}"></polyline>`
    ).join("");
    // area under a series (s.area) is drawn first so the lines stay on top
    const areas = series.filter((s) => s.area).map((s) => {
      const a = s.pts[0], z = s.pts[s.pts.length - 1];
      return `<polygon class="ar ${s.cls}" points="${s.pts.map((p) => X(p[0]).toFixed(1) + "," + Y(p[1]).toFixed(1)).join(" ")} ${X(z[0]).toFixed(1)},${Y(0).toFixed(1)} ${X(a[0]).toFixed(1)},${Y(0).toFixed(1)}"></polygon>`;
    }).join("");
    // names at the end of a line, pushed apart so two names never overlap
    const tags = series.filter((s) => s.name).map((s) => ({ s, y: Y(s.pts[s.pts.length - 1][1]) })).sort((p, q) => p.y - q.y);
    for (let i = 1; i < tags.length; i++) if (tags[i].y - tags[i - 1].y < 16) tags[i].y = tags[i - 1].y + 16;
    const names = tags.map(({ s, y }) => {
      const z = s.pts[s.pts.length - 1], nm = s.name.length > 11 ? s.name.slice(0, 10) + "…" : s.name;
      return `<text class="ln-name ${s.cls.split(" ")[0]}-n" x="${(X(z[0]) + 8).toFixed(1)}" y="${(y + 4).toFixed(1)}">${esc(nm)}</text>`;
    }).join("");
    const marks = (o.marks || []).slice();
    if (o.markX != null) marks.push({ x: o.markX, text: o.markText, cls: "mk" });
    if (o.hereX != null) marks.push({ x: o.hereX, text: o.hereText, cls: "here" });
    return `<svg class="lines" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.title || "")}">${g}` +
      areas + marks.map((m, i) => mark(m.x, m.cls, m.text, 14 + i * 20)).join("") + paths + names + `</svg>`;
  }

  // Comparison table with a level colour per cell (the text always states the fact).
  // cols: [{ label, tm }]; rows: [{ label, cells: [{ lv, text }] }]; levels: { good, mid, weak } words.
  function heat(cols, rows, levels) {
    const head = `<tr><th scope="col"></th>${cols.map((c) => `<th scope="col"${c.tm ? ' class="tm"' : ""}>${esc(c.label)}</th>`).join("")}</tr>`;
    const body = rows.map((r) =>
      `<tr><th scope="row">${esc(r.label)}</th>${r.cells.map((c, i) => `<td class="lv-${c.lv}${cols[i] && cols[i].tm ? " tmc" : ""}">${esc(c.text)}<span class="sr"> (${esc(levels[c.lv])})</span></td>`).join("")}</tr>`
    ).join("");
    return `<div class="heat-wrap"><table class="heat">${head}${body}</table></div>`;
  }

  // One dot per broker in rank order; only TMGM is lit. items: [{ mono, label, tm }].
  function dots(items, o = {}) {
    return `<ol class="rk-list" aria-label="${esc(o.title || "")}">${items.map((it, i) =>
      `<li class="rk${it.tm ? " tm" : ""}" title="${esc(it.label)}"><span class="rk-c">${esc(it.mono)}</span><span class="rk-n">${i + 1}</span></li>`
    ).join("")}</ol>`;
  }

  // Ten coins, the first round(pct / 10) filled: "of every $1, this much comes back".
  function coins(pctV, o = {}) {
    const k = Math.max(0, Math.min(10, Math.round(pctV / 10)));
    const c = Array.from({ length: 10 }, (_, i) => `<span class="coin${i < k ? " on" : ""}${o.tm ? " tm" : ""}"></span>`).join("");
    return `<div class="coins" role="img" aria-label="${esc((o.label ? o.label + ": " : "") + (o.text || ""))}">` +
      `<span class="coins-l">${esc(o.label || "")}</span><span class="coins-r">${c}</span><span class="coins-v">${esc(o.text || "")}</span></div>`;
  }

  // 12-month strip per row. rows: [{ label, tm, cells: ["paid" | "life" | ""] x 12, text }].
  function timeline(rows, o = {}) {
    return `<div class="tl" role="img" aria-label="${esc((o.title ? o.title + ". " : "") + rows.map((r) => r.label + ": " + r.text).join("; "))}">` +
      rows.map((r) => `<div class="tl-row${r.tm ? " tm" : ""}"><span class="tl-l">${esc(r.label)}</span><span class="tl-c">` +
        r.cells.map((c) => `<span class="tl-m ${c}"></span>`).join("") + `</span><span class="tl-v">${esc(r.text)}</span></div>`).join("") +
      `</div>`;
  }

  // Account ladder: one row per account type, TMGM account vs the rival's, a pair of small bars per symbol.
  // rows: [{ kind, tm, tags: [{ cls, text }], rv (name, or null = rival has none), cells: [{ show, tm, rv, tmText, rvText, max }] }]
  // o: { kindHead, rvHead, cols: [label per cell], noneText, title }. A cell that is not shown prints "—".
  // The same table as cards for phones: buttons choose a broker, each row shows TMGM and that broker.
  // cols / rows / levels as in heat(); o.tmCol = cols[0] is TMGM; o.sel = chosen broker; o.pickLabel = aria-label of the buttons.
  // Every broker's pane is in the HTML (hidden but the chosen one) so the page can switch without re-rendering.
  function heatPick(cols, rows, levels, o = {}) {
    const first = o.tmCol ? 1 : 0;
    const rivals = cols.slice(first).map((col, i) => ({ col, j: first + i }));
    const sel = Math.min(Math.max(0, o.sel || 0), rivals.length - 1);
    const cell = (c) => `<span class="hp-c lv-${c.lv}">${esc(c.text)}<span class="sr"> (${esc(levels[c.lv])})</span></span>`;
    const tabs = `<div class="hp-tabs" role="group" aria-label="${esc(o.pickLabel || "")}">` + rivals.map((r, i) =>
      `<button type="button" class="hp-tab" data-hp="${i}" aria-pressed="${i === sel}">${esc(r.col.label)}</button>`).join("") + `</div>`;
    const panes = rivals.map((r, i) => `<div class="hp-pane" data-hp="${i}"${i === sel ? "" : " hidden"}>` +
      (o.tmCol ? `<div class="hp-r hp-h" aria-hidden="true"><b class="tm">TMGM</b><b>${esc(r.col.label)}</b></div>` : "") +
      rows.map((row) => `<div class="hp-r${o.tmCol ? "" : " one"}"><span class="hp-l">${esc(row.label)}</span>${o.tmCol ? cell(row.cells[0]) : ""}${cell(row.cells[r.j])}</div>`).join("") +
      `</div>`).join("");
    return `<div class="hp">${tabs}${panes}</div>`;
  }

  function ladder(rows, o = {}) {
    const cols = o.cols || [];
    const cell = (c, i) => {
      if (!c.show) return `<span class="ld-c ld-na" data-l="${esc(cols[i] || "")}">—</span>`;
      const bar = (cls, v, txt, extra = "") => `<span class="ld-bar ${cls}"><span class="ld-f" style="width:${pct(v, c.max)}%"></span><b>${esc(txt)}${extra}</b></span>`;
      // hidden figure: full-length bar, blurred placeholder
      const tm = c.mask ? `<span class="ld-bar tm masked"><span class="ld-f" style="width:100.00%"></span><b>${MASK}</b></span>` : bar("tm", c.tm, c.tmText, c.delta ? `<i class="ld-d">${esc(c.delta)}</i>` : "");
      return `<span class="ld-c" data-l="${esc(cols[i] || "")}">${tm}${c.rv == null ? "" : bar("rv", c.rv, c.rvText)}</span>`;
    };
    const head = `<div class="ld-row ld-h" aria-hidden="true"><span>${esc(o.kindHead || "")}</span><span>TMGM</span><span>${esc(o.rvHead || "")}</span>` +
      cols.map((c) => `<span>${esc(c)}</span>`).join("") + `</div>`;
    const body = rows.map((r) => `<div class="ld-row${r.rv == null ? " only" : ""}"><span class="ld-k">${esc(r.kind)}</span>` +
      `<span class="ld-tm">${esc(r.tm)}${(r.tags || []).map((g) => ` <span class="tag ${g.cls || ""}">${esc(g.text)}</span>`).join("")}</span>` +
      `<span class="ld-rv">${r.rv == null ? `<span class="ld-none">${esc(o.noneText || "")}</span>` : esc(r.rv)}</span>` +
      r.cells.map(cell).join("") + `</div>`).join("");
    const label = (o.title ? o.title + ". " : "") + rows.map((r) => r.kind + ": TMGM " + r.tm + " / " + (r.rv == null ? o.noneText : r.rv) + " — " +
      r.cells.map((c, i) => (c.show ? cols[i] + " " + (c.mask ? o.maskText || "" : c.tmText) + (c.rv == null ? "" : " / " + c.rvText) : "")).filter(Boolean).join(", ")).join("; ");
    return `<div class="ld" role="img" aria-label="${esc(label)}">${head}${body}</div>`;
  }

  // Date strip: track from o.from to o.to (ISO days), filled up to o.today, ticks at o.marks [{ at, text }].
  function span(o) {
    const d = (x) => Date.parse(x + "T00:00:00Z"), a = d(o.from), b = d(o.to);
    const at = (x) => Math.max(0, Math.min(100, ((d(x) - a) / (b - a)) * 100)).toFixed(2);
    const now = o.today ? at(o.today) : null;
    return `<div class="sp" role="img" aria-label="${esc((o.title ? o.title + ". " : "") + (o.marks || []).map((m) => m.text).join("; "))}">` +
      `<div class="sp-t"><span class="sp-f" style="width:${now || 0}%"></span>` +
      (o.marks || []).map((m) => `<span class="sp-m" style="left:${at(m.at)}%"></span>`).join("") +
      (now != null ? `<span class="sp-now" style="left:${now}%" title="${esc(o.todayText || "")}"></span>` : "") + `</div>` +
      `<ol class="sp-k">${(o.marks || []).map((m) => `<li>${esc(m.text)}</li>`).join("")}</ol></div>`;
  }

  const api = { esc, hbars, diverge, stacked, legend, donut, lines, heat, heatPick, niceMax, dots, coins, timeline, ladder, span };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Charts = api;
})(this);
