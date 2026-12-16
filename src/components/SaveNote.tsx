import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NotebookPen } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

/** Saves the selected passage, with an optional note, to the reader's private notes. */
export function SaveNote({ contentId }: { contentId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [quote, setQuote] = useState("");
  const [note, setNote] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("user_notes").insert({
        content_id: contentId,
        quote: quote || null,
        note: note.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setOpen(false);
      setNote("");
      void queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success("حُفظت في ملاحظاتي");
    },
    onError: () => toast.error("تعذر الحفظ"),
  });

  if (!user) return null;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          // Read the selection before the button click clears it.
          setQuote(
            (window.getSelection()?.toString() ?? "").replace(/\s+/g, " ").trim().slice(0, 600),
          );
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline">
          <NotebookPen className="size-4" />
          حفظ ملاحظة
        </Button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" className="w-80 space-y-2">
        {quote ? (
          <blockquote className="max-h-28 overflow-y-auto border-s-4 border-gold ps-2 text-sm italic">
            {quote}
          </blockquote>
        ) : (
          <p className="text-xs text-muted-foreground">
            حدّد جزءًا من النص قبل الضغط لحفظه كاقتباس، أو اكتب ملاحظة عامة.
          </p>
        )}
        <Textarea
          value={note}
          maxLength={2000}
          placeholder="ملاحظتك (اختياري)"
          onChange={(e) => setNote(e.target.value)}
        />
        <Button
          className="w-full"
          disabled={(!quote && !note.trim()) || save.isPending}
          onClick={() => save.mutate()}
        >
          حفظ
        </Button>
      </PopoverContent>
    </Popover>
  );
}
