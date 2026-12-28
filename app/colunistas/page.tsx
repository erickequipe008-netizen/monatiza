import type { Metadata } from "next";
import ColunistasClient from "./ColunistasClient";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Seja colunista da Revista Monatiza",
  description:
    "A Revista Monatiza abre chamada para novos colunistas em todo o Brasil: escolha seu plano, publique artigos com revisão editorial e divulgue seu trabalho.",
  alternates: { canonical: `${SITE_URL}/colunistas` },
};

export default function ColunistasPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Colunistas", path: "/colunistas" }]} />
      <ColunistasClient />
    </>
  );
}
