import { useMutation } from "@tanstack/react-query";
import { Mic, MicOff, Phone, PhoneOff } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useGroupCall } from "@/hooks/use-group-call";
import { supabase } from "@/integrations/supabase/client";

type Props = {
  groupId: string;
  userId: string;
  nameOf: (uid: string) => string;
  autoJoin: boolean;
};

export function GroupCall({ groupId, userId, nameOf, autoJoin }: Props) {
  const call = useGroupCall(groupId, userId);
  const inCall = call.status !== "idle";
  const others = call.participants.filter((p) => p !== userId);

  const ring = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("group_posts")
        .insert({ group_id: groupId, kind: "call", body: "بدأ مكالمة صوتية للمجموعة" });
      if (error) throw error;
    },
    onError: () => toast.error("تعذر إرسال الرنين للمجموعة"),
  });

  const autoJoined = useRef(false);
  useEffect(() => {
    if (!autoJoin || autoJoined.current) return;
    autoJoined.current = true;
    void call.join();
  }, [autoJoin, call]);

  async function start() {
    const someoneIsIn = others.length > 0;
    await call.join();
    if (!someoneIsIn) ring.mutate();
  }

  return (
    <section className="mt-6 rounded-lg border bg-card p-4">
      <h2 className="mb-2 flex items-center gap-2 font-bold">
        <Phone className="size-5 text-gold" aria-hidden /> مكالمة صوتية
      </h2>

      {others.length > 0 && (
        <p className="mb-2 text-sm text-muted-foreground">
          في المكالمة الآن:{" "}
          {call.participants.map((p) => (p === userId ? "أنت" : nameOf(p))).join("، ")}
        </p>
      )}
      {!inCall && others.length === 0 && (
        <p className="mb-2 text-sm text-muted-foreground">
          ابدأ مكالمة وسيرنّ الهاتف لأعضاء المجموعة ليقبلوا ويردّوا.
        </p>
      )}
      {call.status === "connecting" && others.length === 0 && (
        <p className="mb-2 text-sm text-primary">جارٍ الاتصال… بانتظار انضمام الأعضاء.</p>
      )}
      {call.error && <p className="mb-2 text-sm text-destructive">{call.error}</p>}

      <div className="flex flex-wrap gap-2">
        {!inCall ? (
          <Button onClick={() => void start()} disabled={ring.isPending}>
            <Phone className="size-4" />
            {others.length > 0 ? "انضم للمكالمة" : "ابدأ مكالمة وارنّ على المجموعة"}
          </Button>
        ) : (
          <>
            <Button variant="outline" onClick={call.toggleMute} aria-pressed={call.muted}>
              {call.muted ? <MicOff className="size-4" /> : <Mic className="size-4" />}
              {call.muted ? "إلغاء الكتم" : "كتم"}
            </Button>
            <Button variant="destructive" onClick={() => void call.leave()}>
              <PhoneOff className="size-4" />
              إنهاء
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
