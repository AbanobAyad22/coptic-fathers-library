import { createFileRoute, redirect } from "@tanstack/react-router";

import { EmptyState, PageContainer } from "@/components/PageStates";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/join/$code")({
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  loader: async ({ params }) => {
    const { data, error } = await supabase.rpc("join_group_by_code", { _code: params.code });
    if (error || !data) return;
    throw redirect({ to: "/groups/$id", params: { id: data } });
  },
  component: () => (
    <PageContainer>
      <EmptyState>رابط الدعوة غير صالح أو منتهٍ.</EmptyState>
    </PageContainer>
  ),
});
