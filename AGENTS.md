<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Public reads go through server functions in `src/lib/library.functions.ts` (publishable-key client in `library.server.ts`); why: pages are server-rendered and must not use the browser client in loaders.
- Signed-in writes (favorites, profile, admin CRUD) use the browser Supabase client under RLS; admin rights live in `user_roles` and are checked with `has_role`.
- Rich HTML is sanitized on the server (`sanitizeHtml` in `library.server.ts`) before it reaches a page; never render stored HTML that skipped it outside the admin editor.
- Storage bucket `images` is private (workspace blocks public buckets); images are served through `/api/images/$` and stored in the database as that relative URL.
- Auth state has one subscriber, `AuthProvider` in `src/hooks/use-auth.tsx`; components read `useAuth()`.
- UI text is Arabic and RTL; pass `dir="rtl"` to Radix components that take it.
- `src/router.tsx` dehydrates the QueryClient into the page and hydrates it in the browser; why: without it `useSuspenseQuery` pages blank and refetch after load.
- The contact form submits through `sendMessageFn` (`src/lib/contact.*`), which validates with the shared `contactSchema`, inserts under the public insert-only policy and then calls `notifyOwner`; why: the honeypot and validation must run on the server.
