import { lightGraphics } from "./quality";

const root = document.documentElement;
const scheme = matchMedia("(prefers-color-scheme: light)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const chromeColor = document.querySelector<HTMLMetaElement>(
  'meta[name="theme-color"]',
)!;

// The secret scene borrows the hero canvas, but always uses its night palette.
export let dawn = root.dataset.theme === "light";
export function syncPalette() {
  dawn =
    root.dataset.theme === "light" &&
    !document.querySelector(".encounter[open]");
  chromeColor.content = dawn ? "#f3f6fc" : "#03050e";
  document.dispatchEvent(new Event("palettechange"));
}

let wave: HTMLElement | undefined;
function transition(light: boolean) {
  wave?.remove();
  if (reduced.matches || root.classList.contains("paused") || document.hidden)
    return;
  const disk = document.querySelector(".accretion")!.getBoundingClientRect();
  // Project the shader origin from disk.frag into the current viewport.
  const x = disk.left + (disk.width * 1245) / 1672;
  const y = disk.top + disk.height / 2;
  if (y < 0 || y > innerHeight) return;
  const ring = document.createElement("div");
  ring.className = "theme-wave";
  ring.style.left = x + "px";
  ring.style.top = y + "px";
  document.body.append(ring);
  wave = ring;
  const end = lightGraphics ? 2.4 : 3.6;
  const motion = ring.animate(
    [
      { opacity: 0, transform: "scale(.12)" },
      { opacity: 0.85, offset: 0.28 },
      { opacity: 0, transform: "scale(" + end + ")" },
    ],
    {
      duration: lightGraphics ? 600 : 760,
      direction: light ? "normal" : "reverse",
      easing: light ? "ease-out" : "ease-in",
    },
  );
  motion.onfinish = motion.oncancel = () => {
    ring.remove();
    if (wave === ring) wave = undefined;
  };
}
export function setupTheme(nav: HTMLElement, narrow: MediaQueryList) {
  const trigger = document.querySelector<HTMLButtonElement>(".theme-toggle")!;
  const picker = document.getElementById("theme-picker")!;
  const choices = Array.from(picker.querySelectorAll("input"));
  function apply(preference: string, animate: boolean) {
    const light =
      preference === "light" || (preference === "system" && scheme.matches);
    root.dataset.preference = preference;
    const selection = choices.find((input) => input.value === preference)!;
    selection.checked = true;
    trigger.title =
      "Choose theme · " + selection.parentElement!.textContent!.trim();
    if ((root.dataset.theme === "light") === light) return;
    root.dataset.theme = light ? "light" : "dark";
    syncPalette();
    if (animate) transition(light);
  }
  function show(open: boolean) {
    trigger.setAttribute("aria-expanded", String(open));
    picker.hidden = !open && !narrow.matches;
  }
  function place() {
    if (narrow.matches) nav.append(picker);
    else trigger.after(picker);
    show(false);
  }
  place();
  narrow.addEventListener("change", place);
  trigger.onclick = () => {
    show(Boolean(picker.hidden));
    if (!picker.hidden)
      picker
        .querySelector<HTMLInputElement>(":checked")!
        .focus({ preventScroll: true });
  };
  for (const choice of choices)
    choice.onchange = () => {
      try {
        localStorage.setItem("portfolio-theme", choice.value);
      } catch {
        /* In-memory choice still works. */
      }
      apply(choice.value, true);
    };
  function dismiss(e: Event) {
    if (
      !picker.hidden &&
      !narrow.matches &&
      !trigger.contains(e.target as Node) &&
      !picker.contains(e.target as Node)
    )
      show(false);
  }
  document.addEventListener("click", dismiss);
  document.addEventListener("focusin", dismiss);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !picker.hidden && !narrow.matches) {
      show(false);
      trigger.focus();
    }
  });
  scheme.addEventListener("change", () => {
    if (root.dataset.preference === "system") apply("system", false);
  });
  apply(root.dataset.preference ?? "dark", false);
}
