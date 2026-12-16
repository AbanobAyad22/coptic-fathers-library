## Project rules

- Public reads go through server functions in `src/lib/library.functions.ts` (publishable-key client in `library.server.ts`); why: pages are server-rendered and must not use the browser client in loaders.
- Signed-in writes (favorites, profile, admin CRUD) use the browser Supabase client under RLS; admin rights live in `user_roles` and are checked with `has_role`.
- Rich HTML is sanitized on the server (`sanitizeHtml` in `library.server.ts`) before it reaches a page; never render stored HTML that skipped it outside the admin editor.
- Storage bucket `images` is private (workspace blocks public buckets); images are served through `/api/images/$` and stored in the database as that relative URL.
- Auth state has one subscriber, `AuthProvider` in `src/hooks/use-auth.tsx`; components read `useAuth()`.
- UI text is Arabic and RTL; pass `dir="rtl"` to Radix components that take it.
- `src/router.tsx` dehydrates the QueryClient into the page and hydrates it in the browser; why: without it `useSuspenseQuery` pages blank and refetch after load.
- The contact form submits through `sendMessageFn` (`src/lib/contact.*`), which validates with the shared `contactSchema`, inserts under the public insert-only policy; why: the honeypot and validation must run on the server.
