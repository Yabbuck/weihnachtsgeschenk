import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

export const project = fileURLToPath(new URL("../", import.meta.url));

export function donationGift(name, code) {
  const nameBytes = Buffer.from(name.trim(), "utf8");
  if (!nameBytes.length || nameBytes.length > 240) {
    throw new Error("Bitte gib einen Namen mit höchstens 240 UTF-8-Bytes an.");
  }

  if (code === undefined) return { type: "donation", name: name.trim(), code: null };

  const voucherCode = code.trim();
  if (!voucherCode || voucherCode.length > 200 || /[\r\n]/.test(voucherCode)) {
    throw new Error("Bitte gib einen einzeiligen Gutscheincode mit höchstens 200 Zeichen an.");
  }
  return { type: "donation", name: name.trim(), code: voucherCode };
}

function encryptGift(payload, id, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`v2.${id}`));
  return Buffer.concat([
    iv, cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(), cipher.getAuthTag(),
  ]);
}

export async function createGift({ name, code, base, site, privateDir, label, payload = donationGift(name, code) }) {
  const url = new URL(base);
  const local = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((!local && url.protocol !== "https:") || url.search || url.hash || url.username || url.password) {
    throw new Error("Die Basis-URL muss HTTPS oder lokales HTTP verwenden und darf keine Zugangsdaten, Query oder Fragmente enthalten.");
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";

  const id = randomBytes(16).toString("hex");
  const key = randomBytes(32);
  const encrypted = encryptGift(payload, id, key);

  url.hash = `v2.${id}.${key.toString("base64url")}`;
  const qr = await QRCode.toBuffer(url.href, { errorCorrectionLevel: "M", margin: 4, scale: 12 });
  const hostingDir = join(site, "gifts");
  const handout = join(privateDir, label ?? id);
  await mkdir(hostingDir, { recursive: true });
  await mkdir(privateDir, { recursive: true, mode: 0o700 });
  await mkdir(handout, { mode: 0o700 });

  const privateOptions = { flag: "wx", mode: 0o600 };
  await writeFile(join(handout, "zugangslink.txt"), url.href + "\n", privateOptions);
  await writeFile(join(handout, "qr-code.png"), qr, privateOptions);
  await writeFile(join(hostingDir, `${id}.bin`), encrypted, { flag: "wx" });
  return { handout, url };
}

export async function updateGift({ handout, site, payload }) {
  const url = new URL((await readFile(join(handout, "zugangslink.txt"), "utf8")).trim());
  const match = /^#v2\.([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/.exec(url.hash);
  if (!match) throw new Error("Ungültiger gespeicherter Zugangslink.");
  const [, id, encodedKey] = match;
  const file = join(site, "gifts", `${id}.bin`);
  const previous = await readFile(file);
  const key = Buffer.from(encodedKey, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", key, previous.subarray(0, 12));
  decipher.setAAD(Buffer.from(`v2.${id}`));
  decipher.setAuthTag(previous.subarray(-16));
  decipher.update(previous.subarray(12, -16));
  decipher.final();
  const temporary = `${file}.${randomBytes(8).toString("hex")}.tmp`;
  await writeFile(temporary, encryptGift(payload, id, key), { flag: "wx" });
  try {
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}
