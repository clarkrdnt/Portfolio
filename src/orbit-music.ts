let active: HTMLAudioElement | undefined;
let samples = "";
export function orbitPulse() {
  if (!active || active.paused || active.muted || active.readyState < 3)
    return 0;
  const position = active.currentTime * 40;
  const index = Math.floor(position),
    fraction = position - index;
  const a = samples.charCodeAt(index) || 0,
    b = samples.charCodeAt(index + 1) || 0;
  return ((a + (b - a) * fraction) / 255) * Math.sqrt(active.volume);
}
function endpoint(path: string) {
  return import.meta.env.DEV
    ? path
    : new URL(path, import.meta.env.VITE_CHAT_ENDPOINT || location.origin).href;
}
export function orbitRequest(code: string, signal: AbortSignal, key?: string) {
  return fetch(endpoint("/api/orbit"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, key }),
    signal,
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
  });
}

export function setupOrbitMusic(button: HTMLButtonElement) {
  const sky = new Audio(),
    hint = new Audio();
  const chime = new Audio();
  const tracks = [sky, hint];
  sky.crossOrigin = "anonymous";
  sky.loop = hint.loop = true;
  let audio = sky,
    enabled = false;
  const label = button.querySelector("span")!;
  const slider = button.parentElement!.querySelector("input")!;
  const percent = slider.nextElementSibling!;
  let fading: HTMLAudioElement | undefined,
    fadeTimer = 0,
    mix = 1;
  // The user's slider stays the upper bound. Only the Sunbreak track ducks.
  let envelope = 1,
    levelTimer = 0;
  function letterLevel(level: number) {
    clearInterval(levelTimer);
    const from = envelope;
    if (level === from) return;
    if (audio !== hint || audio.paused || document.hidden) {
      envelope = level;
      applyGain();
      return;
    }
    const start = performance.now();
    levelTimer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - start) / 2400);
      envelope = from + (level - from) * t * t * (3 - 2 * t);
      applyGain();
      if (t === 1) clearInterval(levelTimer);
    }, 70);
  }
  function applyGain() {
    const gain = slider.valueAsNumber / 100;
    chime.volume = gain;
    chime.muted = gain === 0;
    audio.volume = gain * mix * (audio === hint ? envelope : 1);
    audio.muted = gain === 0;
    if (fading) {
      fading.volume = gain * (1 - mix);
      fading.muted = gain === 0;
    }
  }
  function finishFade() {
    clearInterval(fadeTimer);
    fading?.pause();
    fading = undefined;
    mix = 1;
    applyGain();
  }
  function setVolume() {
    const value = slider.valueAsNumber;
    applyGain();
    const level = value + "%";
    slider.style.setProperty("--volume", level);
    slider.setAttribute("aria-valuetext", level);
    percent.textContent = level;
  }
  slider.oninput = setVolume;
  setVolume();
  let attempt = 0;
  function render(text: string) {
    label.textContent = text;
    button.title = text;
    button.setAttribute("aria-pressed", String(!audio.paused && !audio.error));
  }
  function play() {
    const current = ++attempt;
    if (!audio.hasAttribute("src") || audio.error)
      audio.src =
        audio === sky
          ? endpoint("/api/music")
          : import.meta.env.BASE_URL + "sunbreak.mp3";
    const playing = audio.play();
    render("Loading…");
    playing.then(
      () => {
        if (current === attempt) render("Music on");
      },
      () => {
        if (current === attempt) {
          finishFade();
          audio.pause();
          render("Tap to play");
        }
      },
    );
  }
  for (const track of tracks) {
    track.onpause = () => {
      if (track === audio && track.paused && !track.error) render("Music off");
    };
    track.onerror = () => {
      if (track === audio && track.hasAttribute("src")) render("Retry music");
    };
  }
  button.onclick = () => {
    if (button.hidden) return;
    finishFade();
    enabled = audio.paused || !!audio.error;
    if (enabled) play();
    else {
      attempt++;
      chime.pause();
      audio.pause();
      render("Music off");
    }
  };
  function switchTrack(next: HTMLAudioElement) {
    if (audio === next) return;
    attempt++;
    finishFade();
    if (enabled && !audio.paused) {
      fading = audio;
      mix = 0;
    } else audio.pause();
    audio = next;
    if (next === hint && audio.readyState) audio.currentTime = 0;
    applyGain();
    if (fading) {
      // Some mobile browsers only allow hardware volume changes.
      if (audio.volume !== 0) finishFade();
      else {
        const start = performance.now();
        fadeTimer = window.setInterval(() => {
          mix = Math.min(1, (performance.now() - start) / 1150);
          if (mix === 1) finishFade();
          else applyGain();
        }, 32);
      }
    }
    if (enabled) play();
  }
  return {
    letterLevel,
    chime() {
      if (!enabled || chime.muted) return;
      if (!chime.hasAttribute("src") || chime.error)
        chime.src = import.meta.env.BASE_URL + "star-unlock.mp3";
      chime.currentTime = 0;
      void chime.play().catch(() => {
        // The galaxy reveal remains available if the browser blocks sound.
      });
    },
    hint(show: boolean) {
      switchTrack(show ? hint : sky);
    },
    start() {
      enabled = true;
      active = sky;
      setVolume();
      play();
      if (!samples)
        void import("./orbit-levels.txt?raw")
          .then(({ default: levels }) => {
            samples = atob(levels);
          })
          .catch(() => {
            /* Keep playing without pulses if the optional data is offline. */
          });
    },
    unlock() {
      button.hidden = false;
    },
    stop() {
      clearInterval(levelTimer);
      envelope = 1;
      finishFade();
      enabled = false;
      active = undefined;
      attempt++;
      button.hidden = true;
      for (const track of [...tracks, chime]) {
        track.pause();
        if (track.hasAttribute("src")) {
          track.removeAttribute("src");
          track.load();
        }
      }
      audio = sky;
      render("Music off");
    },
  };
}
