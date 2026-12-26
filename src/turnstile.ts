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
    const fail = () => {
      loading = undefined;
      script.remove();
      reject(new Error("Verification unavailable"));
    };
    script.onerror = fail;
    script.onload = () => {
      const api = (window as Window & { turnstile?: Turnstile }).turnstile;
      if (api) resolve(api);
      else fail();
    };
    document.head.append(script);
  }));
}

export async function verifiedHeaders(
  action: Action,
  host: HTMLElement,
  signal: AbortSignal,
) {
  const headers = { "Content-Type": "application/json" };
  if (import.meta.env.DEV) return headers;
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(30000)]);
  deadline.throwIfAborted();
  const container = document.createElement("div");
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
    return { ...headers, "X-Turnstile-Token": token };
  } finally {
    remove?.();
    container.remove();
  }
}
