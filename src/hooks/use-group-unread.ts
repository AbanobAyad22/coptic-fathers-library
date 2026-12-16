import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export const UNREAD_KEY = "group-unread";

/** Unread chat messages per group id, kept fresh by Realtime rather than polling. */
export function useGroupUnread(): { byGroup: Record<string, number>; total: number } {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  const { data } = useQuery({
    queryKey: [UNREAD_KEY, userId],
    enabled: !!userId,
    queryFn: async () => {
      const [members, posts] = await Promise.all([
        supabase
          .from("group_members")
          .select("group_id,last_read_at")
          .eq("user_id", userId ?? ""),
        supabase
          .from("group_posts")
          .select("group_id,user_id,created_at")
          .neq("user_id", userId ?? "")
          .order("created_at", { ascending: false })
          .limit(500),
      ]);
      if (members.error) throw members.error;
      if (posts.error) throw posts.error;
      const readAt = new Map(members.data.map((m) => [m.group_id, Date.parse(m.last_read_at)]));
      const byGroup: Record<string, number> = {};
      for (const p of posts.data) {
        const seen = readAt.get(p.group_id);
        if (seen !== undefined && Date.parse(p.created_at) > seen) {
          byGroup[p.group_id] = (byGroup[p.group_id] ?? 0) + 1;
        }
      }
      return byGroup;
    },
  });

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`unread-${userId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "group_posts" }, () => {
        void queryClient.invalidateQueries({ queryKey: [UNREAD_KEY] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  const byGroup = data ?? {};
  return { byGroup, total: Object.values(byGroup).reduce((a, b) => a + b, 0) };
}
