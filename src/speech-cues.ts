import type { SpokenTopic } from "./kore";
import { answers } from "./answers";

// Seconds from the start of each recording. Match phrase boundaries to
// existing copy so a typo in a cue cannot remove part of the answer.
type Cue = [number, string];
export const cues: Record<SpokenTopic, Cue[]> = {
  projects: [
    [1.25, "campus orders"],
    [3.91, "SafeDegrees"],
    [5.36, "a water"],
    [8.34, "SynithAI"],
    [9.68, "recommends"],
    [12.08, "Which project"],
  ],
  tests: [
    [1.16, "AeroDrop"],
    [2.95, "176"],
    [6.45, "across the app"],
    [8.75, "including"],
    [12.07, "and 34"],
    [14.78, "He also"],
    [16.71, "and user"],
  ],
  qa: [
    [0.68, "normal"],
    [2.86, "and traces"],
    [4.15, "from the interface"],
    [7.42, "In his"],
    [10.03, "he traced"],
    [12.01, "to an off-screen"],
    [14.1, "All eight"],
  ],
  skills: [
    [0.77, "React"],
    [3.38, "Flutter"],
    [6.26, "and Node.js"],
    [8.94, "for backend"],
    [10.65, "His testing"],
    [13.4, "Robot Framework"],
  ],
  aero: [
    [1.5, "he helped"],
    [4.16, "for a campus"],
    [6.57, "Students"],
    [9.06, "and track"],
    [11.28, "He also"],
    [13.76, "alpha"],
  ],
  safe: [
    [1.01, "a waterproof"],
    [5.17, "to an ESP32"],
    [7.42, "and a Flutter"],
    [10.87, "Spoken"],
    [13.6, "check the water"],
    [16.16, "He also"],
    [18.51, "and PDF"],
  ],
  synith: [
    [0.99, "SynithAI"],
    [3.28, "to a Node"],
    [6.58, "helped"],
    [8.41, "and stored"],
    [12.01, "He used"],
    [14.76, "and integrated"],
  ],
  approach: [
    [0.84, "where software"],
    [2.77, "for the user"],
    [4.47, "He follows"],
    [5.66, "through the interface"],
    [9.35, "makes small"],
    [11.02, "and tests"],
  ],
  goals: [
    [1.15, "how experienced"],
    [3.2, "what to test"],
    [4.74, "and turn"],
  ],
  intro: [
    [2.1, "student in Cebu"],
    [3.85, "who builds"],
    [6.49, "prototypes"],
    [9.02, "and tests"],
    [11.52, "He is looking"],
    [14.11, "in software"],
    [15.79, "QA"],
  ],
  education: [
    [0.83, "Information"],
    [2.39, "at the University"],
    [4.61, "Lapu-Lapu"],
    [7.11, "He made"],
    [8.49, "in his third year"],
    [9.81, "and expects"],
    [11.33, "in the 2026"],
  ],
  training: [
    [1.17, "in the 14th"],
    [5.11, "His Cisco"],
    [6.54, "networking"],
    [9.59, "wireless"],
    [11.28, "and cybersecurity"],
  ],
  languages: [
    [2.31, "and lists"],
    [4.63, "on his"],
  ],
  ojt: [
    [0.86, "software development"],
    [2.38, "QA"],
    [5.29, "He is based"],
    [7.61, "and is open"],
    [9.3, "hybrid"],
    [11.29, "Contact him"],
    [13.29, "dates and"],
  ],
  resume: [
    [1.13, "covers"],
    [2.9, "skills"],
    [3.93, "project contributions"],
  ],
  unknown: [
    [1.63, "in his"],
    [3.33, "I can help"],
    [5.48, "skills"],
    [8.44, "or you"],
  ],
};
// Each answer is a single Kore take. The offset marks the first word after the opening.
const openings: Record<SpokenTopic, [string, number]> = {
  intro: ["You seek the one behind this little universe.", 4.08],
  projects: ["I see three works in his orbit.", 3.03],
  aero: ["Follow the path of the drone.", 3.39],
  tests: ["Even flight must face a trial.", 3.33],
  qa: ["The smallest fault can alter a path.", 3.78],
  skills: ["Behold the tools of his craft.", 2.97],
  safe: ["Even water can speak a warning.", 3.14],
  synith: ["Here, a mood becomes music.", 3.62],
  education: ["Turn your gaze to Cebu.", 2.56],
  training: ["These are the trials he has undertaken.", 3.63],
  ojt: ["His next chapter is unwritten.", 2.7],
  resume: ["I hold a record of his journey.", 2.49],
  approach: ["Look where the path grows difficult.", 3.16],
  goals: ["He seeks the wisdom of those who came before.", 3.64],
  languages: ["You ask in which tongues he speaks.", 3.3],
  unknown: ["Even my sight has limits.", 2.75],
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
  const [opening, offset] = openings[id];
  return [
    { start: 0, text: opening + " " },
    ...parts.map((part) => ({ ...part, start: part.start + offset })),
  ];
}
