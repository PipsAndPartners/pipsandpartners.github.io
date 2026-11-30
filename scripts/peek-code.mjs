// Đổi mã xem phần che mờ (rebate STD05 ở slide Tài khoản, KM đặc biệt MIB ở slide KM).
//
//   node scripts/peek-code.mjs <mã mới>    ghi SHA-256 của mã mới vào meta.peekCode trong content.js
//
// content.js (công khai) chỉ giữ mã đã băm; mã gốc ghi vào private/peek-code.txt (không đẩy lên GitHub) để tra lại.
// Đổi mã thì người đã nhập mã cũ phải nhập lại.
// Đây là lớp che trên giao diện, không phải mã hóa: số thật vẫn nằm trong content.js / locked.js.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

// Chuẩn hóa giống app.js (tryPeek): bỏ khoảng trắng, chữ hoa
export const normalize = (code) => String(code || "").replace(/\s+/g, "").toUpperCase();
export const hash = (code) => crypto.createHash("sha256").update(`pp-peek:${normalize(code)}`).digest("hex");

export function setCode(code, root = path.join(here, "..")) {
  const c = normalize(code);
  if (c.length < 4) throw new Error("Mã cần ít nhất 4 ký tự");
  const file = path.join(root, "content.js");
  const src = fs.readFileSync(file, "utf8");
  const re = /(peekCode: ")[0-9a-f]{64}(")/;
  if (!re.test(src)) throw new Error(`Không tìm thấy dòng peekCode trong ${file}`);
  const h = hash(c);
  fs.writeFileSync(file, src.replace(re, `$1${h}$2`));
  const priv = path.join(root, "private");
  if (fs.existsSync(priv)) fs.writeFileSync(path.join(priv, "peek-code.txt"), `${c}\n`);
  return h;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const code = process.argv[2];
  if (!code) { console.error("Cách dùng: node scripts/peek-code.mjs <mã mới>"); process.exit(1); }
  try {
    const h = setCode(code);
    console.log(`Đã đổi mã xem thành ${normalize(code)} (meta.peekCode = ${h.slice(0, 12)}…). Chạy test rồi đẩy content.js lên.`);
  } catch (e) { console.error("Lỗi:", e.message); process.exit(1); }
}
