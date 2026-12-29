import crypto from "node:crypto";

function slugPart(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

export function buildEmployeeLoginEmail(
  firstName: string,
  lastName: string,
  employmentType: string,
  domain = "shl.com",
): string {
  const first = slugPart(firstName) || "user";
  const last = slugPart(lastName) || "member";
  const normalizedType = employmentType.trim().toLowerCase();
  const isFullTime =
    normalizedType === "full-time" ||
    normalizedType === "full_time" ||
    normalizedType === "fulltime";

  const localPart = isFullTime ? `${first}.${last}` : `${first}.${last}_ext`;
  return `${localPart}@${domain}`;
}

export function generateRandomPassword(length = 14): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^&*";
  const all = upper + lower + digits + symbols;

  const pick = (charset: string) => charset[crypto.randomInt(0, charset.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];

  while (chars.length < length) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}