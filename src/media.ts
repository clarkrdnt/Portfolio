import { animateSlide, showPhotos, swipe } from "./photos";
export function setupMedia(gallery: HTMLElement) {
  const slides = gallery.querySelectorAll<HTMLElement>(".slide");
  const thumbs = gallery.querySelectorAll<HTMLButtonElement>(".thumbs button");
  const strip = gallery.querySelector<HTMLElement>(".thumbs")!;
  function updateEdges() {
    const remaining = strip.scrollWidth - strip.clientWidth - strip.scrollLeft;
    strip.toggleAttribute("data-before", strip.scrollLeft > 1);
    strip.toggleAttribute("data-after", remaining > 1);
  }
  new ResizeObserver(updateEdges).observe(strip);
  strip.addEventListener("scroll", updateEdges, { passive: true });
  const video = gallery.querySelector("video")!;
  const [caption, count] = gallery.querySelectorAll(".caption span");
  const watch = gallery.querySelector<HTMLButtonElement>(".watch")!;
  const last = slides.length - 1;
  let index = 0;
  let lastPhoto = 0;

  function select(i: number, direction = Math.sign(i - index)) {
    const next = (i + slides.length) % slides.length;
    if (next !== last) video.pause();
    else if (!video.src) {
      video.poster = video.dataset.poster!;
      video.preload = "metadata";
      video.src = video.dataset.src!;
    }
    if (index === next) return;
    slides[index].hidden = true;
    thumbs[index].setAttribute("aria-pressed", "false");
    index = next;
    if (next !== last) lastPhoto = next;
    slides[index].hidden = false;
    if (index !== last) animateSlide(slides[index], direction);
    if (strip.scrollWidth > strip.clientWidth) {
      const thumb = thumbs[index].getBoundingClientRect(),
        row = strip.getBoundingClientRect();
      if (thumb.left < row.left || thumb.right > row.right)
        strip.scrollLeft +=
          thumb.left - row.left - (row.width - thumb.width) / 2;
    }
    thumbs[index].setAttribute("aria-pressed", "true");
    caption.textContent = slides[index].dataset.caption!;
    count.textContent = `${index === last ? "Video" : "Image"} ${index + 1} of ${slides.length}`;
    gallery.classList.toggle("video-mode", index === last);
    watch.querySelector("span")!.textContent =
      index === last ? "Back to photos" : "Watch explainer";
  }

  const viewer = gallery.querySelector<HTMLElement>(".viewer")!;
  const expand = gallery.querySelector<HTMLButtonElement>(".expand")!;
  function open() {
    showPhotos(slides, index, select, expand);
  }
  expand.onclick = open;
  for (const slide of slides) {
    if (slide.contains(video)) continue;
    slide.onclick = (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open();
    };
  }
  swipe(
    viewer,
    () => (index === last ? null : slides[index]),
    (by) => select(index + by, by),
  );
  thumbs.forEach((thumb, i) => (thumb.onclick = () => select(i)));
  gallery.querySelector<HTMLButtonElement>(".prev")!.onclick = () =>
    select(index - 1);
  gallery.querySelector<HTMLButtonElement>(".next")!.onclick = () =>
    select(index + 1);
  gallery.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.target === video ||
      (e.target instanceof Element && e.target.closest(".transcript")) ||
      !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)
    )
      return;
    e.preventDefault();
    if (e.key === "Home") select(0);
    else if (e.key === "End") select(last);
    else select(index + (e.key === "ArrowLeft" ? -1 : 1));
    thumbs[index].focus();
  });
  function playWalkthrough() {
    select(last);
    video.focus({ preventScroll: true });
    video.scrollIntoView({ block: "center" });
    void video.play().catch(() => {
      /* Native controls remain available. */
    });
  }
  const shortcut = gallery
    .closest("article")
    ?.querySelector<HTMLButtonElement>(".walkthrough");
  if (shortcut) shortcut.onclick = playWalkthrough;
  watch.onclick = () => {
    if (index === last) {
      select(lastPhoto);
      return;
    }
    playWalkthrough();
  };
  video.onplay = () => {
    for (const other of document.querySelectorAll("video"))
      if (other !== video) other.pause();
  };
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
  }).observe(gallery);
}
