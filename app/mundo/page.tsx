import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

export const metadata = {
  title: "Mundo",
  description: "Notícias internacionais — economia global, geopolítica e os fatos do mundo que afetam o Brasil.",
  alternates: { canonical: `${SITE_URL}/mundo` },
};

export default async function MundoPage() {
  const initialArticles = await getCategoryArticles("mundo");
  return (
    <>
      <Breadcrumbs items={[sectionCrumb("mundo")]} />
      <CategoryFeed slug="mundo" initialArticles={initialArticles} />
    </>
  );
}
