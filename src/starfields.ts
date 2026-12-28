// A face-on star field is painted once. Its orbital plane tilts separately
// so the arms can turn without rotating the viewing angle.
const shapes = [
  // arms, inclination scale, orientation, outer light, inner light
  [2, 0.83, -28, "#8cbcff", "#ffda98"],
  [4, 0.23, 22, "#ffad79", "#ffe5bd"],
  [2, 0.68, -36, "#db95ff", "#ffae87"],
  [0, 0.72, 36, "#7de5ff", "#abe5ff"],
  [3, 0.5, 21, "#fca2c2", "#ffcb91"],
  [5, 0.18, -24, "#99b6ff", "#ffebcf"],
  [3, 0.91, 46, "#bf9bff", "#ffd8b7"],
  [4, 0.82, 18, "#77cfff", "#ffe1ac"],
  [2, 0.27, -31, "#ff9777", "#ffdda8"],
  [2, 0.52, -27, "#ffb5e2", "#ffe6b9"],
  [0, 0.62, -47, "#ffb794", "#dcdcff"],
] as const;

function paint(index: number) {
  const [arms, tilt, angle, outer, inner] = shapes[index];
  let seed = (index + 1) * 941;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const scatter = () => random() + random() + random() - 1.5;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = innerWidth < 760 ? 224 : 352;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const scale = canvas.width / 320;
  ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
  ctx.globalCompositeOperation = "lighter";
  function light(
    x: number,
    y: number,
    r: number,
    color: string,
    strength: number,
  ) {
    const gradient = ctx!.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.36, color + "62");
    gradient.addColorStop(1, color + "00");
    ctx!.fillStyle = gradient;
    ctx!.globalAlpha = strength;
    ctx!.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  light(0, 0, 149, outer, 0.24);
  light(0, 0, 82, inner, 0.3);
  for (let i = 0; i < 4200; i++) {
    const r = arms ? 6 + random() * 131 : 92 + scatter() * 21;
    const diffuse = random() < 0.25;
    const phi =
      diffuse || !arms
        ? random() * Math.PI * 2
        : ((i % arms) * Math.PI * 2) / arms +
          Math.log(1 + r / 26) * (index % 2 ? 3.2 : -3.4) +
          scatter() * 0.32 +
          0.08 * Math.sin(r / 9 + index);
    const spread = diffuse ? 17 : 5 + r * 0.045;
    const x = Math.cos(phi) * r + scatter() * spread,
      y = Math.sin(phi) * r + scatter() * spread;
    const fade =
      (0.48 + Math.min(1, r / 55) * 0.52) *
      Math.max(0, Math.min(1, (149 - r) / 47)) *
      (diffuse ? 0.4 : 1);
    const color = random() < 0.12 ? "#fff1d9" : r < 45 ? inner : outer;
    if (i % 9 === 0) light(x, y, 8 + random() * 20, color, 0.093 * fade);
    const size = 0.5 + random() ** 4 * 2;
    ctx.globalAlpha = fade * (0.1 + 0.53 * random());
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
    if (i % 51 === 0) light(x, y, 5, color, 0.54 * fade);
  }
  light(0, 0, 39, inner, 0.9);
  light(0, 0, 18, "#fffcea", 1);
  const disk = document.createElement("span");
  disk.className = "spiral";
  disk.style.transform = "rotate(" + angle + "deg) scaleY(" + tilt + ")";
  disk.append(canvas);
  return disk;
}

export function fillSky(sky: HTMLElement) {
  const buttons = sky.querySelectorAll<HTMLButtonElement>(".island");
  let index = 0;
  function draw() {
    if (sky.hidden || index >= buttons.length) return;
    const button = buttons[index];
    if (!button.querySelector("canvas")) {
      const disk = paint(index);
      if (!disk) return;
      button.style.setProperty("--light", shapes[index][3]);
      button.style.setProperty("--turn", 26 + index * 3 + "s");
      button.append(disk);
    }
    index++;
    if (index < buttons.length) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
