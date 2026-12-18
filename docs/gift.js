"use strict";

const status = document.querySelector("#status");
const greeting = document.querySelector("#greeting");
const openButton = document.querySelector("#open");
const voucherCode = document.querySelector("#voucher-code");
const reveal = document.querySelector("#reveal");

const card = document.querySelector(".card");
const background = document.querySelector(".card-background");
const scenery = document.querySelector(".scenery");
const intro = document.querySelector(".intro");
const art = document.querySelector(".art");
const gift = document.querySelector(".gift");
const lid = document.querySelector(".lid");

function fitOpenGift() {
  const page = getComputedStyle(document.body);
  const padding = parseFloat(page.paddingTop) + parseFloat(page.paddingBottom);
  const contentHeight = card.offsetHeight - art.offsetHeight;
  const room = document.documentElement.clientHeight - padding - contentHeight;
  const height = Math.max(0, Math.min(152, room - 2));
  art.style.setProperty("--art-height", `${height}px`);
  art.style.setProperty("--gift-scale", height / 190);
}

async function openGift(code) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = "cubic-bezier(.45, 0, .25, 1)";
  let move;
  let center;
  let fadeScenery;
  let closedFrame;

  if (!reducedMotion) {
    const start = gift.getBoundingClientRect();
    const x = document.documentElement.clientWidth / 2 - (start.x + start.width / 2);
    const y = document.documentElement.clientHeight / 2 - (start.y + start.height / 2);
    intro.animate({ opacity: [1, 0] }, { duration: 420, fill: "forwards" });
    move = gift.animate({ translate: ["0 0", `${x}px ${y}px`] }, {
      duration: 750, easing: ease, fill: "forwards",
    });
    await move.finished;
    center = gift.getBoundingClientRect();
    fadeScenery = scenery.animate({ opacity: [1, 0] }, {
      delay: 500, duration: 650, easing: ease, fill: "forwards",
    });
    await lid.animate({ transform: ["none", "translate(-12px, -39px) rotate(-13deg)"] }, {
      duration: 1150, easing: ease, fill: "forwards",
    }).finished;
    closedFrame = card.getBoundingClientRect();
  }

  voucherCode.textContent = code;
  card.classList.add("opened");
  intro.hidden = true;
  reveal.hidden = false;
  fitOpenGift();
  window.addEventListener("resize", fitOpenGift);
  new ResizeObserver(fitOpenGift).observe(reveal);

  if (move) {
    move.cancel();
    const openFrame = card.getBoundingClientRect();
    background.animate({
      top: [`${closedFrame.top - openFrame.top}px`, "0px"],
      bottom: [`${openFrame.bottom - closedFrame.bottom}px`, "0px"],
    }, { duration: 900, easing: ease });
    fadeScenery.cancel();
    scenery.animate({ opacity: [0, getComputedStyle(scenery).opacity] }, {
      delay: 400, duration: 500, easing: ease, fill: "backwards",
    });
    const end = gift.getBoundingClientRect();
    if (end.width > 0) {
      const x = center.x + center.width / 2 - (end.x + end.width / 2);
      const y = center.y + center.height / 2 - (end.y + end.height / 2);
      gift.animate({
        translate: [`${x}px ${y}px`, "0 0"],
        scale: [center.width / end.width, 1],
      }, { duration: 900, easing: ease });
    }
    reveal.animate({ opacity: [0, 1] }, { delay: 520, duration: 420, fill: "backwards" });
  }
  document.querySelector("#gift-title").focus({ preventScroll: true });
}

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
  openButton.addEventListener("click", () => openGift(code), { once: true });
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

