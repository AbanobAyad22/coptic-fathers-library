import { useNavigate } from "@tanstack/react-router";
import { Phone, PhoneOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

type Ring = { groupId: string; group: string; caller: string };

const RING_MS = 40_000;

/** Rings when another member starts a group call; accepting opens the group and joins the call. */
export function IncomingCall() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ring, setRing] = useState<Ring | null>(null);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`ring-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "group_posts" },
        ({
          new: row,
        }: {
          new: { group_id: string; user_id: string; kind: string; created_at: string };
        }) => {
          if (row.kind !== "call" || row.user_id === userId) return;
          if (Date.now() - Date.parse(row.created_at) > RING_MS) return;
          if (window.location.pathname === `/groups/${row.group_id}`) return;
          void Promise.all([
            supabase.from("reading_groups").select("name").eq("id", row.group_id).maybeSingle(),
            supabase.from("profiles").select("display_name").eq("id", row.user_id).maybeSingle(),
          ]).then(([g, p]) =>
            setRing({
              groupId: row.group_id,
              group: g.data?.name ?? "مجموعة قراءة",
              caller: p.data?.display_name || "أحد الأعضاء",
            }),
          );
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    if (!ring) return;
    const stop = setTimeout(() => setRing(null), RING_MS);
    let beep: ReturnType<typeof setInterval> | undefined;
    try {
      const audio = new AudioContext();
      ctx.current = audio;
      const tone = () => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.frequency.value = 880;
        gain.gain.value = 0.15;
        osc.connect(gain).connect(audio.destination);
        osc.start();
        osc.stop(audio.currentTime + 0.4);
        navigator.vibrate?.(300);
      };
      tone();
      beep = setInterval(tone, 1500);
    } catch {
      // Autoplay can be blocked until the user interacts; the visual prompt still shows.
    }
    return () => {
      clearTimeout(stop);
      if (beep) clearInterval(beep);
      void ctx.current?.close().catch(() => undefined);
      ctx.current = null;
    };
  }, [ring]);

  if (!ring) return null;

  return (
    <div
      role="alertdialog"
      aria-label="مكالمة واردة"
      dir="rtl"
      className="fixed inset-x-3 top-16 z-[70] mx-auto max-w-sm rounded-2xl border border-gold/50 bg-card p-4 shadow-xl"
    >
      <p className="text-sm text-muted-foreground">مكالمة صوتية واردة</p>
      <p className="mt-1 font-bold">{ring.caller}</p>
      <p className="truncate text-sm">{ring.group}</p>
      <div className="mt-3 flex gap-2">
        <Button
          className="flex-1 bg-green-600 text-white hover:bg-green-700"
          onClick={() => {
            const { groupId } = ring;
            setRing(null);
            void navigate({ to: "/groups/$id", params: { id: groupId }, search: { call: 1 } });
          }}
        >
          <Phone className="size-4" /> قبول
        </Button>
        <Button variant="destructive" className="flex-1" onClick={() => setRing(null)}>
          <PhoneOff className="size-4" /> رفض
        </Button>
      </div>
    </div>
  );
}
