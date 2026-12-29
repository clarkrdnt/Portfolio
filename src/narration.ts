import { recordingPath, type Track } from "./kore";
import { phrases } from "./speech-cues";
import type { assistantScene } from "./assistant-scene";

export type VoiceState = "idle" | "loading" | "playing" | "paused";
type Reveal = (words: string, last: boolean) => void;

// Drive the spoken text and the black hole from the same audio element.
// Stop or failure flushes the remaining text once, even across a second card.
export function createNarrator(
  audio: HTMLAudioElement,
  scene: ReturnType<typeof assistantScene>,
  state: (value: VoiceState) => void,
) {
  let toggle: (() => void) | undefined;
  let cancel: (() => void) | undefined;
  function stop() {
    cancel?.();
    cancel = undefined;
    toggle = undefined;
    state("idle");
    audio.pause();
    scene.stop();
  }
  function play(tracks: Track[], reveal?: Reveal) {
    stop();
    let index = 0;
    const queue = tracks.map((id) => (id === "welcome" ? [] : phrases(id)));
    let cursor = 0;
    let held = false;
    let timer = 0,
      timeout = 0,
      closed = false;
    function advance(time: number) {
      const parts = queue[index];
      while (cursor < parts.length && parts[cursor].start <= time) {
        const part = parts[cursor++];
        reveal?.(part.text, cursor === parts.length);
      }
    }
    function interrupted() {
      if (!held && audio.paused && !audio.ended) stop();
    }
    function cleanup() {
      audio.removeEventListener("pause", interrupted);
      audio.ontimeupdate = null;
      clearTimeout(timer);
      clearTimeout(timeout);
      audio.onplaying = null;
      audio.onended = null;
      audio.onerror = null;
      audio.onwaiting = null;
    }
    cancel = () => {
      closed = true;
      cleanup();
      for (; index < tracks.length; index++) {
        advance(Infinity);
        cursor = 0;
      }
    };
    function fail() {
      if (closed) return;
      stop();
      scene.unavailable();
    }
    function wait() {
      if (held) return;
      state("loading");
      clearTimeout(timer);
      clearTimeout(timeout);
      timeout = window.setTimeout(fail, 5000);
      audio.ontimeupdate = null;
    }
    function sync() {
      if (closed || audio.paused) return;
      clearTimeout(timer);
      advance(audio.currentTime);
      const next = queue[index][cursor];
      if (next && reveal)
        timer = window.setTimeout(
          sync,
          Math.max(20, (next.start - audio.currentTime) * 1000),
        );
    }
    toggle = () => {
      if (held) {
        held = false;
        wait();
        void audio.play().catch(fail);
      } else if (!audio.paused && !audio.ended) {
        held = true;
        clearTimeout(timer);
        clearTimeout(timeout);
        audio.pause();
        state("paused");
      }
    };
    function start() {
      const track = tracks[index];
      scene.recording(track);
      // Keep returning visitors on the recordings that match these cues.
      const version = track === "skills" ? 3 : 2;
      audio.src = import.meta.env.BASE_URL + recordingPath(track) + "?v=" + version;
      audio.addEventListener("pause", interrupted);
      audio.onerror = fail;
      audio.onwaiting = wait;
      audio.onplaying = () => {
        if (audio.paused || audio.readyState < 3) return;
        clearTimeout(timeout);
        state("playing");
        audio.ontimeupdate = sync;
        sync();
      };
      audio.onended = () => {
        cleanup();
        advance(Infinity);
        cursor = 0;
        index++;
        if (index < tracks.length) start();
        else {
          stop();
          scene.reply();
        }
      };
      wait();
      void audio.play().catch(fail);
    }
    start();
  }
  return { stop, play, toggle: () => toggle?.() };
}
