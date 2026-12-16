import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { User } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { EditorAccessCard } from "@/components/EditorAccessCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { uploadImage } from "@/lib/upload-image";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [{ title: "الملف الشخصي — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const key = ["profile", user.id];
  const [name, setName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: profile } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name,avatar_url")
        .eq("id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (profile) {
      setName(profile.display_name);
      setAvatarUrl(profile.avatar_url);
    }
  }, [profile]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("profiles")
        .update({
          display_name: name.trim(),
          avatar_url: avatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: key });
      toast.success("تم حفظ الملف الشخصي");
    },
    onError: () => toast.error("تعذر الحفظ"),
  });

  async function pickAvatar(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      setAvatarUrl(await uploadImage(`avatars/${user.id}`, file));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر رفع الصورة.");
    } finally {
      setUploading(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">الملف الشخصي</h1>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-5 rounded-xl border bg-card p-5">
        <div className="flex items-center gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-gold/60 bg-secondary text-gold">
            {avatarUrl ? (
              <img src={avatarUrl} alt="صورتك الشخصية" className="size-full object-cover" />
            ) : (
              <User className="size-8" aria-label="لا توجد صورة" />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor="avatar">الصورة الشخصية</Label>
            <Input
              id="avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => void pickAvatar(e.target.files?.[0])}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="display-name">الاسم الظاهر</Label>
          <Input
            id="display-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>الإيميل</Label>
          <p dir="ltr" className="truncate text-right text-sm text-muted-foreground">
            {user.email}
          </p>
        </div>
        <Button type="submit" disabled={save.isPending || uploading}>
          {uploading ? "جارٍ رفع الصورة…" : "حفظ"}
        </Button>
      </form>
      <EditorAccessCard userId={user.id} email={user.email ?? ""} />
    </div>
  );
}
