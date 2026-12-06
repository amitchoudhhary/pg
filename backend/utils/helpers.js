const crypto = require("crypto");

// ---- passwords (scrypt, no extra packages) ----
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  const test = crypto.scryptSync(password, salt, 64);
  const real = Buffer.from(hash, "hex");
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}

// ---- tokens (HMAC signed, 7 days) ----
const b64 = (s) => Buffer.from(s).toString("base64url");
function signToken(payload) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + 7 * 864e5 }));
  const sig = crypto.createHmac("sha256", process.env.JWT_SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function verifyToken(token) {
  const [body, sig] = (token || "").split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", process.env.JWT_SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp > Date.now() ? data : null;
}

// ---- OTP ----
const generateOtp = () => String(crypto.randomInt(100000, 1000000));
const hashOtp = (otp) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(String(otp)).digest("hex");

// ---- phone: accepts 10-digit Indian numbers, +91..., 91... ----
function normalizeMobile(input) {
  const digits = String(input || "").replace(/\D/g, "");
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(ten)) return null;
  return `+91${ten}`;
}

// ---- dates ----
function addMonths(date, n) {
  const d = new Date(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return d;
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, generateOtp, hashOtp, normalizeMobile, addMonths };
