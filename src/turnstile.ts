type Action = "chat" | "voice";
interface Turnstile {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action: Action;
      theme: "dark";
      size: "normal" | "compact";
      appearance: "interaction-only";
      retry: "never";
      "before-interactive-callback"(): void;
      callback(token: string): void;
      "error-callback"(): boolean;
      "timeout-callback"(): void;
    },
  ): string;
  remove(widget: string): void;
}

let loading: Promise<Turnstile> | undefined;
function loadWidget() {
  return (loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    const timeout = window.setTimeout(() => fail(), 8000);
    const fail = () => {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      loading = undefined;
      script.remove();
      reject(new Error("Verification unavailable"));
    };
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(timeout);
      const api = (window as Window & { turnstile?: Turnstile }).turnstile;
      if (api) resolve(api);
      else fail();
    };
    document.head.append(script);
  }));
}

// Fetch only the script while typing. A fresh challenge still runs on submit.
export function prepareVerification() {
  void loadWidget().catch(() => {});
}

export async function verifiedHeaders(
  action: Action,
  host: HTMLElement,
  signal: AbortSignal,
) {
  const headers = { "Content-Type": "application/json" };
  if (import.meta.env.DEV) return headers;
  const limit = new AbortController();
  const deadline = AbortSignal.any([signal, limit.signal]);
  deadline.throwIfAborted();
  const container = document.createElement("div");
  let interactive = false;
  let timer = window.setTimeout(() => limit.abort(), 4500);
  let remove: (() => void) | undefined;
  try {
    const token = await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error("Verification incomplete"));
      deadline.addEventListener("abort", fail, { once: true });
      loadWidget()
        .then((api) => {
          deadline.throwIfAborted();
          host.append(container);
          const widget = api.render(container, {
            sitekey: "0x4AAAAAAHCdTBjW2mOlpWXP",
            action,
            theme: "dark",
            size: host.clientWidth < 310 ? "compact" : "normal",
            appearance: "interaction-only",
            retry: "never",
            "before-interactive-callback": () => {
              if (deadline.aborted || interactive) return;
              interactive = true;
              clearTimeout(timer);
              timer = window.setTimeout(() => limit.abort(), 15000);
            },
            callback: resolve,
            "error-callback": () => {
              fail();
              return true;
            },
            "timeout-callback": fail,
          });
          remove = () => api.remove(widget);
        })
        .catch(fail);
    });
    deadline.throwIfAborted();
    return { ...headers, "X-Turnstile-Token": token };
  } finally {
    clearTimeout(timer);
    limit.abort();
    remove?.();
    container.remove();
  }
}
