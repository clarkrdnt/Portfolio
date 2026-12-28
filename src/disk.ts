import { dawn } from "./theme";
import { orbitPulse } from "./orbit-music";
import { heroLight } from "./hero-light";
import lighting from "./assistant.frag?raw";
import { createProgram } from "./program";
import { lightGraphics, compactView } from "./quality";
import { traceRays } from "./rays";
import fragment from "./disk.frag?raw";

const vertex = `#version 300 es
out vec2 uv;
void main() {
    uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
    gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`;

export async function setup(
  gl: WebGL2RenderingContext,
  scene?: { mood: Float32Array; transient: Float32Array },
) {
  const source = fragment.replace("// DISK_LIGHTING", lighting);
  const program = await createProgram(gl, vertex, source);
  if (!program) return null;
  const bass = gl.getUniformLocation(program, "bass");
  const daylight = gl.getUniformLocation(program, "dawn");
  const time = gl.getUniformLocation(program, "time");
  gl.uniform1i(gl.getUniformLocation(program, "compact"), Number(!!scene));

  // Seed once for repeatable detail without rebuilding noise every frame.
  let seed = 43;
  const noise = new Uint8Array(64 * 256);
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = seed >>> 24;
  }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R8,
    64,
    256,
    0,
    gl.RED,
    gl.UNSIGNED_BYTE,
    noise,
  );
  // Filter the thin, foreshortened streams at the front of the disk.
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    gl.LINEAR_MIPMAP_LINEAR,
  );
  const { paths, width, height } = traceRays();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.R16F,
    width,
    height,
    0,
    gl.RED,
    gl.FLOAT,
    paths,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(gl.getUniformLocation(program, "rays"), 1);
  const mood = gl.getUniformLocation(program, "mood");
  const transient = gl.getUniformLocation(program, "transient");
  const encounter = gl.getUniformLocation(program, "encounter");
  const state = scene ?? heroLight;
  const cursor = gl.getUniformLocation(program, "cursor");
  const inclination = gl.getUniformLocation(program, "inclination");
  return (elapsed: number, position: Float32Array, degrees: number) => {
    gl.uniform1f(inclination, ((degrees % 360) * Math.PI) / 180);
    gl.uniform3fv(cursor, position);
    gl.uniform4fv(mood, state.mood);
    gl.uniform3fv(transient, state.transient);
    if (!scene) gl.uniform4fv(encounter, heroLight.encounter);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(
      bass,
      scene || document.documentElement.classList.contains("paused")
        ? 0
        : orbitPulse(),
    );
    gl.uniform1i(daylight, Number(dawn));
    gl.uniform1f(time, elapsed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// The static sky remains visible if a WebGL context is unavailable.
export function startDisk(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) return () => {};
  let draw: Awaited<ReturnType<typeof setup>> = null;
  let generation = 0;
  let visible = false,
    frame = 0,
    last = 0,
    elapsed = 0;
  const position = new Float32Array([0.74, 0.5, 0]);
  const target = position.slice();
  const hero = canvas.closest("section")!;
  const controls = hero.querySelector<HTMLElement>(".orbit")!;
  const angle = controls.querySelector<HTMLInputElement>("input")!;
  const handle = controls.querySelector<HTMLElement>(".orbit-surface")!;
  const value = controls.querySelector<HTMLElement>(".degrees")!;
  function changeAngle() {
    value.textContent = angle.value + "°";
    angle.setAttribute("aria-valuetext", angle.value + " degrees");
    // Manual input still works on a frozen frame.
    if (!frame) draw?.(elapsed, position, angle.valueAsNumber);
  }
  angle.oninput = changeAngle;
  const reset = controls.querySelector("button")!;
  function resetAngle() {
    if (angle.value === angle.defaultValue) return;
    angle.value = angle.defaultValue;
    changeAngle();
  }
  reset.onclick = resetAngle;
  // Chrome can suppress the click immediately after a fast touch orbit.
  reset.onpointerup = (event) => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (reset.contains(hit)) resetAngle();
  };
  let dragStart = 0,
    initialAngle = 0;
  let lastTurn = 0;
  function point(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    target[0] = (e.clientX - rect.left) / rect.width;
    target[1] = (rect.bottom - e.clientY) / rect.height;
    target[2] = 1;
  }
  function finish(e: PointerEvent) {
    if (!e.isPrimary) return;
    heroLight.release(e.type === "pointerup" && !!frame);
    if (e.pointerType !== "mouse") target[2] = 0;
  }
  handle.onpointerup =
    handle.onpointercancel =
    handle.onlostpointercapture =
      finish;
  handle.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    handle.setPointerCapture(e.pointerId);
    if (frame) {
      point(e);
      heroLight.press();
    }
    lastTurn = e.timeStamp;
    dragStart = e.clientX;
    initialAngle = angle.valueAsNumber;
  };
  handle.onpointermove = (e) => {
    if (!e.isPrimary || !handle.hasPointerCapture(e.pointerId)) return;
    const fraction = (e.clientX - dragStart) / handle.clientWidth;
    const turn = Math.round(initialAngle + fraction * 360);
    if (
      Math.abs(e.clientX - dragStart) < 4 &&
      angle.valueAsNumber === initialAngle
    )
      return;
    if (frame) {
      const delta = Math.abs((turn - angle.valueAsNumber) % 360);
      heroLight.turn(
        (Math.min(delta, 360 - delta) * 1000) /
          Math.max(12, e.timeStamp - lastTurn),
      );
      lastTurn = e.timeStamp;
      if (e.pointerType !== "mouse") point(e);
    }
    rotateTo(turn);
  };
  function rotateTo(turn: number) {
    angle.value = String(turn === 360 ? 360 : ((turn % 360) + 360) % 360);
    changeAngle();
  }
  // Only intercept vertical wheel movement on the disk or its slider.
  // Accumulate trackpad fractions so small movements don't get lost.
  let remainder = 0;
  controls.addEventListener(
    "wheel",
    (e) => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey ||
        !e.cancelable ||
        Math.abs(e.deltaY) <= Math.abs(e.deltaX)
      )
        return;
      if (e.target !== handle && e.target !== angle) return;
      e.preventDefault();
      const unit =
        e.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 32
          : e.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? 240
            : 1;
      remainder += Math.max(-24, Math.min(24, (e.deltaY * unit) / 10));
      const steps = Math.trunc(remainder);
      if (!steps) return;
      remainder -= steps;
      if (frame) heroLight.turn(Math.abs(steps) * 12);
      rotateTo(angle.valueAsNumber + steps);
    },
    { passive: false },
  );
  hero.addEventListener("pointermove", (event) => {
    if (
      event.pointerType !== "mouse" ||
      !visible ||
      document.documentElement.classList.contains("paused")
    )
      return;
    point(event);
  });
  hero.addEventListener("pointerleave", () => {
    target[2] = 0;
  });
  function animate(now: number) {
    frame = requestAnimationFrame(animate);
    if (now - last < 1000 / (lightGraphics ? 32 : 62)) return;
    const dt = Math.min(now - last, 65) / 1000;
    elapsed += heroLight.advance(dt, position);
    for (let i = 0; i < 3; i++)
      position[i] += (target[i] - position[i]) * (1 - Math.exp(-9 * dt));
    last = now;
    draw?.(elapsed, position, angle.valueAsNumber);
  }
  // On phones the chat covers the hero. Render just the foreground disk
  // until the panel minimizes or closes, then resume the hero from its last frame.

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (
      draw &&
      visible &&
      !document.hidden &&
      !(
        (lightGraphics || compactView.matches) &&
        document.querySelector("dialog.unknown[open]:not([data-mini])")
      ) &&
      !document.documentElement.classList.contains("paused")
    )
      frame = requestAnimationFrame(animate);
    else {
      heroLight.rest();
      target[2] = position[2] = 0;
    }
  }
  new ResizeObserver(() => {
    const width = Math.min(
      lightGraphics
        ? 840
        : matchMedia("(max-width: 760px)").matches
          ? 1120
          : 1672,
      Math.round(canvas.clientWidth * devicePixelRatio),
    );
    if (!width) return;
    canvas.width = width;
    canvas.height = Math.round((width * 941) / 1672);
    draw?.(elapsed, position, angle.valueAsNumber);
    canvas.classList.toggle("ready", !!draw);
    controls.hidden = !draw;
  }).observe(canvas);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    canvas.classList.remove("ready");
    controls.hidden = true;
    generation++;
    draw = null;
    sync();
  });
  async function initialize() {
    const current = ++generation;
    const render = await setup(gl!);
    if (current !== generation) return;
    draw = render;
    canvas.classList.toggle("ready", !!draw);
    controls.hidden = !draw;
    draw?.(elapsed, position, angle.valueAsNumber);
    sync();
  }
  void initialize();
  canvas.addEventListener("webglcontextrestored", initialize);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas.parentElement!);
  document.addEventListener("palettechange", () =>
    draw?.(elapsed, position, angle.valueAsNumber),
  );
  document.addEventListener("visibilitychange", sync);
  compactView.addEventListener("change", sync);
  return sync;
}
