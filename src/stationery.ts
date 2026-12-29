// Shared linework for the pressed flowers on the envelope and sheet.
const repeat = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join("");

export const botanicals = `
<svg aria-hidden="true" width="0" height="0" style="position:absolute">
<defs>
  <linearGradient id="petal-ink" x2="0" y2="1">
    <stop stop-color="#ffc7c7"/><stop offset=".5" stop-color="#de7794"/><stop offset="1" stop-color="#8f254a"/>
  </linearGradient>
  <linearGradient id="leaf-ink" x2=".8" y2=".9"><stop stop-color="#859360"/><stop offset="1" stop-color="#37472f"/></linearGradient>
  <g id="cosmos-petal">
    <path fill="url(#petal-ink)" stroke="#9b3e5855" stroke-width=".6" d="M0 0Q-16-19-10-29L-6-28-4-32 0-30 5-33 8-29 12-29Q15-17 0 0Z"/>
    <path stroke="#92214966" stroke-width=".6" fill="none" d="M0 0Q2-20 5-30M0 0Q-6-19-5-26M0 0Q0-19-1-27M0 0Q6-19 10-25"/>
  </g>
  <g id="pressed-cosmos">
    ${repeat(8, (i) => `<use href="#cosmos-petal" transform="rotate(${45 * i}) scale(1 ${i % 2 ? 0.92 : 1})"/>`)}
    <circle r="7" fill="#994020"/>
    ${repeat(27, (i) => `<circle transform="rotate(${i * 137})" cy="${Math.sqrt(i) * 1.34}" r="1.3" fill="${i % 3 ? "#f5c04f" : "#ffd88b"}"/>`)}
  </g>
  <g id="pressed-sun">
    ${repeat(17, (i) => `<path transform="rotate(${(i * 360) / 17})" d="M0 0Q-9-15 0-27Q9-13 0 0" fill="${i % 2 ? "#ffbd36" : "#de8320"}" stroke="#bd7119" stroke-width=".5"/>`)}
    <circle r="11" fill="#673921" stroke="#96572e" stroke-width="3"/>
    ${repeat(27, (i) => `<circle transform="rotate(${i * 137})" cy="${Math.sqrt(i) * 2}" r=".8" fill="#d79549"/>`)}
  </g>
  <g id="forget">
    ${repeat(5, (i) => `<ellipse transform="rotate(${72 * i})" cy="-5" rx="4.1" ry="5.7" fill="#718ab7" stroke="#425981" stroke-width=".5"/>`)}
    <circle r="3" fill="#fadd99"/>
  </g>
  <g id="fern" fill="url(#leaf-ink)">
    <path d="M0 0Q12-32 2-76" stroke="#526347" fill="none" stroke-width="1.6"/>
    ${repeat(
      5,
      (
        i,
      ) => `<g transform="translate(${i === 0 ? 3 : 6} ${-10 - i * 12}) scale(${1 - i * 0.105})">
    <path d="M0 0Q-16-6-21-26Q-5-22 0 0M0 2Q6-17 23-18Q16-2 0 2"/>
    </g>`,
    )}
  </g>
  <g id="breath" fill="#fffaf0" stroke="#a58960" stroke-width=".75">
    ${repeat(7, (i) => `<g transform="rotate(${i * 12 - 36})"><path d="M0 0Q-3-19 0 -${40 + (i % 3) * 9}" fill="none"/><g transform="translate(0 -${40 + (i % 3) * 9})"><circle r="4"/><circle r="2.7" cx="-4" cy="-3"/><circle r="2.4" cx="3" cy="-4"/></g></g>`)}
  </g>
  <g id="daisy" fill="#fffdf3" stroke="#be9158" stroke-width=".65">
    ${repeat(12, (i) => `<ellipse cy="-11" rx="3.3" ry="9" transform="rotate(${i * 30})"/>`)}
    <circle r="5.5" fill="#e39736"/>
  </g>
  <g id="bouquet">
    <use href="#fern" transform="rotate(-40) scale(1.26)"/>
    <use href="#breath" transform="translate(-49 -48) rotate(-32)"/>
    <use href="#fern" transform="rotate(35) scale(.97)"/>
    <path d="M-12 22Q8-38-18-98M-3 21Q-4-34-50-56M-7 24Q3-23 37-34" stroke="#60683b" stroke-width="1.8" fill="none"/>
    <use href="#breath" transform="translate(23 -32) rotate(23) scale(.84)"/>
    <use href="#pressed-sun" transform="translate(-51 -52) scale(.77)"/>
    <use href="#pressed-cosmos" transform="translate(-18 -93) rotate(13) scale(.96 .87)"/>
    <use href="#pressed-cosmos" transform="translate(34 -37) rotate(32) scale(.69 .6)"/>
    <use href="#forget" x="-17" y="-41"/><use href="#forget" x="-29" y="-27"/>
    <use href="#daisy" transform="translate(34 -37) rotate(7)"/>
    <use href="#forget" x="7" y="-59"/>
  </g>
  <path id="gold-star" d="M0-21Q2-3 15 0Q2 2 0 21Q-2 3-15 0Q-2-2 0-21" fill="#ffe2a1"/>
</defs>
</svg>`;

export const envelope = `
<svg class="envelope" viewBox="0 0 400 260" aria-hidden="true" fill="none">
  <defs>
    <linearGradient id="linen" x2=".6" y2="1">
      <stop stop-color="#ffeec5"/><stop offset=".6" stop-color="#e8c196"/><stop offset="1" stop-color="#b68055"/>
    </linearGradient>
    <linearGradient id="flap" x2=".3" y2="1">
      <stop stop-color="#edcca0"/><stop offset=".44" stop-color="#fff2d5"/><stop offset="1" stop-color="#f4d09f"/>
    </linearGradient>
    <radialGradient id="red-wax" cx=".28" cy=".2" r=".85">
      <stop stop-color="#ea7662"/><stop offset=".42" stop-color="#b02739"/><stop offset=".83" stop-color="#700d23"/><stop offset="1" stop-color="#410e19"/>
    </radialGradient>
  </defs>
  <rect x="8" y="12" width="384" height="236" rx="6" fill="#946141"/>
  <use class="mail-flap inner-flap" href="#flap-face"/>
  <g class="mail-insert">
    <rect x="27" y="23" width="346" height="203" rx="3" fill="#fff1d2" stroke="#ab773a"/>
    <rect x="35" y="31" width="330" height="186" stroke="#d5ab6a"/>
    <use href="#gold-star" transform="translate(200 52) scale(.55)"/>
    <path class="ink-lines" d="M62 79q13 -11 26 -3t28 0t28 0t27 1m-109 21h267M62 115h236M62 132h270M62 149h173" stroke="#87533c" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>
    <use href="#bouquet" transform="translate(315 91) scale(.37)"/>
  </g>
  <path d="M9 14L194 136 10 247ZM391 14L204 138 391 247Z" fill="url(#linen)" stroke="#996139"/>
  <path d="M9 246L183 111Q200 96 217 111L391 246Z" fill="url(#flap)" stroke="#a66c43"/>
  <path d="M9 23L179 159Q201 177 221 159L391 23" fill="#6f351354"/>
  <g class="mail-flap outer-flap"><g id="flap-face">
    <path d="M9 14L180 150Q200 168 220 150L391 14Z" fill="url(#flap)" stroke="#ac804c"/>
    <path d="M29 22H371L210 146Q200 154 190 146Z" stroke="#b38643" stroke-width="1.4"/>
  </g></g>
  <path d="M10 148Q170 132 390 145M10 141Q160 157 390 139" stroke="#ac8246" stroke-width="2"/>
  <g class="envelope-sprig"><use href="#bouquet" transform="translate(181 154) rotate(-70) scale(.83)"/></g>
  <g transform="translate(200 144)">
    <g class="wax">
      <path fill="url(#red-wax)" stroke="#71152a" stroke-width="2" d="M-29-19Q-22-37-4-34Q11-41 24-27Q39-22 35-6Q42 7 31 23Q22 37 6 34Q-7 42-23 31Q-40 21-35 4Q-41-10-29-19Z"/>
      <circle r="28" fill="url(#red-wax)" stroke="#ef9c71" stroke-width="1.2"/>
      <circle r="24" stroke="#5d0c22" stroke-width="2"/>
      <use href="#gold-star"/>
      <path d="M-13-13L12 12M-12 12L12-12" stroke="#ffd181" stroke-width="1.6"/>
    </g>
    <g class="seal-flare" stroke="#ffe2a1"><circle r="23"/><circle r="27"/></g>
  </g>
  <g fill="#b88645"><circle cx="200" cy="211" r="2.7"/><path d="M141 211l50-1v2zM259 211l-50-1v2z"/></g>
</svg>`;

export const initialStars = `<g class="initial-stars" fill="none" stroke="#ffedbf" text-anchor="middle">
  <text id="star-letter" x="522" y="398" ></text>
  <use href="#star-letter" stroke-linecap="round" stroke-dasharray="1 58"/>
  <use href="#gold-star" transform="translate(365 207)"/>
  <use href="#gold-star" transform="translate(688 347)"/>
</g>`;

// The sky and the paper have separate lifetimes. Only the sheet scrolls.
export const letterSky = `
<div class="letter-sky" aria-hidden="true">
  <div class="haze"></div>
  <div class="daybreak"></div>
  <div class="motes">${repeat(12, (i) => `<i style="left:${(i * 37 + 4) % 100}%;top:${(i * 61 + 9) % 100}%;animation-delay:-${i * 3.3}s"></i>`)} </div>
  <div class="sky-streak"></div>
  <div class="falling"><i></i><i style="animation-delay:-4s"></i><i style="animation-delay:-8s"></i><i style="animation-delay:-12s"></i></div>
  <div class="companions">
    <svg viewBox="0 0 240 58" fill="none">
      <defs><linearGradient id="orbit-thread"><stop stop-color="#ffcc91" stop-opacity="0"/><stop offset=".49" stop-color="#ffdfaa"/><stop offset="1" stop-color="#ffbea6" stop-opacity="0"/></linearGradient></defs>
      <g stroke="url(#orbit-thread)" stroke-width=".8">
        <path opacity=".53" d="M0 36 Q62 8 123 31 T240 21"/>
        <path opacity=".46" d="M0 25 Q64 50 123 27 T240 36"/>
        <path class="thread" d="M78 26Q120 39 162 31" stroke-width="1.5"/>
      </g>
    </svg>
    <i class="companion amber"></i><i class="companion rose"></i>
  </div>
</div>`;

// All effects live inside the gated scene and are discarded on return.
export function stationery(
  stage: HTMLElement,
  still: () => boolean,
  letterLevel: (level: number) => void,
  onLayout: () => void,
) {
  const mail = stage.querySelector<HTMLButtonElement>(".star-mail")!;
  const page = stage.querySelector("article")!;
  const initial = page.querySelector("#star-letter")!;
  const bloom = page.querySelector<HTMLButtonElement>(".press-flower")!;
  const wish = page.querySelector<HTMLButtonElement>(".wish")!;
  const ending = page.querySelector<HTMLElement>(".postscript")!;
  const focus = stage.querySelector<HTMLButtonElement>(".plain-letter")!;
  const sound = stage
    .closest("dialog")!
    .querySelector<HTMLButtonElement>(".bgm")!;
  const volume = stage
    .closest("dialog")!
    .querySelector<HTMLInputElement>(".gain input")!;
  const quiet = () =>
    still() || document.hidden || stage.classList.contains("reading");
  // Changing playback rate preserves the orientation of every galaxy.
  const sky = stage.querySelector<HTMLElement>(".universe")!;
  function drift(rate: number) {
    for (const animation of sky.getAnimations({ subtree: true })) {
      if (
        animation instanceof CSSAnimation &&
        ["spin-galaxy", "letter-drift", "glimmer"].includes(
          animation.animationName,
        )
      ) {
        animation.updatePlaybackRate(rate);
      }
    }
  }
  const effects = new Set<HTMLElement>();
  function clearEffects() {
    for (const el of effects) el.remove();
    effects.clear();
  }
  function fleck(
    kind: string,
    x: number,
    y: number,
    dx: number,
    dy: number,
    delay: number,
    time: number,
  ) {
    const el = document.createElement("i");
    el.className = "paper-fx " + kind;
    el.style.left = x + "px";
    el.style.top = y + "px";
    stage.append(el);
    effects.add(el);
    const spin = el.classList.contains("petal") ? 320 : 0;
    const a = el.animate(
      [
        { opacity: 0, transform: "translate(0,0)" },
        { opacity: 1, offset: 0.22 },
        {
          opacity: 0,
          transform:
            "translate(" + dx + "px," + dy + "px) rotate(" + spin + "deg)",
        },
      ],
      { duration: time, delay, easing: "ease-out", fill: "both" },
    );
    a.onfinish = a.oncancel = () => {
      effects.delete(el);
      el.remove();
    };
  }
  function sprinkle(el: Element, petals = false, tap?: MouseEvent) {
    if (quiet() || effects.size > 32) return;
    const r = el.getBoundingClientRect();
    const x = tap?.detail ? tap.clientX : r.left + r.width / 2;
    const y = tap?.detail ? tap.clientY : r.top + r.height / 2;
    const colors = ["petal", "petal ivory", "petal blue"];
    for (let i = 0; i < 12; i++) {
      const t = i * 2.4,
        radius = 45 + i * 10;
      fleck(
        petals && i % 2 ? colors[i % colors.length] : "pollen",
        x,
        y,
        Math.sin(t) * radius,
        Math.cos(t) * radius,
        12 * i,
        petals ? 1600 : 800,
      );
    }
  }
  function shower() {
    if (quiet()) return;
    const count = innerWidth < 760 ? 5 : 11;
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) * innerWidth) / count;
      fleck(
        "rain-star",
        x + 60,
        -15,
        -innerHeight * 0.57,
        innerHeight,
        i * 126,
        1200 + i * 60,
      );
      if (i % 2 === 0)
        fleck("petal", x, 0, 55, innerHeight * 0.88, i * 175, 2550);
    }
  }
  // A short filtered noise texture for paper, wax and nib. No extra music track.
  let context: AudioContext | undefined;
  let buffer: AudioBuffer | undefined;
  function rustle(open = false) {
    if (
      quiet() ||
      sound.getAttribute("aria-pressed") !== "true" ||
      !volume.valueAsNumber
    )
      return;
    try {
      if (!buffer && window.AudioContext) {
        clearTimeout(closeTimer);
        context ??= new AudioContext();
        buffer = context.createBuffer(
          1,
          Math.ceil(context.sampleRate * 0.32),
          context.sampleRate,
        );
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const ctx = context;
      if (!ctx || !buffer) return;
      const sample = buffer;
      function stroke(
        delay: number,
        length: number,
        freq: number,
        level: number,
      ) {
        const noise = ctx!.createBufferSource(),
          gain = ctx!.createGain(),
          filter = ctx!.createBiquadFilter();
        noise.buffer = sample;
        filter.type = "bandpass";
        filter.frequency.value = freq;
        const t = ctx!.currentTime + delay;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(
          (level * volume.valueAsNumber) / 100,
          t + length * 0.17,
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
        noise.connect(filter).connect(gain).connect(ctx!.destination);
        noise.start(t, 0, length);
      }
      if (open) {
        stroke(0, 0.055, 2200, 0.6);
        stroke(0.04, 0.085, 900, 0.45);
        stroke(0.19, 0.31, 1700, 0.23);
        stroke(0.39, 0.32, 1100, 0.2);
        const air = ctx.createBufferSource(),
          low = ctx.createBiquadFilter(),
          wind = ctx.createGain();
        air.buffer = sample;
        air.loop = true;
        low.frequency.value = 570;
        wind.gain.setValueAtTime(0.0001, ctx.currentTime);
        wind.gain.linearRampToValueAtTime(
          volume.valueAsNumber * 0.0007,
          ctx.currentTime + 1.6,
        );
        wind.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 5);
        air.connect(low).connect(wind).connect(ctx.destination);
        air.start();
        air.stop(ctx.currentTime + 5);
      } else
        stroke(
          0,
          0.07 + Math.random() * 0.08,
          3700 + Math.random() * 900,
          0.035,
        );
    } catch {
      stopSound();
    }
  }
  let closeTimer = 0;
  function shimmer(finale: boolean) {
    if (
      quiet() ||
      !window.AudioContext ||
      sound.getAttribute("aria-pressed") !== "true" ||
      !volume.valueAsNumber
    )
      return;
    try {
      const ctx = (context ??= new AudioContext());
      clearTimeout(closeTimer);
      const t = ctx.currentTime + (finale ? 0.66 : 0);
      // A single glass strike with inharmonic overtones.
      for (const frequency of [1046, 2730, 4190]) {
        const partial = ctx.createOscillator(),
          gain = ctx.createGain();
        partial.frequency.value = frequency;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(
          ((((finale ? 0.04 : 0.018) * volume.valueAsNumber) / 100) * 1046) /
            frequency,
          t + 0.04,
        );
        gain.gain.exponentialRampToValueAtTime(0.00001, t + 1.7);
        partial.connect(gain).connect(ctx.destination);
        partial.start(t);
        partial.stop(t + 1.72);
      }
      if (!buffer) closeTimer = window.setTimeout(stopSound, 2700);
    } catch {
      stopSound();
    }
  }
  function stopSound() {
    clearTimeout(closeTimer);
    void context?.close().catch(() => {});
    context = buffer = undefined;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopSound();
  });
  sound.addEventListener("click", stopSound);
  volume.addEventListener("input", () => {
    stopSound();
  });
  page.addEventListener("animationend", (e) => {
    if (e.animationName === "initial-glow") page.classList.remove("revealing");
    if (e.animationName === "unfold") stage.classList.remove("unfolding");
  });
  function settle() {
    stage.classList.remove("unfolding");
    clearEffects();
    page.classList.remove("revealing");
    stopSound();
  }
  focus.onclick = () => {
    const ink = page.querySelector("div")!;
    const before = ink.getBoundingClientRect().top;
    const scrolled = page.scrollTop > 0;
    const reading = stage.classList.toggle("reading");
    if (scrolled) page.scrollTop += ink.getBoundingClientRect().top - before;
    focus.setAttribute("aria-pressed", String(reading));
    if (reading) settle();
    onLayout();
    drift(reading ? 0.18 : stage.dataset.moment === "quiet" ? 0.38 : 0.72);
  };
  mail.onpointermove = (e) => {
    if (quiet() || e.pointerType !== "mouse") return;
    const rect = mail.getBoundingClientRect();
    mail.style.setProperty(
      "--tilt",
      ((e.clientX - rect.left) / rect.width - 0.5) * 9 + "deg",
    );
  };
  mail.onpointerleave = () => mail.style.removeProperty("--tilt");
  bloom.onclick = (event) => {
    if (quiet() || effects.size > 32) return;
    sprinkle(bloom, true, event);
    shimmer(false);
  };
  function constellationBurst(to: DOMRect, travel: number) {
    if (quiet()) return;
    const from = wish.getBoundingClientRect();
    const x = from.left + from.width * 0.64,
      y = from.top + from.height * 0.32;
    for (let i = 0; i < 10; i++) {
      const el = document.createElement("i");
      el.className = "paper-fx petal";
      el.style.left = x + "px";
      el.style.top = y + "px";
      stage.append(el);
      effects.add(el);
      const dx = to.left + to.width * (0.34 + (i % 3) * 0.16) - x;
      const dy = to.top + to.height * (0.32 + i * 0.038) - y - travel;
      const animation = el.animate(
        [
          { opacity: 0, transform: "scale(.4)" },
          {
            opacity: 1,
            transform:
              "translate(" +
              (dx * 0.35 + Math.sin(i * 2) * 42) +
              "px," +
              (-36 - i * 4) +
              "px) rotate(140deg)",
            offset: 0.36,
          },
          {
            opacity: 0.9,
            background: "#ffe2a1",
            boxShadow: "0 0 10px #ffb965",
            offset: 0.72,
          },
          {
            opacity: 0,
            background: "#fff6cf",
            transform:
              "translate(" + dx + "px," + dy + "px) rotate(310deg) scale(.24)",
          },
        ],
        { duration: 1420, delay: 55 * i, fill: "both", easing: "ease-in-out" },
      );
      animation.onfinish = animation.oncancel = () => {
        effects.delete(el);
        el.remove();
      };
    }
    shimmer(true);
  }
  wish.onclick = () => {
    if (!ending.hidden) return;
    ending.hidden = false;
    page.querySelector(".ignite")!.setAttribute("aria-pressed", "true");
    if (!quiet()) page.classList.add("revealing");
    const to = page.querySelector(".ignite svg")!.getBoundingClientRect();
    const bottom = page.scrollHeight - page.clientHeight;
    // Keep the star in view even when the closing line needs another screen.
    const top = to.height
      ? Math.min(
          bottom,
          page.scrollTop + to.top - page.getBoundingClientRect().top,
        )
      : bottom;
    constellationBurst(to, top - page.scrollTop);
    stage.dataset.moment = "afterglow";
    letterLevel(0.78);
    wish.setAttribute("aria-expanded", "true");
    wish.setAttribute("aria-label", "Closing line revealed");
    wish.setAttribute("aria-disabled", "true");
    page.classList.add("wished");
    page.scrollTo({
      top,
      behavior: quiet() ? "instant" : "smooth",
    });
  };
  let cues: { at: number; name: string }[] = [];
  return {
    settle,
    arrive(letterInitial: string) {
      initial.textContent = letterInitial;
      if (quiet()) return;
      for (let i = 0; i < 14; i++) {
        const t = i * 2.4,
          x = Math.cos(t) * innerWidth * 0.47,
          y = Math.sin(t) * innerHeight * 0.46;
        fleck(
          "pollen",
          innerWidth / 2 + x,
          innerHeight / 2 + y,
          -x,
          -y,
          i * 16,
          720,
        );
      }
    },
    open(text: string, postscript: string) {
      clearEffects();
      focus.hidden = false;
      ending.textContent = postscript || "I’m glad our paths crossed.";
      page.classList.toggle("unaddressed", !text.startsWith("Dear "));
      // Use paragraph positions, keeping the correspondence out of public assets.
      const paragraphs = Array.from(text.matchAll(/[^\r\n]+/g)).slice(
        text.startsWith("Dear ") ? 1 : 0,
      );
      const cue = (paragraph: number, fraction: number, name: string) => {
        const row = paragraphs[paragraph];
        if (row)
          cues.push({
            name,
            at: row.index + Math.floor(row[0].length * fraction),
          });
      };
      cues = [];
      cue(0, 0.35, "near");
      cue(1, 0.44, "quiet");
      cue(2, 0.46, "warm");
      cue(2, 0.83, "thread");
      cue(Math.min(4, paragraphs.length - 1), 0.53, "flowers");
      cue(paragraphs.length - 1, 0.8, "dusk");
      if (quiet()) return;
      stage.classList.add("unfolding");
      stage.dataset.moment = "greeting";
      letterLevel(0.85);
      drift(0.72);
      sprinkle(mail.querySelector(".wax")!);
      shower();
      rustle(true);
    },
    write(index: number, char: string) {
      if (char === " ") rustle();
      const cue = cues[0];
      if (!cue || index < cue.at) return 0;
      cues.shift();
      stage.dataset.moment = cue.name;
      if (quiet()) return 0;
      if (cue.name === "quiet") {
        drift(0.38);
        letterLevel(0.66);
        fleck(
          "petal",
          innerWidth * 0.96,
          innerHeight * 0.16,
          -14,
          innerHeight * 0.46,
          80,
          5100,
        );
      }
      if (cue.name === "warm") {
        drift(0.6);
        letterLevel(0.8);
      }
      if (cue.name === "flowers") {
        sprinkle(stage.querySelector(".margin-bloom")!, true);
        letterLevel(0.94);
      }
      return cue.name === "quiet" || cue.name === "thread" ? 290 : 0;
    },
    sign() {
      if (quiet()) return;
      for (let i = 0; i < 4; i++)
        fleck(
          "petal",
          innerWidth * (i % 2 ? 0.965 : 0.035),
          innerHeight * 0.2,
          i % 2 ? -24 : 24,
          innerHeight * 0.46,
          1300 + i * 215,
          3100,
        );
    },
    finish() {
      stage.dataset.moment = "dusk";
      letterLevel(1);
      if (!quiet()) drift(0.72);
      stopSound();
    },
    reset() {
      settle();
      drift(1);
      letterLevel(1);
      stage.classList.remove("reading");
      delete stage.dataset.moment;
      focus.hidden = ending.hidden = true;
      focus.setAttribute("aria-pressed", "false");
      initial.textContent = ending.textContent = "";
      page.classList.remove("wished");
      wish.setAttribute("aria-expanded", "false");
      wish.removeAttribute("aria-label");
      wish.removeAttribute("aria-disabled");
      mail.style.removeProperty("--tilt");
    },
  };
}
