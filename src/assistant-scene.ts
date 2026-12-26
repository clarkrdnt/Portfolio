import { setup } from "./disk";
import shader from "./assistant.frag?raw";
import { lightGraphics, compactView } from "./quality";
import data from "./kore-levels.txt?raw";

export function assistantScene(
  box: HTMLDialogElement,
  field: HTMLInputElement,
  audio: HTMLAudioElement,
) {
  const canvas = box.querySelector("canvas")!;
  const still = box.querySelector<HTMLElement>(".still")!;
  let interval = 1000 / 30;
  const tracks: Record<string, string> = JSON.parse(data);
  function resize() {
    const compact = lightGraphics || compactView.matches;
    const mini = box.hasAttribute("data-mini");
    interval = 1000 / (mini ? 16 : compact ? 24 : 30);
    const width = mini ? 260 : compact ? 480 : 650;
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = width * 0.4;
    }
    sync();
  }
  const mood = new Float32Array(4);
  const transient = new Float32Array([1, 0, 0]);
  const cursor = new Float32Array([0.5, 0.5, 0]);
  const target = cursor.slice();
  let frame = 0,
    elapsed = 0,
    last = 0,
    waveStart = -1000;
  let unavailable = false,
    opening = true;
  let levelAt: ((t: number) => number) | undefined;
  let draw: Awaited<ReturnType<typeof setup>> = null;
  const paused = () => document.documentElement.classList.contains("paused");

  function tick(now: number) {
    frame = 0;
    if (!box.open || document.hidden || !canvas.clientWidth) return;
    const frozen = paused();
    const dt = last ? now - last : interval;
    if (!frozen) frame = requestAnimationFrame(tick);
    if (!frozen && dt < interval - 1) return;
    last = now;
    const seconds = frozen ? 0 : Math.min(80, dt) / 1000;
    const ease = 1 - Math.exp(-seconds * 8);
    const thinking = box.hasAttribute("data-thinking");
    const talking = !audio.paused && !audio.ended && audio.readyState >= 3;
    const volume = talking && levelAt ? levelAt(audio.currentTime) : 0;
    if (frozen) {
      mood.fill(0);
      transient[0] = 1;
      transient[1] = 0;
      cursor[2] = 0;
    } else {
      for (let i = 0; i < 3; i++) cursor[i] += (target[i] - cursor[i]) * ease;
      mood[0] += (Number(!!field.value && !thinking) - mood[0]) * ease;
      mood[1] += (Number(thinking) - mood[1]) * ease;
      mood[2] += (Number(talking) - mood[2]) * ease;
      mood[3] +=
        (volume - mood[3]) *
        (1 - Math.exp(-seconds * (volume > mood[3] ? 27 : 11)));
      transient[0] =
        (opening ? -1 : 1) * Math.max(0, Math.min(1, (now - waveStart) / 900));
      transient[1] += (Number(unavailable) - transient[1]) * ease;
      transient[2] += seconds;
      elapsed +=
        seconds * (0.92 + 0.38 * mood[0] + 1.55 * mood[1] + 0.52 * mood[3]);
    }
    if (draw) {
      draw(
        elapsed,
        cursor,
        10 +
          Math.sin(transient[2] * 0.54) * 3.4 +
          cursor[2] * (cursor[1] - 0.5) * 6,
      );
    } else {
      // Retain voice feedback on the static sky if WebGL is unavailable.
      still.style.setProperty(
        "--pulse",
        String(
          (0.18 +
            0.09 * Math.sin(elapsed) +
            mood[3] * 0.62 +
            mood[0] * 0.16 +
            0.45 * (1 - Math.abs(transient[0]))) *
            (1 - 0.75 * transient[1]),
        ),
      );
      still.style.setProperty(
        "--hue",
        thinking ? "157 109 255" : talking ? "78 229 255" : "120 164 255",
      );
    }
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (box.open && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function point(event: PointerEvent) {
    if (!event.isPrimary || paused()) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width) return;
    target[0] = Math.max(
      0,
      Math.min(1, (event.clientX - bounds.left) / bounds.width),
    );
    target[1] = Math.max(
      0,
      Math.min(1, 1 - (event.clientY - bounds.top) / bounds.height),
    );
    target[2] = 1;
    if (event.pointerType === "touch") cursor.set(target);
  }
  function release() {
    target[2] = 0;
  }
  canvas.onpointerdown = point;
  canvas.onpointermove = point;
  canvas.onpointerleave = canvas.onpointercancel = release;
  canvas.onpointerup = (e) => {
    if (e.pointerType !== "mouse") release();
  };
  async function prepare() {
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
    if (!gl) return;
    draw = await setup(gl, { shader, mood, transient });
    still.hidden = !!draw;
    sync();
  }
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    draw = null;
    still.hidden = false;
    sync();
  });
  canvas.addEventListener(
    "webglcontextrestored",
    () => void prepare().catch(() => {}),
  );
  resize();
  compactView.addEventListener("change", resize);
  void prepare().catch(() => {});
  new ResizeObserver(sync).observe(canvas);
  new MutationObserver(resize).observe(box, {
    attributes: true,
    attributeFilter: ["data-mini"],
  });
  document.addEventListener("visibilitychange", sync);
  new MutationObserver(sync).observe(document.documentElement, {
    attributeFilter: ["class"],
  });
  return {
    open() {
      opening = true;
      waveStart = performance.now();
      sync();
    },
    close() {
      release();
      mood.fill(0);
      sync();
    },
    recording(track: string) {
      const savedLevels = atob(tracks[track]);
      levelAt = (seconds) =>
        savedLevels.charCodeAt(Math.floor(seconds * 40)) / 255 || 0;
    },
    reply() {
      opening = false;
      waveStart = performance.now();
    },
    unavailable() {
      unavailable = true;
    },
    stop() {
      unavailable = false;
      levelAt = undefined;
    },
  };
}
