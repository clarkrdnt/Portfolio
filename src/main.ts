import { setupProfile } from "./profile";
import { setupTheme } from "./theme";
import { setupEncounter } from "./encounter";
import { startJourney } from "./journey";
import "./orb.css";

import { setupSceneControls } from "./scene-controls";
import { setupOpening } from "./opening";
import { connectReader, setupEffects, startBackground } from "./effects";
import { startDisk } from "./disk";
import { setupMedia } from "./media";
import { startGalaxy } from "./galaxy";
import {
  createIcons,
  ArrowDown,
  ArrowRight,
  RotateCcw,
  SlidersHorizontal,
  Maximize2,
  ZoomIn,
  ZoomOut,
  CirclePlay,
  PanelsTopLeft,
  GitBranch,
  Database,
  Cpu,
  ListChecks,
  ArrowUp,
  ArrowUpRight,
  Download,
  ChevronLeft,
  ChevronRight,
  Mail,
  MessageCircle,
  Phone,
  Menu,
  Moon,
  Sun,
  Monitor,
  X,
  Pause,
  Play,
  Copy,
  Check,
} from "lucide";

createIcons({
  icons: {
    ArrowDown,
    ArrowRight,
    RotateCcw,
    SlidersHorizontal,
    Maximize2,
    ZoomIn,
    ZoomOut,
    CirclePlay,
    PanelsTopLeft,
    GitBranch,
    Database,
    Cpu,
    ListChecks,
    ArrowUp,
    ArrowUpRight,
    Download,
    ChevronLeft,
    ChevronRight,
    Mail,
    MessageCircle,
    Phone,
    Menu,
    Moon,
    Sun,
    Monitor,
    X,
    Pause,
    Play,
    Copy,
    Check,
  },
  attrs: { "aria-hidden": "true" },
});

const nav = document.getElementById("nav")!;
const launch = document.querySelector<HTMLButtonElement>(".ask-orb")!;
launch.onclick = async () => {
  if (launch.hasAttribute("aria-busy")) return;
  launch.setAttribute("aria-busy", "true");
  try {
    const { openAssistant } = await import("./assistant");
    if (!document.querySelector("dialog[open]")) {
      const dialog = openAssistant(() => syncDisk());
      syncDisk();
      dialog.addEventListener("close", () => syncDisk(), { once: true });
    }
  } catch {
    launch.title = "Retry chat";
    launch.setAttribute("aria-label", "Retry chat");
  } finally {
    launch.removeAttribute("aria-busy");
  }
};
const menu = document.querySelector<HTMLButtonElement>(".menu")!;
const narrow = matchMedia("(max-width: 760px)");
setupTheme(nav, narrow);
function toggleMenu(open: boolean) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  if (open) nav.querySelector("a")?.focus();
}
menu.onclick = () => toggleMenu(!nav.classList.contains("open"));
document.addEventListener("click", (e) => {
  if (
    !menu.contains(e.target as Node) &&
    !(e.target as Element).closest("#theme-picker")
  )
    toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
const jump = document.querySelector<HTMLDialogElement>("#jump")!;
function showJump() {
  if (nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus({ preventScroll: true });
  }
  jump.showModal();
}
for (const button of document.querySelectorAll<HTMLButtonElement>(
  ".jump-trigger",
))
  button.onclick = showJump;
const profile = document.querySelector<HTMLDialogElement>("#profile")!;
setupProfile(profile);
for (const panel of [profile, jump]) {
  for (const link of panel.querySelectorAll<HTMLAnchorElement>(
    'a[href^="#"]',
  )) {
    link.onclick = (event) => {
      if (event.metaKey || event.shiftKey || event.ctrlKey || event.altKey)
        return;
      if (!panel.open) link.closest<HTMLElement>("[popover]")?.hidePopover();
      else panel.close();
      const target = document.getElementById(link.hash.slice(1))!;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };
  }
}
document.addEventListener("keydown", (e) => {
  if (
    e.defaultPrevented ||
    e.repeat ||
    e.isComposing ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    (e.target instanceof Element &&
      e.target.closest("input,textarea,select,[contenteditable]"))
  )
    return;
  if (jump.open && !e.altKey && /^[1-8]$/.test(e.key)) {
    e.preventDefault();
    jump.querySelectorAll("a")[Number(e.key) - 1].click();
  } else if (
    e.altKey &&
    e.code === "KeyJ" &&
    !document.querySelector("dialog:modal")
  ) {
    e.preventDefault();
    showJump();
  }
});

const downloadFeedback =
  document.querySelector<HTMLElement>(".download-feedback")!;
let downloadTimer: number;
document.addEventListener("click", (event) => {
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  )
    return;
  const link = event.target.closest<HTMLAnchorElement>("a[download]");
  if (!link) return;
  const file = link.pathname.endsWith("-Resume.pdf") ? "Résumé" : "PDF";
  downloadFeedback.textContent = file + " download requested";
  clearTimeout(downloadTimer);
  downloadTimer = window.setTimeout(
    () => (downloadFeedback.textContent = ""),
    2300,
  );
});

const header = document.querySelector("header")!;
document.addEventListener("focusin", (event) => {
  if (!header.contains(event.target as Node) && nav.classList.contains("open"))
    toggleMenu(false);
});
matchMedia("(max-width: 760px)").onchange = () => toggleMenu(false);
const links = Array.from(nav.querySelectorAll("a"));
const returnTop = document.querySelector<HTMLElement>(".return-top")!;
function updateNavigation() {
  const distance = document.documentElement.scrollHeight - innerHeight;
  const end = scrollY >= distance - 2;
  const current = end
    ? links.at(-1)
    : links.findLast(
        (link) =>
          (document.querySelector(link.hash)?.getBoundingClientRect().top ??
            Infinity) <=
          innerHeight * 0.38,
      );
  if (current && nav.clientWidth) {
    nav.style.setProperty(
      "--nav-x",
      current.offsetLeft + current.offsetWidth / 2 + "px",
    );
  }
  returnTop.hidden =
    scrollY < innerHeight || end || current?.hash === "#contact";
  header.classList.toggle("solid", scrollY > 20);
  header.style.setProperty(
    "--progress",
    String(Math.min(1, Math.max(0, scrollY / (distance || 1)))),
  );
  for (const link of links) {
    if (link === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", updateNavigation, { passive: true });
window.addEventListener("resize", updateNavigation);
// Let the browser position a direct section link before smoothing later jumps.
window.addEventListener("load", () => {
  requestAnimationFrame(() => document.documentElement.classList.add("ready"));
});
updateNavigation();
document.fonts.ready.then(updateNavigation);
for (const button of document.querySelectorAll<HTMLButtonElement>(".study")) {
  const dialog = document.getElementById(
    button.getAttribute("aria-controls")!,
  ) as HTMLDialogElement;
  const gallery = button
    .closest("article")!
    .querySelector<HTMLElement>(".media")!;
  setupMedia(gallery);
  connectReader(button, dialog);
}
const stopEffects = setupEffects();

const copy = document.querySelector<HTMLButtonElement>(".copy-contact")!;
const feedback = document.querySelector<HTMLElement>(".email [role=status]")!;
const email = document.querySelector<HTMLAnchorElement>(
  '.email a[href^="mailto:"]',
)!;
const heroCopy = document.querySelector<HTMLButtonElement>(".copy-hero")!;
const label = heroCopy.querySelector("span")!;
let resetTimer: number;
function clearSelectionHint() {
  if (getSelection()?.containsNode(email, true)) return;
  resetCopyFeedback();
}
function resetCopyFeedback() {
  document.removeEventListener("selectionchange", clearSelectionHint);
  label.textContent = "Copy email";
  feedback.textContent = "";
  copy.classList.remove("copied");
  heroCopy.classList.remove("copied");
}
heroCopy.onclick = copy.onclick = async (event) => {
  const quick = event.currentTarget === heroCopy;
  clearTimeout(resetTimer);
  resetCopyFeedback();
  try {
    await navigator.clipboard.writeText(email.textContent!.trim());
    (quick ? heroCopy : copy).classList.add("copied");
    if (quick) label.textContent = "Email copied";
    else feedback.textContent = "Email copied";
    resetTimer = window.setTimeout(resetCopyFeedback, 2600);
  } catch {
    const range = document.createRange();
    if (quick) {
      email.scrollIntoView({ block: "center" });
      email.focus({ preventScroll: true });
    }
    range.selectNodeContents(email);
    const selection = getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    feedback.textContent = "Email selected. Copy it from your browser menu.";
    document.addEventListener("selectionchange", clearSelectionHint);
  }
};

const galaxy = document.querySelector<HTMLCanvasElement>(".galaxy canvas")!;
setupOpening();
setupSceneControls();
document.documentElement.classList.remove("booting");
const opening = document.querySelector<HTMLDialogElement>(".merger");
let syncBackground = () => {};
function initBackground() {
  syncBackground = startBackground();
  syncBackground();
}
if (opening) window.setTimeout(initBackground, 450);
else initBackground();
const syncGalaxy = startGalaxy(galaxy);

// Register the page controls before creating the decorative WebGL contexts.
const motion = document.querySelector<HTMLButtonElement>(".motion")!;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let syncDisk = () => {};
let diskStarted = false;
function initDisk() {
  if (diskStarted) return;
  diskStarted = true;
  setupEncounter(document.querySelector<HTMLCanvasElement>(".accretion")!);
  syncDisk = startDisk(
    document.querySelector<HTMLCanvasElement>(".accretion")!,
  );
}
if (opening) {
  window.setTimeout(initDisk, 1550);
  opening.addEventListener("close", initDisk, { once: true });
} else initDisk();
let skyStarted = false;
let nearHome = false;
const skyObserver = new IntersectionObserver(([entry]) => {
  nearHome = entry.isIntersecting;
  maybeStartSky();
});
skyObserver.observe(document.getElementById("home")!);
opening?.addEventListener("close", maybeStartSky, { once: true });
function maybeStartSky() {
  if (
    opening?.open ||
    skyStarted ||
    !nearHome ||
    document.documentElement.classList.contains("paused")
  )
    return;
  skyStarted = true;
  skyObserver.disconnect();
  loadSky();
}
let syncSky: (() => void) | undefined;
let stopJourney: (() => void) | undefined;
function setMotion(on: boolean) {
  stopJourney?.();
  stopJourney = undefined;
  document.documentElement.classList.toggle("paused", !on);
  motion.setAttribute("aria-pressed", String(on));
  motion.querySelector("span")!.textContent = on ? "Motion on" : "Motion off";
  motion.title = on ? "Pause animations" : "Resume animations";
  if (on) maybeStartSky();
  if (!on) stopEffects();
  syncGalaxy();
  syncBackground();
  syncDisk();
  syncSky?.();
  if (on) stopJourney = startJourney();
}
const storedPause = () => {
  try {
    return localStorage.getItem("portfolio-motion") === "off";
  } catch {
    return false;
  }
};
motion.onclick = () => {
  const enabled = motion.getAttribute("aria-pressed") !== "true";
  setMotion(enabled);
  try {
    if (enabled) localStorage.removeItem("portfolio-motion");
    else localStorage.setItem("portfolio-motion", "off");
  } catch {
    /* Preferences remain local to this page. */
  }
};
motion.hidden = false;
const applyPreference = () => setMotion(!reduced.matches && !storedPause());
applyPreference();
reduced.onchange = applyPreference;

function loadSky() {
  const canvas = document.querySelector<HTMLCanvasElement>(".space .stars")!;
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
  });
  if (context) {
    import("./sky")
      .then(({ startSky }) => {
        syncSky = startSky(canvas, context);
      })
      .catch(() => canvas.remove());
  }
}
