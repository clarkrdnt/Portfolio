// One hero, one assistant. Read the assistant's smoothed recording levels
// by reference so the two disks can't run on independent speech clocks.
const mood = new Float32Array(4);
const transient = new Float32Array([1, 0, 0]);
// Position in projected disk radii, brightness, and stored interaction energy.
const encounter = new Float32Array(4);
let assistant: Float32Array | undefined;
let holding = false,
  turning = 0,
  charge = 0,
  wave = 1,
  clock = 0;
let nextStar = 4,
  cycle = 0;

export const heroLight = {
  mood,
  transient,
  encounter,
  connect(levels?: Float32Array) {
    assistant = levels;
    if (levels) wave = 0;
  },
  press() {
    holding = true;
  },
  turn(speed: number) {
    turning = Math.max(turning, Math.min(1, speed / 260));
    holding = false;
  },
  release(tap: boolean) {
    if (tap && holding) wave = 0;
    holding = false;
  },
  rest() {
    holding = false;
    turning = charge = 0;
    wave = 1;
    mood.fill(0);
    transient[0] = 1;
    encounter.fill(0);
  },
  advance(dt: number, position: Float32Array) {
    clock += dt;
    charge +=
      ((holding ? 1 : 0) - charge) * (1 - Math.exp(-dt * (holding ? 2.1 : 4)));
    turning *= Math.exp(-dt * 3.8);
    const energy = Math.max(charge, turning);
    encounter[3] = energy;
    // A single orbit accelerates into the shadow, once every 16-24s.
    const t = (clock - nextStar) / 3.8;
    if (t >= 1) {
      nextStar += 20 + 4 * Math.sin(++cycle * 2.4);
      encounter[2] = 0;
      if (wave === 1) wave = 0;
    } else if (t >= 0) {
      const radius = 2.04 - 1.1 * t * t;
      const angle = 2.68 + 4.3 * t + 4.9 * t * t;
      encounter[0] = radius * Math.cos(angle);
      encounter[1] = radius * Math.sin(angle);
      encounter[2] = Math.min(1, t * 6, (1 - t) * 18);
    }
    wave = Math.min(1, wave + dt / 0.88);
    transient[0] = wave;
    transient[2] = clock;
    const dx = (position[0] * 1672 - 1245) / 203;
    const dy = (position[1] * 941 - 470) / 203;
    const hover = position[2] * Math.exp(-0.32 * (dx * dx + dy * dy));
    mood[0] = Math.max(hover, energy);
    mood[1] = assistant?.[1] ?? 0;
    mood[2] = Math.max(
      hover * 0.68,
      energy * 0.78,
      (assistant?.[2] ?? 0) * 0.52,
    );
    mood[3] = (assistant?.[3] ?? 0) * 0.32;
    // Advance phase continuously, even when a drag or a flare ends.
    return dt * (1 + 0.055 * Math.sin(clock * 0.78) + energy * 0.44);
  },
};
