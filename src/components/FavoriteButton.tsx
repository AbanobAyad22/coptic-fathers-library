import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export function FavoriteButton({ contentId }: { contentId: string }) {
  const { user, ready } = useAuth();
  const queryClient = useQueryClient();
  const key = ["favorite", contentId, user?.id];

  const { data: isFavorite = false } = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select("id")
        .eq("content_id", contentId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  const toggle = useMutation({
    mutationFn: async () => {
      const { error } = isFavorite
        ? await supabase.from("favorites").delete().eq("content_id", contentId)
        : await supabase.from("favorites").insert({ content_id: contentId });
      if (error) throw error;
      return !isFavorite;
    },
    onSuccess: (nowFavorite) => {
      queryClient.setQueryData(key, nowFavorite);
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
      toast.success(nowFavorite ? "أُضيف إلى المفضلة" : "أُزيل من المفضلة");
    },
    onError: () => toast.error("تعذر تحديث المفضلة"),
  });

  if (ready && !user) {
    return (
      <Button variant="outline" asChild>
        <Link to="/auth">
          <Heart className="size-4" />
          سجّل الدخول للإضافة للمفضلة
        </Link>
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      onClick={() => toggle.mutate()}
      disabled={!user || toggle.isPending}
      aria-pressed={isFavorite}
    >
      <Heart className={cn("size-4", isFavorite && "fill-gold text-gold")} />
      {isFavorite ? "في المفضلة" : "إضافة للمفضلة"}
    </Button>
  );
}
