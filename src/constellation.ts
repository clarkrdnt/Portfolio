import { orbitRequest } from "./orbit-music";

export function setupConstellation(
  room: HTMLDialogElement,
  clue: HTMLButtonElement,
  space: HTMLElement,
  playChime: () => void,
) {
  const stage = document.createElement("div");
  stage.className = "constellation";
  stage.hidden = true;
  stage.innerHTML = `
 <form class="cipher" autocomplete="off">
 <label for="star-code">What does the light spell?</label>
 <p>Enter one letter or its Morse code.</p>
 <input id="star-code" required maxlength="4" spellcheck="false" aria-label="Second passcode">
 <button>Unlock</button>
 <small role="alert"></small>
 </form>
 <div class="universe" tabindex="-1" aria-label="Choose a galaxy" role="group" hidden>
 <div class="nova" aria-hidden="true"></div>
 <p>Choose a galaxy</p>
 </div>
 <button type="button" class="star-mail" aria-label="Open letter" aria-describedby="mail-message" hidden>
   <span id="mail-message">The universe has a message for you</span>
   <svg viewBox="0 0 320 200" aria-hidden="true" fill="none">
     <defs>
       <linearGradient id="night-paper" x2=".35" y2="1">
         <stop stop-color="#494269"/><stop offset=".52" stop-color="#242341"/><stop offset="1" stop-color="#100f27"/>
       </linearGradient>
       <radialGradient id="solar-seal" cx=".35" cy=".26" r=".78">
         <stop stop-color="#ffe9ad"/><stop offset=".42" stop-color="#e9a45d"/><stop offset=".8" stop-color="#9e4a30"/><stop offset="1" stop-color="#ffce7d"/>
       </radialGradient>
     </defs>
     <rect x="3" y="4" width="314" height="192" rx="10" fill="url(#night-paper)" stroke="#f7ce95"/>
     <path d="M5 192L146 87Q160 77 174 87L315 192" fill="url(#night-paper)" stroke="#c79c79"/>
     <g class="mail-flap">
       <path d="M4 11Q6 4 13 4H307Q315 4 316 11L173 119Q160 129 147 119Z" fill="url(#night-paper)" stroke="#ffda9d"/>
       <path d="M13 9L160 119L307 9M95 65Q160 18 225 65M121 85Q160 52 199 85" stroke="#f7d395" opacity=".43"/>
       <path d="M160 26L163 40L175 43L163 46L160 60L157 46L145 43L157 40Z" fill="#fff1ca"/>
       <g fill="#ffe6bd"><circle cx="95" cy="65" r="2"/><circle cx="225" cy="65" r="2"/><circle cx="124" cy="49" r="2"/><circle cx="196" cy="49" r="2"/></g>
       <circle cx="160" cy="112" r="26" fill="url(#solar-seal)" stroke="#ffe2ad"/>
       <circle cx="160" cy="112" r="21" stroke="#84412d"/>
       <path fill="#782e2c" d="M160 124C133 106 154 95 160 106C166 95 187 106 160 124"/>
     </g>
     <g class="seal-flare" transform="translate(160 112)">
       <circle r="26" fill="url(#ember-light)"/>
       <circle r="27" stroke="#ffe3a7"/>
       <circle r="34" stroke="#fff2d4" stroke-dasharray="1 12" stroke-width="2"/>
     </g>
     <path d="M103 167H151M169 167H217M160 162L165 167L160 172L155 167Z" stroke="#f6ca90"/>
   </svg>
   <small>Open letter</small>

 </button>
 <article class="starlight" hidden tabindex="0" aria-label="Letter">

 <svg class="letter-dawn" viewBox="0 0 320 54" aria-hidden="true" fill="none">
   <path d="M2 39 Q160 8 318 39 M39 43 Q160 5 281 43" stroke="currentColor" opacity=".45" stroke-width=".7"/>
   <path fill="currentColor" d="M160 1 Q161 22 176 24 Q161 26 160 47 Q159 26 144 24 Q159 22 160 1"/>
   <g fill="currentColor"><circle cx="85" cy="27" r="2"/><circle cx="231" cy="30" r="1.6"/><circle cx="110" cy="13" r="1.1"/><circle cx="213" cy="9" r="1"/><circle cx="195" cy="37" r="1.5"/></g>
 </svg>
 <span class="spoken-letter"></span>
 <div></div>
 <section class="sign-off" hidden>
   <i class="shooting-star" aria-hidden="true"></i>
   <svg role="img" aria-label="Clark" viewBox="0 0 240 94" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
     <path pathLength="1" d="M11 54 Q21 52 33 52 M81 34 C99 15 89 3 66 17 C42 32 26 76 61 68 Q76 65 89 49 C120 16 115 0 103 15 C92 29 73 80 105 54 C119 40 124 33 133 42 C124 31 105 52 110 59 Q114 68 135 38 C119 72 141 60 152 39 L145 60 C151 45 160 32 163 40 Q166 47 177 38 C197 19 202 1 191 12 Q180 24 167 59 Q181 35 191 39 Q199 44 175 50 C189 49 178 80 222 49"/>
     <path pathLength="1" d="M57 83 Q123 65 229 71"/>
   </svg>
 </section>
 <figure class="letter-heart">
   <button class="ignite" type="button" aria-pressed="false" aria-label="Light the heart">
   <svg viewBox="192 -4 660 600" fill="none" aria-hidden="true">
     <g transform="rotate(-20 530 285)">
       <defs>
         <radialGradient id="cloud-mist">
           <stop offset=".43" stop-color="white"/>
           <stop offset="1" stop-color="white" stop-opacity="0"/>
         </radialGradient>
         <mask id="cloud-birth" maskUnits="userSpaceOnUse" x="0" y="0" width="960" height="627">
           <circle class="cloud-front" cx="476" cy="288" r="800" fill="url(#cloud-mist)"/>
         </mask>
       </defs>
       <image visibility="hidden" class="heart-cloud" width="960" height="627"/>
       <radialGradient id="ember-light">
         <stop stop-color="#ffedd2"/>
         <stop offset=".33" stop-color="#ff9c62" stop-opacity=".58"/>
         <stop offset="1" stop-color="#ff624f" stop-opacity="0"/>
       </radialGradient>
       <g fill="url(#ember-light)">
         <circle class="heart-light" cx="476" cy="288" r="142"/>
         <circle class="heart-light" cx="425" cy="147" r="110"/>
         <circle class="heart-light" cx="658" cy="380" r="124"/>
       </g>
       <g class="dust" transform="translate(476 288)" fill="#ffe6b5">
         <circle class="newborn" r="130" fill="url(#ember-light)"/>
       </g>
       <path pathLength="1" d="M506,204 L465,137 L394,118 L353,155 L382,248 L343,310 L330,389 L310,468 L438,441 L572,420 L709,363 L765,263 L771,205 L703,139 L623,117 L536,157 Z" stroke="currentColor" stroke-width="1.8"/>
       <g class="heart-stars" fill="currentColor"><circle cx="506" cy="204" r="5"/><circle cx="465" cy="137" r="3"/><circle cx="394" cy="118" r="3"/><circle cx="353" cy="155" r="5"/><circle cx="382" cy="248" r="3"/><circle cx="343" cy="310" r="3"/><circle cx="330" cy="389" r="5"/><circle cx="310" cy="468" r="3"/><circle cx="438" cy="441" r="3"/><circle cx="572" cy="420" r="5"/><circle cx="709" cy="363" r="3"/><circle cx="765" cy="263" r="3"/><circle cx="771" cy="205" r="5"/><circle cx="703" cy="139" r="3"/><circle cx="623" cy="117" r="3"/><circle cx="536" cy="157" r="5"/></g>
     </g>
   </svg>
     <small>Light the heart</small>
   </button>
   <figcaption>Heart Nebula <span>✦</span> IC 1805</figcaption>
 </figure>
 </article>
 <nav class="letter-controls" aria-label="Scene controls">
   <button class="back" type="button" aria-label="Back to hint">Hint</button>
   <button class="show-letter" type="button" hidden>Show full letter</button>
   <button class="read-more" type="button" hidden>Read on</button>
   <button class="pause-sky" type="button" aria-label="Pause sky">Pause sky</button>
 </nav>`;
  room.append(stage);
  const gate = stage.querySelector("form")!,
    input = gate.querySelector("input")!,
    notice = gate.querySelector("small")!;
  const sky = stage.querySelector<HTMLElement>(".universe")!,
    page = stage.querySelector("article")!,
    paper = page.querySelector("div")!,
    sign = page.querySelector<HTMLElement>(".sign-off")!,
    heart = page.querySelector("figure")!,
    cloud = heart.querySelector("image")!;
  cloud.onload = () => cloud.removeAttribute("visibility");
  const ignite = heart.querySelector("button")!;
  const skip = stage.querySelector<HTMLButtonElement>(".show-letter")!;
  const more = stage.querySelector<HTMLButtonElement>(".read-more")!;
  const spoken = page.querySelector<HTMLElement>(".spoken-letter")!;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () =>
    motion.matches ||
    stage.classList.contains("sky-still") ||
    document.documentElement.classList.contains("paused");
  let pen = 0;
  let farewell: Animation | undefined;
  function finishWriting(follow = false) {
    clearTimeout(pen);
    if (skip.hidden) return;
    if (document.activeElement === skip) page.focus({ preventScroll: true });
    skip.hidden = true;
    spoken.textContent = "";
    paper.classList.remove("sentence-rest");
    paper.removeAttribute("aria-hidden");
    paper.textContent = letter;
    sign.hidden = heart.hidden = false;
    if (follow) sign.scrollIntoView({ block: "nearest", behavior: "instant" });
    checkEnd();
  }
  skip.onclick = () => finishWriting();
  motion.addEventListener("change", () => {
    if (motion.matches) {
      finishWriting();
      sign.classList.remove("signing");
      farewell?.finish();
    }
  });
  function writeLetter() {
    paper.textContent = "";
    skip.hidden = false;
    heart.hidden = true;
    if (still()) {
      finishWriting();
      return;
    }
    // Give screen readers the complete message once, without character announcements.
    spoken.textContent = letter;
    paper.setAttribute("aria-hidden", "true");
    const chars = Array.from(letter);
    const ink = document.createTextNode("");
    paper.append(ink);
    let index = 0,
      pace = 32;
    function write() {
      const follow =
        page.scrollHeight - page.clientHeight - page.scrollTop < 12;
      if (index >= chars.length) return finishWriting(follow);
      const char = chars[index++];
      ink.appendData(char);
      if (follow) page.scrollTop = page.scrollHeight;
      const end =
        index === chars.length ||
        (/[.!?]/.test(char) && /\s/.test(chars[index]));
      paper.classList.toggle("sentence-rest", end);
      if (end) {
        pen = window.setTimeout(write, index === chars.length ? 1450 : 950);
        return;
      }
      // Keep a rhythm within each word, with a short hesitation between phrases.
      if (/\s/.test(char)) pace = 20 + Math.random() * 21;
      let delay = pace + Math.random() * 10;
      if (char === "\n") delay = 235;
      else if (/[,;:]/.test(char)) delay = 140 + Math.random() * 95;
      else if (char === " ") delay += 22;
      pen = window.setTimeout(write, delay);
    }
    pen = window.setTimeout(write, 440);
  }
  ignite.onclick = () => {
    ignite.setAttribute(
      "aria-pressed",
      String(ignite.getAttribute("aria-pressed") !== "true"),
    );
  };
  function illuminate(event: PointerEvent) {
    if (!event.isPrimary) return;
    ignite.style.setProperty("--spark-x", event.offsetX + "px");
    ignite.style.setProperty("--spark-y", event.offsetY + "px");
    ignite.classList.add("tracking");
  }
  ignite.onpointerdown = ignite.onpointermove = illuminate;
  ignite.onpointerleave = ignite.onpointercancel = () =>
    ignite.classList.remove("tracking");
  const mail = stage.querySelector<HTMLButtonElement>(".star-mail")!;
  function resetMail() {
    if (farewell) {
      farewell.onfinish = null;
      farewell.cancel();
      farewell = undefined;
    }
    page.inert = false;
    sign.hidden = true;
    sign.classList.remove("signed", "signing");
    clearTimeout(pen);
    skip.hidden = true;
    spoken.textContent = "";
    paper.classList.remove("sentence-rest");
    paper.removeAttribute("aria-hidden");
    finishFormation();
    more.hidden = true;
    back.textContent = "Hint";
    back.setAttribute("aria-label", "Back to hint");
    mail.hidden = true;
    mail.inert = false;
    ignite.setAttribute("aria-pressed", "false");
    ignite.classList.remove("tracking");
  }
  const back = stage.querySelector<HTMLButtonElement>(".back")!;
  const pause = stage.querySelector<HTMLButtonElement>(".pause-sky")!;
  const dust = heart.querySelector(".dust")!;
  function finishFormation() {
    page.classList.remove("forming");
  }
  heart
    .querySelector(".cloud-front")!
    .addEventListener("animationend", finishFormation);
  function freeze(still: boolean) {
    stage.classList.toggle("sky-still", still);
    if (still) {
      sign.classList.remove("signing");
      farewell?.finish();
      finishWriting();
      finishFormation();
    }
    pause.textContent = still ? "Resume sky" : "Pause sky";
    pause.setAttribute("aria-label", pause.textContent);
  }
  pause.onclick = () => freeze(!stage.classList.contains("sky-still"));
  more.onclick = () => {
    const top = more.classList.contains("to-top")
      ? 0
      : page.scrollTop + page.clientHeight * 0.82;
    page.scrollTo({
      top,
      behavior:
        motion.matches ||
        stage.classList.contains("sky-still") ||
        document.documentElement.classList.contains("paused")
          ? "instant"
          : "smooth",
    });
  };
  function checkEnd() {
    if (page.hidden || !skip.hidden || farewell) return;
    const distance = page.scrollHeight - page.clientHeight;
    const end = distance - page.scrollTop < 3;
    more.hidden = distance < 3;
    more.classList.toggle("to-top", end);
    const label = end ? "Back to top" : "Read on";
    if (more.textContent !== label) more.textContent = label;
    const bottom = page.getBoundingClientRect().bottom;
    if (
      !sign.classList.contains("signed") &&
      sign.getBoundingClientRect().bottom <= bottom + 1
    ) {
      sign.classList.add("signed");
      if (!still()) sign.classList.add("signing");
    }
    if (page.classList.contains("at-end")) return;
    if (
      heart.getBoundingClientRect().top <
      bottom - Math.min(100, heart.offsetHeight / 3)
    ) {
      page.classList.add("at-end");
      // Four staggered streams spiral into the bright cluster in the photograph.
      if (dust.childElementCount === 1) {
        for (let i = 0; i < 4; i++) {
          const stream = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "g",
          );
          stream.style.setProperty("--arrival", i * 0.22 + "s");
          stream.style.setProperty("--period", 22 + i * 9 + "s");
          for (let j = 0; j < 32; j++) {
            const star = document.createElementNS(
              stream.namespaceURI!,
              "circle",
            );
            const angle = j * 2.4 + i * 1.7;
            const radius = 45 + j * 9;
            star.setAttribute("cx", String(Math.cos(angle) * radius));
            star.setAttribute("cy", String(Math.sin(angle) * radius));
            star.setAttribute("r", j % 5 ? "1.8" : "3.6");
            stream.append(star);
          }
          dust.append(stream);
        }
      }
      if (!still()) page.classList.add("forming");
    }
  }
  page.onscroll = checkEnd;
  new ResizeObserver(checkEnd).observe(page);
  const exchange = room.querySelector<HTMLElement>(".exchange")!;
  let first = "",
    letter = "",
    request: AbortController | undefined,
    source: HTMLButtonElement | undefined;
  function clear() {
    request?.abort();
    request = undefined;
    stage.hidden = true;
    resetMail();
    freeze(false);
    sky.hidden = true;
    page.hidden = true;
    gate.hidden = false;
    input.readOnly = false;
    space.inert = exchange.inert = false;
    input.value = notice.textContent = paper.textContent = letter = "";
  }
  clue.onclick = () => {
    if (!first || !clue.textContent) return;
    stage.hidden = false;
    space.inert = exchange.inert = true;
    input.focus({ preventScroll: true });
  };
  back.onclick = () => {
    if (mail.hidden) {
      clear();
      clue.focus({ preventScroll: true });
      return;
    }
    if (farewell) {
      farewell.finish();
      return;
    }
    if (!page.hidden && source && !still()) {
      clearTimeout(pen);
      page.inert = true;
      const target = source.getBoundingClientRect();
      const x = target.left + target.width / 2 - innerWidth / 2;
      const y = target.top + target.height / 2 - innerHeight / 2;
      farewell = page.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0.65, transform: "scale(.92)", offset: 0.4 },
          { opacity: 0, transform: `translate(${x}px,${y}px) scale(.06)` },
        ],
        { duration: 420, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" },
      );
      farewell.onfinish = returnToStars;
    } else returnToStars();
  };
  function returnToStars() {
    resetMail();
    page.hidden = true;
    sky.inert = false;
    paper.textContent = "";
    source?.focus({ preventScroll: true });
  }
  function stepBack(e: Event) {
    if (stage.hidden) return;
    e.preventDefault();
    back.click();
  }
  room.addEventListener("cancel", stepBack);
  room.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.isComposing) stepBack(event);
  });
  const positions = [
    [17, 25, 1.12],
    [42, 17, 0.65],
    [77, 26, 1.27],
    [27, 44, 0.75],
    [57, 36, 0.63],
    [88, 52, 0.7],
    [11, 64, 0.58],
    [41, 68, 1.24],
    [71, 68, 0.98],
    [20, 84, 0.76],
    [83, 85, 0.48],
  ];
  for (const [i, [x, y, size]] of positions.entries()) {
    const galaxy = document.createElement("button");
    galaxy.type = "button";
    galaxy.className = "island";
    galaxy.setAttribute("aria-label", "Open galaxy " + (i + 1));
    galaxy.style.cssText = `--x:${x}%;--y:${y}%;--size:${size};--delay:${i * 31}ms`;
    galaxy.onclick = () => {
      source = galaxy;
      const bounds = galaxy.getBoundingClientRect();
      const x = bounds.left + bounds.width / 2 - innerWidth / 2;
      const y = bounds.top + bounds.height / 2 - innerHeight / 2;
      mail.style.setProperty("--from-x", x + "px");
      mail.style.setProperty("--from-y", y + "px");
      sky.inert = true;
      back.textContent = "Galaxies";
      back.setAttribute("aria-label", "Back to galaxies");
      mail.hidden = false;
      mail.focus({ preventScroll: true });
    };
    sky.append(galaxy);
  }
  mail.onclick = () => {
    mail.inert = true;
    page.classList.remove("at-end");
    if (!cloud.hasAttribute("href"))
      cloud.setAttribute("href", import.meta.env.BASE_URL + "heart-nebula.jpg");
    page.hidden = false;
    page.scrollTop = 0;
    writeLetter();
    checkEnd();
    page.focus({ preventScroll: true });
  };
  gate.onsubmit = async (e) => {
    e.preventDefault();
    if (request || !first) return;
    const key = input.value
      .trim()
      .toUpperCase()
      .replace(/[−–—]/g, "-")
      .replace(/[·•]/g, ".")
      .replace(/\s/g, "");
    input.value = "";
    if (!key) return;
    input.readOnly = true;

    const current = (request = new AbortController());
    const timer = setTimeout(() => current.abort(), 8000);
    notice.textContent = "Listening…";
    try {
      const res = await orbitRequest(first, current.signal, key);
      if (current !== request) return;
      if (!res.ok) {
        notice.textContent =
          res.status === 403
            ? "Try the letter or its dots and dashes."
            : res.status === 429
              ? "Please try again in a minute."
              : "Unable to connect. Try again.";
        input.focus();
        return;
      }
      const data = await res.json();
      if (current !== request) return;
      if (typeof data.letter !== "string" || !data.letter) throw Error();
      // The buttons and letter still work if the optional star fields cannot load.
      void import("./starfields")
        .then(({ fillSky }) => fillSky(sky))
        .catch(() => {
          /* CSS fallback remains interactive. */
        });
      letter = data.letter;
      playChime();
      gate.hidden = true;
      sky.hidden = false;
      sky.inert = false;
      sky.focus({ preventScroll: true });
    } catch {
      if (current === request)
        notice.textContent = "Unable to connect. Try again.";
    } finally {
      clearTimeout(timer);
      if (current === request) {
        request = undefined;
        input.readOnly = false;
      }
    }
  };
  return (code = "") => {
    clear();
    first = code;
  };
}
