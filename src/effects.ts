import { populateSky } from "./celestial";
const root = document.documentElement;
const moving = () => !root.classList.contains("paused");
const ease = getComputedStyle(root).getPropertyValue("--ease").trim();

let openedBy: HTMLButtonElement;
export function connectReader(
  button: HTMLButtonElement,
  dialog: HTMLDialogElement,
) {
  const article = button.closest("article")!;
  const body = dialog.querySelector<HTMLElement>(".reader-body")!;
  let closing = false;
  const viewer = article.querySelector<HTMLElement>(".viewer")!;
  let transition: ViewTransition | undefined;
  function morph(from: HTMLElement, to: HTMLElement, update: () => void) {
    transition?.skipTransition();
    from.style.viewTransitionName = "study";
    transition = document.startViewTransition(() => {
      from.style.removeProperty("view-transition-name");
      update();
      to.style.viewTransitionName = "study";
    });
    const current = transition;
    void current.finished.finally(() => {
      if (transition !== current) return;
      to.style.removeProperty("view-transition-name");
      transition = undefined;
    });
  }
  function canMorph() {
    const box = viewer.getBoundingClientRect();
    return (
      moving() &&
      typeof document.startViewTransition === "function" &&
      box.bottom > 0 &&
      box.top < innerHeight
    );
  }
  let origin: Keyframe;
  for (const link of dialog.querySelectorAll<HTMLButtonElement>(
    "[data-case]",
  )) {
    link.onclick = () => {
      const next = document.getElementById(
        link.dataset.case + "-study",
      ) as HTMLDialogElement;
      transition?.skipTransition();
      dialog.close();
      next.showModal();
      next.querySelector(".reader-body")!.scrollTop = 0;
    };
  }
  button.onclick = () => {
    openedBy = button;
    for (const video of document.querySelectorAll("video")) video.pause();
    if (canMorph()) {
      morph(viewer, dialog, () => {
        dialog.showModal();
        body.scrollTop = 0;
      });
      return;
    }
    const card = article.getBoundingClientRect();
    dialog.showModal();
    body.scrollTop = 0;
    const box = dialog.getBoundingClientRect();
    // Anchor the transition to the visible portion of the selected card.
    const y =
      (Math.max(0, card.top) + Math.min(innerHeight, card.bottom)) / 2 -
      innerHeight / 2;
    const scale = Math.min(
      0.94,
      card.width / box.width,
      card.height / box.height,
    );
    origin = {
      opacity: 0,
      transform: "translateY(" + y * 0.42 + "px) scale(" + scale + ")",
    };
    if (moving())
      dialog.animate([origin, { opacity: 1, transform: "none" }], {
        duration: 250,
        easing: ease,
      });
  };
  function close() {
    if (closing) return;
    closing = true;
    const finish = () => {
      dialog.close();
      openedBy.focus({ preventScroll: true });
      closing = false;
    };
    if (openedBy !== button) {
      finish();
      return;
    }
    if (canMorph()) {
      morph(dialog, viewer, finish);
      return;
    }
    if (!moving() || !origin) {
      finish();
      return;
    }
    const effect = dialog.animate([{ opacity: 1, transform: "none" }, origin], {
      duration: 165,
      easing: ease,
    });
    effect.onfinish = effect.oncancel = finish;
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  dialog.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault();
    close();
  };
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    )
      close();
  };
}

export function setupEffects() {
  let countFrame = 0;
  const counter = document.querySelector<HTMLElement>("[data-count]")!;
  const total = Number(counter.textContent);
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const target = entry.target;
        reveal.unobserve(target);
        if (!moving()) continue;

        const start = performance.now();
        function tick(now: number) {
          const progress = Math.min(1, Math.max(0, (now - start) / 750));
          counter.textContent = String(
            Math.round(total * (1 - (1 - progress) ** 3)),
          );
          if (progress < 1) countFrame = requestAnimationFrame(tick);
        }
        countFrame = requestAnimationFrame(tick);
      }
    },
    { rootMargin: "0px 0px -24px" },
  );
  reveal.observe(counter);
  return () => {
    cancelAnimationFrame(countFrame);
    counter.textContent = String(total);
    for (const animation of document.getAnimations()) {
      if (animation.effect?.getTiming().iterations !== Infinity)
        animation.cancel();
    }
  };
}

// Keep the black hole and text anchored while the photograph drifts behind them.
// Only transform and opacity change, so these layers don't need a JS frame loop.
export function startBackground() {
  const drift = [...document.querySelectorAll(".nebula")].map((layer) =>
    layer.animate(
      [
        { transform: "translate3d(-4%, 2%, 0) scale(1)" },
        { transform: "translate3d(4%, -2%, 0) scale(1.06)" },
      ],
      {
        duration: 38000,
        iterations: Infinity,
        direction: "alternate",
        easing: "ease-in-out",
        delay: -10500,
      },
    ),
  );
  drift.push(...populateSky());
  const stars = document.querySelector(".stardust")!;
  drift.push(
    stars.animate(
      [
        { transform: "translate3d(-100px, 60px, 0)" },
        { transform: "translate3d(100px,-60px,0)" },
      ],
      {
        duration: 29000,
        iterations: Infinity,
        direction: "alternate",
        easing: "ease-in-out",
        delay: -8800,
      },
    ),
    stars.animate([{ opacity: 0.42 }, { opacity: 0.75 }], {
      duration: 3700,
      iterations: Infinity,
      direction: "alternate",
      easing: "ease-in-out",
    }),
  );
  function sync() {
    for (const animation of drift) {
      if (moving() && !document.hidden) animation.play();
      else animation.pause();
    }
  }
  new IntersectionObserver(([entry]) => {
    for (const animation of drift)
      animation.updatePlaybackRate(entry.isIntersecting ? 1 : 0.42);
  }).observe(document.getElementById("home")!);
  document.addEventListener("visibilitychange", sync);
  return sync;
}
