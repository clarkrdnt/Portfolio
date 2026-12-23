// Trace rays from a distant camera in a Schwarzschild spacetime. Distances
// are in horizon radii, with screen distance in units of the shadow radius.
// Equation 8 in https://ebruneton.github.io/black_hole_shader/paper.pdf
// u = 1/r, u'' = 1.5u² - u. Integrate once so the shader only samples a
// texture at the two angles where each ray can cross the disk.
export function traceRays() {
  const width = 1025;
  const height = 513;
  const criticalImpact = Math.sqrt(27 / 4);
  const step = (2 * Math.PI) / (height - 1);
  const paths = new Float32Array(width * height);
  const acceleration = (u: number) => u * (1.5 * u - 1);
  for (let x = 0; x < width; x++) {
    // Concentrate half the samples within two shadow radii; the wider
    // outer interval resolves the long, gently curved edges of the disk.
    const screen = x / (width - 1);
    const impact =
      criticalImpact * (4 * screen + 8 * Math.max(0, screen - 0.5));
    let u = 0;
    let slope = x ? 1 / impact : 0;
    for (let y = 1; y < height; y++) {
      // Midpoint integration. Stop at the horizon or on escape to infinity.
      const mid = u + slope * step * 0.5;
      u += step * (slope + acceleration(u) * step * 0.5);
      slope += step * acceleration(mid);
      if (u <= 0) break;
      paths[y * width + x] = Math.min(1, u);
      if (u >= 1) {
        for (let j = y + 1; j < height; j++) paths[j * width + x] = 1;
        break;
      }
    }
  }
  return { paths, width, height };
}
