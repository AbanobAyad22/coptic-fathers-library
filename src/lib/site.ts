/** Public origin used for canonical links. Set VITE_SITE_URL (no trailing slash) in production. */
const ORIGIN = ((import.meta.env["VITE_SITE_URL"] as string | undefined) ?? "").replace(/\/$/, "");

export const siteUrl = (path: string) => `${ORIGIN}${path}`;
