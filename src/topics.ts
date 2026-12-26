// Send only vocabulary IDs. Neither typed text nor contact details leave the page.
export const vocabulary =
  "how when where why who which what can is does did he his and or about there it them this role work team contribution contribute personally build built experience strongest fit skills tools technologies stack programming languages technical frontend backend web mobile development react javascript typescript flutter node python sql database data automation testing test tested tests integration unit quality assurance qa playright playwright selenium report bug example issues solve debugging approach handle design learning learn goals improve feedback education studies study university graduation graduate honors awards training cisco courses certification speaks language spoken resume cv contact email phone hire hiring available availability placement internship intern ojt start date location remote hours on-site hybrid projects project drone campus ordering delivery aerodrop safedegrees temperature safety sensor water hardware iot embedded esp32 synithai software music player ai gemini payments stripe accounts authentication login postgres neon show tell explain more another compare demo".split(
    " ",
  );
export function keywords(q: string) {
  return q
    .toLowerCase()
    .replace(/résumé/g, "resume")
    .split(/[^a-z-]+/)
    .map((word) => vocabulary.indexOf(word))
    .filter((i) => i >= 0)
    .slice(0, 28);
}
