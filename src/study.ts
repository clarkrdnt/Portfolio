import { createElement, Link2 } from "lucide";
import "./study.css";

export function addStudyLink(dialog: HTMLDialogElement) {
  const form = dialog.querySelector("form")!;
  const copy = document.createElement("button");
  copy.type = "button";
  copy.className = "study-copy";
  copy.title = "Copy case study link";
  copy.setAttribute("aria-label", copy.title);
  const label = document.createElement("span");
  label.textContent = "Copy link";
  copy.append(createElement(Link2, { "aria-hidden": "true" }), label);
  form.prepend(copy);

  const feedback = document.createElement("div");
  feedback.className = "study-feedback";
  feedback.setAttribute("role", "status");
  const field = document.createElement("input");
  field.readOnly = true;
  field.setAttribute("aria-label", "Case study link");
  form.parentElement!.after(feedback);
  let timer: number;
  function reset() {
    clearTimeout(timer);
    feedback.replaceChildren();
  }
  dialog.addEventListener("close", reset);
  copy.onclick = async () => {
    reset();
    const url = location.origin + location.pathname + "#" + dialog.id;
    try {
      await navigator.clipboard.writeText(url);
      if (!dialog.open) return;
      feedback.textContent = "Link copied";
      timer = window.setTimeout(reset, 2300);
    } catch {
      if (!dialog.open) return;
      field.value = url;
      feedback.append("Copy the selected link", field);
      field.focus();
      field.select();
    }
  };
}
