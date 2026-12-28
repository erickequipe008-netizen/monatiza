import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

export const metadata = {
  title: "Tech",
  description: "Tecnologia, inovação, gadgets, software e transformação digital.",
  alternates: { canonical: `${SITE_URL}/tech` },
};

export default async function TechPage() {
  const initialArticles = await getCategoryArticles("tech");
  return (
    <>
      <Breadcrumbs items={[sectionCrumb("tech")]} />
      <CategoryFeed slug="tech" initialArticles={initialArticles} />
    </>
  );
}
