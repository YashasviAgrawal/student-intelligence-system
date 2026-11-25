import bcrypt from "bcryptjs";

export function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

/** Readable temporary password for accounts created by an admin, e.g. "maple-river-42". */
export function tempPassword() {
  const words = ["maple", "river", "orbit", "cedar", "lumen", "amber", "delta", "ember", "harbor", "nova", "pixel", "quartz"];
  const pick = () => words[crypto.getRandomValues(new Uint32Array(1))[0] % words.length];
  const n = 10 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90);
  return `${pick()}-${pick()}-${n}`;
}
