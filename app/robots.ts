import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  // Áreas privadas/utilitárias sem valor editorial. Atenção ao prefixo:
  // "/editorial/" (com barra) bloqueia só a área interna da revista e
  // NÃO atinge a página pública /editorial-policy.
  const privateAreas = [
    "/admin",
    "/dashboard",
    "/editorial/",
    "/api/",
    "/app$",
    "/app/",
    "/painel",
    "/aluno",
    "/login",
    "/register",
    "/auth/",
  ];

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privateAreas },
      // robô do AdSense: precisa ver as páginas onde os anúncios aparecem
      { userAgent: "Mediapartners-Google", allow: "/", disallow: ["/admin", "/dashboard", "/painel", "/aluno"] },
    ],
    sitemap: ["https://www.monatiza.com/sitemap.xml", "https://www.monatiza.com/news-sitemap.xml"],
  };
}
