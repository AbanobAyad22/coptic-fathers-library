import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";

import { ContentCard } from "@/components/ContentCard";
import { EmptyState, PageContainer, RouteError, RouteNotFound } from "@/components/PageStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CONTENT_TYPES, CONTENT_TYPE_LABELS } from "@/lib/content-types";
import { fathersQuery, searchQuery, topicsQuery } from "@/lib/queries";

const ALL = "all";
const DESCRIPTION = "ابحث بالكلمات داخل كل محتوى مكتبة الآباء، مع فلاتر للأب ونوع المحتوى والموضوع.";

export const Route = createFileRoute("/search")({
  validateSearch: z.object({
    q: z.string().default("").catch(""),
    father: z.string().default("").catch(""),
    type: z.string().default("").catch(""),
    topic: z.string().default("").catch(""),
  }),
  loaderDeps: ({ search }) => ({
    q: search.q,
    father: search.father,
    type: search.type,
    topic: search.topic,
  }),
  loader: async ({ context, deps }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(searchQuery(deps)),
      context.queryClient.ensureQueryData(fathersQuery()),
      context.queryClient.ensureQueryData(topicsQuery()),
    ]);
  },
  head: () => ({
    meta: [
      { title: "البحث — مكتبة الآباء" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "البحث — مكتبة الآباء" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select dir="rtl" value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
      <SelectTrigger aria-label={label} className="bg-card">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{`${label}: الكل`}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SearchPage() {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: results } = useSuspenseQuery(searchQuery(filters));
  const { data: fathers } = useSuspenseQuery(fathersQuery());
  const { data: topics } = useSuspenseQuery(topicsQuery());
  const [text, setText] = useState(filters.q);

  useEffect(() => setText(filters.q), [filters.q]);

  function update(patch: Partial<typeof filters>) {
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    update({ q: text.trim() });
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-bold">البحث في المكتبة</h1>

      <form onSubmit={submit} role="search" className="mt-5 flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="اكتب كلمة للبحث داخل كل المحتوى…"
          aria-label="كلمات البحث"
          className="h-11 bg-card text-base"
        />
        <Button type="submit" className="h-11 shrink-0">
          <Search className="size-4" />
          بحث
        </Button>
      </form>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <FilterSelect
          label="الأب"
          value={filters.father}
          onChange={(father) => update({ father })}
          options={fathers.map((f) => ({ value: f.slug, label: f.name }))}
        />
        <FilterSelect
          label="نوع المحتوى"
          value={filters.type}
          onChange={(type) => update({ type })}
          options={CONTENT_TYPES.map((t) => ({ value: t, label: CONTENT_TYPE_LABELS[t] }))}
        />
        <FilterSelect
          label="الموضوع"
          value={filters.topic}
          onChange={(topic) => update({ topic })}
          options={topics.map((t) => ({ value: t.slug, label: t.name }))}
        />
      </div>

      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        عدد النتائج: {results.length}
      </p>
      <div className="mt-3">
        {results.length === 0 ? (
          <EmptyState>لا توجد نتائج مطابقة. جرّب كلمات أخرى أو غيّر الفلاتر.</EmptyState>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {results.map((item) => (
              <ContentCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
