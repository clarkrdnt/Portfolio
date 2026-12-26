import test from "node:test";
import assert from "node:assert/strict";
import { voiceEnvelope } from "../src/voice-motion.ts";

test("a quiet passage, syllables and a pause produce different levels at playback time", () => {
  for (const rate of [16000, 24000, 44100]) {
    const samples = new Float32Array(rate);
    for (let i = 0; i < rate; i++) {
      const t = i / rate;
      samples[i] =
        (t < 0.25 ? 0.001 : t < 0.5 ? 0.045 : t < 0.75 ? 0.22 : 0) *
        Math.sin(2 * Math.PI * 220 * t);
    }
    const energy = voiceEnvelope(samples, rate);
    assert.equal(energy(0.1), 0);
    assert.ok(energy(0.4) > 0.15);
    assert.ok(energy(0.6) > energy(0.4) + 0.25 && energy(0.6) <= 1);
    assert.equal(energy(0.94), 0);
    assert.equal(energy(1.1), 0);
    assert.equal(energy(0.1), 0);
  }
});
