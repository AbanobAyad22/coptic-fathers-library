-- Personal notes and highlights.
CREATE TABLE public.user_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  content_id uuid NOT NULL REFERENCES public.contents(id) ON DELETE CASCADE,
  quote text CHECK (char_length(quote) <= 600),
  note text CHECK (char_length(note) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (quote IS NOT NULL OR note IS NOT NULL)
);
CREATE INDEX user_notes_user_idx ON public.user_notes (user_id, created_at DESC);
ALTER TABLE public.user_notes ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.user_notes TO authenticated;
GRANT ALL ON public.user_notes TO service_role;
CREATE POLICY "Read own notes" ON public.user_notes FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Add own notes" ON public.user_notes FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Delete own notes" ON public.user_notes FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Unread messages per group.
ALTER TABLE public.group_members ADD COLUMN last_read_at timestamptz NOT NULL DEFAULT now();
CREATE FUNCTION public.mark_group_read(_group uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.group_members SET last_read_at = now()
  WHERE group_id = _group AND user_id = auth.uid();
$$;
REVOKE EXECUTE ON FUNCTION public.mark_group_read(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mark_group_read(uuid) TO authenticated;

-- Spam limits: per user for chat, global for the anonymous contact form.
CREATE FUNCTION public.limit_group_posts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.group_posts
      WHERE user_id = NEW.user_id AND created_at > now() - interval '1 minute') >= 30 THEN
    RAISE EXCEPTION 'Too many messages' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER group_posts_rate_limit BEFORE INSERT ON public.group_posts
  FOR EACH ROW EXECUTE FUNCTION public.limit_group_posts();

CREATE FUNCTION public.limit_contact_messages() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.messages WHERE created_at > now() - interval '10 minutes') >= 20 THEN
    RAISE EXCEPTION 'Too many messages' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER messages_rate_limit BEFORE INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.limit_contact_messages();
REVOKE EXECUTE ON FUNCTION public.limit_group_posts(), public.limit_contact_messages() FROM public, anon, authenticated;

-- Client error reports, readable by admins only.
CREATE TABLE public.error_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL CHECK (char_length(message) <= 500),
  stack text CHECK (char_length(stack) <= 4000),
  url text CHECK (char_length(url) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.error_logs TO anon, authenticated;
GRANT SELECT, DELETE ON public.error_logs TO authenticated;
GRANT ALL ON public.error_logs TO service_role;
CREATE FUNCTION public.error_log_has_room() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT count(*) < 60 FROM public.error_logs WHERE created_at > now() - interval '1 minute';
$$;
GRANT EXECUTE ON FUNCTION public.error_log_has_room() TO anon, authenticated;
CREATE POLICY "Anyone reports errors" ON public.error_logs FOR INSERT TO anon, authenticated
  WITH CHECK (public.error_log_has_room());
CREATE POLICY "Admins read errors" ON public.error_logs FOR SELECT TO authenticated
  USING ((SELECT has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "Admins delete errors" ON public.error_logs FOR DELETE TO authenticated
  USING ((SELECT has_role((SELECT auth.uid()), 'admin')));

-- Draft / published.
ALTER TABLE public.contents ADD COLUMN published boolean NOT NULL DEFAULT true;
DROP POLICY "Anyone can read contents" ON public.contents;
-- Anonymous visitors cannot execute has_role, so the draft check lives in a helper they can call.
CREATE FUNCTION public.can_see_drafts() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.has_role(auth.uid(), 'admin'), false);
$$;
GRANT EXECUTE ON FUNCTION public.can_see_drafts() TO anon, authenticated;
CREATE POLICY "Read published contents" ON public.contents FOR SELECT
  USING (published OR public.can_see_drafts());
