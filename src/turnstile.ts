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

// One in-memory challenge per draft. Never send the draft to Turnstile.
export function chatVerification(host: HTMLElement) {
  let draft: ReturnType<typeof start> | undefined;
  function start() {
    const controller = new AbortController();
    // Discard idle challenges before Cloudflare's five-minute expiry.
    const expiry = window.setTimeout(cancel, 240000);
    const result = verify("chat", host, controller.signal).catch(() => null);
    return { controller, expiry, result };
  }
  function cancel() {
    if (!draft) return;
    clearTimeout(draft.expiry);
    draft.controller.abort();
    draft = undefined;
  }
  function prepare() {
    if (import.meta.env.PROD) draft ??= start();
  }
  async function headers(signal: AbortSignal): Promise<HeadersInit> {
    signal.throwIfAborted();
    if (import.meta.env.DEV) return { "Content-Type": "application/json" };
    const current = draft ?? start();
    draft = undefined;
    clearTimeout(current.expiry);
    // Interactive prompts do not restart this post-submit deadline.
    const stop = () => current.controller.abort();
    signal.addEventListener("abort", stop, { once: true });
    const timer = window.setTimeout(stop, 3000);
    try {
      const token = await current.result;
      signal.throwIfAborted();
      if (!token || current.controller.signal.aborted)
        throw new Error("Verification incomplete");
      return { "Content-Type": "application/json", "X-Turnstile-Token": token };
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
    }
  }
  return { prepare, cancel, headers };
}

async function verify(action: Action, host: HTMLElement, signal: AbortSignal) {
  const container = document.createElement("div");
  let remove: (() => void) | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error("Verification incomplete"));
      signal.addEventListener("abort", fail, { once: true });
      loadWidget()
        .then((api) => {
          signal.throwIfAborted();
          host.append(container);
          const widget = api.render(container, {
            sitekey: "0x4AAAAAAHCdTBjW2mOlpWXP",
            action,
            theme: "dark",
            size: host.clientWidth < 310 ? "compact" : "normal",
            appearance: "interaction-only",
            retry: "never",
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
  } finally {
    remove?.();
    container.remove();
  }
}
