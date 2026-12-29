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
      "before-interactive-callback"(): void;
      "unsupported-callback"(): void;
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

// Keep one pre-check per draft. A failed pre-check can be retried once on Send.
export function chatVerification(host: HTMLElement) {
  let draft: ReturnType<typeof start> | undefined;
  function start() {
    const controller = new AbortController();
    const expiry = window.setTimeout(cancel, 240000);
    const state = { failed: false, interactive: false, onPrompt: () => {} };
    const result = verify("chat", host, controller.signal, () => {
      if (state.interactive || controller.signal.aborted) return;
      state.interactive = true;
      state.onPrompt();
    }).catch(() => {
      state.failed = true;
      return null;
    });
    return { controller, expiry, result, state };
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
  async function authorize(signal: AbortSignal): Promise<RequestInit> {
    signal.throwIfAborted();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    const deadline = AbortSignal.timeout(9500);
    if (import.meta.env.DEV)
      return { headers, signal: AbortSignal.any([signal, deadline]) };
    if (draft?.state.failed) cancel();
    const current = draft ?? start();
    draft = undefined;
    clearTimeout(current.expiry);
    const stop = () => current.controller.abort();
    signal.addEventListener("abort", stop, { once: true });
    let timer = window.setTimeout(stop, 4500);
    const local = document.createElement("button");
    local.type = "button";
    local.textContent = "Use saved answer";
    local.onclick = stop;
    // Only Cloudflare's interactive mode gives a visitor extra time.
    current.state.onPrompt = () => {
      clearTimeout(timer);
      timer = window.setTimeout(stop, 20000);
      host.append(local);
    };
    if (current.state.interactive) current.state.onPrompt();
    try {
      const token = await current.result;
      signal.throwIfAborted();
      if (!token || current.controller.signal.aborted)
        throw new Error("Verification incomplete");
      headers["X-Turnstile-Token"] = token;
      const routeDeadline = current.state.interactive
        ? AbortSignal.timeout(9500)
        : deadline;
      return { headers, signal: AbortSignal.any([signal, routeDeadline]) };
    } finally {
      current.state.onPrompt = () => {};
      local.remove();
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
    }
  }
  return { prepare, cancel, authorize };
}

async function verify(
  action: Action,
  host: HTMLElement,
  signal: AbortSignal,
  onPrompt: () => void,
) {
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
            "before-interactive-callback": onPrompt,
            "unsupported-callback": fail,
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
