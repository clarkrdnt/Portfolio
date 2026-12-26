import type { Topic } from "./answers";
export type SpokenTopic = Exclude<Topic, "contact">;
export type Track = SpokenTopic | "welcome";
export function recordingPath(id: Track) {
  return id === "tests" ? "kore-aerodrop-tests.mp3" : "kore/" + id + ".mp3";
}
