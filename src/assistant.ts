import "./assistant.css";
import {
  ArrowUp,
  ArrowUpRight,
  Volume2,
  VolumeX,
  X,
  createElement,
} from "lucide";
import { setup } from "./disk";
import {
  answers,
  welcome,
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
 <button class="voice" title="Read answers aloud" aria-pressed="false"></button>
 <button class="exit" aria-label="Close chat"></button>
 </div>
 <div class="scene"><div class="cosmos" aria-hidden="true"><div class="still"></div><canvas width="650" height="260"></canvas></div><div class="voice-status"></div></div>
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
let enabled = false;
let narration: AbortController | undefined;
let speaking = false;
let lastAnswer: Topic[] = [];
let audioURL = "";
function stop() {
  narration?.abort();
  narration = undefined;
  if (speaking) window.speechSynthesis?.cancel();
  speaking = false;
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
  const text = topics.length
    ? topics.map((t) => answers[t][0]).join(" ")
    : welcome;
  if (endpoint && topics.every((t) => narrated.includes(t))) {
    status.textContent = "Preparing voice…";
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: await verifiedHeaders(
          "voice",
          get(".verification"),
          controller.signal,
        ),
        body: JSON.stringify({ speak: topics.length ? topics : ["welcome"] }),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(20000),
        ]),
      });
      const data = response.ok ? (await response.json()).audio : null;
      if (controller.signal.aborted) return;
      if (typeof data === "string" && data) {
        const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
        audioURL = URL.createObjectURL(
          new Blob([bytes], { type: "audio/wav" }),
        );
        audio.src = audioURL;
        await audio.play();
        if (!controller.signal.aborted) status.textContent = "Gemini voice";
        return;
      }
    } catch {
      /* no hosted voice or the browser declined playback */
    }
  }
  if (controller.signal.aborted) return;
  if (!window.speechSynthesis) {
    status.textContent = "Speech unavailable";
    return;
  }
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-US";
  speech.rate = 0.94;
  speech.pitch = 0.91;
  const local = window.speechSynthesis
    .getVoices()
    .find((v) => v.localService && v.lang.startsWith("en"));
  if (local) speech.voice = local;
  if (!local && topics.includes("contact")) {
    status.textContent = "Contact details are shown below";
    return;
  }
  speech.onend = speech.onerror = (event: SpeechSynthesisEvent) => {
    if (controller.signal.aborted) return;
    speaking = false;
    status.textContent = event.type === "error" ? "Speech unavailable" : "";
  };
  status.textContent = "Browser voice";
  speaking = true;
  window.speechSynthesis.speak(speech);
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

// Render the same relativistic disk in a small viewport only during chat.
const canvas = get<HTMLCanvasElement>("canvas");
let draw: Awaited<ReturnType<typeof setup>>,
  frame = 0,
  elapsed = 0,
  last = 0;
const cursor = new Float32Array([0.5, 0.5, 0]);
function tick(now: number) {
  frame = 0;
  if (!box.open || document.hidden || !draw || !canvas.clientWidth) return;
  const paused = document.documentElement.classList.contains("paused");
  const dt = now - last;
  if (paused || dt >= 40) {
    last = now;
    if (!paused)
      elapsed +=
        Math.min(dt, 70) * (box.hasAttribute("data-thinking") ? 0.003 : 0.001);
    const pulse =
      !paused && (!audio.paused || speaking)
        ? Math.sin((speaking ? elapsed : audio.currentTime) * 14) * 3
        : 0;
    draw(elapsed, cursor, 10 + Math.sin(elapsed * 0.5) * 4 + pulse);
  }
  if (!paused) frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (box.open && !document.hidden) frame = requestAnimationFrame(tick);
}
async function prepare() {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) return;
  draw = await setup(gl, true);
  get(".still").hidden = !!draw;
  sync();
}
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  draw = null;
  get(".still").hidden = false;
});
canvas.addEventListener("webglcontextrestored", () => void prepare());
void prepare().catch(() => {});
new ResizeObserver(sync).observe(canvas);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
  sync();
});
new MutationObserver(sync).observe(document.documentElement, {
  attributeFilter: ["class"],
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
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(14000)]),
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
  sync();
};
export function openAssistant() {
  for (const video of document.querySelectorAll("video")) video.pause();
  box.showModal();
  sync();
}
