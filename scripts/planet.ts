// Artwork source for public/saturn.webp.

// Render the ring plane, sphere and satellite once at texture resolution.
// Projecting the ring onto the same depth axis lets its far side pass behind the planet.
export function paintPlanet(canvas: HTMLCanvasElement) {
  canvas.width = 580;
  canvas.height = 300;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const pixels = image.data;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const u = (x - 290) / 112,
        v = (y - 150) / 112;
      const radius = Math.hypot(u, v);
      const ring = Math.hypot(u, v / 0.22);
      const i = (y * canvas.width + x) * 4;
      const satellite = Math.hypot(u - 1.72, v + 0.62) < 0.138;
      const sphere = radius <= 1 || satellite;
      if (sphere) {
        const nx = satellite ? (u - 1.72) / 0.138 : u;
        const ny = satellite ? (v + 0.62) / 0.138 : v;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const light = Math.max(0, 0.71 * nx - 0.66 * ny - 0.24 * nz);
        const rim = Math.pow(1 - nz, 2) * (0.15 + light);
        const latitude = 0.975 * ny + 0.22 * nz;
        const bands = satellite
          ? 0.8 + Math.random() * 0.2
          : 0.85 +
            0.08 * Math.cos(latitude * 27) +
            0.055 * Math.sin(latitude * 83) +
            0.04 * Math.sin(latitude * 170);
        const shade = light ** 0.75 * bands;
        pixels[i] = 5 + shade * 178 + rim * 123;
        pixels[i + 1] = 10 + shade * 208 + rim * 144;
        pixels[i + 2] = 23 + shade * 245 + rim * 195;
        pixels[i + 3] = 255;
      }
      if (ring > 1.21 && ring < 2.42 && (v > 0 || !sphere)) {
        const gap = ring > 1.89 && ring < 1.97;
        const bands =
          0.7 + 0.18 * Math.sin(52 * ring) + 0.09 * Math.sin(172 * ring);
        const sun = u < 0 && v < 0 && Math.abs(v) < 0.19 ? 0.18 : 1;
        const density = gap
          ? 0.05
          : ring < 1.4
            ? 0.22
            : ring > 2.27
              ? 0.18
              : 0.83;
        const opacity = sun * density * bands;
        const a = sphere ? opacity : 1;
        pixels[i] = pixels[i] * (1 - a) + a * 165;
        pixels[i + 1] = pixels[i + 1] * (1 - a) + a * 197;
        pixels[i + 2] = pixels[i + 2] * (1 - a) + a * 245;
        if (!sphere) pixels[i + 3] = 255 * opacity;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
