-- Reading time chosen by the group owner: weekdays (0 = Sunday) and a Cairo-time hour.
ALTER TABLE public.reading_groups
  ADD COLUMN schedule_days smallint[] NOT NULL DEFAULT '{}'
    CHECK (schedule_days <@ ARRAY[0,1,2,3,4,5,6]::smallint[]),
  ADD COLUMN schedule_time text CHECK (schedule_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
