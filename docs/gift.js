"use strict";

const status = document.querySelector("#status");
const greeting = document.querySelector("#greeting");
const openButton = document.querySelector("#open");
const voucherCode = document.querySelector("#voucher-code");
const reveal = document.querySelector("#reveal");

async function loadGift() {
  const match = /^#v2\.([a-f0-9]{32})\.([A-Za-z0-9_-]{43})$/.exec(location.hash);
  if (!match) {
    status.textContent = "Öffne diese Seite über den vollständigen Link aus deinem persönlichen QR-Code.";
    return;
  }
  if (!window.crypto?.subtle) {
    status.textContent = "Bitte öffne deinen Link über HTTPS oder für den lokalen Test über localhost.";
    return;
  }

  const [, id, encodedKey] = match;
  const rawKey = Uint8Array.from(atob(encodedKey.replaceAll("-", "+").replaceAll("_", "/")), char => char.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", rawKey, "AES-GCM", false, ["decrypt"]);
  const response = await fetch(`gifts/${id}.bin`, { redirect: "error", credentials: "omit" });
  if (!response.ok) throw new Error("Gutschein fehlt");
  const encrypted = new Uint8Array(await response.arrayBuffer());
  const plaintext = await crypto.subtle.decrypt({
    name: "AES-GCM",
    iv: encrypted.subarray(0, 12),
    additionalData: new TextEncoder().encode(`v2.${id}`),
  }, key, encrypted.subarray(12));

  const { name, code } = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plaintext));
  if (typeof name !== "string" || !name || typeof code !== "string" || !code) {
    throw new Error("Ungültiges Format");
  }

  greeting.textContent = `Für dich, ${name}!`;
  status.textContent = "Unter dieser Schleife wartet dein Weihnachtsgeschenk.";
  openButton.hidden = false;
  openButton.addEventListener("click", () => {
    voucherCode.textContent = code;
    document.querySelector(".card").classList.add("opened");
    reveal.hidden = false;
    openButton.hidden = true;
    status.hidden = true;
    document.querySelector("#gift-title").focus();
  }, { once: true });
}

loadGift().catch(() => {
  status.textContent = "Dein Geschenk konnte nicht geöffnet werden. Scanne den QR-Code erneut oder prüfe, ob der Link vollständig ist.";
});
window.addEventListener("hashchange", () => location.reload());

document.querySelector("#copy").addEventListener("click", async () => {
  const feedback = document.querySelector("#copy-status");
  try {
    await navigator.clipboard.writeText(voucherCode.textContent);
    feedback.textContent = "Code kopiert.";
  } catch {
    feedback.textContent = "Bitte manuell kopieren.";
  }
});

