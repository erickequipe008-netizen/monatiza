import { supabaseAdmin } from "@/lib/supabase/admin";

const safeName = (t: string) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "arquivo";

/** Link do arquivo: o próprio endereço, se for externo, ou um link temporário do bucket privado. */
export async function fileLink(path: string, title: string, o: { seconds: number; download?: boolean }) {
  if (/^https?:\/\//i.test(path)) return { url: path, external: true };
  const ext = path.split(".").pop() || "pdf";
  const { data, error } = await supabaseAdmin.storage
    .from("cursos")
    .createSignedUrl(path, o.seconds, o.download ? { download: `${safeName(title)}.${ext}` } : undefined);
  return error || !data ? null : { url: data.signedUrl };
}
