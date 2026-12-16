/** Public origin used for canonical links. Set VITE_SITE_URL (no trailing slash) in production. */
const ORIGIN = ((import.meta.env["VITE_SITE_URL"] as string | undefined) ?? "").replace(/\/$/, "");

export const siteUrl = (path: string) => `${ORIGIN}${path}`;

export const WHATSAPP_NUMBER = "201275651337";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("سلام المسيح، تواصلت معكم من موقع مكتبة الآباء.")}`;
export const FACEBOOK_URL = "https://www.facebook.com/share/18v8v3Ta16/";
