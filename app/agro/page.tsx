import CategoryFeed from "@/components/CategoryFeed";
import { getCategoryArticles } from "@/lib/feed";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 300;

export const metadata = {
  title: "Agro",
  description: "Notícias do agronegócio — safra, exportação, tecnologia no campo e o mercado de commodities.",
  alternates: { canonical: `${SITE_URL}/agro` },
};

export default async function AgroPage() {
  const initialArticles = await getCategoryArticles("agro");
  return <CategoryFeed slug="agro" initialArticles={initialArticles} />;
}
