import { createCipheriv, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

export const project = fileURLToPath(new URL("../", import.meta.url));

export async function createGift({ name, code, base, site, privateDir }) {
  const nameBytes = Buffer.from(name.trim(), "utf8");
  if (!nameBytes.length || nameBytes.length > 240) {
    throw new Error("Bitte gib einen Namen mit höchstens 240 UTF-8-Bytes an.");
  }

  const url = new URL(base);
  const local = url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((!local && url.protocol !== "https:") || url.search || url.hash || url.username || url.password) {
    throw new Error("Die Basis-URL muss HTTPS oder lokales HTTP verwenden und darf keine Zugangsdaten, Query oder Fragmente enthalten.");
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";

  const voucherCode = code.trim();
  if (!voucherCode || voucherCode.length > 200 || /[\r\n]/.test(voucherCode)) {
    throw new Error("Bitte gib einen einzeiligen Gutscheincode mit höchstens 200 Zeichen an.");
  }
  const payload = JSON.stringify({ name: name.trim(), code: voucherCode });

  const id = randomBytes(16).toString("hex");
  const key = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`v2.${id}`));
  const encrypted = Buffer.concat([
    iv, cipher.update(payload, "utf8"),
    cipher.final(), cipher.getAuthTag(),
  ]);

  url.hash = `v2.${id}.${key.toString("base64url")}`;
  const qr = await QRCode.toBuffer(url.href, { errorCorrectionLevel: "M", margin: 4, scale: 12 });
  const hostingDir = join(site, "gifts");
  const handout = join(privateDir, id);
  await mkdir(hostingDir, { recursive: true });
  await mkdir(privateDir, { recursive: true, mode: 0o700 });
  await mkdir(handout, { mode: 0o700 });

  const privateOptions = { flag: "wx", mode: 0o600 };
  await writeFile(join(handout, "zugangslink.txt"), url.href + "\n", privateOptions);
  await writeFile(join(handout, "qr-code.png"), qr, privateOptions);
  await writeFile(join(hostingDir, `${id}.bin`), encrypted, { flag: "wx" });
  return { handout, url };
}
