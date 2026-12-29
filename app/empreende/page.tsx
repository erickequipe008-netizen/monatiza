import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { isSmallEditoria } from "@/lib/editorias";
import { NoAds } from "@/components/ads/noAds";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

const metadata = {
  title: "Empreende",
  description:
    "Empreendedorismo: histórias, táticas e ferramentas para o seu negócio.",
  alternates: { canonical: `${SITE_URL}/empreende` },
};

// poucas matérias: fora do Google até a editoria crescer
export async function generateMetadata() {
  return (await isSmallEditoria("/empreende")) ? { ...metadata, robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : metadata;
}

export default async function EmpreendePage() {
  const initialArticles = await getCategoryArticles("empreende");
  return (
    <>
      {(await isSmallEditoria("/empreende")) && <NoAds />}
      <Breadcrumbs items={[sectionCrumb("empreende")]} />
      <CategoryFeed slug="empreende" initialArticles={initialArticles} />
    </>
  );
}
