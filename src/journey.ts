import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const seen = new WeakSet<Element>();

// Use separate transform properties so orbital drift continues during scroll.
function scenery(signal: AbortSignal) {
  const home = {
    trigger: "#home",
    start: "top top",
    end: "bottom top",
    scrub: true,
  };
  gsap.to(".accretion", {
    "--retreat": 1,
    opacity: 0.36,
    ease: "none",
    scrollTrigger: home,
  });
  gsap.to(".space .stars", {
    scale: 1.18,
    yPercent: -9,
    ease: "none",
    scrollTrigger: home,
  });
  gsap.to(".space .celestial", {
    yPercent: -18,
    ease: "none",
    scrollTrigger: home,
  });

  const sky = document.querySelector<HTMLElement>(".deep-space")!;
  const drift = gsap.quickTo(sky, "--inertia", {
    duration: 0.35,
    ease: "power2.out",
  });
  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (trigger) =>
      drift(gsap.utils.clamp(-1, 1, trigger.getVelocity() / 4200)),
  });
  const settle = () => drift(0);
  ScrollTrigger.addEventListener("scrollEnd", settle);
  signal.addEventListener("abort", () =>
    ScrollTrigger.removeEventListener("scrollEnd", settle),
  );
  const journey = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { start: 0, end: "max", scrub: true },
  });
  journey
    .to(sky, { "--depth": 1, duration: 1 }, 0)
    .to(sky, { "--night": 1, duration: 0.18 }, 0.45)
    .to(sky, { "--night": 0, duration: 0.27 }, 0.73)
    .to(sky, { "--pan": 1, duration: 0.23 }, 0.58)
    .to(sky, { "--pan": 0, duration: 0.19 }, 0.81);

  gsap.from(".galaxy", {
    scale: 0.72,
    opacity: 0.32,
    ease: "none",
    scrollTrigger: {
      trigger: "#contact",
      start: "top bottom",
      end: "clamp(top 12%)",
      scrub: true,
    },
  });
}

function entrances(signal: AbortSignal) {
  const active = new Set<Animation>();
  const waiting = new Map<Element, () => void>();
  const observer = new IntersectionObserver(
    (entries) => {
      if (signal.aborted) return;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        seen.add(target);
        waiting.get(target)?.();
        waiting.delete(target);
      }
    },
    { rootMargin: "18px 0px" },
  );
  signal.addEventListener("abort", () => {
    observer.disconnect();
    for (const animation of active) animation.cancel();
  });
  function reveal(
    el: Element,
    duration: number,
    delay: number,
    from: { opacity: number; clipPath?: string; y?: number },
  ) {
    if (seen.has(el)) return;
    const image = Boolean(from.clipPath);
    const frames: Keyframe[] = image
      ? [
          { clipPath: from.clipPath, opacity: from.opacity },
          { clipPath: "inset(0 0 0% 0 round 16px)", opacity: 1 },
        ]
      : [
          { translate: "0 " + from.y + "px", opacity: from.opacity },
          { translate: "0 0", opacity: 1 },
        ];
    waiting.set(el, () => {
      if (el.getBoundingClientRect().bottom < 0) return;
      const animation = el.animate(frames, {
        duration: duration * 1000,
        delay: delay * 1000,
        fill: "backwards",
        easing: "cubic-bezier(.22,1,.36,1)",
      });
      active.add(animation);
      animation.onfinish = animation.oncancel = () => active.delete(animation);
    });
    observer.observe(el);
  }
  const lift = { y: 14, opacity: 0.18 };
  document
    .querySelectorAll("main h2, .project-title")
    .forEach((el) => reveal(el, 0.4, 0, lift));
  document
    .querySelectorAll(".project-copy, .bio p:first-of-type, #contact p")
    .forEach((el) => reveal(el, 0.45, 0.05, lift));
  document.querySelectorAll(".viewer").forEach((el) =>
    reveal(el, 0.56, 0, {
      clipPath: "inset(0 0 72% 0 round 16px)",
      opacity: 0.32,
    }),
  );
  document
    .querySelectorAll(".skills-list > section")
    .forEach((el, i) => reveal(el, 0.42, i * 0.05, lift));
}

function headline() {
  const title = document.querySelector("h1")!;
  if (
    seen.has(title) ||
    (location.hash && location.hash !== "#home") ||
    scrollY > 0
  )
    return;
  seen.add(title);
  const lines = SplitText.create(title, {
    type: "lines",
    mask: "lines",
    aria: "none",
  });
  gsap.from(lines.lines, {
    yPercent: 100,
    duration: 0.48,
    stagger: 0.05,
    ease: "power3.out",
    onComplete: () => lines.revert(),
  });
}

function pointers(signal: AbortSignal) {
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  for (const element of document.querySelectorAll<HTMLElement>(
    ".primary, .viewer",
  )) {
    const image = element.matches(".viewer");
    const move = gsap.quickTo(element, image ? "rotationY" : "x", {
      duration: 0.18,
      ease: "power2.out",
    });
    const lift = gsap.quickTo(element, image ? "rotationX" : "y", {
      duration: 0.18,
      ease: "power2.out",
    });
    element.addEventListener(
      "pointermove",
      (e) => {
        if (
          !fine.matches ||
          e.pointerType !== "mouse" ||
          element.closest(".video-mode")
        )
          return;
        const box = element.getBoundingClientRect();
        move(((e.clientX - box.left) / box.width - 0.5) * (image ? 5 : 9));
        lift(((e.clientY - box.top) / box.height - 0.5) * (image ? -5 : 6));
      },
      { signal },
    );
    element.addEventListener(
      "pointerleave",
      () => {
        move(0);
        lift(0);
      },
      { signal },
    );
  }
}

export function startJourney() {
  const listeners = new AbortController();
  const context = gsap.context((self) => {
    scenery(listeners.signal);
    entrances(listeners.signal);
    if (matchMedia("(any-pointer:fine)").matches) pointers(listeners.signal);
    const intro = document.querySelector(".merger");
    if (intro)
      intro.addEventListener("close", () => self.add(headline), {
        once: true,
        signal: listeners.signal,
      });
    else headline();
  });
  return () => {
    listeners.abort();
    context.revert();
  };
}
