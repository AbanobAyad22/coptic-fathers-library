import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

export function StartGroup({ contentId, title }: { contentId: string; title: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(`قراءة: ${title}`.slice(0, 80));

  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("reading_groups")
        .insert({ name: name.trim(), content_id: contentId })
        .select("id")
        .single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => void navigate({ to: "/groups/$id", params: { id } }),
    onError: () => toast.error("تعذر إنشاء مجموعة القراءة"),
  });

  if (!user) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <Users className="size-4" />
          قراءة جماعية
        </Button>
      </PopoverTrigger>
      <PopoverContent dir="rtl" className="w-72 space-y-2">
        <p className="text-sm text-muted-foreground">
          ابدأ مجموعة تقرأ هذا المحتوى معًا مع أصدقائك.
        </p>
        <Input
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          aria-label="اسم المجموعة"
        />
        <Button
          className="w-full"
          disabled={!name.trim() || create.isPending}
          onClick={() => create.mutate()}
        >
          إنشاء المجموعة
        </Button>
      </PopoverContent>
    </Popover>
  );
}
