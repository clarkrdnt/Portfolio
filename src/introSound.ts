let muted = false;

export function introSound(overlay: HTMLDialogElement, elapsed: () => number) {
  const track = new Audio(import.meta.env.BASE_URL + "merger.m4a");
  track.volume = 0.65;
  const button = document.createElement("button");
  button.className = "sound";
  overlay.append(track, button);

  function setSound(enabled: boolean) {
    track.muted = !enabled;
    button.textContent = enabled ? "Sound on" : "Sound off";
    button.setAttribute("aria-pressed", String(enabled));
  }

  function start() {
    setSound(true);
    track.currentTime = elapsed();
    void track.play().catch(() => {
      // Autoplay may require a gesture. Keep the animation running silently.
      if (track.paused) setSound(false);
    });
  }

  button.onclick = () => {
    muted = !track.muted;
    if (muted) setSound(false);
    else start();
  };
  track.onerror = () => { button.hidden = true; };
  if (muted) setSound(false);
  else start();

  return {
    sync(time: number) {
      if (track.paused || track.readyState < 2 || track.seeking) return time;
      // Recover from a late load or stall without rewinding the stars.
      if (time - track.currentTime > 0.12) track.currentTime = time;
      return Math.max(time, track.currentTime);
    },
    stop() {
      track.pause();
      track.removeAttribute("src");
      track.load();
    },
  };
}
