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

function moveLayer(element, before, timing) {
  const after = element.getBoundingClientRect();
  const toFrame = rect => ({
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  const opacity = getComputedStyle(element).opacity;
  element.classList.add("moving-layer");
  const motion = element.animate([
    { ...toFrame(before.rect), opacity: before.opacity },
    { ...toFrame(after), opacity },
  ], { ...timing, fill: "both" });
  return motion.finished.then(() => {
    element.classList.remove("moving-layer");
    motion.cancel();
  });
}

let gateAudio;

async function playGateSound(open) {
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return;
  gateAudio ??= new Audio();
  if (gateAudio.state !== "running") await gateAudio.resume();
  const context = gateAudio;
  const start = context.currentTime;
  const hits = open ? [0, .055, .125, .22, .39] : [.08, .18, .32, .68, .75];

  for (const [index, offset] of hits.entries()) {
    const time = start + offset;
    const slam = !open && index === 3;
    const duration = slam ? .3 : .14;
    const samples = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const noise = samples.getChannelData(0);
    for (let n = 0; n < noise.length; n++) noise[n] = Math.random() * 2 - 1;
    const rattle = context.createBufferSource();
    rattle.buffer = samples;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = slam ? 740 : 2100 + index * 190;
    filter.Q.value = 1.3;
    const decay = context.createGain();
    decay.gain.setValueAtTime(slam ? .26 : .13, time);
    decay.gain.exponentialRampToValueAtTime(.001, time + duration);
    rattle.connect(filter).connect(decay).connect(context.destination);
    rattle.start(time);

    for (const frequency of slam ? [115, 370, 950] : [610 + index * 90, 1370 + index * 160]) {
      const ring = context.createOscillator();
      const envelope = context.createGain();
      ring.type = "triangle";
      ring.frequency.value = frequency;
      envelope.gain.setValueAtTime(slam ? .055 : .022, time);
      envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
      ring.connect(envelope).connect(context.destination);
      ring.start(time);
      ring.stop(time + duration);
    }
  }
}

function connectGate(page) {
  const frame = page.contentDocument;
  const button = frame.querySelector("[data-gate-button]");
  if (!button) return;
  const cell = frame.querySelector("[data-gate]");
  const message = frame.querySelector("[data-invitation]");
  button.addEventListener("click", () => {
    const open = cell.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? "Zellentür schließen" : "Zellentür öffnen";
    message.setAttribute("aria-hidden", String(!open));
    playGateSound(open).catch(() => {});
  });
}

function createCustomPage(html, boxed) {
  const page = document.createElement("iframe");
  page.className = "custom-gift";
  page.title = "Dein Weihnachtsgeschenk";
  page.setAttribute("sandbox", boxed ? "allow-same-origin" : "");
  page.srcdoc = `<!doctype html><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
    ${html}`;
  return page;
}

async function revealCustomPage(page, reducedMotion) {
  page.classList.add("gift-crossfade");
  const ready = new Promise(resolve => page.addEventListener("load", resolve, { once: true }));
  card.after(page);
  await ready;
  connectGate(page);
  if (!reducedMotion) {
    const timing = { duration: 650, easing: "ease-in-out", fill: "both" };
    await Promise.all([
      card.animate({ opacity: [1, 0] }, timing).finished,
      page.animate({ opacity: [0, 1] }, timing).finished,
    ]);
  }
  card.remove();
  page.classList.remove("gift-crossfade");
  page.contentDocument.querySelector("[data-gate-button]")?.focus({ preventScroll: true });
}

async function openGift(code, page) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ease = "cubic-bezier(.42, 0, .35, 1)";
  let move;
  let previous;

  if (!reducedMotion) {
    const start = gift.getBoundingClientRect();
    const x = document.documentElement.clientWidth / 2 - (start.x + start.width / 2);
    const y = document.documentElement.clientHeight / 2 - (start.y + start.height / 2);
    intro.animate({ opacity: [1, 0] }, { duration: 420, fill: "forwards" });
    move = gift.animate({ translate: ["0 0", `${x}px ${y}px`] }, {
      duration: 750, easing: ease, fill: "forwards",
    });
    await move.finished;
    await lid.animate({ transform: ["none", "translate(-12px, -39px) rotate(-13deg)"] }, {
      duration: 1150, easing: ease, fill: "forwards",
    }).finished;
    previous = [background, scenery].map(element => ({
      rect: element.getBoundingClientRect(),
      opacity: getComputedStyle(element).opacity,
    }));
  }

  if (page) {
    await revealCustomPage(page, reducedMotion);
    return;
  }

  const center = gift.getBoundingClientRect();
  voucherCode.textContent = code ?? "";
  document.querySelector("#redemption").hidden = code === null;
  document.querySelector("#voucher-pending").hidden = code !== null;
  card.classList.add("opened");
  intro.hidden = true;
  reveal.hidden = false;
  fitOpenGift();

  if (move) {
    move.cancel();
    const timing = { duration: 800, easing: ease };
    const layers = [background, scenery].map((element, index) => moveLayer(element, previous[index], timing));
    const end = gift.getBoundingClientRect();
    if (end.width > 0) {
      const x = center.x + center.width / 2 - (end.x + end.width / 2);
      const y = center.y + center.height / 2 - (end.y + end.height / 2);
      gift.animate({
        translate: [`${x}px ${y}px`, "0 0"],
        scale: [center.width / end.width, 1],
      }, { ...timing, fill: "backwards" });
    }
    const text = reveal.animate({
      opacity: [0, 1],
      transform: ["translateY(6px)", "translateY(0)"],
    }, { delay: 500, duration: 300, easing: ease, fill: "backwards" });
    await Promise.all([...layers, text.finished]);
  }

  fitOpenGift();
  window.addEventListener("resize", fitOpenGift);
  new ResizeObserver(fitOpenGift).observe(reveal);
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
  const response = await fetch(`gifts/${id}.bin`, { redirect: "error", credentials: "omit", cache: "no-store" });
  if (!response.ok) throw new Error("Gutschein fehlt");
  const encrypted = new Uint8Array(await response.arrayBuffer());
  const plaintext = await crypto.subtle.decrypt({
    name: "AES-GCM",
    iv: encrypted.subarray(0, 12),
    additionalData: new TextEncoder().encode(`v2.${id}`),
  }, key, encrypted.subarray(12));

  const { type = "donation", name, code, html } = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(plaintext));
  if (type === "placeholder") {
    greeting.textContent = "Hier wartet bald dein Geschenk!";
    status.textContent = "Schau später mit diesem Link wieder vorbei.";
    return;
  }
  if ((type === "page" || type === "boxed-page") && typeof html === "string" && html.trim()) {
    const boxed = type === "boxed-page";
    const page = createCustomPage(html, boxed);
    if (boxed) {
      status.textContent = "Unter dieser Schleife wartet dein Weihnachtsgeschenk.";
      openButton.hidden = false;
      openButton.addEventListener("click", () => openGift(null, page), { once: true });
    } else {
      card.replaceWith(page);
    }
    return;
  }
  if (type !== "donation") throw new Error("Unbekannter Geschenktyp.");
  if (typeof name !== "string" || !name || (code !== null && (typeof code !== "string" || !code))) {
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
