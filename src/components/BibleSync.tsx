import { useEffect } from "react";

import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import {
  getBibleState,
  mergeBibleStates,
  sanitizeState,
  subscribeBible,
  updateBible,
} from "@/lib/bible-store";
import type { Json } from "@/integrations/supabase/types";

/** Keeps the signed-in user's Bible highlights, notes and plan in their account. */
export function BibleSync() {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;

    const push = async () => {
      await supabase.from("user_bible_state").upsert({
        user_id: userId,
        state: getBibleState() as unknown as Json,
        updated_at: new Date().toISOString(),
      });
    };

    void (async () => {
      const { data, error } = await supabase
        .from("user_bible_state")
        .select("state")
        .eq("user_id", userId)
        .maybeSingle();
      if (cancelled || error) return;
      const merged = mergeBibleStates(sanitizeState(data?.state), getBibleState());
      updateBible(() => merged);
      await push();
      if (cancelled) return;
      unsubscribe = subscribeBible(() => {
        clearTimeout(timer);
        timer = setTimeout(() => void push(), 1500);
      });
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      unsubscribe?.();
    };
  }, [userId]);

  return null;
}
