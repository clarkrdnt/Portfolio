import "./assistant.css";
import {
  ArrowUp,
  ArrowUpRight,
  Volume2,
  VolumeX,
  X,
  createElement,
} from "lucide";
import { assistantScene } from "./assistant-scene";
import {
  answers,
  narrated,
  lookup,
  prompts,
  restricted,
  type Topic,
  type Target,
} from "./answers";
import { keywords } from "./topics";
import { verifiedHeaders } from "./turnstile";

const box = document.createElement("dialog");
box.className = "unknown";
box.setAttribute("aria-labelledby", "unknown-name");
box.innerHTML = `
 <div class="topline">
 <h2 id="unknown-name"><i></i>UNKNOWN???</h2>
 <button class="voice" title="Read available answers with Kore" aria-pressed="false"></button>
 <button class="exit" aria-label="Close chat"></button>
 </div>
 <div class="scene"><div class="cosmos" aria-hidden="true"><div class="still"></div><canvas width="650" height="260"></canvas></div><div class="voice-status" role="status"></div></div>
 <div class="thread">
 <div class="hello"><small>Clark’s portfolio assistant</small><h3>What would you like to know about Clark?</h3><div class="choices"></div></div>
 <div role="log" aria-label="Conversation" aria-live="polite"></div>
 <div class="pending" role="status"></div>
 </div>
 <div class="verification"></div>
 <div class="composer">
 <form><input aria-label="Ask about Clark" autofocus autocomplete="off" placeholder="Ask about Clark…" maxlength="320" required><button class="send" aria-label="Send question" disabled></button></form>
 <div class="foot"><span>Answers from Clark’s portfolio</span><button class="reset" hidden>Clear chat</button></div>
 </div>`;
document.body.append(box);
const get = <T extends HTMLElement = HTMLElement>(s: string) =>
  box.querySelector<T>(s)!;
const field = get<HTMLInputElement>("input"),
  send = get<HTMLButtonElement>(".send"),
  thread = get(".thread"),
  log = get("[role=log]"),
  reset = get<HTMLButtonElement>(".reset"),
  pending = get(".pending"),
  voice = get<HTMLButtonElement>(".voice");
function icon(shape: typeof X) {
  const svg = createElement(shape);
  svg.setAttribute("aria-hidden", "true");
  return svg;
}
function button(label: string, action: () => void) {
  const b = document.createElement("button");
  b.append(label, icon(ArrowUpRight));
  b.onclick = action;
  return b;
}
get(".exit").append(icon(X));
get(".exit").onclick = () => box.close();
send.append(icon(ArrowUp));
for (const q of prompts) get(".choices").append(button(q, () => ask(q)));
box.onclick = (e) => {
  if (e.target !== box) return;
  const r = box.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    box.close();
};

const audio = new Audio();
const scene = assistantScene(box, field, audio);
let enabled = false;
let narration: AbortController | undefined;
// Reuse the same Kore rendition for each single card for the life of this tab.
const clips = new Map<string, Blob>();
let retryVoiceAt = 0;
let lastAnswer: Topic[] = [];
let audioURL = "";
function stop() {
  scene.stop();
  narration?.abort();
  narration = undefined;
  audio.pause();
  if (audioURL) {
    URL.revokeObjectURL(audioURL);
    audioURL = "";
  }
  get(".voice-status").textContent = "";
}
async function readAnswer(topics: Topic[]) {
  if (!enabled || !box.open || document.hidden) return;
  stop();
  const controller = (narration = new AbortController());
  const status = get(".voice-status");
  const speak = topics.length ? topics : ["welcome"];
  const card = speak.length === 1 ? speak[0] : undefined;
  let clip = card ? clips.get(card) : undefined;
  if (!topics.every((t) => narrated.includes(t))) {
    status.textContent = "Text-only answer";
    return;
  }
  function unavailable() {
    if (controller.signal.aborted) return;
    scene.unavailable();
    status.textContent = "Kore unavailable · Text only";
  }
  status.textContent = "Preparing Kore…";
  try {
    if (card === "tests") {
      audio.src = import.meta.env.BASE_URL + "kore-aerodrop-tests.mp3";
      scene.recording();
    } else if (!clip && endpoint && Date.now() >= retryVoiceAt) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: await verifiedHeaders(
          "voice",
          get(".verification"),
          controller.signal,
        ),
        body: JSON.stringify({ speak }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(20000),
        ]),
      });
      const result = response.ok ? await response.json() : null;
      if (controller.signal.aborted) return;
      if (response.status === 429 || result?.status === 429)
        retryVoiceAt = Date.now() + 5 * 60_000;
      if (typeof result?.audio === "string" && result.audio) {
        const bytes = Uint8Array.from(atob(result.audio), (c) =>
          c.charCodeAt(0),
        );
        clip = new Blob([bytes], { type: "audio/wav" });
      }
    }
    if (controller.signal.aborted) return;
    if (card !== "tests") {
      if (!clip) return unavailable();
      scene.voice(clip, controller.signal);
      audioURL = URL.createObjectURL(clip);
      audio.src = audioURL;
    }
    await audio.play();
    if (controller.signal.aborted) return;
    if (card && clip) clips.set(card, clip);
    status.textContent = "Kore speaking";
  } catch {
    unavailable();
  }
}
audio.onended = stop;
function soundLabel() {
  voice.replaceChildren(
    icon(enabled ? Volume2 : VolumeX),
    enabled ? "Voice on" : "Voice off",
  );
  voice.setAttribute("aria-pressed", String(enabled));
}
soundLabel();
voice.onclick = () => {
  enabled = !enabled;
  soundLabel();
  if (enabled && !request) void readAnswer(lastAnswer);
  else stop();
};

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});

const actions: Record<Target, [string, string]> = {
  about: ["About Clark", "#about"],
  skills: ["View skills", "#skills"],
  projects: ["View projects", "#projects"],
  contact: ["Contact Clark", "#contact"],
  resume: ["Download résumé", "Clark-Ardiente-Resume.pdf"],
  qa: ["QA report", "Clark-Ardiente-QA.pdf"],
  aero: ["AeroDrop case study", "#aero"],
  safe: ["SafeDegrees case study", "#safe"],
  synith: ["SynithAI case study", "#synith"],
};
function links(target: Target) {
  const row = document.createElement("div");
  row.className = "actions";
  const [label, path] = actions[target];
  if (target === "aero" || target === "safe" || target === "synith") {
    const visit = (selector: string) => {
      box.close();
      const el = document.querySelector<HTMLButtonElement>(
        path + " " + selector,
      )!;
      document.querySelector(path)!.scrollIntoView({ behavior: "instant" });
      if (selector === ".watch" && el.closest(".video-mode")) {
        const video = document.querySelector<HTMLVideoElement>(
          path + " video",
        )!;
        video.focus();
        void video.play().catch(() => {});
        return;
      }
      el.focus({ preventScroll: true });
      el.click();
    };
    row.append(
      button(label, () => visit(".study")),
      button("Watch video", () => visit(".watch")),
    );
  } else {
    const a = document.createElement("a");
    a.append(label, icon(ArrowUpRight));
    if (path.startsWith("#")) {
      a.href = path;
      a.onclick = () => box.close();
    } else {
      a.href = import.meta.env.BASE_URL + path;
      a.download = path;
    }
    row.append(a);
  }
  return row;
}

let previous: Topic | undefined, request: AbortController | undefined;
const endpoint = import.meta.env.DEV
  ? "/api/chat"
  : import.meta.env.VITE_CHAT_ENDPOINT;
function ready() {
  send.disabled = !!request || !field.value.trim();
}
field.oninput = ready;
get<HTMLFormElement>("form").onsubmit = (e) => {
  e.preventDefault();
  void ask(field.value.trim());
};
function scroll() {
  thread.scrollTop = thread.scrollHeight;
}
async function ask(q: string) {
  if (!q || request) return;
  stop();
  field.value = "";
  field.focus({ preventScroll: true });
  get(".hello").hidden = true;
  reset.hidden = false;
  box.dataset.chat = "";
  const user = document.createElement("p");
  user.className = "user";
  user.textContent = q;
  log.append(user);
  const controller = (request = new AbortController());
  const fallback = lookup(q, previous);
  const ids = keywords(q);
  let topics: Topic[] = [fallback];
  ready();
  pending.textContent = "Looking through Clark’s portfolio…";
  box.dataset.thinking = "";
  scroll();
  let gemini = false;
  try {
    if (
      endpoint &&
      ids.length &&
      fallback !== "contact" &&
      fallback !== "ojt" &&
      fallback !== "resume" &&
      !restricted(q)
    ) {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: await verifiedHeaders(
          "chat",
          get(".verification"),
          controller.signal,
        ),
        body: JSON.stringify({
          ids,
          previous:
            previous && narrated.includes(previous) ? previous : undefined,
        }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(14000),
        ]),
      });
      if (response.ok) {
        const selected: unknown = (await response.json()).topics;
        if (
          Array.isArray(selected) &&
          selected.length &&
          selected.every(
            (t) =>
              typeof t === "string" &&
              Object.hasOwn(answers, t) &&
              t !== "unknown",
          )
        ) {
          topics = selected.slice(0, 2);
          gemini = true;
        }
      }
    }
  } catch {
    /* A missing key, offline browser or exhausted quota uses local answers. */
  }
  if (controller.signal.aborted) return;
  previous = topics[0];
  const reply = document.createElement("div");
  reply.className = "reply";
  const name = document.createElement("strong");
  name.textContent = gemini ? "UNKNOWN??? · Gemini" : "UNKNOWN???";
  reply.append(name);
  const used = new Set<Target>();
  for (const topic of topics) {
    const [answer, target] = answers[topic];
    const text = document.createElement("p");
    text.textContent = answer;
    reply.append(text);
    if (!used.has(target)) reply.append(links(target));
    used.add(target);
  }
  log.append(reply);
  if (log.childElementCount > 30) {
    log.firstChild?.remove();
    log.firstChild?.remove();
  }
  pending.textContent = "";
  delete box.dataset.thinking;
  request = undefined;
  ready();
  lastAnswer = topics;
  scene.reply();
  void readAnswer(topics);
  scroll();
  if (reply.offsetHeight > thread.clientHeight)
    reply.scrollIntoView({ block: "start", behavior: "instant" });
}
function cancel() {
  stop();
  if (request) {
    request.abort();
    request = undefined;
    log.lastElementChild?.remove();
  }
  pending.textContent = "";
  delete box.dataset.thinking;
  if (!log.children.length) {
    get(".hello").hidden = false;
    reset.hidden = true;
    delete box.dataset.chat;
  }
  ready();
}
reset.onclick = () => {
  log.replaceChildren();
  lastAnswer = [];
  previous = undefined;
  field.value = "";
  cancel();
  field.focus();
};
box.onclose = () => {
  cancel();
  scene.close();
};
export function openAssistant() {
  for (const video of document.querySelectorAll("video")) video.pause();
  box.showModal();
  scene.open();
  return box;
}
