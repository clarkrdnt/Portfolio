import { phrases } from "./speech-cues";
import { questions, nextTopics, watchSection } from "./guide";
import { positionPanel } from "./panel";
import { createNarrator, type VoiceState } from "./narration";
import "./assistant.css";
import {
  ArrowUp,
  ArrowUpRight,
  Volume2,
  VolumeX,
  Minus,
  Pause,
  Play,
  SkipForward,
  RotateCcw,
  X,
  createElement,
} from "lucide";
import { assistantScene } from "./assistant-scene";
import {
  answers,
  narrated,
  lookup,
  restricted,
  type Topic,
  type Target,
} from "./answers";
import { keywords } from "./topics";
import { chatVerification } from "./turnstile";

const box = document.createElement("dialog");
box.className = "unknown";
box.setAttribute("aria-labelledby", "unknown-name");
box.innerHTML = `
 <button class="restore" aria-label="Restore chat"></button>
 <button class="grip"></button>
 <div class="topline">
 <h2 id="unknown-name"><i></i>???</h2>
 <button class="playback" hidden></button>
 <button class="skip-answer" aria-label="Show full answer" title="Show full answer" hidden></button>
 <button class="voice" title="Read available answers with Kore" aria-pressed="false"></button>
 <button class="minimize" aria-label="Minimize chat" aria-expanded="true"></button>
 <button class="exit" aria-label="Close chat"></button>
 </div>
 <div class="scene"><div class="cosmos" aria-hidden="true"><div class="still"></div><canvas width="650" height="260"></canvas></div></div>
 <div class="thread">
 <div class="hello"><small>Clark’s portfolio assistant</small><h3>What do you seek, traveler?</h3><div class="choices"></div></div>
 <div role="log" aria-label="Conversation" aria-live="polite"></div>
 <div class="follow"></div>
 <div class="pending" role="status"></div>
 </div>
 <div class="verification"></div>
 <div class="composer">
 <form><input aria-label="Ask about Clark" autocomplete="off" placeholder="Ask about Clark…" maxlength="320" required><button class="send" aria-label="Send question" disabled></button></form>
 <div class="foot"><span>Answers from Clark’s portfolio</span><button class="reset" hidden>Clear chat</button></div>
 </div>`;
document.querySelector(".chat-slot")!.append(box);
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
const followUp = get(".follow");
function suggest(target: HTMLElement, ids: (keyof typeof questions)[]) {
  target.replaceChildren(
    ...ids.map((id) => {
      const [label, q, shape] = questions[id];
      const b = document.createElement("button");
      b.setAttribute("aria-label", label + " - " + q);
      b.title = q;
      b.append(icon(shape), label);
      b.onclick = () => void ask(q, id);
      return b;
    }),
  );
}
let sectionChoices: (keyof typeof questions)[] = [];
watchSection(box, (ids) => {
  sectionChoices = ids;
  suggest(get(".choices"), ids);
  if (followUp.childElementCount)
    suggest(followUp, nextTopics(lastAnswer, ids));
});
const minimize = get<HTMLButtonElement>(".minimize");
minimize.append(icon(Minus));
positionPanel(box, minimize);
const restore = get<HTMLButtonElement>(".restore");
restore.onclick = () => minimize.click();
let followOnRestore = false;
function setMini(mini: boolean) {
  box.toggleAttribute("data-mini", mini);
  minimize.setAttribute("aria-expanded", String(!mini));
  if (box.open) (mini ? restore : minimize).focus({ preventScroll: true });
  if (!mini && followOnRestore) {
    scroll();
    followOnRestore = false;
  }
}
box.onkeydown = (event) => {
  if (event.key === "Escape" && !event.isComposing) {
    event.stopPropagation();
    box.close();
  }
};

const audio = new Audio();
const scene = assistantScene(box, field, audio);
let enabled = false;
try {
  enabled = sessionStorage.getItem("portfolio-voice") === "on";
} catch {}
let lastAnswer: Topic[] = [];
const playback = get<HTMLButtonElement>(".playback");
const skip = get<HTMLButtonElement>(".skip-answer");
let voiceState: VoiceState = "idle";
function updateControls(state: VoiceState) {
  voiceState = state;
  const active = state !== "idle";
  const label =
    state === "playing"
      ? "Pause voice"
      : state === "paused"
        ? "Resume voice"
        : "Replay answer";
  playback.hidden =
    !enabled ||
    state === "loading" ||
    (!active && (!lastAnswer.some((id) => id !== "contact") || !!request));
  playback.setAttribute("aria-label", label);
  playback.title = label;
  playback.replaceChildren(
    icon(state === "playing" ? Pause : state === "paused" ? Play : RotateCcw),
  );
  skip.hidden = !active || !lastAnswer.length;
}
const { stop, play, toggle } = createNarrator(audio, scene, updateControls);
const videos = () => Array.from(document.querySelectorAll("video"));
document.addEventListener(
  "play",
  (event) => {
    if (event.target instanceof HTMLVideoElement && voiceState !== "idle")
      stop();
  },
  true,
);
playback.onclick = () => {
  if (voiceState === "idle") readAnswer(lastAnswer);
  else toggle();
};
skip.append(icon(SkipForward));
skip.onclick = stop;
function readAnswer(
  topics: Topic[],
  reveal?: (index: number, words: string, last: boolean) => void,
) {
  if (
    !enabled ||
    !box.open ||
    document.hidden ||
    (reveal && videos().some((video) => !video.paused))
  ) {
    topics.forEach((id, i) =>
      reveal?.(
        i,
        id === "contact"
          ? answers.contact[0]
          : phrases(id)
              .map((part) => part.text)
              .join(""),
        true,
      ),
    );
    return;
  }
  if (!reveal) for (const video of videos()) video.pause();
  if (!topics.length) return play(["welcome"]);
  const tracks = topics.filter((id) => id !== "contact");
  // Keep contact details silent without skipping a companion recording.
  let index = 0;
  function showContacts() {
    while (topics[index] === "contact") {
      reveal?.(index, answers.contact[0], true);
      index++;
    }
  }
  if (!tracks.length) return showContacts();
  if (!reveal) return play(tracks);
  play(tracks, (words, last) => {
    showContacts();
    reveal(index, words, last);
    if (last) {
      index++;
      showContacts();
    }
  });
}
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
  try {
    sessionStorage.setItem("portfolio-voice", enabled ? "on" : "off");
  } catch {}
  soundLabel();
  if (enabled && !request) readAnswer(lastAnswer);
  else stop();
};

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});

const actions: Record<Target, [string, string, string?]> = {
  about: ["About Clark", "#about"],
  skills: ["View skills", "#skills"],
  projects: ["View projects", "#projects"],
  contact: ["Contact Clark", "#contact"],
  resume: ["Download résumé", "Clark-Ardiente-Resume.pdf"],
  qa: ["QA report", "Clark-Ardiente-QA.pdf"],
  aero: ["AeroDrop case study", "#aero", "CASE-025 test on GitHub"],
  safe: ["SafeDegrees case study", "#safe", "Device discovery on GitHub"],
  synith: ["SynithAI case study", "#synith", "Audio streaming fix on GitHub"],
};
function links(target: Target) {
  const row = document.createElement("div");
  row.className = "actions";
  const [label, path, evidence] = actions[target];
  if (evidence) {
    const visit = (selector: string) => {
      if (selector === ".watch") {
        stop();
        minimize.click();
      }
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
    const source = document.querySelector<HTMLAnchorElement>(
      path + " .case-proof",
    );
    if (source?.href.startsWith("https://github.com/")) {
      const link = document.createElement("a");
      link.href = source.href;
      link.target = "_blank";
      link.rel = "noopener";
      link.append(evidence, icon(ArrowUpRight));
      row.append(link);
    }
  } else {
    const a = document.createElement("a");
    a.append(label, icon(ArrowUpRight));
    if (path.startsWith("#")) {
      a.href = path;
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
const verification = chatVerification(get(".verification"));
field.oninput = () => {
  ready();
  if (!field.value.trim()) verification.cancel();
  else if (endpoint && !request) verification.prepare();
};
get<HTMLFormElement>("form").onsubmit = (e) => {
  e.preventDefault();
  void ask(field.value.trim());
};
function scroll() {
  thread.scrollTop = thread.scrollHeight;
}
async function ask(q: string, preset?: Topic) {
  if (!q || request) return;
  stop();
  followUp.replaceChildren();
  field.value = "";
  if (matchMedia("(pointer:fine)").matches)
    field.focus({ preventScroll: true });
  else field.blur();
  get(".hello").hidden = true;
  reset.hidden = false;
  box.dataset.chat = "";
  const user = document.createElement("p");
  user.className = "user";
  user.textContent = q;
  log.append(user);
  const controller = (request = new AbortController());
  updateControls("idle");
  const fallback = preset ?? lookup(q, previous);
  const ids = keywords(q);
  let topics: Topic[] = [fallback];
  ready();
  pending.textContent = "Looking through Clark’s portfolio…";
  box.dataset.thinking = "";
  scroll();
  try {
    if (
      !preset &&
      endpoint &&
      ids.length &&
      fallback !== "contact" &&
      fallback !== "ojt" &&
      fallback !== "resume" &&
      !restricted(q)
    ) {
      // Verification and upstream routing share one overall deadline.
      const signal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(9500),
      ]);
      const response = await fetch(endpoint, {
        method: "POST",
        headers: await verification.headers(signal),
        body: JSON.stringify({
          ids,
          previous:
            previous && narrated.includes(previous) ? previous : undefined,
        }),
        signal,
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
        }
      }
    }
  } catch {
    /* A missing key, offline browser or exhausted quota uses local answers. */
  }
  if (controller.signal.aborted) return;
  verification.cancel();
  previous = topics[0];
  const reply = document.createElement("div");
  reply.className = "reply";
  const name = document.createElement("strong");
  name.textContent = "???";
  reply.append(name);
  const used = new Set<Target>();
  const paragraphs = topics.map(() => document.createElement("p"));
  request = undefined;
  ready();
  lastAnswer = topics;
  updateControls("idle");
  readAnswer(topics, (index, words, last) => {
    if (!user.isConnected) return;
    const first = !reply.isConnected;
    const follow =
      first ||
      thread.scrollHeight - thread.scrollTop - thread.clientHeight < 36;
    if (first) {
      pending.textContent = "";
      delete box.dataset.thinking;
      log.append(reply);
      if (log.childElementCount > 30) {
        log.firstChild?.remove();
        log.firstChild?.remove();
      }
      scene.reply();
    }
    const p = paragraphs[index];
    if (!p.isConnected) reply.append(p);
    p.append(words);
    const target = answers[topics[index]][1];
    if (last && !used.has(target)) {
      reply.append(links(target));
      used.add(target);
    }
    if (last && index === topics.length - 1)
      suggest(followUp, nextTopics(topics, sectionChoices));
    if (box.hasAttribute("data-mini")) followOnRestore = true;
    else if (follow) scroll();
    if (first && reply.offsetHeight > thread.clientHeight)
      thread.scrollTop +=
        reply.getBoundingClientRect().top - thread.getBoundingClientRect().top;
  });
}
function cancel() {
  verification.cancel();
  stop();
  if (request) {
    request.abort();
    request = undefined;
    log.lastElementChild?.remove();
    updateControls("idle");
    if (lastAnswer.length)
      suggest(followUp, nextTopics(lastAnswer, sectionChoices));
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
  followUp.replaceChildren();
  lastAnswer = [];
  previous = undefined;
  field.value = "";
  cancel();
  if (matchMedia("(pointer:fine)").matches) field.focus();
};
box.onclose = () => {
  cancel();
  scene.close();
  setMini(false);
  if (document.activeElement === document.body)
    document
      .querySelector<HTMLButtonElement>(".ask-orb")
      ?.focus({ preventScroll: true });
};
export function openAssistant(syncDisk: () => void) {
  minimize.onclick = () => {
    const mini = !box.hasAttribute("data-mini");
    setMini(mini);
    scene.minimized(mini);
    syncDisk();
  };
  field.autofocus = matchMedia("(pointer:fine)").matches;
  box.show();
  scene.open();
  return box;
}
