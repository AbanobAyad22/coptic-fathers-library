import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { nextSessionIn, scheduleLabel, WEEKDAYS } from "@/lib/groups";

type Props = {
  groupId: string;
  isOwner: boolean;
  days: number[];
  time: string | null;
};

function nextText(offset: number | null): string {
  if (offset === null) return "";
  if (offset === 0) return "الموعد القادم: اليوم";
  if (offset === 1) return "الموعد القادم: غدًا";
  return `الموعد القادم بعد ${offset} أيام`;
}

export function GroupSchedule({ groupId, isOwner, days, time }: Props) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [pickedDays, setPickedDays] = useState<number[]>(days);
  const [pickedTime, setPickedTime] = useState(time ?? "20:00");
  const [next, setNext] = useState<number | null>(null);

  useEffect(() => setNext(nextSessionIn(days, time)), [days, time]);

  const save = useMutation({
    mutationFn: async (clear: boolean) => {
      const { error } = await supabase
        .from("reading_groups")
        .update(
          clear
            ? { schedule_days: [], schedule_time: null }
            : { schedule_days: pickedDays, schedule_time: pickedTime },
        )
        .eq("id", groupId);
      if (error) throw error;
    },
    onSuccess: () => {
      setEditing(false);
      void queryClient.invalidateQueries({ queryKey: ["group", groupId] });
      toast.success("تم حفظ موعد القراءة");
    },
    onError: () => toast.error("تعذر حفظ الموعد"),
  });

  const label = scheduleLabel(days, time);
  if (!label && !isOwner) return null;

  return (
    <section className="mt-6 rounded-lg border bg-card p-4">
      <h2 className="mb-2 flex items-center gap-2 font-bold">
        <CalendarClock className="size-5 text-gold" aria-hidden /> موعد القراءة
      </h2>
      {label ? (
        <p className="text-sm">
          {label}
          {nextText(next) && <span className="mt-1 block text-primary">{nextText(next)}</span>}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">لم يُحدَّد موعد للقراءة بعد.</p>
      )}

      {isOwner && !editing && (
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setEditing(true)}>
          {label ? "تعديل الموعد" : "تحديد موعد"}
        </Button>
      )}

      {isOwner && editing && (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="أيام القراءة">
            {WEEKDAYS.map((name, d) => {
              const on = pickedDays.includes(d);
              return (
                <Button
                  key={name}
                  type="button"
                  size="sm"
                  variant={on ? "default" : "outline"}
                  aria-pressed={on}
                  onClick={() =>
                    setPickedDays((cur) => (on ? cur.filter((x) => x !== d) : [...cur, d]))
                  }
                >
                  {name}
                </Button>
              );
            })}
          </div>
          <label className="flex items-center gap-2 text-sm">
            الساعة (بتوقيت القاهرة)
            <Input
              type="time"
              dir="ltr"
              className="w-32"
              value={pickedTime}
              onChange={(e) => setPickedTime(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={pickedDays.length === 0 || !pickedTime || save.isPending}
              onClick={() => save.mutate(false)}
            >
              حفظ
            </Button>
            {label && (
              <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate(true)}>
                إلغاء الموعد
              </Button>
            )}
            <Button variant="ghost" onClick={() => setEditing(false)}>
              رجوع
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
