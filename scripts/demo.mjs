import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createGift, project } from "./create-gift.mjs";

const demo = join(project, "privat", "demo");
const site = join(demo, "website");
const privateDir = join(demo, "gutscheine");
await mkdir(site, { recursive: true });
await mkdir(privateDir, { recursive: true });
for (const file of ["index.html", "style.css", "gift.js"]) {
  await copyFile(join(project, "docs", file), join(site, file));
}

const links = [];
for (const [name, code] of [["Mila", "DEMO-MILA-2026"], ["Jörg", "DEMO-JOERG-2026"]]) {
  const { handout, url } = await createGift({ name, code, base: "http://localhost:8174/", site, privateDir });
  links.push(`${name}\n${url.href}\nQR: ${join(handout, "qr-code.png")}\n`);
}
await writeFile(join(demo, "testlinks.txt"), links.join("\n"), "utf8");
console.log("Die beiden Testlinks stehen in privat/demo/testlinks.txt.");
