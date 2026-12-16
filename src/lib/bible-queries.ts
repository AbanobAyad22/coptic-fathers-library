import { queryOptions } from "@tanstack/react-query";

import { verseOfDayFn } from "./bible.functions";

export const verseOfDayQuery = () =>
  queryOptions({
    queryKey: ["bible", "verse-of-day"],
    queryFn: () => verseOfDayFn(),
    staleTime: 60 * 60 * 1000,
  });
