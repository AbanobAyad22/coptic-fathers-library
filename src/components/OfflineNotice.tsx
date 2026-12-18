import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

/** Tells the reader the connection dropped; saved books and visited pages keep working. */
export function OfflineNotice() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-destructive px-3 py-1.5 text-xs font-bold text-destructive-foreground"
    >
      <WifiOff className="size-3.5" aria-hidden /> لا يوجد اتصال — يمكنك قراءة ما حفظته أو زرته من
      قبل
    </div>
  );
}
