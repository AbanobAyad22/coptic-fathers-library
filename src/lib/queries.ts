import { queryOptions } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";

import {
  getContentFn,
  getFatherPageFn,
  getHomeFn,
  getTopicFn,
  listFathersFn,
  listFathersWithCountsFn,
  listTopicsFn,
  listTopicsWithCountsFn,
  searchContentsFn,
} from "./library.functions";

export const homeQuery = () => queryOptions({ queryKey: ["home"], queryFn: () => getHomeFn() });

export const fathersQuery = () =>
  queryOptions({ queryKey: ["fathers"], queryFn: () => listFathersFn() });

export const topicsQuery = () =>
  queryOptions({ queryKey: ["topics"], queryFn: () => listTopicsFn() });

export const fathersWithCountsQuery = () =>
  queryOptions({ queryKey: ["fathers", "counts"], queryFn: () => listFathersWithCountsFn() });

export const topicsWithCountsQuery = () =>
  queryOptions({ queryKey: ["topics", "counts"], queryFn: () => listTopicsWithCountsFn() });

export const topicQuery = (slug: string) =>
  queryOptions({
    queryKey: ["topic", slug],
    queryFn: async () => {
      const topic = await getTopicFn({ data: { slug } });
      if (!topic) throw notFound();
      return topic;
    },
  });

export const fatherPageQuery = (slug: string) =>
  queryOptions({
    queryKey: ["father", slug],
    queryFn: async () => {
      const page = await getFatherPageFn({ data: { slug } });
      if (!page) throw notFound();
      return page;
    },
  });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const contentQuery = (id: string) =>
  queryOptions({
    queryKey: ["content", id],
    queryFn: async () => {
      if (!UUID.test(id)) throw notFound();
      const item = await getContentFn({ data: { id } });
      if (!item) throw notFound();
      return item;
    },
  });

export type SearchFilters = {
  q: string;
  father: string;
  type: string;
  topic: string;
  limit?: number;
};

export const searchQuery = (filters: SearchFilters) =>
  queryOptions({
    queryKey: ["search", filters],
    queryFn: () => searchContentsFn({ data: filters }),
  });
