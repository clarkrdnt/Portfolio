// Keep one slider, one replay action and the same angle across rotations.
export function setupSceneControls() {
  if (!("showPopover" in HTMLElement.prototype)) return;
  const orbit = document.querySelector<HTMLElement>(".orbit")!;
  const panel = document.getElementById("scene-panel")!;
  const dock = document.querySelector<HTMLElement>(".playback")!;
  const replay = document.querySelector<HTMLButtonElement>(".replay")!;
  const compact = matchMedia("(max-width: 760px)");

  function sync() {
    const collapse = compact.matches && !orbit.hidden;
    if (collapse === (panel.popover === "auto")) return;
    panel.popover = collapse ? "auto" : null;
    if (collapse) panel.append(replay);
    else dock.prepend(replay);
  }
  // Chrome sometimes drops the next click after a fast swipe on the disk.
  const toggle = document.getElementById("scene-toggle")!;
  let retry: number;
  toggle.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    if (
      !toggle.contains(document.elementFromPoint(event.clientX, event.clientY))
    )
      return;
    retry = window.setTimeout(() => {
      if (panel.popover && toggle.offsetWidth) toggle.click();
    }, 120);
  });
  toggle.addEventListener("click", () => clearTimeout(retry));
  compact.addEventListener("change", sync);
  new MutationObserver(sync).observe(orbit, { attributeFilter: ["hidden"] });
  replay.addEventListener(
    "click",
    () => {
      if (panel.matches(":popover-open")) panel.hidePopover();
    },
    { capture: true },
  );
  sync();
}
