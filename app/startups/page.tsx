import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { isSmallEditoria } from "@/lib/editorias";
import { NoAds } from "@/components/ads/noAds";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

const metadata = {
  title: "Startups",
  description:
    "Startups, venture capital, fundadores e o ecossistema de inovação.",
  alternates: { canonical: `${SITE_URL}/startups` },
};

// poucas matérias: fora do Google até a editoria crescer
export async function generateMetadata() {
  return (await isSmallEditoria("/startups")) ? { ...metadata, robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : metadata;
}

export default async function StartupsPage() {
  const initialArticles = await getCategoryArticles("startups");
  return (
    <>
      {(await isSmallEditoria("/startups")) && <NoAds />}
      <Breadcrumbs items={[sectionCrumb("startups")]} />
      <CategoryFeed slug="startups" initialArticles={initialArticles} />
    </>
  );
}
