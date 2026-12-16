import { useMutation } from "@tanstack/react-query";
import { Highlighter } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

/** Shares the text selected in the article with the reading group as a highlight. */
export function ShareSelection({ groupId }: { groupId: string }) {
  const share = useMutation({
    mutationFn: async (quote: string) => {
      const { error } = await supabase
        .from("group_posts")
        .insert({ group_id: groupId, kind: "highlight", quote });
      if (error) throw error;
    },
    onSuccess: () => toast.success("شُورك المقطع مع المجموعة"),
    onError: () => toast.error("تعذرت المشاركة. هل أنت عضو في المجموعة؟"),
  });

  return (
    <Button
      variant="outline"
      disabled={share.isPending}
      onClick={() => {
        const quote = (window.getSelection()?.toString() ?? "").replace(/\s+/g, " ").trim();
        if (!quote) {
          toast.info("حدّد جزءًا من النص أولًا");
          return;
        }
        share.mutate(quote.slice(0, 600));
      }}
    >
      <Highlighter className="size-4" />
      شارك المقطع المحدد
    </Button>
  );
}
