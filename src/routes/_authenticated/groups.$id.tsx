import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, Copy, Flame, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { EmptyState, PageContainer } from "@/components/PageStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { extractSections, inviteUrl, streakOf } from "@/lib/groups";
import { contentQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/groups/$id")({
  head: () => ({
    meta: [{ title: "مجموعة قراءة — مكتبة الآباء" }, { name: "robots", content: "noindex" }],
  }),
  component: GroupPage,
});

function GroupPage() {
  const { id } = Route.useParams();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [postSection, setPostSection] = useState("");

  const group = useQuery({
    queryKey: ["group", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reading_groups")
        .select("id,name,content_id,owner_id,invite_code")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const content = useQuery({
    ...contentQuery(group.data?.content_id ?? ""),
    enabled: !!group.data,
  });
  const members = useQuery({
    queryKey: ["group-members", id],
    enabled: !!group.data,
    queryFn: async () => {
      const [m, p, prof] = await Promise.all([
        supabase.from("group_members").select("user_id").eq("group_id", id),
        supabase.from("group_progress").select("user_id,section,done_at").eq("group_id", id),
        supabase.from("profiles").select("id,display_name"),
      ]);
      if (m.error) throw m.error;
      if (p.error) throw p.error;
      const names = new Map((prof.data ?? []).map((x) => [x.id, x.display_name]));
      return { members: m.data, progress: p.data, names };
    },
  });
  const posts = useQuery({
    queryKey: ["group-posts", id],
    enabled: !!group.data,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("group_posts")
        .select("id,user_id,kind,section,quote,body,created_at")
        .eq("group_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const groupFound = !!group.data;
  useEffect(() => {
    if (!groupFound) return;
    const refetch = () => {
      void queryClient.invalidateQueries({ queryKey: ["group-posts", id] });
      void queryClient.invalidateQueries({ queryKey: ["group-members", id] });
    };
    const filter = `group_id=eq.${id}`;
    const channel = supabase
      .channel(`group-${id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "group_posts", filter },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "group_progress", filter },
        refetch,
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [groupFound, id, queryClient]);

  const sections = useMemo(() => extractSections(content.data?.html ?? ""), [content.data]);
  const titleOf = (key: string | null) => sections.find((s) => s.key === key)?.title;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["group-members", id] });
    void queryClient.invalidateQueries({ queryKey: ["group-posts", id] });
  };

  const toggle = useMutation({
    mutationFn: async ({ section, done }: { section: string; done: boolean }) => {
      const q = supabase.from("group_progress");
      const { error } = done
        ? await q.delete().eq("group_id", id).eq("user_id", user.id).eq("section", section)
        : await q.insert({ group_id: id, user_id: user.id, section });
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("تعذر تحديث التقدم"),
  });
  const invite = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("group_invites")
        .insert({ group_id: id, email: email.trim().toLowerCase() });
      if (error) throw error;
    },
    onSuccess: () => {
      setEmail("");
      toast.success("تمت الدعوة. ستظهر لصاحب البريد في صفحة القراءة الجماعية بعد دخوله.");
    },
    onError: () => toast.error("تعذر إرسال الدعوة. تأكد من البريد."),
  });
  const post = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("group_posts").insert({
        group_id: id,
        kind: "comment",
        body: comment.trim(),
        section: postSection || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setComment("");
      refresh();
    },
    onError: () => toast.error("تعذر نشر التعليق"),
  });
  const removePost = useMutation({
    mutationFn: async (postId: string) => {
      const { error } = await supabase.from("group_posts").delete().eq("id", postId);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: () => toast.error("تعذر الحذف"),
  });
  const leave = useMutation({
    mutationFn: async () => {
      const { error } =
        group.data?.owner_id === user.id
          ? await supabase.from("reading_groups").delete().eq("id", id)
          : await supabase.from("group_members").delete().eq("group_id", id).eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["groups"] });
      void navigate({ to: "/groups" });
    },
    onError: () => toast.error("تعذر تنفيذ العملية"),
  });

  if (group.isPending) {
    return (
      <PageContainer>
        <p className="text-sm text-muted-foreground">جارٍ التحميل…</p>
      </PageContainer>
    );
  }
  if (group.isError || !group.data) {
    return (
      <PageContainer>
        <EmptyState>المجموعة غير موجودة أو لست عضوًا فيها.</EmptyState>
      </PageContainer>
    );
  }

  const g = group.data;
  const isOwner = g.owner_id === user.id;
  const progress = members.data?.progress ?? [];
  const mine = new Set(progress.filter((p) => p.user_id === user.id).map((p) => p.section));
  const board = (members.data?.members ?? [])
    .map((m) => {
      const rows = progress.filter((p) => p.user_id === m.user_id);
      return {
        userId: m.user_id,
        name: members.data?.names.get(m.user_id) || "عضو",
        done: rows.length,
        streak: streakOf(rows.map((r) => r.done_at)),
      };
    })
    .sort((a, b) => b.done - a.done || b.streak - a.streak);
  const nameOf = (uid: string) => members.data?.names.get(uid) || "عضو";
  const link = inviteUrl(window.location.origin, g.invite_code);

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">{g.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        نقرأ:{" "}
        <Link
          to="/content/$id"
          params={{ id: g.content_id }}
          search={{ group: g.id }}
          className="text-primary underline"
        >
          {content.data?.title ?? "المحتوى"}
        </Link>
      </p>

      <section className="mt-6 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-bold">ترتيب القراء</h2>
        <ol className="space-y-1 text-sm">
          {board.map((b, i) => (
            <li key={b.userId} className="flex items-center gap-2">
              <span className="w-5 text-muted-foreground">{i + 1}</span>
              <span className="flex-1 truncate">{b.name}</span>
              <span>
                {b.done} / {sections.length}
              </span>
              {b.streak > 0 && (
                <span className="flex items-center gap-0.5 text-orange-600">
                  <Flame className="size-4" />
                  {b.streak}
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-6 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-bold">تقدمي</h2>
        <ul className="space-y-1">
          {sections.map((s) => {
            const done = mine.has(s.key);
            return (
              <li key={s.key} className="flex items-center gap-2 text-sm">
                <Button
                  size="icon"
                  variant={done ? "default" : "outline"}
                  className="size-7"
                  aria-label={done ? "إلغاء القراءة" : "تمت القراءة"}
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate({ section: s.key, done })}
                >
                  {done && <Check className="size-4" />}
                </Button>
                <Link
                  to="/content/$id"
                  params={{ id: g.content_id }}
                  search={{ group: g.id }}
                  {...(s.key === "all" ? {} : { hash: s.key })}
                  className="hover:underline"
                >
                  {s.title}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-6 space-y-2 rounded-lg border bg-card p-4">
        <h2 className="font-bold">دعوة الأصدقاء</h2>
        <div className="flex gap-2">
          <Input readOnly value={link} dir="ltr" onFocus={(e) => e.currentTarget.select()} />
          <Button
            variant="outline"
            size="icon"
            aria-label="نسخ الرابط"
            onClick={() =>
              void navigator.clipboard.writeText(link).then(() => toast.success("نُسخ الرابط"))
            }
          >
            <Copy className="size-4" />
          </Button>
        </div>
        {isOwner && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (email.trim()) invite.mutate();
            }}
          >
            <Input
              type="email"
              dir="ltr"
              placeholder="البريد الإلكتروني للصديق"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" disabled={invite.isPending}>
              دعوة
            </Button>
          </form>
        )}
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="font-bold">النقاش والدردشة</h2>
        <p className="text-xs text-muted-foreground">
          تصل رسائل الأعضاء فورًا. Enter للإرسال، وShift+Enter لسطر جديد.
        </p>
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (comment.trim()) post.mutate();
          }}
        >
          <select
            className="w-full rounded-md border bg-background px-2 py-2 text-sm"
            value={postSection}
            onChange={(e) => setPostSection(e.target.value)}
            aria-label="القسم"
          >
            <option value="">تعليق عام</option>
            {sections.map((s) => (
              <option key={s.key} value={s.key}>
                {s.title}
              </option>
            ))}
          </select>
          <Textarea
            value={comment}
            maxLength={2000}
            placeholder="اكتب تعليقًا أو سؤالًا للمجموعة…"
            onChange={(e) => setComment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && comment.trim() && !post.isPending) {
                e.preventDefault();
                post.mutate();
              }
            }}
          />
          <Button type="submit" disabled={!comment.trim() || post.isPending}>
            نشر
          </Button>
        </form>
        {posts.data?.map((p) => (
          <article key={p.id} className="rounded-lg border bg-card p-3 text-sm">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {nameOf(p.user_id)}
                {titleOf(p.section) ? ` — ${titleOf(p.section)}` : ""}
              </span>
              {(p.user_id === user.id || isOwner) && (
                <button
                  aria-label="حذف"
                  onClick={() => removePost.mutate(p.id)}
                  className="hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
            </div>
            {p.quote && (
              <blockquote className="my-2 border-s-4 border-primary/40 ps-3 italic">
                {p.quote}
              </blockquote>
            )}
            {p.body && <p className="whitespace-pre-wrap">{p.body}</p>}
          </article>
        ))}
      </section>

      <div className="mt-8">
        <Button
          variant="outline"
          className="text-destructive"
          onClick={() => {
            if (window.confirm(isOwner ? "حذف المجموعة للجميع؟" : "مغادرة المجموعة؟"))
              leave.mutate();
          }}
        >
          {isOwner ? "حذف المجموعة" : "مغادرة المجموعة"}
        </Button>
      </div>
    </PageContainer>
  );
}
