-- Public read counters, used by the assistant to answer "most read".
CREATE TABLE public.content_views (
  content_id uuid PRIMARY KEY REFERENCES public.contents(id) ON DELETE CASCADE,
  views bigint NOT NULL DEFAULT 0
);
ALTER TABLE public.content_views ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.content_views TO service_role;

CREATE FUNCTION public.record_content_view(_id uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.content_views (content_id, views)
  SELECT id, 1 FROM public.contents WHERE id = _id AND published
  ON CONFLICT (content_id) DO UPDATE SET views = public.content_views.views + 1;
$$;

CREATE FUNCTION public.most_read_contents(_type text DEFAULT NULL, _limit int DEFAULT 5)
RETURNS TABLE (content_id uuid, views bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.content_id, v.views
  FROM public.content_views v
  JOIN public.contents c ON c.id = v.content_id
  WHERE c.published AND (_type IS NULL OR c.type::text = _type)
  ORDER BY v.views DESC
  LIMIT LEAST(GREATEST(_limit, 1), 20);
$$;

REVOKE EXECUTE ON FUNCTION public.record_content_view(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.most_read_contents(text, int) FROM public;
GRANT EXECUTE ON FUNCTION public.record_content_view(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.most_read_contents(text, int) TO anon, authenticated;
