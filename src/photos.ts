// Single shared viewer, with native dialog focus containment and Escape.
const box = document.querySelector<HTMLDialogElement>("#lightbox")!;
const stage = box.querySelector<HTMLElement>(".photo")!;
const caption = box.querySelector<HTMLElement>(".photo-controls span")!;
const image = new Image();
image.draggable = false;
stage.append(image);
let scale = 1;
const less = box.querySelector<HTMLButtonElement>(".less")!;
const more = box.querySelector<HTMLButtonElement>(".more")!;
const fit = box.querySelector<HTMLButtonElement>(".fit")!;

function zoom(value: number) {
  const x =
    (stage.scrollLeft + stage.clientWidth / 2) / Math.max(stage.scrollWidth, 1);
  const y =
    (stage.scrollTop + stage.clientHeight / 2) /
    Math.max(stage.scrollHeight, 1);
  scale = Math.min(4, Math.max(1, value));
  stage.classList.toggle("zoomed", scale > 1);
  fit.textContent = Math.round(scale * 100) + "%";
  if (
    (scale === 1 && document.activeElement === less) ||
    (scale === 4 && document.activeElement === more)
  )
    fit.focus({ preventScroll: true });
  less.disabled = scale === 1;
  more.disabled = scale === 4;
  if (!image.naturalWidth || !image.naturalHeight) return;
  const ratio = Math.min(
    stage.offsetWidth / image.naturalWidth,
    stage.offsetHeight / image.naturalHeight,
  );
  image.style.width = Math.floor(image.naturalWidth * ratio * scale) + "px";
  image.style.height = Math.floor(image.naturalHeight * ratio * scale) + "px";
  stage.scrollLeft = stage.scrollWidth * x - stage.clientWidth / 2;
  stage.scrollTop = stage.scrollHeight * y - stage.clientHeight / 2;
}
image.onload = () => zoom(scale);
new ResizeObserver(() => {
  if (box.open) zoom(scale);
}).observe(stage, { box: "border-box" });
less.onclick = () => zoom(scale - 0.5);
more.onclick = () => zoom(scale + 0.5);
fit.onclick = () => zoom(1);
stage.ondblclick = () => zoom(scale === 1 ? 2 : 1);
stage.onpointerdown = (e) => {
  if (scale === 1 || e.pointerType !== "mouse" || e.button !== 0) return;
  stage.setPointerCapture(e.pointerId);
};
stage.onpointermove = (e) => {
  if (e.pointerType === "mouse" && stage.hasPointerCapture(e.pointerId)) {
    stage.scrollLeft -= e.movementX;
    stage.scrollTop -= e.movementY;
  }
};

export function animateSlide(slide: HTMLElement, direction: number) {
  slide.getAnimations().forEach((effect) => effect.cancel());
  if (document.documentElement.classList.contains("paused")) return;
  slide.animate(
    [
      { opacity: 0.4, transform: "translateX(" + direction * 7 + "%)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: 200, easing: "ease-out" },
  );
}

// Native vertical scrolling and pinch zoom keep priority over horizontal drags.
export function swipe(
  surface: HTMLElement,
  active: () => HTMLElement | null,
  move: (by: number) => void,
) {
  let drag: {
    id: number;
    x: number;
    y: number;
    start: number;
    slide: HTMLElement;
    tracking: boolean;
  } | null = null;
  let suppressClick = false;
  surface.addEventListener("pointerdown", (e) => {
    suppressClick = false;
    if (!e.isPrimary) {
      reset();
      return;
    }
    if (
      e.pointerType === "mouse" ||
      (e.target as Element).closest("button,video")
    )
      return;
    const slide = active();
    if (slide)
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        start: e.timeStamp,
        slide,
        tracking: false,
      };
  });
  surface.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.tracking) {
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dx) < Math.abs(e.clientY - drag.y)) {
        reset();
        return;
      }
      drag.tracking = true;
      surface.setPointerCapture(e.pointerId);
      drag.slide.getAnimations().forEach((a) => a.cancel());
      drag.slide.style.transition = "none";
    }
    drag.slide.style.transform = "translateX(" + dx + "px)";
  });
  function reset() {
    if (drag?.tracking) {
      drag.slide.style.transition = "transform .18s ease-out";
      drag.slide.style.transform = "";
    }
    drag = null;
  }
  surface.addEventListener("pointercancel", reset);
  surface.addEventListener("lostpointercapture", (e) => {
    if (e.target === surface && e.pointerId === drag?.id) reset();
  });
  surface.addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const speed = Math.abs(dx) / Math.max(e.timeStamp - drag.start, 1);
    suppressClick = drag.tracking;
    reset();
    if (
      suppressClick &&
      (Math.abs(dx) > surface.clientWidth * 0.22 ||
        (Math.abs(dx) > 24 && speed > 0.5))
    )
      move(dx < 0 ? 1 : -1);
  });
  surface.addEventListener(
    "click",
    (e) => {
      if (!suppressClick || !e.detail) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      suppressClick = false;
    },
    true,
  );
}

let navigate: (by: number) => void;
swipe(
  stage,
  () => (scale === 1 ? image : null),
  (by) => navigate(by),
);
box.querySelector<HTMLButtonElement>(".previous-photo")!.onclick = () =>
  navigate(-1);
box.querySelector<HTMLButtonElement>(".next-photo")!.onclick = () =>
  navigate(1);
box.onkeydown = (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || (e.shiftKey && e.key !== "+"))
    return;
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    if (scale > 1) return;
    navigate(e.key === "ArrowLeft" ? -1 : 1);
  } else if (e.key === "+" || e.key === "=") zoom(scale + 0.5);
  else if (e.key === "-") zoom(scale - 0.5);
  else if (e.key === "0") zoom(1);
  else return;
  e.preventDefault();
};

export function showPhotos(
  slides: NodeListOf<HTMLElement>,
  index: number,
  select: (i: number) => void,
  opener: HTMLElement,
) {
  // The final gallery item is the separately controlled video.
  const total = slides.length - 1;
  function display(i: number) {
    const slide = slides[i];
    const source = slide.querySelector("img")!;
    image.src = source.src;
    image.alt = source.alt;
    caption.textContent = slide.dataset.caption!;
    zoom(1);
  }
  navigate = (by) => {
    index = (index + by + total) % total;
    display(index);
    animateSlide(image, by);
  };
  box.onclose = () => {
    select(index);
    opener.focus({ preventScroll: true });
  };
  box.showModal();
  display(index);
}
