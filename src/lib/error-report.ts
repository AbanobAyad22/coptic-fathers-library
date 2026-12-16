import { supabase } from "@/integrations/supabase/client";

const seen = new Set<string>();

/** Stores an unexpected browser error so an admin can review it; failures here are ignored. */
export function reportError(error: unknown): void {
  try {
    const err = error instanceof Error ? error : new Error(String(error));
    const message = err.message.slice(0, 500);
    if (!message || seen.has(message) || seen.size > 20) return;
    seen.add(message);
    void supabase
      .from("error_logs")
      .insert({
        message,
        stack: err.stack?.slice(0, 4000) ?? null,
        url: window.location.pathname.slice(0, 500),
      })
      .then(() => undefined);
  } catch {
    // Reporting must never throw.
  }
}

export function installErrorReporting(): () => void {
  const onError = (e: ErrorEvent) => reportError(e.error ?? e.message);
  const onRejection = (e: PromiseRejectionEvent) => reportError(e.reason);
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}
