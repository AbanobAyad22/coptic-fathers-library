import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function AddToCollection({ contentId }: { contentId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const userId = user?.id;

  const { data } = useQuery({
    queryKey: ["collection-picker", userId, contentId],
    enabled: !!userId,
    queryFn: async () => {
      const [cols, items] = await Promise.all([
        supabase.from("collections").select("id,name").order("created_at"),
        supabase.from("collection_items").select("collection_id").eq("content_id", contentId),
      ]);
      if (cols.error) throw cols.error;
      if (items.error) throw items.error;
      return {
        collections: cols.data,
        inIds: new Set(items.data.map((i) => i.collection_id)),
      };
    },
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["collection-picker"] });
    void queryClient.invalidateQueries({ queryKey: ["collections"] });
  };

  const toggle = useMutation({
    mutationFn: async ({ id, has }: { id: string; has: boolean }) => {
      const q = supabase.from("collection_items");
      const { error } = has
        ? await q.delete().eq("collection_id", id).eq("content_id", contentId)
        : await q.insert({ collection_id: id, content_id: contentId });
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("تعذر تحديث المجموعة"),
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: col, error } = await supabase
        .from("collections")
        .insert({ name: name.trim() })
        .select("id")
        .single();
      if (error) throw error;
      const { error: e2 } = await supabase
        .from("collection_items")
        .insert({ collection_id: col.id, content_id: contentId });
      if (e2) throw e2;
    },
    onSuccess: () => {
      setName("");
      refresh();
      toast.success("أُنشئت المجموعة وأُضيف المحتوى إليها");
    },
    onError: () => toast.error("تعذر إنشاء المجموعة"),
  });

  if (!user) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <FolderPlus className="size-4" />
          إضافة لمجموعة
        </Button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" className="w-72 space-y-3">
        <p className="text-sm font-bold">مجموعاتي</p>
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {data?.collections.length === 0 && (
            <p className="text-xs text-muted-foreground">لا توجد مجموعات بعد.</p>
          )}
          {data?.collections.map((c) => {
            const has = data.inIds.has(c.id);
            return (
              <label key={c.id} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={has}
                  onChange={() => toggle.mutate({ id: c.id, has })}
                />
                {c.name}
              </label>
            );
          })}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) create.mutate();
          }}
        >
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مجموعة جديدة…"
            maxLength={80}
            aria-label="اسم المجموعة الجديدة"
          />
          <Button type="submit" size="sm" disabled={!name.trim() || create.isPending}>
            إنشاء
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
