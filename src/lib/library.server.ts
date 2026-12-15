import { createClient } from "@supabase/supabase-js";
import { FilterXSS } from "xss";

import type { Database } from "@/integrations/supabase/types";
import {
  isContentType,
  type ContentDetailDTO,
  type ContentItemDTO,
  type FatherDTO,
  type FatherPageDTO,
  type FatherWithCountDTO,
  type HomeDTO,
  type TopicDTO,
  type TopicWithCountDTO,
} from "./content-types";
import { toItem, type ContentRow } from "./content-mapper";
import { cairoDateString, pickDailyIndex } from "./daily-quote";

export function publicDb() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

let filter: FilterXSS | undefined;
export function sanitizeHtml(html: string): string {
  filter ??= new FilterXSS({
    whiteList: {
      p: [], br: [], strong: [], b: [], em: [], i: [], u: [], s: [],
      h2: [], h3: [], h4: [], blockquote: [], ul: [], ol: [], li: [], hr: [],
      a: ["href", "target", "rel"],
    },
    stripIgnoreTag: true,
    stripIgnoreTagBody: ["script", "style"],
  });
  return filter.process(html);
}

const FATHER_COLS = "id,slug,name,image_url,bio,birth_year,repose_year";
const CONTENT_COLS = "id,title,body,type,source,source_url,created_at";

type FatherRow = {
  id: string;
  slug: string;
  name: string;
  image_url: string | null;
  bio: string;
  birth_year: number | null;
  repose_year: number | null;
};
function contentSelect(innerTopic = false) {
  return `${CONTENT_COLS},father:fathers!inner(slug,name),topic:topics${innerTopic ? "!inner" : ""}(name,slug)`;
}

function toFather(r: FatherRow): FatherDTO {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    imageUrl: r.image_url,
    bio: r.bio,
    birthYear: r.birth_year,
    reposeYear: r.repose_year,
  };
}

function rows(data: unknown): ContentRow[] {
  return (data ?? []) as ContentRow[];
}

export async function listFathers(): Promise<FatherDTO[]> {
  const { data, error } = await publicDb()
    .from("fathers")
    .select(FATHER_COLS)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data as FatherRow[]).map(toFather);
}

type CountRel = { contents: { count: number }[] };
function relCount(r: CountRel): number {
  return r.contents[0]?.count ?? 0;
}

export async function listFathersWithCounts(): Promise<FatherWithCountDTO[]> {
  const { data, error } = await publicDb()
    .from("fathers")
    .select(`${FATHER_COLS},contents(count)`)
    .order("sort_order")
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data as unknown as (FatherRow & CountRel)[]).map((r) => ({
    ...toFather(r),
    contentCount: relCount(r),
  }));
}

export async function listTopicsWithCounts(): Promise<TopicWithCountDTO[]> {
  const { data, error } = await publicDb()
    .from("topics")
    .select("id,name,slug,contents(count)")
    .order("name");
  if (error) throw new Error(error.message);
  return (data as unknown as (TopicDTO & CountRel)[]).map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    contentCount: relCount(r),
  }));
}

export async function getTopic(slug: string): Promise<TopicDTO | null> {
  const { data, error } = await publicDb()
    .from("topics")
    .select("id,name,slug")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function listTopics(): Promise<TopicDTO[]> {
  const { data, error } = await publicDb().from("topics").select("id,name,slug").order("name");
  if (error) throw new Error(error.message);
  return data;
}

export async function getFatherPage(slug: string): Promise<FatherPageDTO | null> {
  const db = publicDb();
  const { data: father, error } = await db
    .from("fathers")
    .select(`${FATHER_COLS},life_story`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!father) return null;
  const { data, error: cErr } = await db
    .from("contents")
    .select(contentSelect())
    .eq("father_id", father.id)
    .order("created_at", { ascending: false })
    .limit(500);
  if (cErr) throw new Error(cErr.message);
  return {
    father: toFather(father as FatherRow),
    lifeStoryHtml: sanitizeHtml(father.life_story),
    contents: rows(data).map(toItem),
  };
}

export async function getContent(id: string): Promise<ContentDetailDTO | null> {
  const { data, error } = await publicDb()
    .from("contents")
    .select(contentSelect())
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const row = data as unknown as ContentRow;
  return { ...toItem(row), html: sanitizeHtml(row.body) };
}

export type SearchInput = { q: string; father: string; type: string; topic: string };

export async function searchContents(input: SearchInput): Promise<ContentItemDTO[]> {
  let query = publicDb()
    .from("contents")
    .select(contentSelect(input.topic !== ""))
    .order("created_at", { ascending: false })
    .limit(60);
  const q = input.q.replace(/["\\%_*(),]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  if (q) query = query.or(`title.ilike."%${q}%",body.ilike."%${q}%"`);
  if (input.father) query = query.eq("father.slug", input.father);
  if (input.topic) query = query.eq("topic.slug", input.topic);
  if (isContentType(input.type)) query = query.eq("type", input.type);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return rows(data).map(toItem);
}

export async function getHome(): Promise<HomeDTO> {
  const db = publicDb();
  const [fathers, latestRes, countRes] = await Promise.all([
    listFathers(),
    db.from("contents").select(contentSelect()).order("created_at", { ascending: false }).limit(6),
    db.from("contents").select("id", { count: "exact", head: true }).eq("type", "quote"),
  ]);
  if (latestRes.error) throw new Error(latestRes.error.message);
  let dailyQuote: ContentItemDTO | null = null;
  const index = pickDailyIndex(cairoDateString(new Date()), countRes.count ?? 0);
  if (index >= 0) {
    const { data } = await db
      .from("contents")
      .select(contentSelect())
      .eq("type", "quote")
      .order("id")
      .range(index, index);
    const first = rows(data)[0];
    if (first) dailyQuote = toItem(first);
  }
  return { fathers, latest: rows(latestRes.data).map(toItem), dailyQuote };
}
