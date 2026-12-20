import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createGift, donationGift, project, updateGift } from "./create-gift.mjs";

const site = join(project, "docs");
const privateDir = join(project, "privat", "zugänge");
const slots = join(project, "privat", "druckkarten");
const hostedBase = "https://yabbuck.github.io/weihnachtsgeschenk/";

try {
  const { values } = parseArgs({
    options: {
      reserve: { type: "string" }, slot: { type: "string" }, html: { type: "string" },
      "gift-box": { type: "boolean" }, name: { type: "string" }, code: { type: "string" }, url: { type: "string" },
    },
  });
  const { reserve, slot, html, name, code, url, "gift-box": giftBox } = values;

  if (reserve !== undefined) {
    if (!/^(?:[1-9]|[1-9][0-9])$/.test(reserve) || slot || html || name || code || url || giftBox) {
      throw new Error("Für die Reservierung bitte nur --reserve mit einer Anzahl von 1 bis 99 verwenden.");
    }
    const cards = [];
    const links = [];
    for (let index = 1; index <= Number(reserve); index++) {
      const label = String(index).padStart(2, "0");
      const handout = join(slots, label);
      const linkFile = join(handout, "zugangslink.txt");
      let link;
      try {
        link = (await readFile(linkFile, "utf8")).trim();
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        const created = await createGift({ base: hostedBase, site, privateDir: slots, label, payload: { type: "placeholder" } });
        link = created.url.href;
      }
      const qr = await readFile(join(handout, "qr-code.png"));
      cards.push(`<figure><img src="data:image/png;base64,${qr.toString("base64")}" alt="QR-Code ${label}"><figcaption>${label}</figcaption></figure>`);
      links.push(`${label}  ${link}`);
    }

    await writeFile(join(slots, "druckbogen.html"), `<!doctype html>
<html lang="de"><meta charset="utf-8"><title>Weihnachtsgeschenke – Druckbogen</title>
<style>@page{size:A4;margin:12mm}body{margin:0;color:#000;background:#fff;font:14pt system-ui;display:grid;grid-template-columns:repeat(2,1fr);gap:2mm}figure{box-sizing:border-box;margin:0;text-align:center;border:1px dashed #aaa;break-inside:avoid;padding:1mm}img{display:block;width:40mm;height:40mm;margin:auto}figcaption{line-height:1.2}</style>
${cards.join("\n")}</html>`, { mode: 0o600 });
    await writeFile(join(slots, "links.txt"), links.join("\n") + "\n", { mode: 0o600 });
    console.log(`Druckbogen und Links für ${reserve} Karten liegen in privat/druckkarten/.`);
  } else if (slot !== undefined) {
    if (!/^(?:0[1-9]|[1-9][0-9])$/.test(slot) || url || (html && (code || (name && !giftBox))) || (!html && (!name || giftBox))) {
      throw new Error('Verwende --slot "01" mit --html "privat/geschenk.html" oder mit --name und optional --code.');
    }
    const payload = html ? { type: giftBox ? "boxed-page" : "page", html: await readFile(html, "utf8"), name: name?.trim() } : donationGift(name, code);
    if (html && !payload.html.trim()) throw new Error("Die Geschenkseite ist leer.");
    await updateGift({ handout: join(slots, slot), site, payload });
    console.log(`Karte ${slot} aktualisiert. Der Zugangslink und der QR-Code bleiben gleich.`);
  } else {
    if (!name || !code || !url || html || giftBox) throw new Error('Verwende --reserve 10, --slot "01" oder --name, --code und --url.');
    const { handout } = await createGift({ name, code, base: url, site, privateDir });
    console.log(`Link und Druck-QR liegen hier: ${handout}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
