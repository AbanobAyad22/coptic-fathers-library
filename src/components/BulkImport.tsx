import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { bodyToHtml, parseImport } from "@/lib/content-import";

const SAMPLE = `title,body,type,father,topic,source,source_url
عن الصلاة,"الصلاة وقوف القلب في حضرة الله.",quote,اسم الأب,الصلاة,اسم الكتاب,`;

/** Admin tool: paste or upload a CSV/JSON file to add many contents at once. */
export function BulkImport() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const parsed = text.trim() ? parseImport(text) : null;

  const run = useMutation({
    mutationFn: async () => {
      if (!parsed) return 0;
      const [fathers, topics] = await Promise.all([
        supabase.from("fathers").select("id,name,slug"),
        supabase.from("topics").select("id,name,slug"),
      ]);
      if (fathers.error) throw fathers.error;
      if (topics.error) throw topics.error;
      const find = <T extends { id: string; name: string; slug: string }>(list: T[], key: string) =>
        list.find((x) => x.name === key || x.slug === key);

      const problems: string[] = [];
      const rows = parsed.rows.flatMap((r, i) => {
        const father = find(fathers.data, r.father);
        if (!father) {
          problems.push(`السطر ${i + 1}: الأب «${r.father}» غير موجود.`);
          return [];
        }
        const topic = r.topic ? find(topics.data, r.topic) : undefined;
        if (r.topic && !topic) {
          problems.push(`السطر ${i + 1}: الموضوع «${r.topic}» غير موجود.`);
          return [];
        }
        return [
          {
            title: r.title,
            body: bodyToHtml(r.body),
            type: r.type,
            father_id: father.id,
            topic_id: topic?.id ?? null,
            source: r.source,
            source_url: r.sourceUrl || null,
          },
        ];
      });
      if (problems.length) throw new Error(problems.slice(0, 5).join("\n"));
      const { error } = await supabase.from("contents").insert(rows);
      if (error) throw error;
      return rows.length;
    },
    onSuccess: (n) => {
      void queryClient.invalidateQueries();
      toast.success(`أُضيف ${n} عنصر`);
      setText("");
      setOpen(false);
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "تعذر الاستيراد."),
  });

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Upload className="size-4" />
        استيراد جماعي
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>استيراد محتوى من CSV أو JSON</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            الأعمدة: title, body, type (book/sermon/article/meditation/quote), father (الاسم أو
            slug), topic (اختياري), source (مطلوب), source_url (اختياري). لا يُضاف شيء إذا وُجد خطأ في
            أي سطر.
          </p>
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            aria-label="ملف الاستيراد"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void file.text().then(setText);
            }}
          />
          <Textarea
            dir="auto"
            rows={8}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={SAMPLE}
            aria-label="بيانات الاستيراد"
          />
          {parsed && (
            <div className="text-sm">
              <p className="font-semibold">{parsed.rows.length} سطر صالح</p>
              {parsed.errors.length > 0 && (
                <ul className="mt-1 max-h-32 list-disc space-y-0.5 overflow-y-auto ps-5 text-destructive">
                  {parsed.errors.slice(0, 20).map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <Button
            onClick={() => run.mutate()}
            disabled={
              !parsed || parsed.rows.length === 0 || parsed.errors.length > 0 || run.isPending
            }
          >
            {run.isPending ? "جارٍ الاستيراد…" : "استيراد"}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
