import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { SITE_URL } from "@/lib/seo";
import Breadcrumbs from "@/components/Breadcrumbs";
import { sectionCrumb } from "@/lib/breadcrumbs";

export const revalidate = 300;

export const metadata = {
  title: "Carreira",
  description:
    "Carreira, liderança, mercado de trabalho e crescimento profissional.",
  alternates: { canonical: `${SITE_URL}/carreira` },
};

export default async function CarreiraPage() {
  const initialArticles = await getCategoryArticles("carreira");
  return (
    <>
      <Breadcrumbs items={[sectionCrumb("carreira")]} />
      <CategoryFeed slug="carreira" initialArticles={initialArticles} />
    </>
  );
}
