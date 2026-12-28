import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
// Store just the bass attack and decay at 40 Hz, never audio samples.
const pcm = execFileSync(
  process.env.FFMPEG_PATH || "ffmpeg",
  [
    "-v",
    "error",
    "-i",
    "../.portfolio-orbit/ambient.m4a",
    "-ac",
    "1",
    "-af",
    "highpass=f=38,lowpass=f=145,lowpass=f=145",
    "-ar",
    "2000",
    "-f",
    "f32le",
    "-",
  ],
  { maxBuffer: 4 * 1024 * 1024 },
);
const energy = [];
for (let i = 0; i < pcm.length; i += 200) {
  let sum = 0;
  for (let j = i; j < Math.min(i + 200, pcm.length); j += 4)
    sum += pcm.readFloatLE(j) ** 2;
  energy.push(Math.sqrt(sum / 50));
}
const peak =
  energy.toSorted((a, b) => a - b)[Math.floor(energy.length * 0.98)] || 1;
let slow = 0,
  pulse = 0;
const levels = energy.map((rms) => {
  const level = Math.min(1, rms / peak);
  slow += (level - slow) * 0.11;
  pulse = Math.max(
    pulse * 0.82,
    Math.min(1, Math.max(0, level - slow) * 1.8 + level * 0.16),
  );
  return Math.round(Math.sqrt(pulse) * 255);
});
writeFileSync(
  "src/orbit-levels.txt",
  Buffer.from(levels).toString("base64") + "\n",
);
console.log(levels.length, "frames", Math.max(...levels));
