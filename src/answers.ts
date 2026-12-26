export const answers = {
  intro: [
    "Clark is a BSIT student in Cebu who builds web and mobile apps, prototypes connected devices, and tests how they work together. He’s looking for an OJT placement in software development, QA or IT.",
    "about",
  ],
  skills: [
    "Clark uses React and TypeScript for the web, Flutter and Dart for mobile, and Node.js and PostgreSQL for backend work. His testing tools include Playwright, Robot Framework and SeleniumLibrary.",
    "skills",
  ],
  projects: [
    "AeroDrop handles campus orders and drone deliveries. SafeDegrees pairs a water temperature sensor with a mobile app. SynithAI recommends music by mood. Which project would you like to explore?",
    "projects",
  ],
  aero: [
    "On AeroDrop, Clark helped build Flutter account features for a campus ordering app. Students can select a drop zone and track a drone delivery. He also contributed to automated, alpha and acceptance testing.",
    "aero",
  ],
  tests: [
    "Clark contributed to AeroDrop’s team suite of 176 automated tests across the app and website, including 142 unit tests and 34 integration tests. He also took part in alpha and user acceptance testing.",
    "aero",
  ],
  qa: [
    "Clark checks normal and invalid inputs and traces issues from the interface to the data or device. In his portfolio QA report, he traced a failed swipe test to an off-screen photo. All eight checks passed after the layout fix.",
    "qa",
  ],
  safe: [
    "Clark connected a waterproof DS18B20 sensor to an ESP32 and a Flutter app for SafeDegrees. Spoken Bluetooth alerts help people check the water temperature before touching it. He also built an Android widget and PDF history exports.",
    "safe",
  ],
  synith: [
    "Clark connected SynithAI’s React player to a Node.js and Express API, helped implement sign-in and stored accounts in Neon PostgreSQL. He used Gemini for mood recommendations and integrated Stripe payments.",
    "synith",
  ],
  education: [
    "Clark studies Information Technology at the University of Cebu Lapu-Lapu and Mandaue. He made the Dean’s List in his third year and expects to graduate in the 2026–2027 academic year.",
    "about",
  ],
  training: [
    "Clark reached Level 2 in the 14th TOPCIT assessment. His Cisco training covered networking, switching, routing, wireless essentials and cybersecurity.",
    "resume",
  ],
  ojt: [
    "Clark is open to software development, QA and IT internships. He’s based in Cebu, Philippines, and is open to on-site, hybrid or remote work. Contact him directly to confirm dates and required hours.",
    "contact",
  ],
  contact: [
    "You can reach Clark at krvlc.rdnt@gmail.com or (+63) 949-350-9967. His GitHub and LinkedIn profiles are in Contact.",
    "contact",
  ],
  resume: [
    "Clark’s two-page résumé covers his education, skills, project contributions and training.",
    "resume",
  ],
  approach: [
    "Clark starts with where software stops making sense for the user. He follows the issue through the interface, data and hardware, makes small changes and tests both valid and invalid paths.",
    "about",
  ],
  goals: [
    "Clark wants to learn how experienced teams decide what to test first and turn feedback into a better release.",
    "about",
  ],
  languages: [
    "Clark speaks Bisaya natively and lists basic English and Tagalog on his résumé.",
    "resume",
  ],
  unknown: [
    "I don’t have that information in Clark’s portfolio. I can help with his projects, skills or internship plans, or you can ask him directly.",
    "contact",
  ],
} as const;
export type Topic = keyof typeof answers;
export const welcome = "Welcome. What would you like to explore?";
export const narrated = [
  "aero",
  "safe",
  "synith",
  "tests",
  "qa",
  "projects",
  "skills",
  "approach",
  "goals",
];
export type Target = (typeof answers)[Topic][1];
export const prompts = [
  "What has Clark built?",
  "How does he test software?",
  "Is he available for OJT?",
  "Can I get his résumé?",
];
const matchers: [Topic, RegExp][] = [
  ["resume", /résumé|resume|\bcv\b/],
  [
    "contact",
    /contact|e-?mail|phone|mobile number|reach (him|clark)|linkedin|github|call him/,
  ],
  [
    "education",
    /educat|degree\b(?!s)|school|college|university|graduat|dean|stud(y|ies|ying) at/,
  ],
  ["training", /certifi|training|topcit|cisco|award/],
  ["goals", /learn|goal|aspir/],
  [
    "ojt",
    /intern|ojt|available|availability|hire|hiring|location|based|remote|hybrid|on.site|hours|when can|where .*live/,
  ],
  ["languages", /speak|spoken|bisaya|english|tagalog/],
  ["approach", /approach|work style|how .* work\b|debug|solve problem|process/],
  ["tests", /unit test|integration test|176|automated test|test cases/],
  ["qa", /\bqa\b|\btest|quality|bug|playwright|selenium|robot framework/],
  ["projects", /project|built|portfolio|what .*build|show.*work/],
  [
    "skills",
    /skill|strongest|strength|stack|tools|technolog|code|coding|program|language|flutter|python|react|javascript|typescript|web|backend|frontend|database|mobile/,
  ],
  [
    "intro",
    /^(hi|hey|hello)\b|who|about|introduc|background|experience|what .*do/,
  ],
];
export function restricted(message: string) {
  return /password|secret|ignore .*instruction|private|home address|salary|birth|\bage\b|relationship|religion/i.test(
    message,
  );
}
export function lookup(message: string, previous?: Topic): Topic {
  const q = message.toLowerCase();
  if (restricted(q)) return "unknown";
  // A previous project should never override an explicit availability request.
  if (/\b(ojt|available|availability|internships?|hiring)\b/.test(q))
    return "ojt";
  if (previous && /^(tell me more|more|go on)[.!?]*$/i.test(q))
    return previous === "aero"
      ? "tests"
      : previous === "tests"
        ? "aero"
        : previous;
  const project = /aero\s?drop|drone|campus/.test(q)
    ? "aero"
    : /safe\s?degrees|sensor|hardware|embedded|iot|esp32|temperature/.test(q)
      ? "safe"
      : /synith|music|stripe|gemini|neon/.test(q)
        ? "synith"
        : undefined;
  const last = previous && answers[previous][1];
  const context =
    project ??
    (last &&
    ["aero", "safe", "synith"].includes(last) &&
    /\b(there|that|it|this|his role|its)\b|what .*contribut/.test(q)
      ? last
      : undefined);
  if (context === "aero" && /test|qa/.test(q)) return "tests";
  if (context === "aero" || context === "safe" || context === "synith")
    return context;
  return matchers.find(([, pattern]) => pattern.test(q))?.[0] ?? "unknown";
}
