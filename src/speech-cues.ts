import type { SpokenTopic } from "./kore";
import { answers } from "./answers";

// Seconds from the start of each recording. Match phrase boundaries to
// existing copy so a typo in a cue cannot remove part of the answer.
type Cue = [number, string];
export const cues: Record<SpokenTopic, Cue[]> = {
  projects: [
    [1.5, "campus orders"],
    [4.24, "SafeDegrees"],
    [6.35, "a water"],
    [8.99, "SynithAI"],
    [10.4, "recommends"],
    [12.77, "Which project"],
  ],
  tests: [
    [1.25, "AeroDrop"],
    [2.75, "176"],
    [5.08, "across the app"],
    [7.6, "including"],
    [9.83, "and 34"],
    [12.14, "He also"],
    [14.1, "and user"],
  ],
  qa: [
    [1, "normal"],
    [3.14, "and traces"],
    [4.97, "from the interface"],
    [7.93, "In his"],
    [10.16, "he traced"],
    [12.45, "to an off-screen"],
    [14.48, "All eight"],
  ],
  skills: [
    [1, "React"],
    [3.16, "Flutter"],
    [5.12, "and Node.js"],
    [7.35, "for backend"],
    [8.84, "His testing"],
    [10.92, "Robot Framework"],
  ],
  aero: [
    [1.47, "he helped"],
    [3.67, "for a campus"],
    [5.9, "Students"],
    [8.18, "and track"],
    [10.37, "He also"],
    [12.2, "alpha"],
  ],
  safe: [
    [1.24, "a waterproof"],
    [4.36, "to an ESP32"],
    [6.5, "and a Flutter"],
    [9.26, "Spoken"],
    [11.07, "check the water"],
    [13.86, "He also"],
    [15.94, "and PDF"],
  ],
  synith: [
    [1, "SynithAI"],
    [3.07, "to a Node"],
    [5.9, "helped"],
    [7.91, "and stored"],
    [11.35, "He used"],
    [13.51, "and integrated"],
  ],
  approach: [
    [1, "where software"],
    [3.12, "for the user"],
    [4.55, "He follows"],
    [5.95, "through the interface"],
    [8.75, "makes small"],
    [10.2, "and tests"],
  ],
  goals: [
    [1.22, "how experienced"],
    [2.72, "what to test"],
    [4.06, "and turn"],
  ],
  intro: [
    [1.15, "student in Cebu"],
    [2.6, "who builds"],
    [4.89, "prototypes"],
    [7.23, "and tests"],
    [10.12, "He is looking"],
    [12.74, "in software"],
    [14.23, "QA"],
  ],
  education: [
    [1, "Information"],
    [3.2, "at the University"],
    [4.86, "Lapu-Lapu"],
    [6.34, "He made"],
    [7.9, "in his third year"],
    [9.13, "and expects"],
    [10.87, "in the 2026"],
  ],
  training: [
    [1.4, "in the 14th"],
    [3.85, "His Cisco"],
    [5.3, "networking"],
    [7.03, "wireless"],
    [7.91, "and cybersecurity"],
  ],
  languages: [
    [1.73, "and lists"],
    [3.77, "on his"],
  ],
  ojt: [
    [1, "software development"],
    [2.83, "QA"],
    [4.5, "He is based"],
    [6.62, "and is open"],
    [8.83, "hybrid"],
    [10.63, "Contact him"],
    [12.3, "dates and"],
  ],
  resume: [
    [1.65, "covers"],
    [3, "skills"],
    [3.44, "project contributions"],
  ],
  unknown: [
    [1.64, "in his"],
    [2.96, "I can help"],
    [4.87, "skills"],
    [6.37, "or you"],
  ],
};
export function phrases(id: SpokenTopic) {
  const text = answers[id][0]
    .replace("in Clark’s", "in his")
    .replace("Clark’s", "His")
    .replace(/^Clark\b/, "He")
    .replaceAll("Clark", "he")
    .replaceAll("He’s", "He is");
  const parts: { start: number; text: string }[] = [];
  let index = 0,
    start = 0;
  for (const [at, token] of cues[id]) {
    const next = text.indexOf(token, index + 1);
    if (next < 0) continue;
    parts.push({ start, text: text.slice(index, next) });
    start = at;
    index = next;
  }
  parts.push({ start, text: text.slice(index) });
  return parts;
}
