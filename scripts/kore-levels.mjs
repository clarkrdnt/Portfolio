// Run after replacing the approved recordings. Requires ffmpeg on PATH.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { voiceEnvelope } from "../src/voice-motion.ts";
import { answers } from "../src/answers.ts";
import { recordingPath } from "../src/kore.ts";
const tracks = {};
for (const id of ["welcome", ...Object.keys(answers)]) {
  if (id === "contact") continue;
  const path = recordingPath(id);
  const samples = execFileSync(
    process.env.FFMPEG_PATH || "ffmpeg",
    [
      "-loglevel",
      "error",
      "-i",
      "public/" + path,
      "-ac",
      "1",
      "-ar",
      "16000",
      "-f",
      "f32le",
      "-",
    ],
    { maxBuffer: 4 * 1024 * 1024 },
  );
  const pcm = new Float32Array(
    samples.buffer,
    samples.byteOffset,
    samples.byteLength / 4,
  );
  const amplitude = voiceEnvelope(pcm, 16000);
  const levels = Buffer.alloc(Math.ceil(pcm.length / 400));
  for (let i = 0; i < levels.length; i++)
    levels[i] = Math.round(amplitude(i / 40) * 255);
  tracks[id] = levels.toString("base64");
}
writeFileSync("src/kore-levels.txt", JSON.stringify(tracks, null, 2) + "\n");
