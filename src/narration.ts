import { recordingPath, type Track } from "./kore";
import { phrases } from "./speech-cues";
import type { assistantScene } from "./assistant-scene";

type Reveal = (words: string, last: boolean) => void;

// Drive the spoken text and the black hole from the same audio element.
// Stop or failure flushes the remaining text once, even across a second card.
export function createNarrator(
  audio: HTMLAudioElement,
  scene: ReturnType<typeof assistantScene>,
  status: HTMLElement,
) {
  let cancel: (() => void) | undefined;
  function stop() {
    cancel?.();
    cancel = undefined;
    audio.pause();
    status.textContent = "";
    scene.stop();
  }
  function play(tracks: Track[], reveal?: Reveal) {
    stop();
    let index = 0;
    const queue = tracks.map((id) => (id === "welcome" ? [] : phrases(id)));
    let cursor = 0;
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
      if (audio.paused && !audio.ended) stop();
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
      clearTimeout(timer);
      clearTimeout(timeout);
      timeout = window.setTimeout(fail, 5000);
      audio.ontimeupdate = null;
      status.textContent = "";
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
    function start() {
      const track = tracks[index];
      scene.recording(track);
      audio.src = import.meta.env.BASE_URL + recordingPath(track);
      audio.addEventListener("pause", interrupted);
      audio.onerror = fail;
      audio.onwaiting = wait;
      audio.onplaying = () => {
        if (audio.paused || audio.readyState < 3) return;
        clearTimeout(timeout);
        audio.ontimeupdate = sync;
        status.textContent = "Kore speaking";
        sync();
      };
      audio.onended = () => {
        cleanup();
        advance(Infinity);
        cursor = 0;
        index++;
        if (index < tracks.length) start();
        else stop();
      };
      wait();
      void audio.play().catch(fail);
    }
    start();
  }
  return { stop, play };
}
