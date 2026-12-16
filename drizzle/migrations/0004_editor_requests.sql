-- Signed-in users ask for edit access; the owner approves or rejects in the admin area.
CREATE TABLE public.editor_requests (
  user_id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (char_length(email) BETWEEN 3 AND 255),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.editor_requests TO authenticated;
GRANT ALL ON public.editor_requests TO service_role;

ALTER TABLE public.editor_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own request" ON public.editor_requests FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Users send own pending request" ON public.editor_requests FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND status = 'pending'
    AND lower(email) = lower((SELECT auth.jwt() ->> 'email'))
  );
-- Only a pending request can be withdrawn; a rejected one stays so it cannot be resent.
CREATE POLICY "Users withdraw own pending request" ON public.editor_requests FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND status = 'pending');
