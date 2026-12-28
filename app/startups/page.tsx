import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

export const metadata = {
  title: "Startups",
  description:
    "Startups, venture capital, fundadores e o ecossistema de inovação.",
  alternates: { canonical: `${SITE_URL}/startups` },
};

export default async function StartupsPage() {
  const initialArticles = await getCategoryArticles("startups");
  return (
    <>
      <Breadcrumbs items={[sectionCrumb("startups")]} />
      <CategoryFeed slug="startups" initialArticles={initialArticles} />
    </>
  );
}
