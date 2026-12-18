-- A "call" post rings the group's other members (see IncomingCall) and stays in the chat history.
ALTER TABLE public.group_posts DROP CONSTRAINT group_posts_kind_check;
ALTER TABLE public.group_posts
  ADD CONSTRAINT group_posts_kind_check CHECK (kind IN ('comment', 'highlight', 'call'));
