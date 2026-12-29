import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { isSmallEditoria } from "@/lib/editorias";
import { NoAds } from "@/components/ads/noAds";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

const metadata = {
  title: "Agro",
  description: "Notícias do agronegócio — safra, exportação, tecnologia no campo e o mercado de commodities.",
  alternates: { canonical: `${SITE_URL}/agro` },
};

// poucas matérias: fora do Google até a editoria crescer
export async function generateMetadata() {
  return (await isSmallEditoria("/agro")) ? { ...metadata, robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : metadata;
}

export default async function AgroPage() {
  const initialArticles = await getCategoryArticles("agro");
  return (
    <>
      {(await isSmallEditoria("/agro")) && <NoAds />}
      <Breadcrumbs items={[sectionCrumb("agro")]} />
      <CategoryFeed slug="agro" initialArticles={initialArticles} />
    </>
  );
}
