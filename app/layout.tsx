import "./globals.css";
import Script from "next/script";
import SiteFrame from "@/components/SiteFrame";
import SubscriberProvider from "@/components/premium/SubscriberProvider";
import AdScripts from "@/components/ads/AdScripts";

export const metadata = {
  metadataBase: new URL("https://www.monatiza.com"),

  title: {
    default: "Monatiza - Notícias, IA, Negócios e Tecnologia",
    template: "%s | Monatiza",
  },

  description:
    "Acompanhe notícias sobre inteligência artificial, negócios, tecnologia, startups, economia e tendências digitais no Brasil e no mundo.",

  verification: {
    google: "IOWIeKcohKK9sb6OBildSWbc781JwP02s6qYSbnhA1A",
  },

  other: {
    "google-adsense-account": "ca-pub-2575495674688917",
  },

  // Sem canonical global: cada página aponta para si mesma (a capa define o seu
  // em app/page.tsx). Um canonical aqui fazia /colunistas, /about etc. dizerem ao
  // Google que eram cópias da página inicial.
  alternates: {
    types: {
      "application/rss+xml": [{ url: "/feed.xml", title: "Monatiza — últimas notícias" }],
    },
  },

  // Imagens grandes no Google Notícias / Discover e trechos completos na busca.
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  openGraph: {
    title: "Monatiza",
    description:
      "Portal premium de notícias sobre IA, negócios, tecnologia e economia.",
    url: "https://www.monatiza.com",
    siteName: "Monatiza",
    locale: "pt_BR",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Monatiza",
    description:
      "Portal premium de notícias sobre IA, negócios, tecnologia e economia.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <head>
        {/* Tags do Google. O início (dataLayer/gtag) é um só para as duas:
            GTM-TWX337GV = audiência (Google Analytics); GTM-N89HJJTW = Google Ads. */}
        <Script id="google-tag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <Script
          id="google-tag-analytics"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-TWX337GV"
          strategy="afterInteractive"
        />
        <Script
          id="google-tag"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-N89HJJTW"
          strategy="afterInteractive"
        />
        <link
          rel="preconnect"
          href="https://cmfuphjxdhqslhvlvesu.supabase.co"
          crossOrigin="anonymous"
        />
        <link rel="preconnect" href="https://pagead2.googlesyndication.com" />
        <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />
        <Script
          id="cookieyes"
          src="https://cdn-cookieyes.com/client_data/e1fd1ac7ad976fb79e788aa18623b15c/script.js"
          strategy="beforeInteractive"
        />
        {/* Google Reader Revenue Manager */}
        <Script
          src="https://news.google.com/swg/js/v1/swg-basic.js"
          strategy="afterInteractive"
        />
        <Script id="google-reader-revenue-manager" strategy="afterInteractive">
          {`
            (self.SWG_BASIC = self.SWG_BASIC || []).push((basicSubscriptions) => {
              basicSubscriptions.init({
                type: "NewsArticle",
                isPartOfType: ["Product"],
                isPartOfProductId: "CAow5fDhCw:openaccess",
                clientOptions: { theme: "light", lang: "pt-BR" },
              });
            });
          `}
        </Script>

        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Mobile web com a identidade do APP (lilás). Injetado direto para
            não passar pelo processador de CSS; no desktop nada muda. */}
        <style
          id="mobile-app-skin"
          dangerouslySetInnerHTML={{
            __html: `
@media (max-width: 767px) {
  .pro-gradient { background-color: #8b5cf6 !important; background-image: linear-gradient(135deg, #a78bfa, #7c3aed) !important; }
  .pro-gradient-text { -webkit-text-fill-color: #8b5cf6 !important; color: #8b5cf6 !important; }
  .text-\\[\\#1d9bf0\\] { color: #8b5cf6 !important; }
  .hover\\:text-\\[\\#1d9bf0\\]:hover { color: #8b5cf6 !important; }
  .bg-\\[\\#1d9bf0\\] { background-color: #8b5cf6 !important; }
  .hover\\:bg-\\[\\#1d9bf0\\]:hover { background-color: #7c3aed !important; }
  .border-\\[\\#1d9bf0\\] { border-color: #8b5cf6 !important; }
  .ring-\\[\\#1d9bf0\\] { --tw-ring-color: #8b5cf6 !important; }
  .text-sky-300, .text-sky-400, .text-sky-500 { color: #a78bfa !important; }
  .hover\\:text-sky-300:hover, .hover\\:text-sky-400:hover { color: #c4b5fd !important; }
  .bg-sky-500 { background-color: #8b5cf6 !important; }
  .border-sky-500 { border-color: #8b5cf6 !important; }
}`,
          }}
        />
      </head>
      <body>
        {/* O AdSense (script + anúncios) só carrega para quem NÃO é assinante. */}
        <SubscriberProvider>
          <AdScripts />
          <SiteFrame>{children}</SiteFrame>
        </SubscriberProvider>
      </body>
    </html>
  );
}