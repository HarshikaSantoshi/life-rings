import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void> };

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Tells people how to put Life Rings on their home screen, where it works offline. */
export function InstallHint() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(isStandalone);
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;
  if (prompt) {
    return (
      <p className="install">
        <button type="button" className="quiet" onClick={() => prompt.prompt()}>
          Install Life Rings
        </button>{" "}
        to use it offline, like an app.
      </p>
    );
  }
  if (ios) {
    return (
      <p className="install">
        To use it offline like an app, tap Share in Safari, then Add to Home Screen. Rings you log in the browser stay in
        the browser, so install it first or turn on sync.
      </p>
    );
  }
  return null;
}
