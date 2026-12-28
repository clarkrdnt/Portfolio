import { syncPalette } from "./theme";
import "./constellation.css";
import { orbitRequest, setupOrbitMusic } from "./orbit-music";
import "./encounter.css";

const prompts = {
  likes: [
    "Likes",
    /\blikes?\b|favou?rite|loves?|enjoy|game|gaming|motor|manga|novel|read|interest|passion/,
  ],
  birthday: ["Birthday", /birth|born|b-?day/],
  nicknames: [
    "Nicknames",
    /nick.?name|preferred name|go by|call (him|you|clark)|called|alias|name.*prefer/,
  ],
  family: ["Family & friends", /friend|family|parents|important|values/],
  languages: ["Languages", /speak|language|bisaya|cebuano|tagalog|english/],
  pets: ["Pets", /\b(pets?|cats?|dogs?|kitten|animals?)\b/],
  admiration: [
    "Admiration",
    /admir|crush|dating|romance|someone|love life|who.*like|relationship|girlfriend|boyfriend/,
  ],

  hobbies: ["Hobbies", /hobb|free time|guitar|poem|creative|writ/],
  watchlist: [
    "Watchlist",
    /watch|anime|drama|slice.of.life|rom.?com|romantic comed|movies?|shows?|series/,
  ],
  music: ["Music", /music|song|artist|genre|listen|opm|indie|hip-hop|r&b/],
} as const;
type Topic = keyof typeof prompts;
type Facts = Partial<Record<Topic | "hint" | "morse", string>>;

export function setupEncounter(canvas: HTMLCanvasElement) {
  const space = canvas.closest<HTMLElement>(".space")!;
  const handle = space.querySelector<HTMLElement>(".orbit-surface")!;
  const room = document.createElement("dialog");
  room.className = "encounter";
  room.setAttribute("aria-label", "One on one with ???");
  room.innerHTML = `
<div class="sunbreak" aria-hidden="true"></div>
<button type="button" class="sun-key" aria-label="Follow the sunlight" hidden></button>
<div class="sound-controls"><button type="button" class="bgm" aria-label="Background music" aria-pressed="false" hidden><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path class="listen" d="M6 4Q6 2 8 3L21 11Q22 12 21 13L8 21Q6 22 6 20Z"/><path class="quiet" d="M5 5Q5 4 6 4H9Q10 4 10 5V19Q10 20 9 20H6Q5 20 5 19ZM14 5Q14 4 15 4H18Q19 4 19 5V19Q19 20 18 20H15Q14 20 14 19Z"/></svg><span aria-live="polite">Music off</span></button>
<label class="gain"><input type="range" aria-label="Music volume" min="0" max="100" value="35"><span></span></label></div>
<button class="leave" aria-label="Return to portfolio" autofocus>×</button>
<button type="button" class="hint" hidden>
  <span>
    <svg aria-hidden="true" width="64" height="54" viewBox="-32 -27 64 54" fill="none">
      <defs>
        <linearGradient id="hint-trail">
          <stop stop-color="#ffba67" stop-opacity="0"/>
          <stop offset="1" stop-color="#ffe1a1"/>
        </linearGradient>
      </defs>
      <path d="M-154 43 Q-54 46 0 0" stroke="url(#hint-trail)" stroke-width=".9"/>
      <g fill="#ffdf99">
        <circle cx="-79" cy="34" r="1"/>
        <circle cx="-46" cy="27" r="1.7"/>
        <circle cx="-34" cy="17" r=".8"/>
        <circle cx="21" cy="-16" r="1.5"/>
      </g>
      <ellipse rx="23" ry="23" stroke="#ffdb91" stroke-opacity=".55" stroke-dasharray="24 6 68 7 16 24" />
      <path class="spark" fill="#fff9da" d="M0-20 Q1-2 15 0 Q1 2 0 20 Q-1 2-15 0 Q-1-2 0-20"/>
    </svg>
    Hint
  </span>
</button>
<div class="exchange">
<strong>✦ &nbsp; ??? &nbsp; ✦</strong>
<p role="status"></p>
<button type="button" class="morse" aria-label="Follow the sunlight" hidden></button>
<div class="topic-row"><div class="topics" role="group" aria-label="Topics"></div>
<button class="browse" aria-label="More topics" type="button" hidden>→</button></div>
<form autocomplete="off">
<input autocapitalize="none" spellcheck="false" required>
<button aria-label="Send">↑</button>
</form>
</div>`;
  space.after(room);
  const music = setupOrbitMusic(room.querySelector<HTMLButtonElement>(".bgm")!);
  const field = room.querySelector<HTMLInputElement>("form input")!;
  const form = room.querySelector("form")!;
  const reply = room.querySelector("p")!;
  const topics = room.querySelector<HTMLElement>(".topics")!;
  const browse = room.querySelector<HTMLButtonElement>(".browse")!;
  function updateTopics() {
    const row = topics.parentElement!;
    const overflow = topics.scrollWidth > row.clientWidth + 1;
    browse.hidden = !overflow;
    const end =
      overflow &&
      topics.scrollLeft + topics.clientWidth >= topics.scrollWidth - 2;
    browse.textContent = end ? "←" : "→";
    browse.setAttribute("aria-label", end ? "First topics" : "More topics");
  }
  new ResizeObserver(updateTopics).observe(topics);
  topics.onscroll = updateTopics;
  browse.onclick = () => {
    const end =
      topics.scrollLeft + topics.clientWidth >= topics.scrollWidth - 2;
    topics.scrollTo({
      left: end ? 0 : topics.scrollLeft + topics.clientWidth * 0.8,
      behavior: still() ? "instant" : "smooth",
    });
  };
  let facts: Facts | undefined, pending: AbortController | undefined;
  let count = 0,
    last = 0;

  const hint = room.querySelector<HTMLButtonElement>(".hint")!;
  const clue = room.querySelector<HTMLButtonElement>(".morse")!;
  const sunlight = room.querySelector<HTMLButtonElement>(".sun-key")!;
  sunlight.onclick = () => clue.click();
  let constellation: ((code?: string) => void) | undefined;
  const star = hint.querySelector("svg")!;
  let flight: Animation | undefined;
  const still = () =>
    reduced.matches || document.documentElement.classList.contains("paused");
  hint.onclick = () => {
    music.hint(true);
    if (still()) return reveal();
    const from = star.getBoundingClientRect();
    const disk = canvas.getBoundingClientRect();
    // The shader projects the center at (1245, 470) on its 1672 × 941 canvas.
    const dx =
      from.left + from.width / 2 - (disk.left + (disk.width * 1245) / 1672);
    const dy = from.top + from.height / 2 - (disk.top + disk.height / 2);
    const frames = Array.from({ length: 61 }, (_, i) => {
      const t = i / 60;
      const angle = -2 * Math.PI * (0.38 * t + 0.74 * t * t);
      const radius = 1 - t;
      const x = radius * (dx * Math.cos(angle) - dy * Math.sin(angle)) - dx;
      const y = radius * (dx * Math.sin(angle) + dy * Math.cos(angle)) - dy;
      const scale = 1 + 0.16 * Math.sin(t * Math.PI * 2) - t * t;
      const turn = angle + Math.min(1, t * 6) * (Math.atan2(dy, dx) - 1.3);
      return {
        transform: `translate(${x}px,${y}px) rotate(${turn}rad) scale(${scale})`,
        opacity: Math.min(1, radius * 6),
      };
    });
    hint.inert = true;
    flight = star.animate(frames, { duration: 1150, fill: "forwards" });
    flight.onfinish = reveal;
  };
  function reveal() {
    if (!facts?.hint || !facts.morse) return;
    const signal = facts.morse;
    say(facts.hint, true, () => {
      clue.textContent = signal;
      clue.setAttribute(
        "aria-label",
        "Open the next clue. Morse code: " +
          Array.from(signal, (mark) => (mark === "." ? "dot" : "dash")).join(
            ", ",
          ),
      );
      clue.hidden = sunlight.hidden = false;
    });
    clue.classList.add("signal");
    reply.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  let typing = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function say(message: string, animate = true, done?: () => void) {
    if (flight) {
      flight.onfinish = null;
      flight.cancel();
      flight = undefined;
    }
    reply.scrollTop = 0;
    hint.inert = false;
    hint.hidden = true;
    clue.classList.remove("signal");
    clue.textContent = "";
    clue.hidden = sunlight.hidden = true;
    clue.removeAttribute("aria-label");
    clearTimeout(typing);
    reply.removeAttribute("data-rest");
    reply.removeAttribute("aria-busy");

    if (!animate || !message || still()) {
      reply.textContent = message;
      done?.();
      return;
    }
    const letters = Array.from(
      new Intl.Segmenter().segment(message),
      (part) => part.segment,
    );
    const start = performance.now();
    const delay = Math.min(30, 4200 / letters.length);
    const write = () => {
      const end = still()
        ? letters.length
        : Math.floor((performance.now() - start) / delay) + 1;
      reply.textContent = letters.slice(0, end).join("");
      if (end >= letters.length) {
        reply.removeAttribute("data-rest");
        reply.removeAttribute("aria-busy");
        done?.();
        return;
      }
      reply.dataset.rest = letters.slice(end).join("");
      typing = window.setTimeout(write, delay);
    };
    reply.setAttribute("aria-busy", "true");
    write();
  }
  function reset() {
    pending?.abort();
    pending = undefined;
    facts = undefined;
    music.stop();
    constellation?.();
    field.value = "";
    field.readOnly = false;
    field.type = "password";
    field.maxLength = 64;
    field.placeholder = "Enter passcode";
    field.setAttribute("aria-label", "Passcode");
    say("");
    topics.replaceChildren();
    browse.hidden = true;
    form.querySelector("button")!.disabled = false;
  }
  function open() {
    if (room.open || document.querySelector("dialog[open]:not([data-mini])"))
      return;
    reset();
    const before = canvas.getBoundingClientRect();
    room.prepend(space);
    room.showModal();
    syncPalette();
    music.start();
    say("You found me. What is the word that opens this place?");
    if (
      !document.documentElement.classList.contains("paused") &&
      !reduced.matches
    ) {
      const after = canvas.getBoundingClientRect();
      const x = before.left - after.left + 0.74 * (before.width - after.width);
      const y = before.top - after.top + 0.5 * (before.height - after.height);
      canvas.animate(
        [
          {
            transform: `translate(${x}px,${y}px) scale(${before.width / after.width})`,
          },
          { transform: "none" },
        ],
        { duration: 760, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
      room.querySelector(".exchange")!.animate(
        [
          { opacity: 0, transform: "translateY(14px)" },
          { opacity: 1, transform: "none" },
        ],
        { delay: 380, duration: 460, fill: "backwards" },
      );
    }
  }
  function tap() {
    const now = performance.now();
    count = now - last < 1800 ? count + 1 : 1;
    last = now;
    if (count === 5) {
      count = 0;
      if (room.open) room.close();
      else open();
    }
  }
  let start: PointerEvent | undefined;
  handle.addEventListener("pointerdown", (e) => {
    start = e.isPrimary && e.button === 0 ? e : undefined;
  });
  handle.addEventListener("pointermove", (e) => {
    if (
      start &&
      Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 5
    )
      start = undefined;
  });
  handle.addEventListener("pointercancel", () => {
    start = undefined;
  });
  handle.addEventListener("pointerup", (e) => {
    if (
      start?.pointerId === e.pointerId &&
      e.timeStamp - start.timeStamp < 550 &&
      Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) <= 5
    )
      tap();
    start = undefined;
  });
  handle.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat) tap();
    }
  });
  room.querySelector<HTMLButtonElement>(".leave")!.onclick = () => room.close();
  room.onclose = () => {
    count = 0;
    reset();
    room.before(space);
    syncPalette();
    handle.focus({ preventScroll: true });
  };
  window.addEventListener("pagehide", () => {
    if (room.open) {
      reset();
      room.close();
    }
  });
  function answer(key?: Topic) {
    music.hint(false);
    for (const chip of topics.querySelectorAll("button")) {
      const selected = chip.dataset.topic === key;
      chip.setAttribute("aria-pressed", String(selected));
      if (selected && topics.scrollWidth > topics.clientWidth)
        chip.scrollIntoView({
          block: "nearest",
          inline: "center",
          behavior: "instant",
        });
    }
    say(
      (key && facts?.[key]) ||
        "That part of his story is still his to tell. Choose another question.",
    );
    hint.hidden = !(key === "admiration" && facts?.hint && facts.morse);
  }
  form.onsubmit = async (e) => {
    e.preventDefault();
    const value = field.value.trim();
    if (!value || pending) return;
    field.value = "";
    if (facts) {
      if (prompts.nicknames[1].test(value.toLowerCase())) {
        answer("nicknames");
        return;
      }
      if (prompts.birthday[1].test(value.toLowerCase())) {
        answer("birthday");
        return;
      }
      const keys = Object.keys(prompts) as Topic[];
      answer(
        keys
          .reverse()
          .find(
            (key) => facts?.[key] && prompts[key][1].test(value.toLowerCase()),
          ),
      );
      return;
    }
    const request = (pending = new AbortController());
    const send = form.querySelector("button")!;
    field.readOnly = true;
    send.disabled = true;
    say("Listening…", false);
    const timeout = setTimeout(() => request.abort(), 8000);
    try {
      const res = await orbitRequest(value, request.signal);
      if (pending !== request) return;
      if (res.status === 403 || res.status === 429) {
        reply.textContent =
          res.status === 429
            ? "Too many attempts. Try again in a minute."
            : "The word doesn’t match. Try again.";
        return;
      }
      if (!res.ok) throw Error();
      const data: Facts = await res.json();
      if (pending !== request) return;
      const keys = (Object.keys(prompts) as Topic[]).filter(
        (key) => typeof data[key] === "string" && data[key],
      );
      if (!keys.length) throw Error();
      if (data.hint && data.morse && !constellation) {
        const { setupConstellation } = await import("./constellation");
        if (pending !== request) return;
        constellation = setupConstellation(room, clue, space, music.chime);
      }
      facts = data;
      music.unlock();
      constellation?.(value);
      field.value = "";
      field.type = "text";
      field.maxLength = 180;
      field.placeholder = "Ask about Clark";
      field.setAttribute("aria-label", field.placeholder);
      say("I remember him. What would you like to know about Clark?");
      for (const key of keys) {
        const chip = document.createElement("button");
        chip.textContent = prompts[key][0];
        chip.dataset.topic = key;
        chip.setAttribute("aria-pressed", "false");
        chip.onclick = () => answer(key);
        topics.append(chip);
      }
      updateTopics();
    } catch {
      if (pending === request)
        reply.textContent = "I couldn’t reach the archive. Please try again.";
    } finally {
      clearTimeout(timeout);
      if (pending === request) {
        pending = undefined;
        field.readOnly = false;
        send.disabled = false;
      }
    }
  };
}
