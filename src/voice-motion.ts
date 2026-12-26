// Reduce speech to 25 ms RMS windows once. Sampling the player's clock
// keeps pauses, seeking and dropped frames in sync without rerouting sound.
export function voiceEnvelope(pcm: Float32Array, rate: number) {
  const step = Math.round(rate / 40);
  const levels = new Float32Array(Math.ceil(pcm.length / step));
  for (let i = 0; i < levels.length; i++) {
    const start = i * step,
      end = Math.min(start + step, pcm.length);
    let sum = 0;
    for (let j = start; j < end; j++) sum += pcm[j] * pcm[j];
    const rms = Math.sqrt(sum / (end - start));
    levels[i] = Math.min(1, Math.sqrt(Math.max(0, rms - 0.004) * 5.8));
  }
  return (seconds: number) => levels[Math.floor((seconds * rate) / step)] ?? 0;
}

const envelopes = new WeakMap<Blob, Promise<(seconds: number) => number>>();
export function analyzeVoice(clip: Blob) {
  let cached = envelopes.get(clip);
  if (!cached) {
    cached = clip
      .arrayBuffer()
      .then(async (bytes) => {
        const context = new OfflineAudioContext(1, 1, 16000);
        const audio = await context.decodeAudioData(bytes);
        return voiceEnvelope(audio.getChannelData(0), audio.sampleRate);
      })
      .catch(() => () => 0);
    envelopes.set(clip, cached);
  }
  return cached;
}
