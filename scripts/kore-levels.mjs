// Run after replacing the approved recording. Requires ffmpeg on PATH.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { voiceEnvelope } from "../src/voice-motion.ts";

const samples = execFileSync(process.env.FFMPEG_PATH || "ffmpeg", [
  "-loglevel",
  "error",
  "-i",
  "public/kore-aerodrop-tests.mp3",
  "-ac",
  "1",
  "-ar",
  "16000",
  "-f",
  "f32le",
  "-",
]);
const pcm = new Float32Array(
  samples.buffer,
  samples.byteOffset,
  samples.byteLength / 4,
);
const amplitude = voiceEnvelope(pcm, 16000);
const levels = Buffer.alloc(Math.ceil(pcm.length / 400));
for (let i = 0; i < levels.length; i++)
  levels[i] = Math.round(amplitude(i / 40) * 255);
writeFileSync("src/kore-levels.txt", levels.toString("base64") + "\n");
