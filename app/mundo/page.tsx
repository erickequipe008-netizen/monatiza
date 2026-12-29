import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { isSmallEditoria } from "@/lib/editorias";
import { NoAds } from "@/components/ads/noAds";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

const metadata = {
  title: "Mundo",
  description: "Notícias internacionais — economia global, geopolítica e os fatos do mundo que afetam o Brasil.",
  alternates: { canonical: `${SITE_URL}/mundo` },
};

// poucas matérias: fora do Google até a editoria crescer
export async function generateMetadata() {
  return (await isSmallEditoria("/mundo")) ? { ...metadata, robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : metadata;
}

export default async function MundoPage() {
  const initialArticles = await getCategoryArticles("mundo");
  return (
    <>
      {(await isSmallEditoria("/mundo")) && <NoAds />}
      <Breadcrumbs items={[sectionCrumb("mundo")]} />
      <CategoryFeed slug="mundo" initialArticles={initialArticles} />
    </>
  );
}
