import { Send, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { Section } from "@/lib/groups";
import { cn } from "@/lib/utils";

export type ChatPost = {
  id: string;
  user_id: string;
  kind: string;
  section: string | null;
  quote: string | null;
  body: string | null;
  created_at: string;
};

const NAME_COLORS = [
  "text-emerald-600",
  "text-sky-600",
  "text-rose-600",
  "text-amber-600",
  "text-violet-600",
  "text-teal-600",
];

function colorFor(userId: string): string {
  let h = 0;
  for (const ch of userId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return NAME_COLORS[h % NAME_COLORS.length] ?? "text-emerald-600";
}

const timeFmt = new Intl.DateTimeFormat("ar-EG", { hour: "numeric", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" });

function dayKey(iso: string): string {
  return new Date(iso).toDateString();
}

type Props = {
  posts: ChatPost[];
  sections: Section[];
  userId: string;
  isOwner: boolean;
  nameOf: (userId: string) => string;
  sending: boolean;
  typingNames: string[];
  onTyping: () => void;
  onSend: (body: string, section: string) => void;
  onDelete: (id: string) => void;
};

/** A WhatsApp-style conversation: bubbles, day separators and a pill composer. */
export function GroupChat({
  posts,
  sections,
  userId,
  isOwner,
  nameOf,
  sending,
  typingNames,
  onTyping,
  onSend,
  onDelete,
}: Props) {
  const [text, setText] = useState("");
  const [section, setSection] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  // The query returns newest first; a chat reads oldest to newest.
  const ordered = [...posts].reverse();
  const last = ordered[ordered.length - 1]?.id;

  useEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [last]);

  const send = () => {
    const body = text.trim();
    if (!body || sending) return;
    stick.current = true;
    onSend(body, section);
    setText("");
  };

  return (
    <div className="overflow-hidden rounded-xl border shadow-sm">
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="flex h-[26rem] flex-col gap-1 overflow-y-auto bg-[#efeae2] px-3 py-3 dark:bg-[#0b141a]"
      >
        {ordered.length === 0 && (
          <p className="m-auto rounded-lg bg-white/80 px-3 py-1.5 text-xs text-muted-foreground dark:bg-[#182229]">
            لا رسائل بعد. ابدأ المحادثة 👋
          </p>
        )}
        {ordered.map((p, i) => {
          const mine = p.user_id === userId;
          const prev = ordered[i - 1];
          const newDay = !prev || dayKey(prev.created_at) !== dayKey(p.created_at);
          const sameSender = !!prev && !newDay && prev.user_id === p.user_id;
          const tag = sections.find((s) => s.key === p.section)?.title;
          return (
            <div key={p.id} className="flex flex-col">
              {newDay && (
                <span className="mx-auto my-2 rounded-lg bg-white/90 px-3 py-0.5 text-xs text-muted-foreground shadow-sm dark:bg-[#182229]">
                  {dayFmt.format(new Date(p.created_at))}
                </span>
              )}
              <div
                className={cn(
                  "group relative max-w-[82%] rounded-lg px-2.5 py-1.5 text-sm shadow-sm",
                  mine
                    ? "self-start rounded-tr-none bg-[#d9fdd3] text-black dark:bg-[#005c4b] dark:text-white"
                    : "self-end rounded-tl-none bg-white text-black dark:bg-[#202c33] dark:text-white",
                  sameSender && "mt-0 rounded-lg",
                  !sameSender && !newDay && "mt-1.5",
                )}
              >
                {!mine && !sameSender && (
                  <p className={cn("text-xs font-bold", colorFor(p.user_id))}>
                    {nameOf(p.user_id)}
                  </p>
                )}
                {tag && (
                  <p className="mb-0.5 w-fit rounded bg-black/5 px-1.5 text-[11px] text-muted-foreground dark:bg-white/10">
                    📖 {tag}
                  </p>
                )}
                {p.quote && (
                  <blockquote className="my-1 rounded border-s-4 border-emerald-500 bg-black/5 px-2 py-1 text-xs dark:bg-white/10">
                    {p.quote}
                  </blockquote>
                )}
                {p.body && <p className="whitespace-pre-wrap break-words">{p.body}</p>}
                <span className="mt-0.5 flex items-center justify-end gap-1.5 text-[10px] text-black/50 dark:text-white/60">
                  {(mine || isOwner) && (
                    <button
                      aria-label="حذف"
                      onClick={() => onDelete(p.id)}
                      className="opacity-0 transition-opacity hover:text-red-600 focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                  {timeFmt.format(new Date(p.created_at))}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {typingNames.length > 0 && (
        <p className="bg-[#f0f2f5] px-4 pt-1 text-xs text-emerald-700 dark:bg-[#202c33] dark:text-emerald-400">
          {typingNames.join("، ")} يكتب الآن…
        </p>
      )}
      <form
        className="flex items-end gap-2 bg-[#f0f2f5] p-2 dark:bg-[#202c33]"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {sections.length > 1 && (
            <select
              className="w-fit max-w-full self-start rounded-full bg-transparent px-2 text-xs text-muted-foreground outline-none"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              aria-label="القسم"
            >
              <option value="">رسالة عامة</option>
              {sections.map((s) => (
                <option key={s.key} value={s.key}>
                  📖 {s.title}
                </option>
              ))}
            </select>
          )}
          <textarea
            rows={1}
            value={text}
            maxLength={2000}
            placeholder="اكتب رسالة"
            onChange={(e) => {
              setText(e.target.value);
              onTyping();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            className="max-h-28 min-h-10 w-full resize-none rounded-3xl bg-white px-4 py-2 text-sm text-black outline-none dark:bg-[#2a3942] dark:text-white"
          />
        </div>
        <button
          type="submit"
          aria-label="إرسال"
          disabled={!text.trim() || sending}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white transition-opacity disabled:opacity-50"
        >
          <Send className="size-5 -scale-x-100" />
        </button>
      </form>
    </div>
  );
}
