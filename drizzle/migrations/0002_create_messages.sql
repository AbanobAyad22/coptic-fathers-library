CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255),
  kind text NOT NULL CHECK (kind IN ('suggestion', 'correction', 'copyright', 'other')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 3000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX messages_created_at_idx ON public.messages (created_at DESC);

GRANT INSERT ON public.messages TO anon, authenticated;
GRANT SELECT, DELETE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can send a message" ON public.messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (char_length(body) BETWEEN 1 AND 3000 AND char_length(name) BETWEEN 1 AND 100);

CREATE POLICY "Admins read messages" ON public.messages
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins delete messages" ON public.messages
  FOR DELETE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));