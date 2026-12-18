-- 0012_roles
-- Three roles: admin (owner, full access), contributor (adds only) and editor (adds, and edits or
-- deletes only what they added).
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'contributor';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'editor';

ALTER TABLE public.admin_emails ADD COLUMN role text NOT NULL DEFAULT 'admin'
  CHECK (role IN ('admin', 'contributor', 'editor'));

ALTER TABLE public.fathers ADD COLUMN created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.contents ADD COLUMN created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.topics ADD COLUMN created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL;

-- The new enum values are compared as text so this runs in the same transaction that adds them.
CREATE FUNCTION public.has_any_role(_roles text[]) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role::text = ANY (_roles)
  );
$$;
GRANT EXECUTE ON FUNCTION public.has_any_role(text[]) TO authenticated;

CREATE FUNCTION public.can_add_content() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_any_role(ARRAY['admin', 'contributor', 'editor']);
$$;
GRANT EXECUTE ON FUNCTION public.can_add_content() TO authenticated;

-- Admin: everything. Editor: only rows they created.
CREATE FUNCTION public.can_change_content(_created_by uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_any_role(ARRAY['admin'])
    OR (public.has_any_role(ARRAY['editor']) AND _created_by = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.can_change_content(uuid) TO authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['fathers', 'contents', 'topics'] LOOP
    EXECUTE format('DROP POLICY "Admins insert %1$s" ON public.%1$s', t);
    EXECUTE format('DROP POLICY "Admins update %1$s" ON public.%1$s', t);
    EXECUTE format('DROP POLICY "Admins delete %1$s" ON public.%1$s', t);
    EXECUTE format('CREATE POLICY "Contributors insert %1$s" ON public.%1$s FOR INSERT TO authenticated WITH CHECK ((SELECT public.can_add_content()))', t);
    EXECUTE format('CREATE POLICY "Owners update %1$s" ON public.%1$s FOR UPDATE TO authenticated USING ((SELECT public.can_change_content(created_by))) WITH CHECK ((SELECT public.can_change_content(created_by)))', t);
    EXECUTE format('CREATE POLICY "Owners delete %1$s" ON public.%1$s FOR DELETE TO authenticated USING ((SELECT public.can_change_content(created_by)))', t);
  END LOOP;
END $$;

-- Draft visibility stays with the admin; the author of a draft can still see it.
DROP POLICY "Read published contents" ON public.contents;
CREATE POLICY "Read published contents" ON public.contents FOR SELECT
  USING (published OR public.can_see_drafts() OR created_by = (SELECT auth.uid()));

-- Anyone who can add may upload father images; changing or removing them stays with the admin.
DROP POLICY "Upload site images" ON storage.objects;
CREATE POLICY "Upload site images" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'images' AND (
      ((storage.foldername(name))[1] = 'fathers' AND (SELECT public.can_add_content()))
      OR ((storage.foldername(name))[1] = 'avatars' AND (storage.foldername(name))[2] = (SELECT auth.uid())::text)
    )
  );

CREATE OR REPLACE FUNCTION public.grant_admin_on_confirm()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r text;
BEGIN
  IF new.email_confirmed_at IS NOT NULL THEN
    SELECT a.role INTO r FROM public.admin_emails a WHERE lower(a.email) = lower(new.email);
    IF r IS NOT NULL THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (new.id, r::public.app_role)
      ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
  END IF;
  RETURN new;
END $$;
