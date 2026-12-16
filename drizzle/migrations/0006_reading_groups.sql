-- Reading groups: friends read the same library item together and share progress and notes.
CREATE TABLE public.reading_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  content_id uuid NOT NULL REFERENCES public.contents(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  invite_code text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.group_members (
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX group_members_user_idx ON public.group_members (user_id);

CREATE TABLE public.group_invites (
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(email) AND char_length(email) BETWEEN 3 AND 254),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, email)
);
CREATE INDEX group_invites_email_idx ON public.group_invites (email);

CREATE TABLE public.group_progress (
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  section text NOT NULL CHECK (char_length(section) BETWEEN 1 AND 40),
  done_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id, section)
);

CREATE TABLE public.group_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.reading_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('comment', 'highlight')),
  section text CHECK (section IS NULL OR char_length(section) <= 40),
  quote text CHECK (quote IS NULL OR char_length(quote) <= 600),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (char_length(body) > 0 OR quote IS NOT NULL)
);
CREATE INDEX group_posts_group_idx ON public.group_posts (group_id, created_at DESC);

-- Helpers run as the table owner so policies can check membership without recursing into RLS.
CREATE FUNCTION public.is_group_member(_group uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.group_members WHERE group_id = _group AND user_id = auth.uid());
$$;

CREATE FUNCTION public.is_group_owner(_group uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.reading_groups WHERE id = _group AND owner_id = auth.uid());
$$;

CREATE FUNCTION public.shares_group_with(_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members a
    JOIN public.group_members b ON a.group_id = b.group_id
    WHERE a.user_id = auth.uid() AND b.user_id = _user
  );
$$;

CREATE FUNCTION public.add_group_owner_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id) VALUES (NEW.id, NEW.owner_id);
  RETURN NEW;
END $$;

CREATE TRIGGER reading_groups_add_owner
  AFTER INSERT ON public.reading_groups
  FOR EACH ROW EXECUTE FUNCTION public.add_group_owner_member();

-- Join through the secret invite link.
CREATE FUNCTION public.join_group_by_code(_code text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE gid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
  SELECT id INTO gid FROM public.reading_groups WHERE invite_code = _code;
  IF gid IS NULL THEN RAISE EXCEPTION 'Invalid invite'; END IF;
  INSERT INTO public.group_members (group_id, user_id) VALUES (gid, auth.uid())
    ON CONFLICT DO NOTHING;
  RETURN gid;
END $$;

-- Invitations sent to the signed-in user's email.
CREATE FUNCTION public.my_group_invitations()
RETURNS TABLE (group_id uuid, group_name text, content_title text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT g.id, g.name, c.title
  FROM public.group_invites i
  JOIN public.reading_groups g ON g.id = i.group_id
  JOIN public.contents c ON c.id = g.content_id
  WHERE i.email = lower(auth.jwt() ->> 'email');
$$;

CREATE FUNCTION public.accept_group_invitation(_group uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.group_invites
    WHERE group_id = _group AND email = lower(auth.jwt() ->> 'email')
  ) THEN RAISE EXCEPTION 'No invitation'; END IF;
  INSERT INTO public.group_members (group_id, user_id) VALUES (_group, auth.uid())
    ON CONFLICT DO NOTHING;
  DELETE FROM public.group_invites WHERE group_id = _group AND email = lower(auth.jwt() ->> 'email');
END $$;

REVOKE EXECUTE ON FUNCTION
  public.is_group_member(uuid), public.is_group_owner(uuid), public.shares_group_with(uuid),
  public.add_group_owner_member(), public.join_group_by_code(text),
  public.my_group_invitations(), public.accept_group_invitation(uuid)
  FROM public, anon;
GRANT EXECUTE ON FUNCTION
  public.is_group_member(uuid), public.is_group_owner(uuid), public.shares_group_with(uuid),
  public.join_group_by_code(text), public.my_group_invitations(),
  public.accept_group_invitation(uuid)
  TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reading_groups TO authenticated;
GRANT SELECT, DELETE ON public.group_members TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.group_invites, public.group_progress, public.group_posts TO authenticated;
GRANT ALL ON public.reading_groups, public.group_members, public.group_invites,
  public.group_progress, public.group_posts TO service_role;

ALTER TABLE public.reading_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read group" ON public.reading_groups FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR public.is_group_member(id));
CREATE POLICY "Users create own group" ON public.reading_groups FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owner edits group" ON public.reading_groups FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owner deletes group" ON public.reading_groups FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

CREATE POLICY "Members read members" ON public.group_members FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));
CREATE POLICY "Leave group or owner removes member" ON public.group_members FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_group_owner(group_id));

CREATE POLICY "Owner and invitee read invites" ON public.group_invites FOR SELECT TO authenticated
  USING (public.is_group_owner(group_id) OR email = lower((SELECT auth.jwt() ->> 'email')));
CREATE POLICY "Owner invites" ON public.group_invites FOR INSERT TO authenticated
  WITH CHECK (public.is_group_owner(group_id));
CREATE POLICY "Owner or invitee removes invite" ON public.group_invites FOR DELETE TO authenticated
  USING (public.is_group_owner(group_id) OR email = lower((SELECT auth.jwt() ->> 'email')));

CREATE POLICY "Members read progress" ON public.group_progress FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));
CREATE POLICY "Members record own progress" ON public.group_progress FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.is_group_member(group_id));
CREATE POLICY "Members undo own progress" ON public.group_progress FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Members read posts" ON public.group_posts FOR SELECT TO authenticated
  USING (public.is_group_member(group_id));
CREATE POLICY "Members post as themselves" ON public.group_posts FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND public.is_group_member(group_id));
CREATE POLICY "Author or owner deletes post" ON public.group_posts FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_group_owner(group_id));

-- Group mates can see each other's display name.
CREATE POLICY "Group mates read profiles" ON public.profiles FOR SELECT TO authenticated
  USING (public.shares_group_with(id));
