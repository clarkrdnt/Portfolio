// Cache the fine spiral structure in its own orbital plane. Tilting the
// projection after rotation keeps the elliptical silhouette fixed on screen.
export function starField() {
  const layer = document.createElement("canvas");
  layer.width = layer.height = 1500;
  const ctx = layer.getContext("2d");
  if (!ctx) return null;
  ctx.translate(750, 750);
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 680);
  glow.addColorStop(0, "#fffaff");
  glow.addColorStop(0.028, "#dfdcffd4");
  glow.addColorStop(0.08, "#7d89fbad");
  glow.addColorStop(0.25, "#5551c555");
  glow.addColorStop(0.67, "#25298425");
  glow.addColorStop(1, "#25298400");
  ctx.fillStyle = glow;
  ctx.fillRect(-680, -680, 1360, 1360);
  const jitter = () => Math.random() + Math.random() + Math.random() - 1.5;
  for (let i = 0; i < 26000; i++) {
    const r = Math.random() ** 1.6;
    const t = ((i % 3) * Math.PI * 2) / 3 + 6 * Math.sqrt(r) + jitter() * 0.44;
    const x = r * Math.cos(t) * 650 + jitter() * 55;
    const y = r * Math.sin(t) * 650 + jitter() * 66;
    const size = Math.random() ** 6 * 2.7 + 0.6;
    ctx.fillStyle = i % 5 ? "#91aeff" : "#d89dff";
    ctx.globalAlpha = (1 - r) * (0.16 + Math.random() * 0.76);
    ctx.fillRect(x, y, size, size * 1.85);
    if (i % 6 === 0) {
      ctx.globalAlpha *= 0.02;
      ctx.beginPath();
      ctx.arc(x, y, size * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return layer;
}

export function startGalaxy(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};
  canvas.width = 1500;
  canvas.height = 790;
  let field: HTMLCanvasElement | null = null;
  let visible = false,
    frame = 0,
    elapsed = 0,
    previous = 0;
  // Individual foreground stars travel faster near the core.
  const stars = Array.from({ length: 650 }, () => {
    const radius = 0.065 + Math.random() ** 1.5 * 0.87;
    return {
      radius: radius * 655,
      phase: Math.random() * Math.PI * 2,
      speed: 0.18 + 0.48 * (1 - radius) ** 2,
      size: 0.75 + Math.random() ** 4 * 2.25,
      brightness: (1 - radius) * (0.3 + 0.65 * Math.random()),
    };
  });
  function draw() {
    if (!field || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(750, 395);
    ctx.scale(1, 0.52);
    ctx.rotate(-elapsed * 0.145);
    ctx.drawImage(field, -750, -750);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#d8e9ff";
    for (const star of stars) {
      const angle = star.phase - elapsed * star.speed;
      const x = 750 + Math.cos(angle) * star.radius;
      const y = 395 + Math.sin(angle) * star.radius * 0.52;
      ctx.globalAlpha = star.brightness * (0.76 + 0.24 * Math.sin(angle * 5));
      ctx.fillRect(x, y, star.size, star.size);
    }
    ctx.restore();
  }
  function animate(now: number) {
    frame = requestAnimationFrame(animate);
    if (now - previous < 1000 / 32) return;
    elapsed += Math.min(60, now - previous) / 1000;
    previous = now;
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (
      visible &&
      field &&
      !document.hidden &&
      !document.documentElement.classList.contains("paused")
    ) {
      previous = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !field) {
      field = starField();
      draw();
    }
    sync();
  }).observe(canvas);
  document.addEventListener("visibilitychange", sync);
  return sync;
}
