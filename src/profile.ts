export function setupProfile(profile: HTMLDialogElement) {
  const identity = document.querySelector<HTMLElement>(".identity")!;
  const trigger =
    identity.querySelector<HTMLButtonElement>(".profile-trigger")!;
  const photo = document.querySelector<HTMLDialogElement>("#photo")!;
  const preview = document.querySelector<HTMLElement>("#profile-preview")!;
  const info = profile.querySelector<HTMLElement>(".profile-info")!;
  const bar = document.querySelector("header")!;
  let timer: number;

  // Share one set of facts. The hover preview never takes keyboard focus.
  function dismissPreview() {
    clearTimeout(timer);
    if (preview.contains(info)) preview.hidePopover();
  }
  if ("showPopover" in preview) {
    preview.onbeforetoggle = (event) => {
      if (event.newState === "open") preview.append(info);
      else profile.append(info);
    };
    identity.onpointerenter = (event) => {
      clearTimeout(timer);
      if (
        event.pointerType !== "mouse" ||
        !getComputedStyle(identity).getPropertyValue("--can-preview")
      )
        return;
      timer = window.setTimeout(() => {
        if (
          preview.contains(info) ||
          !identity.matches(":hover") ||
          document.querySelector("dialog:modal")
        )
          return;
        const rect = identity.getBoundingClientRect();
        preview.showPopover();
        const gap = 8;
        const above = rect.top - preview.offsetHeight - gap;
        const fits = above >= bar.getBoundingClientRect().bottom;
        preview.toggleAttribute("data-above", fits);
        preview.style.left = rect.left + "px";
        preview.style.top = (fits ? above : rect.bottom + gap) + "px";
      }, 180);
    };
    preview.onpointerenter = () => clearTimeout(timer);
    identity.onpointerleave = preview.onpointerleave = () => {
      clearTimeout(timer);
      timer = window.setTimeout(dismissPreview, 220);
    };
    window.addEventListener("scroll", dismissPreview, { passive: true });
    window.addEventListener("resize", dismissPreview);
  }
  trigger.onclick = () => {
    dismissPreview();
    profile.showModal();
  };
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    ".portrait",
  )) {
    button.onclick = () => {
      dismissPreview();
      photo.showModal();
    };
  }
}
