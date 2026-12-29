import {
  Boxes,
  Bug,
  CalendarDays,
  FileText,
  GraduationCap,
  Mail,
  Orbit,
  Radio,
  Music2,
  Code2,
  Compass,
  Languages,
  Sparkles,
  ShieldCheck,
} from "lucide";
import type { Topic } from "./answers";
type Choice = Exclude<Topic, "unknown">;
export const questions: Record<Choice, [string, string, typeof Orbit]> = {
  intro: ["Meet Clark", "Who is Clark?", Orbit],
  projects: ["Projects", "What has Clark built?", Boxes],
  skills: ["Skills", "Which technologies does Clark use?", Code2],
  ojt: ["OJT availability", "Is he available for OJT?", CalendarDays],
  resume: ["Résumé", "Can I get his résumé?", FileText],
  contact: ["Contact Clark", "How can I contact Clark?", Mail],
  qa: ["QA experience", "How does he test software?", Bug],
  tests: ["Test evidence", "What did the AeroDrop team test?", ShieldCheck],
  aero: ["AeroDrop", "What did Clark contribute to AeroDrop?", Orbit],
  safe: [
    "SafeDegrees",
    "How did Clark connect the SafeDegrees sensor to the app?",
    Radio,
  ],
  synith: ["SynithAI", "What did Clark implement in SynithAI?", Music2],
  education: ["Education", "Where does Clark study?", GraduationCap],
  training: ["Training", "What training has Clark completed?", ShieldCheck],
  approach: ["Work style", "How does Clark approach a problem?", Compass],
  goals: ["Learning goals", "What does he want to learn?", Sparkles],
  languages: ["Languages", "Which languages does he speak?", Languages],
};
const routes: Record<Topic, Choice[]> = {
  intro: ["skills", "projects"],
  projects: ["aero", "safe", "synith"],
  skills: ["qa", "projects"],
  aero: ["tests", "skills"],
  tests: ["qa", "aero"],
  safe: ["skills", "approach"],
  synith: ["skills", "resume"],
  qa: ["tests", "approach"],
  approach: ["qa", "goals"],
  education: ["training", "goals"],
  training: ["education", "skills"],
  languages: ["education", "contact"],
  goals: ["ojt", "skills"],
  ojt: ["resume", "contact"],
  resume: ["contact", "projects"],
  contact: ["resume", "ojt"],
  unknown: ["projects", "contact"],
};
export function nextTopics(topics: Topic[], context: Choice[] = []) {
  if (topics.length === 1 && topics[0] === "projects") return routes.projects;
  const related = topics
    .flatMap((id) => routes[id])
    .filter((id) => !topics.includes(id));
  const choices: Choice[] = [
    ...related.slice(0, 1),
    ...context,
    ...related,
    "skills",
    "projects",
    "ojt",
    "resume",
  ];
  return [...new Set(choices)].filter((id) => !topics.includes(id)).slice(0, 2);
}
const starters: Record<string, Choice[]> = {
  home: ["projects", "qa", "ojt", "resume"],
  projects: ["aero", "safe", "synith", "qa"],
  aero: ["tests", "aero", "skills", "qa"],
  safe: ["safe", "skills", "approach", "projects"],
  synith: ["synith", "skills", "projects", "qa"],
  skills: ["skills", "qa", "training", "approach"],
  about: ["goals", "education", "languages", "approach"],
  contact: ["ojt", "contact", "resume", "languages"],
};
export function watchSection(
  box: HTMLDialogElement,
  render: (ids: Choice[]) => void,
) {
  const areas = Object.keys(starters).map((id) => document.getElementById(id)!);
  let current = "",
    frame = 0;
  function update() {
    frame = 0;
    // Keep keyboard targets stable until focus leaves their group.
    if (
      !box.open ||
      box.hasAttribute("data-mini") ||
      box.querySelector(".choices:focus-within, .follow:focus-within")
    )
      return;
    const line = Math.min(
      innerHeight * 0.35,
      box.getBoundingClientRect().top > 150 && innerWidth <= 490
        ? box.getBoundingClientRect().top * 0.6
        : innerHeight,
    );
    const section =
      scrollY + innerHeight >= document.documentElement.scrollHeight - 2
        ? "contact"
        : areas.findLast((el) => {
            const r = el.getBoundingClientRect();
            return r.top <= line && r.bottom > line;
          })?.id || "home";
    if (section !== current) {
      current = section;
      render(starters[current]);
    }
  }
  function schedule() {
    if (box.open && !box.hasAttribute("data-mini") && !frame)
      frame = requestAnimationFrame(update);
  }
  box.addEventListener("focusout", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  new MutationObserver(schedule).observe(box, {
    attributes: true,
    attributeFilter: ["open", "data-chat", "data-mini", "data-expanded"],
  });
}
