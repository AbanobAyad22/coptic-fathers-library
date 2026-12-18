import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useCanChange } from "@/hooks/use-auth";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { FatherAvatar } from "@/components/FatherAvatar";
import { EmptyState } from "@/components/PageStates";
import { RichTextEditor } from "@/components/RichTextEditor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { uploadImage } from "@/lib/upload-image";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminFathers,
});

type FatherForm = {
  id: string | null;
  name: string;
  slug: string;
  bio: string;
  lifeStory: string;
  birthYear: string;
  reposeYear: string;
  imageUrl: string;
  sortOrder: string;
};

const EMPTY: FatherForm = {
  id: null,
  name: "",
  slug: "",
  bio: "",
  lifeStory: "",
  birthYear: "",
  reposeYear: "",
  imageUrl: "",
  sortOrder: "0",
};

function toYear(value: string): number | null {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : null;
}

function AdminFathers() {
  const queryClient = useQueryClient();
  const canChange = useCanChange();
  const [form, setForm] = useState<FatherForm | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: fathers = [], isPending } = useQuery({
    queryKey: ["admin", "fathers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("fathers")
        .select("*")
        .order("sort_order")
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async (f: FatherForm) => {
      const row = {
        name: f.name.trim(),
        slug: f.slug.trim().toLowerCase(),
        bio: f.bio.trim(),
        life_story: f.lifeStory,
        birth_year: toYear(f.birthYear),
        repose_year: toYear(f.reposeYear),
        image_url: f.imageUrl.trim() || null,
        sort_order: toYear(f.sortOrder) ?? 0,
      };
      const { error } = f.id
        ? await supabase.from("fathers").update(row).eq("id", f.id)
        : await supabase.from("fathers").insert(row);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries();
      setForm(null);
      toast.success("تم الحفظ");
    },
    onError: (error: { code?: string }) =>
      toast.error(error.code === "23505" ? "هذا الرابط المختصر مستخدم لأب آخر." : "تعذر الحفظ."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("fathers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries();
      toast.success("تم الحذف");
    },
    onError: () => toast.error("تعذر الحذف."),
  });

  async function pickImage(file: File | undefined) {
    if (!file || !form) return;
    setUploading(true);
    try {
      const url = await uploadImage("fathers", file);
      setForm((current) => (current ? { ...current, imageUrl: url } : current));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر رفع الصورة.");
    } finally {
      setUploading(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!/^[a-z0-9-]+$/.test(form.slug.trim().toLowerCase())) {
      toast.error("الرابط المختصر يقبل حروفاً إنجليزية صغيرة وأرقاماً وشرطة (-) فقط.");
      return;
    }
    save.mutate(form);
  }

  const set = (patch: Partial<FatherForm>) =>
    setForm((current) => (current ? { ...current, ...patch } : current));

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">الآباء ({fathers.length})</h2>
        <Button onClick={() => setForm(EMPTY)}>
          <Plus className="size-4" />
          إضافة أب
        </Button>
      </div>

      <div className="mt-4 flex flex-col gap-2">
        {isPending ? (
          <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
        ) : fathers.length === 0 ? (
          <EmptyState>لا يوجد آباء بعد.</EmptyState>
        ) : (
          fathers.map((f) => (
            <div
              key={f.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-card p-3"
            >
              <FatherAvatar name={f.name} imageUrl={f.image_url} className="w-12" />
              <div className="min-w-0">
                <p className="truncate font-bold">{f.name}</p>
                <p dir="ltr" className="truncate text-right text-xs text-muted-foreground">
                  {f.slug}
                </p>
              </div>
              {canChange(f.created_by) && (
                <div className="flex shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`تعديل ${f.name}`}
                    onClick={() =>
                      setForm({
                        id: f.id,
                        name: f.name,
                        slug: f.slug,
                        bio: f.bio,
                        lifeStory: f.life_story,
                        birthYear: f.birth_year?.toString() ?? "",
                        reposeYear: f.repose_year?.toString() ?? "",
                        imageUrl: f.image_url ?? "",
                        sortOrder: f.sort_order.toString(),
                      })
                    }
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <ConfirmDelete name={f.name} onConfirm={() => remove.mutate(f.id)} />
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <Dialog open={form !== null} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form?.id ? "تعديل أب" : "إضافة أب"}</DialogTitle>
          </DialogHeader>
          {form && (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="f-name">الاسم</Label>
                <Input
                  id="f-name"
                  value={form.name}
                  onChange={(e) => set({ name: e.target.value })}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="f-slug">الرابط المختصر (بالإنجليزية، مثل: pope-kyrillos)</Label>
                <Input
                  id="f-slug"
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) => set({ slug: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="f-birth">سنة الميلاد</Label>
                  <Input
                    id="f-birth"
                    type="number"
                    value={form.birthYear}
                    onChange={(e) => set({ birthYear: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="f-repose">سنة النياحة</Label>
                  <Input
                    id="f-repose"
                    type="number"
                    value={form.reposeYear}
                    onChange={(e) => set({ reposeYear: e.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="f-order">الترتيب</Label>
                  <Input
                    id="f-order"
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => set({ sortOrder: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="f-image">الصورة</Label>
                <div className="flex items-center gap-3">
                  <FatherAvatar
                    name={form.name}
                    imageUrl={form.imageUrl || null}
                    className="w-14"
                  />
                  <Input
                    id="f-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={(e) => void pickImage(e.target.files?.[0])}
                  />
                </div>
                {form.imageUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={() => set({ imageUrl: "" })}
                  >
                    إزالة الصورة
                  </Button>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="f-bio">النبذة</Label>
                <Textarea
                  id="f-bio"
                  rows={3}
                  value={form.bio}
                  onChange={(e) => set({ bio: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>قصة حياته</Label>
                <RichTextEditor
                  key={form.id ?? "new"}
                  label="قصة حياته"
                  value={form.lifeStory}
                  onChange={(lifeStory) => set({ lifeStory })}
                />
              </div>
              <Button type="submit" disabled={save.isPending || uploading}>
                {uploading ? "جارٍ رفع الصورة…" : "حفظ"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
