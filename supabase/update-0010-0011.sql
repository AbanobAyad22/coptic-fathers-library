-- Run once in Supabase SQL Editor (safe to re-run).
-- 0010: weekly reading schedule for reading groups.
ALTER TABLE public.reading_groups
  ADD COLUMN IF NOT EXISTS schedule_days smallint[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS schedule_time text;

ALTER TABLE public.reading_groups DROP CONSTRAINT IF EXISTS reading_groups_schedule_days_check;
ALTER TABLE public.reading_groups ADD CONSTRAINT reading_groups_schedule_days_check
  CHECK (schedule_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[]);

ALTER TABLE public.reading_groups DROP CONSTRAINT IF EXISTS reading_groups_schedule_time_check;
ALTER TABLE public.reading_groups ADD CONSTRAINT reading_groups_schedule_time_check
  CHECK (schedule_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

-- 0011: allow "call" posts (they ring the group).
ALTER TABLE public.group_posts DROP CONSTRAINT IF EXISTS group_posts_kind_check;
ALTER TABLE public.group_posts
  ADD CONSTRAINT group_posts_kind_check CHECK (kind IN ('comment', 'highlight', 'call'));
