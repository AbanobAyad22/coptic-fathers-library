import { Download } from "lucide-react";
import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void> };

/** Install button: uses the browser's install prompt, or explains the manual steps. */
export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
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

  return (
    <div className="flex w-full flex-col items-center md:mt-3 md:block md:w-auto">
      <button
        type="button"
        onClick={() => {
          if (prompt) void prompt.prompt().then(() => setPrompt(null));
          else setHint((v) => !v);
        }}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gold/50 bg-card px-3 text-sm font-semibold text-foreground hover:border-gold"
      >
        <Download className="size-4 text-gold" aria-hidden /> ثبّت التطبيق على هاتفك
      </button>
      {hint && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {ios
            ? "من Safari اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»."
            : "من Chrome اضغط قائمة ⋮ في أعلى المتصفح ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»."}
        </p>
      )}
    </div>
  );
}
