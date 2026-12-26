// A fixed, non-modal surface. Only the handle/header owns a gesture.
export function positionPanel(
  box: HTMLDialogElement,
  minimize: HTMLButtonElement,
) {
  const small = matchMedia("(max-width: 490px)");
  const bar = box.querySelector<HTMLElement>(".topline")!;
  const grip = box.querySelector<HTMLButtonElement>(".grip")!;
  const title = box.querySelector<HTMLElement>("h2")!;
  const clamp = (value: number, max: number) =>
    Math.max(8, Math.min(value, max - 8));
  function place(x: number, y: number) {
    box.style.setProperty(
      "--panel-x",
      clamp(x, innerWidth - box.offsetWidth) + "px",
    );
    box.style.setProperty(
      "--panel-y",
      clamp(y, innerHeight - box.offsetHeight) + "px",
    );
  }
  function size(expanded: boolean) {
    box.toggleAttribute("data-expanded", expanded);
    grip.setAttribute("aria-expanded", String(expanded));
    grip.setAttribute("aria-label", expanded ? "Compact chat" : "Expand chat");
  }
  size(false);
  let dragged = false;
  grip.onclick = (e) => {
    if (!dragged || !e.detail) size(!box.hasAttribute("data-expanded"));
    dragged = false;
  };
  function bind(handle: HTMLElement, mobile: boolean) {
    handle.onpointerdown = (e) => {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        mobile !== small.matches ||
        (!mobile && (e.target as Element).closest("button"))
      )
        return;
      const start = box.getBoundingClientRect(),
        x = e.clientX,
        y = e.clientY;
      const expanded = box.hasAttribute("data-expanded");
      dragged = false;
      handle.setPointerCapture(e.pointerId);
      function move(p: PointerEvent) {
        if (p.pointerId !== e.pointerId) return;
        const dx = p.clientX - x,
          dy = p.clientY - y;
        if (!dragged && Math.hypot(dx, dy) < 5) return;
        dragged = true;
        box.dataset.dragging = "";
        if (mobile)
          box.style.height =
            Math.min(innerHeight * 0.9, Math.max(90, start.height - dy)) + "px";
        else place(start.left + dx, start.top + dy);
      }
      handle.onpointermove = move;
      handle.onpointerup =
        handle.onpointercancel =
        handle.onlostpointercapture =
          (p) => {
            if (p.pointerId !== e.pointerId) return;
            handle.onpointermove =
              handle.onpointerup =
              handle.onpointercancel =
              handle.onlostpointercapture =
                null;
            delete box.dataset.dragging;
            box.style.height = "";
            if (p.type !== "pointerup") {
              if (dragged && !mobile) place(start.x, start.y);
              return;
            }
            if (!mobile || !dragged || !small.matches) return;
            const dy = p.clientY - y;
            if (!expanded && dy > 85) minimize.click();
            else size(Math.abs(dy) < 38 ? expanded : dy < 0);
          };
    };
  }
  bind(grip, true);
  bind(bar, false);
  title.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow") || small.matches) return;
    e.preventDefault();
    const r = box.getBoundingClientRect();
    place(
      r.x + (e.key === "ArrowLeft" ? -24 : e.key === "ArrowRight" ? 24 : 0),
      r.y + (e.key === "ArrowUp" ? -24 : e.key === "ArrowDown" ? 24 : 0),
    );
  };
  function reset() {
    box.style.removeProperty("--panel-x");
    box.style.removeProperty("--panel-y");
    title.tabIndex = small.matches ? -1 : 0;
    title.title = small.matches ? "" : "Drag or use arrow keys to move chat";
  }
  reset();
  window.addEventListener("resize", reset);
  const viewport = window.visualViewport;
  function keyboard() {
    if (!viewport || viewport.scale !== 1 || !box.open) return;
    box.style.setProperty(
      "--keyboard",
      Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + "px",
    );
    box.style.setProperty("--visible", viewport.height + "px");
    box.toggleAttribute("data-keyboard", viewport.height < innerHeight * 0.8);
  }
  viewport?.addEventListener("resize", keyboard);
  viewport?.addEventListener("scroll", keyboard);
  box.addEventListener("close", () => {
    size(false);
    box.removeAttribute("data-keyboard");
    box.style.removeProperty("--keyboard");
    box.style.removeProperty("--visible");
  });
}
