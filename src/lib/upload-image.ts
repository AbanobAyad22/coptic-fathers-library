import { supabase } from "@/integrations/supabase/client";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Uploads to the private images bucket; returns the app URL that serves it. */
export async function uploadImage(folder: string, file: File): Promise<string> {
  const ext = EXTENSIONS[file.type];
  if (!ext) throw new Error("نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WebP.");
  if (file.size > 5 * 1024 * 1024) throw new Error("حجم الصورة أكبر من 5 ميجابايت.");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("images").upload(path, file, {
    contentType: file.type,
  });
  if (error) throw new Error(`تعذر رفع الصورة: ${error.message}`);
  return `/api/images/${path}`;
}
