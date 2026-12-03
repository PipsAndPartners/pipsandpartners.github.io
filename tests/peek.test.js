// Phần che mờ: KM đặc biệt MIB (slide KM) bị làm mờ, có nút Liên hệ BDM và ô nhập mã xem.
// Slide Tài khoản không còn tài khoản nào bị che (STD05 đã bỏ khỏi trang); cơ chế che theo tài khoản (peek: true) vẫn giữ.
// Test dùng mã riêng (TEST_CODE) để không ghi mã thật vào file công khai; mã thật chỉ nằm ở private/peek-code.txt.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { boot, click, input, loadLocked, read, root, HAS_PRIVATE } = require("./helpers.js");

const TEST_CODE = "4321";
const hash = (c) => crypto.createHash("sha256").update(`pp-peek:${c}`).digest("hex");
const meta = { peekCode: hash(TEST_CODE) };
const skipPrivate = !HAS_PRIVATE && "không có private/locked-source.json";
const peekRow = (h) => (h.match(/<tr class="is-peek">[\s\S]*?<\/tr>/) || [""])[0];
const peekPair = (h) => (h.match(/<div class="pair is-peek">[\s\S]*?<\/div><\/div>/) || [""])[0];
// Tài khoản giả có peek: true, chỉ dùng trong test để thử cơ chế che theo tài khoản
const withPeekAcc = (b) => { b.ctx.MIB.accounts.push({ name: "ZZPEEK", fx: 15, gold: 23, costFx: 22, costGold: 36, peek: true, fit: [], fitText: { vi: "-", en: "-", zh: "-" } }); return b; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 3000) { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error("hết giờ chờ"); await sleep(5); } }

test("content.js chỉ giữ mã xem đã băm (SHA-256, 64 ký tự hex); không tài khoản nào bị che, còn 4 tài khoản", () => {
  const b = boot({ locked: true });
  assert.match(b.ctx.MIB.meta.peekCode, /^[0-9a-f]{64}$/);
  assert.equal(b.ctx.MIB.accounts.filter((a) => a.peek).length, 0);
  assert.equal(b.ctx.MIB.accounts.map((a) => a.name).join(","), "Edge,Classic,Prime,STD");
});

test("slide Tài khoản chưa nhập mã: 4 tài khoản hiện đủ số, không có khung che, không còn STD05", () => {
  const b = boot({ locked: true, meta }), h = b.api.html("tai-khoan");
  assert.equal(b.api.peekShown(), false);
  assert.doesNotMatch(h, /peek-gate|is-peek|peek-cell|hbar--peek/);
  assert.doesNotMatch(h, /STD05/);
  assert.match(h, /<b>10<\/b>[\s\S]*<b>20<\/b>/, "STD hiện rebate FX 10, vàng 20");
  assert.match(h, /STD pays USD 10\/lot on FX/, "ghi chú chi phí lấy STD làm ví dụ");
});

test("cơ chế che theo tài khoản vẫn chạy: đặt peek: true thì rebate bị che (HTML không có số thật), có nút Liên hệ BDM và ô nhập mã", () => {
  const b = withPeekAcc(boot({ locked: true, meta })), h = b.api.html("tai-khoan"), row = peekRow(h);
  assert.match(row, /ZZPEEK/);
  assert.equal((row.match(/class="peek-cell"/g) || []).length, 2, "che cả rebate FX và vàng");
  assert.doesNotMatch(row, /<b>15<\/b>|<b>23<\/b>/);
  assert.match(row, /~22/, "chi phí khách vẫn hiện");
  assert.match(h, /<b>10<\/b>/, "STD vẫn hiện số");
  assert.match(peekPair(h), /hbar--peek/);
  assert.doesNotMatch(peekPair(h), />15</);
  assert.match(h, /class="peek-gate peek-gate--acc"/);
  assert.match(h, /data-form="peek"/);
  const wa = (h.match(/href="https:\/\/wa\.me\/61431840947\?text=([^"]+)"/) || [])[1];
  assert.ok(wa, "nút Liên hệ BDM mở WhatsApp");
  assert.match(decodeURIComponent(wa), /ZZPEEK/);
});

test("nhập sai mã: báo lỗi, vẫn che; nhập đúng (có khoảng trắng cũng được): hiện số thật, nhớ trong trình duyệt", async () => {
  const b = withPeekAcc(boot({ locked: true, meta }));
  input(b, { peek: "1" }, "0000");
  await b.api.peek();
  assert.equal(b.api.state.peekMsg, b.ctx.MIB.ui.peek.wrong.en);
  assert.equal(b.api.peekShown(), false);
  input(b, { peek: "1" }, " 43 21 ");
  b.fire("submit", { target: { dataset: { form: "peek" } } });
  await until(() => b.api.state.peek);
  assert.equal(b.api.state.peekMsg, "");
  assert.equal(b.store["pp-peek"], meta.peekCode);
  assert.doesNotMatch(b.html(), /peek-gate/);
  assert.match(b.api.html("tai-khoan"), /<b>15<\/b>[\s\S]*<b>23<\/b>/);
  // Lần sau mở lại trang: vẫn thấy, không phải nhập lại
  const again = boot({ locked: true, meta, store: { "pp-peek": meta.peekCode } });
  assert.equal(again.api.peekShown(), true);
});

test("đổi mã (meta.peekCode mới) thì mã đã nhớ hết tác dụng, phải nhập lại", () => {
  const b = withPeekAcc(boot({ locked: true, meta, store: { "pp-peek": hash("9999") } }));
  assert.equal(b.api.peekShown(), false);
  assert.match(b.api.html("tai-khoan"), /peek-gate/);
});

test("menu có nút Ẩn lại sau khi đã xem; bấm thì che lại và quên mã", async () => {
  const b = withPeekAcc(boot({ locked: true, meta }));
  assert.doesNotMatch(b.api.header(), /data-act="peek-hide"/);
  input(b, { peek: "1" }, TEST_CODE);
  await b.api.peek();
  assert.match(b.api.header(), /data-act="peek-hide"/);
  click(b, { act: "peek-hide" });
  assert.equal(b.api.peekShown(), false);
  assert.equal(b.store["pp-peek"], undefined);
  assert.match(b.api.html("tai-khoan"), /peek-gate/);
});

test("đã mở khóa bằng mã PP-… (chế độ khóa, không phải chế độ mở) thì thấy luôn phần che mờ", () => {
  const b = withPeekAcc(boot({ locked: true, meta }));
  b.api.unlock({ data: {}, sections: {}, promos: [] });
  assert.equal(b.api.peekShown(), true);
  assert.doesNotMatch(b.api.html("tai-khoan"), /peek-gate/);
});

test("chế độ mở, slide KM: mở sẵn tab KM tháng IB (đứng trước, không che); tab KM đặc biệt MIB đứng sau và bị che (tiêu đề và HTML không có số bậc thật, không có nút Tùy chỉnh bậc)", { skip: skipPrivate }, async () => {
  const tiers = loadLocked().data.mibTiers, en = (n) => new Intl.NumberFormat("en-US").format(n);
  const b = boot({ locked: true, open: true, meta });
  let h = b.api.html("m2");
  const tabs = [...h.matchAll(/data-act="promo" data-v="(\w+)" aria-pressed="(\w+)"/g)].map((m) => `${m[1]}:${m[2]}`);
  assert.equal(tabs.join(","), "ib:true,mib:false", "KM tháng IB trước và đang chọn, KM MIB sau");
  assert.doesNotMatch(h, /peek-gate/);
  assert.match(h, /IB monthly promo: up to USD/);
  assert.match(h, /data-act="tiers-edit"/);
  click(b, { act: "promo", v: "mib" });
  h = b.api.html("m2");
  assert.match(h, /class="peek peek--m2"/);
  assert.match(h, /USD ••• a month/);
  for (const t of tiers) for (const v of [t.mib, t.deposit, t.lots]) assert.doesNotMatch(h, new RegExp(`\\b${en(v)}\\b`), `lộ ${v}`);
  assert.doesNotMatch(h, /data-act="tiers-edit"|tier-editor/);
  assert.match(h, /data-act="promo" data-v="ib"/, "vẫn chuyển được sang KM tháng IB");
  click(b, { act: "promo", v: "ib" });
  h = b.api.html("m2");
  assert.doesNotMatch(h, /peek-gate/);
  assert.match(h, /data-act="tiers-edit"/);
  // Đối tượng IB chỉ thấy KM tháng IB: không che gì
  assert.doesNotMatch(boot({ locked: true, open: true, meta, search: "?a=ib" }).api.html("m2"), /peek-gate/);
  // Nhập đúng mã: tab KM MIB hiện bảng thật (mặc định vẫn mở tab KM tháng IB)
  const c = boot({ locked: true, open: true, meta });
  input(c, { peek: "1" }, TEST_CODE);
  await c.api.peek();
  assert.equal(c.api.state.promo, "ib");
  click(c, { act: "promo", v: "mib" });
  h = c.api.html("m2");
  assert.doesNotMatch(h, /peek-gate/);
  assert.match(h, new RegExp(en(Math.max(...tiers.map((t) => t.mib)))));
});

test("STD05 đã bỏ khỏi trang: không file công khai nào còn chữ STD05; deck và So sánh cùng 4 tài khoản; thẻ Rebate theo lot = 2–20", () => {
  const SKIP = new Set(["node_modules", ".git", "private", ".claude", "tests", "reports", "research_notes"]);
  const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) return SKIP.has(e.name) ? [] : walk(rel);
    return /\.(js|mjs|html|css|md|json)$/.test(e.name) && !/^PLAN_/.test(e.name) ? [rel] : [];
  });
  const files = walk(".");
  assert.ok(files.includes("content.js") && files.includes(path.normalize("so-sanh/data.js")));
  for (const f of files) assert.ok(!read(f).includes("STD05"), `${f} còn chữ STD05`);
  const D = boot({ locked: true }).ctx.MIB, names = (a) => a.map((x) => x.name).join(",");
  assert.equal(names(require("../so-sanh/data.js").accounts), names(D.accounts));
  const streams = Object.values(D.sections).flatMap((s) => s.streams || []);
  const rebate = streams.find((x) => x.link === "tai-khoan");
  assert.equal(rebate.value.vi, "2–20 USD/lot");
  assert.match(rebate.detail.en, /USD 2–10\/lot on FX and USD 2–20\/lot on gold/);
  assert.equal(Math.max(...D.accounts.map((a) => a.gold)), 20);
  assert.equal(Math.max(...D.accounts.map((a) => a.fx)), 10);
});

test("scripts/peek-code.mjs ghi mã đã băm vào content.js (chuẩn hóa giống trang) và mã gốc vào private/peek-code.txt", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pp-peek-"));
  fs.writeFileSync(path.join(dir, "content.js"), read("content.js"));
  fs.mkdirSync(path.join(dir, "private"));
  const { setCode, hash: h } = await import("../scripts/peek-code.mjs");
  setCode(" ab 12 ", dir);
  const src = fs.readFileSync(path.join(dir, "content.js"), "utf8");
  assert.ok(src.includes(`peekCode: "${hash("AB12")}"`));
  assert.equal(h("ab12"), hash("AB12"));
  assert.equal(fs.readFileSync(path.join(dir, "private", "peek-code.txt"), "utf8").trim(), "AB12");
  assert.equal(src.length, read("content.js").length, "chỉ thay đúng chuỗi băm");
  assert.throws(() => setCode("12", dir), /ít nhất 4/);
});

const CODE_FILE = path.join(root, "private", "peek-code.txt");
test("mã xem gốc (private/peek-code.txt) khớp với meta.peekCode và không nằm trong file công khai nào", { skip: !fs.existsSync(CODE_FILE) && "không có private/peek-code.txt" }, () => {
  const code = fs.readFileSync(CODE_FILE, "utf8").trim();
  assert.equal(boot({ locked: true }).ctx.MIB.meta.peekCode, hash(code));
  const SKIP = new Set(["node_modules", ".git", "private", ".claude"]);
  const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) return SKIP.has(e.name) ? [] : walk(rel);
    return /\.(js|mjs|html|css|md|json)$/.test(e.name) ? [rel] : [];
  });
  for (const f of walk(".")) assert.ok(!fs.readFileSync(path.join(root, f), "utf8").includes(code), `${f} chứa mã xem gốc`);
});
