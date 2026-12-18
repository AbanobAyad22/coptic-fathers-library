import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { cairoDateString } from "@/lib/daily-quote";
import { minutesToSessionToday } from "@/lib/groups";

const BEFORE = 15;
const AFTER = 5;

/** While the site is open, reminds the user shortly before a reading group's weekly session. */
export function GroupReminder() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const userId = user?.id;

  const groups = useQuery({
    queryKey: ["group-schedules", userId],
    enabled: Boolean(userId),
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reading_groups")
        .select("id,name,schedule_days,schedule_time")
        .not("schedule_time", "is", null);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const list = groups.data;
    if (!userId || !list?.length) return;
    const check = () => {
      const now = new Date();
      for (const g of list) {
        const left = minutesToSessionToday(g.schedule_days, g.schedule_time, now);
        if (left === null || left > BEFORE || left < -AFTER) continue;
        const key = `reminded:${userId}:${g.id}:${cairoDateString(now)}`;
        try {
          if (window.localStorage.getItem(key)) continue;
          window.localStorage.setItem(key, "1");
        } catch {
          // storage unavailable: the reminder may repeat on reload
        }
        navigator.vibrate?.(200);
        toast(
          left > 0 ? `موعد قراءة «${g.name}» بعد ${left} دقيقة` : `بدأ الآن موعد قراءة «${g.name}»`,
          {
            duration: 30_000,
            action: {
              label: "افتح المجموعة",
              onClick: () => void navigate({ to: "/groups/$id", params: { id: g.id } }),
            },
          },
        );
      }
    };
    check();
    const timer = setInterval(check, 60_000);
    return () => clearInterval(timer);
  }, [groups.data, userId, navigate]);

  return null;
}
