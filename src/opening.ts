import { dawn } from "./theme";
import { lightGraphics } from "./quality";
import { introSound } from "./introSound";

// A short, illustrative binary merger. Coordinates in the orbital plane
// are projected onto the sky before drawing the two trailing streams.
export function setupOpening() {
  const replay = document.querySelector<HTMLButtonElement>(".replay")!;
  if (!document.createElement("canvas").getContext("2d")) return;
  replay.hidden = false;
  replay.onclick = () => playOpening(true);
  playOpening(false);
}

const dawnColors = {
  arms: ["#4265b8", "#ee922d"],
  dust: ["#244594", "#b65814"],
  stars: ["#3d60b8", "#c8722b"],
  sky: "#1e387d",
  flare: "#ffc275",
  streak: "#ffbf62",
  halo: "#ff9b35",
  rim: "#ffcb77",
  lane: "#b95e19",
  disk: "#ffbf60",
};
const nightColors = {
  arms: ["#689bff", "#a6baff"],
  dust: ["#a5ccff", "#d2dfff"],
  stars: ["#619cff", "#afc7ff"],
  sky: "#e3f0ff",
  flare: "#c7e3ff",
  streak: "#b6d5ff",
  halo: "#739aff",
  rim: "#bad6ff",
  lane: "#9dbfff",
  disk: "#92bbff",
};

function playOpening(manual: boolean) {
  if (document.querySelector(".merger")) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (
    !manual &&
    (reduced.matches ||
      document.documentElement.classList.contains("paused") ||
      location.hash ||
      scrollY > 0)
  )
    return;
  try {
    if (
      !manual &&
      sessionStorage.getItem("seen-merger") &&
      new URLSearchParams(location.search).get("intro") !== "1"
    )
      return;
  } catch {
    /* Storage is optional. */
  }
  const overlay = document.createElement("dialog");
  overlay.className = "merger";
  overlay.setAttribute(
    "aria-label",
    "Two neutron stars merge into a black hole",
  );
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const skip = document.createElement("button");
  skip.textContent = "Skip intro";
  overlay.append(canvas, skip);
  document.body.prepend(overlay);
  if (manual) window.scrollTo({ top: 0, behavior: "instant" });

  // Keep the real header and skip link reachable above the animation.
  const covered = document.querySelectorAll<HTMLElement>(
    "body > :is(main, footer, .return-top):not([inert])",
  );
  for (const element of covered) element.inert = true;
  overlay.show();
  try {
    sessionStorage.setItem("seen-merger", "1");
  } catch {
    /* Private browsing. */
  }
  let frame = 0;
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  function finish() {
    cancelAnimationFrame(frame);
    listeners.abort();
    sound.stop();
    const restore = manual && overlay.contains(document.activeElement);
    for (const element of covered) element.inert = false;
    overlay.close();
    overlay.remove();
    if (restore) {
      const replay = document.querySelector<HTMLButtonElement>(".replay")!;
      const target = replay.offsetWidth
        ? replay
        : document.getElementById("scene-toggle");
      target?.focus({ preventScroll: true });
    }
  }
  skip.onclick = finish;
  document.addEventListener(
    "click",
    (event) => {
      if (
        event.target instanceof Element &&
        event.target.closest("header a, .skip")
      )
        finish();
    },
    options,
  );
  document
    .getElementById("jump")
    ?.addEventListener("beforetoggle", finish, options);
  window.addEventListener(
    "keydown",
    (event) => {
      if (
        event.key === "Escape" &&
        !(
          event.target instanceof Element && event.target.closest(".unknown")
        ) &&
        !document.querySelector(
          'header :is(.menu,.theme-toggle)[aria-expanded="true"]',
        )
      )
        finish();
    },
    { ...options, capture: true },
  );
  reduced.addEventListener("change", finish, options);
  window.addEventListener("hashchange", finish, options);
  window.addEventListener("pagehide", finish, options);
  window.addEventListener("wheel", finish, options);
  window.addEventListener("touchmove", finish, options);

  const stars = Array.from({ length: lightGraphics ? 440 : 900 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  const debris = Array.from({ length: lightGraphics ? 460 : 1650 }, () => [
    Math.random() * Math.PI * 2,
    Math.random(),
    Math.random(),
  ]);
  const globe = photosphere();
  const glows = new Map<string, HTMLCanvasElement>();
  const inspiralSeconds = 3.1,
    revealSeconds = 1.9;
  let previous = 0,
    t = 0;
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const disk = document.querySelector(".accretion")!;
  const sound = introSound(overlay, () => t);
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) finish();
    },
    options,
  );

  function draw(now: number) {
    if (previous && lightGraphics && now - previous < 31) {
      frame = requestAnimationFrame(draw);
      return;
    }
    if (previous) t += (now - previous) / 1000;
    t = sound.sync(t);
    previous = now;
    if (t >= inspiralSeconds + revealSeconds) {
      finish();
      return;
    }
    const w = innerWidth,
      h = innerHeight;
    const dpr = Math.min(lightGraphics ? 1 : 1.5, devicePixelRatio);
    if (
      canvas.width !== Math.round(w * dpr) ||
      canvas.height !== Math.round(h * dpr)
    ) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const size = Math.min(w, h);
    const after = (Math.max(0, t - inspiralSeconds) * 1.85) / revealSeconds;
    const reveal = smooth(clamp((after - 0.18) / 1.13));
    // Only the reveal needs the shader position. Read before changing styles.
    const target = after > 0 ? disk.getBoundingClientRect() : null;
    const cx = target ? target.left + target.width * 0.745 : w * 0.5;
    const cy = target ? target.top + target.height * 0.5 : h * 0.47;
    if (after > 1.17)
      overlay.style.opacity = String(1 - smooth(clamp((after - 1.17) / 0.67)));
    // Reveal the real shader from the new horizon outwards.
    if (after > 1.04) {
      const spread = smooth(clamp((after - 1.04) / 0.8));
      const extent = spread * Math.hypot(w, h);
      overlay.style.maskImage =
        "radial-gradient(circle at " +
        cx +
        "px " +
        cy +
        "px,transparent " +
        extent +
        "px,black " +
        (extent + size * 0.32) +
        "px)";
    }
    const x = w * 0.5 + (cx - w * 0.5) * reveal;
    const y = h * 0.47 + (cy - h * 0.47) * reveal;
    const colors = dawn ? dawnColors : nightColors;
    ctx.fillStyle = colors.sky;
    for (const [sx, sy, b] of stars) {
      ctx.globalAlpha = b * 0.78;
      const drift = 1 + t * 0.015 + after * 0.13;
      ctx.fillRect(
        w * (0.5 + (sx - 0.5) * drift),
        h * (0.5 + (sy - 0.5) * drift),
        b * 1.75,
        b * 1.75,
      );
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.28);
    ctx.globalCompositeOperation = "lighter";
    const glow = (
      cx: number,
      cy: number,
      r: number,
      color: string,
      opacity: number,
      stretch = 1,
    ) => {
      // Reuse a radial sprite across the tidal arms instead of rebuilding
      // dozens of gradients every frame.
      let sprite = glows.get(color);
      if (!sprite) {
        sprite = document.createElement("canvas");
        sprite.width = sprite.height = 256;
        const paint = sprite.getContext("2d")!;
        const g = paint.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.13, color);
        g.addColorStop(0.48, color + "38");
        g.addColorStop(1, color + "00");
        paint.fillStyle = g;
        paint.fillRect(0, 0, 256, 256);
        glows.set(color, sprite);
      }
      ctx.globalAlpha = opacity;
      ctx.drawImage(sprite, cx - r, cy - r * stretch, 2 * r, 2 * r * stretch);
      ctx.globalAlpha = 1;
    };
    const p = clamp(t / inspiralSeconds);
    const contact = smooth(clamp((p - 0.91) / 0.09));
    const collapse = smooth(clamp(after / 0.32));
    const radius = size * (0.061 + 0.012 * p);
    const separation =
      size * (0.063 + 0.246 * (1 - p) ** 0.62) * (1 - 0.65 * contact);
    // Kepler-like acceleration, with the last turn stretched out so the
    // two stars make visible contact before the remnant collapses.
    const angle = 0.28 + 8.2 * p + 4.1 * p ** 4 + 6.55 * after;
    const plane = 0.64 - 0.5 * smooth(clamp((after - 0.18) / 1.08));
    glow(0, 0, size * 0.73, "#31468c", 0.3, 0.65);
    // Faster ejecta leave the system. Slower material shears into two
    // luminous tidal arms that gradually flatten into the disk.
    for (let side = 0; side < 2; side++) {
      const phase = angle + Math.PI * side;
      const hue = colors.arms[side];
      const tidal = smooth(clamp((p - 0.45) / 0.55));
      const opacity =
        (0.38 + 0.62 * tidal) * (1 - smooth(clamp((after - 0.5) / 1.13)));
      const base =
        separation + radius * (0.35 + tidal * 0.23) + size * 0.19 * reveal;
      for (let i = 0; i < 34; i += lightGraphics ? 2 : 1) {
        const q = i / 33;
        const a = phase - q * (1.4 + 4 * tidal);
        const dist = base + size * q * (0.05 + 0.28 * tidal);
        glow(
          Math.cos(a) * dist,
          Math.sin(a) * dist * plane,
          size * (0.077 + 0.065 * q),
          hue,
          opacity * (1 - q) * (lightGraphics ? 0.24 : 0.12),
          0.53,
        );
      }
      ctx.fillStyle = colors.dust[side];
      for (const [seed, q, b] of debris) {
        const spread =
          (b - 0.5) * (0.05 + 0.09 * tidal) * Math.sin(seed * 3 + q * 9);
        const a =
          phase -
          q * (1.4 + 4 * tidal) +
          0.065 * Math.cos(seed) +
          0.09 * Math.sin(q * 18 + seed);
        const dist = base + size * (q * (0.05 + 0.28 * tidal) + spread);
        const width = (0.4 + b * b * 1.8) * Math.max(0.6, size / 800);
        ctx.globalAlpha = opacity * (1 - q) * (0.08 + 0.7 * b * b);
        ctx.fillRect(
          Math.cos(a) * dist,
          Math.sin(a) * dist * plane + size * spread * 0.33,
          width,
          width,
        );
      }
    }
    const drawStar = (a: number, blue: boolean) => {
      const depth = Math.sin(a);
      const r = radius * (1 + 0.105 * depth) * (1 - collapse);
      if (r < 0.5) return;
      const cx = separation * Math.cos(a),
        cy = separation * plane * depth;
      const tint = colors.stars[blue ? 0 : 1];
      glow(cx, cy, r * 5.6, tint, 0.54);
      glow(cx, cy, r * 2.3, tint, 0.85);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(cy, cx));
      const stretch = 1 + 0.27 * p ** 6;
      ctx.scale(stretch, 1 / Math.sqrt(stretch));
      ctx.rotate(t * (blue ? 1.6 : -1.25));
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.drawImage(globe, -r, -r, 2 * r, 2 * r);
      ctx.restore();
      glow(cx, cy, r * 3.65, tint, 0.28, 0.054);
    };
    const front = Math.sin(angle) > 0;
    drawStar(angle + (front ? Math.PI : 0), !front);
    drawStar(angle + (front ? 0 : Math.PI), front);
    if (p > 0.92) {
      const flare = smooth(clamp((p - 0.92) / 0.08)) * Math.exp(-after * 4.4);
      glow(0, 0, size * (0.3 + after), colors.flare, flare);
      glow(0, 0, size * 1.28, colors.streak, flare, 0.07);
    }
    if (target) {
      const wave = after ** 0.76;
      for (const [a, speed, b] of debris) {
        const dist = size * wave * (0.14 + speed * 0.85);
        ctx.fillStyle = b > 0.76 ? "#ffe6c7" : "#cddcff";
        ctx.globalAlpha = b * (1 - clamp(after / 1.5));
        ctx.fillRect(
          Math.cos(a) * dist,
          Math.sin(a) * dist * (0.35 + 0.42 * b),
          b * 2.6,
          b * 2.6,
        );
      }
      const hole = smooth(clamp((after - 0.08) / 1.2));
      const r = target.width * 0.1214 * hole;
      if (r > 0) {
        glow(0, 0, r * 2.45, colors.halo, 0.86);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "#010311";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = colors.rim;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.globalCompositeOperation = "lighter";
        // Trace the lensed far side above the shadow before the live shader takes over.
        for (let lane = 0; lane < 14; lane++) {
          ctx.beginPath();
          ctx.ellipse(
            0,
            r * 0.12,
            r * (1.14 + lane * 0.032),
            r * (1.23 + lane * 0.024),
            0,
            Math.PI,
            2 * Math.PI,
          );
          ctx.globalAlpha = (0.09 + 0.16 * Math.cos(lane * 0.5) ** 2) * hole;
          ctx.lineWidth = Math.max(1, r * 0.034);
          ctx.strokeStyle = colors.lane;
          ctx.stroke();
        }
        glow(0, r * 0.1, r * 3.65, colors.disk, 0.82, 0.045);
      }
    }
    ctx.restore();
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}
// Project a turbulent emissive surface onto the visible hemisphere. Cache it
// between replays so only the tidal distortion and orbital motion run each frame.
let surface: HTMLCanvasElement | undefined;
function photosphere() {
  if (surface) return surface;
  const map = document.createElement("canvas");
  map.width = map.height = 256;
  const ctx = map.getContext("2d")!;
  const image = ctx.createImageData(256, 256);
  const noise = Float32Array.from({ length: 65536 }, () => Math.random() - 0.5);
  function sample(x: number, y: number) {
    const a = Math.floor(x),
      b = Math.floor(y);
    const i = ((b & 255) << 8) + (a & 255);
    const dx = x - a,
      dy = y - b;
    return (
      (1 - dy) * ((1 - dx) * noise[i] + dx * noise[(i + 1) & 65535]) +
      dy * ((1 - dx) * noise[(i + 256) & 65535] + dx * noise[(i + 257) & 65535])
    );
  }
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const nx = (x - 127.5) / 127.5,
        ny = (y - 127.5) / 127.5;
      const z2 = 1 - nx * nx - ny * ny;
      if (z2 < 0) continue;
      const z = Math.sqrt(z2);
      const u = 30 * Math.atan2(nx, z),
        v = 30 * Math.asin(ny);
      const warp = sample(u / 6, v / 6) * 5;
      const granules =
        sample(u + warp, v - warp) * 0.22 +
        sample(3 * u, 3 * v) * 0.15 +
        sample(u / 4, v / 4) * 0.13;
      const heat =
        0.27 + 0.69 * Math.pow(z, 0.64) + granules + 0.16 * Math.exp(-z * 18);
      const i = 4 * (y * 256 + x);
      image.data[i] = 272 * heat;
      image.data[i + 1] = 115 + 160 * heat;
      image.data[i + 2] = 210 + 63 * heat;
      image.data[i + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  surface = map;
  return map;
}
