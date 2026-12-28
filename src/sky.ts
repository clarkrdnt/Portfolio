import { dawn } from "./theme";
import { lightGraphics } from "./quality";
import { createProgram } from "./program";

const vertex = `#version 300 es
  layout(location = 0) in vec3 position;
  uniform float time, ratio;
  uniform vec2 projection;
  uniform vec3 camera;
  uniform vec2 rotation;
  out float shine;
  void main() {
    mat2 spin = mat2(rotation.x, rotation.y, -rotation.y, rotation.x);
    vec2 xy = spin * position.xy - camera.xy;
    float depth = camera.z - position.z;
    gl_Position = vec4(projection * xy, 0., depth);
    gl_PointSize = ratio * (1. + 11. / depth);
    shine = .53 + .33 * sin(position.x * 100. + time * 1.3);
  }`;

const fragment = `#version 300 es
  precision highp float;
  uniform bool dawn;
  in float shine;
  out vec4 color;
  void main() {
    float d = length(gl_PointCoord - .5);
    color = vec4(dawn ? vec3(.16,.26,.56) : vec3(.73,.83,1.), (1. - smoothstep(0., .5, d)) * shine);
  }`;

// One static point buffer. Only the camera, rotation and time vary per frame.
export function startSky(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
) {
  const points = new Float32Array((lightGraphics ? 600 : 1400) * 3);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = (Math.random() - 0.5) * 22;
    points[i + 1] = (Math.random() - 0.5) * 12;
    points[i + 2] = -3 - Math.random() * 11;
  }
  const host = canvas.parentElement!;
  const sky = host.querySelector<HTMLElement>(".sky")!;
  const focalLength = 1 / Math.tan((25 * Math.PI) / 180); // 50° vertical field of view
  let x = 0,
    y = 0,
    cameraX = 0,
    cameraY = 0;
  let elapsed = 0,
    previous = 0,
    frame = 0;
  let visible = false;
  let draw: (() => void) | undefined;
  let generation = 0;

  async function initialize() {
    const current = ++generation;
    const program = await createProgram(gl, vertex, fragment);
    if (!program || current !== generation) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
    const daylight = gl.getUniformLocation(program, "dawn");
    const time = gl.getUniformLocation(program, "time");
    const camera = gl.getUniformLocation(program, "camera");
    const rotation = gl.getUniformLocation(program, "rotation");
    const ratio = gl.getUniformLocation(program, "ratio");
    const projection = gl.getUniformLocation(program, "projection");
    draw = () => {
      const angle = elapsed * 0.007;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1i(daylight, Number(dawn));
      gl.uniform1f(time, elapsed);
      gl.uniform3f(camera, cameraX, cameraY, -scrollY * 0.001);
      gl.uniform2f(rotation, Math.cos(angle), Math.sin(angle));
      gl.drawArrays(gl.POINTS, 0, points.length / 3);
    };
    resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      const scale = Math.min(devicePixelRatio, lightGraphics ? 1 : 1.5);
      canvas.width = Math.floor(w * scale);
      canvas.height = Math.floor(h * scale);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(ratio, scale);
      gl.uniform2f(projection, (focalLength * h) / w, focalLength);
      draw?.();
    };
    resize();
    sync();
  }

  let resize: (() => void) | undefined;
  new ResizeObserver(() => resize?.()).observe(host);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    generation++;
    draw = resize = undefined;
    sync();
  });
  canvas.addEventListener("webglcontextrestored", initialize);
  void initialize();
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || !visible) return;
    x = (e.clientX / innerWidth - 0.5) * 0.48;
    y = (0.5 - e.clientY / innerHeight) * 0.36;
  });
  function render(now: number) {
    frame = requestAnimationFrame(render);
    const dt = Math.min((now - previous) / 1000, 0.05);
    if (dt < 1 / (lightGraphics ? 32 : 62)) return;
    previous = now;
    elapsed += dt;
    const follow = 1 - Math.exp(-5 * dt);
    cameraX += (x - cameraX) * follow;
    // The nearer stars cross the viewport faster during a scroll.
    cameraY += (y - scrollY * 0.00042 - cameraY) * follow;
    sky.style.transform = `translate3d(${-cameraX * 32}px,${cameraY * 32 + scrollY * 0.07}px,0) scale(1.026)`;
    draw?.();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (
      draw &&
      visible &&
      !document.hidden &&
      !document.documentElement.classList.contains("paused")
    ) {
      frame = requestAnimationFrame(render);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(host);
  document.addEventListener("palettechange", () => draw?.());
  document.addEventListener("visibilitychange", sync);
  return sync;
}
