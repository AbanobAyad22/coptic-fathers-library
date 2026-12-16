-- Push new group posts and progress to members instantly; Realtime applies the RLS policies.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'group_posts') THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.group_posts;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'group_progress') THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.group_progress;
    END IF;
  END IF;
END $$;
