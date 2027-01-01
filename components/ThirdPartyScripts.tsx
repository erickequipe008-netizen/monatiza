"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

/**
 * Medição, anúncios do Google e aviso de cookies (CookieYes) do site.
 * A bio não carrega nada disso: sem rastreador não há consentimento a pedir, e o aviso
 * não aparece. Não ligue só uma parte lá: medição sem o aviso deixa de pedir consentimento.
 * Por isso os links da bio abrem a página por inteiro, e não por navegação interna.
 */
export default function ThirdPartyScripts() {
  if (usePathname() === "/bio") return null;
  return (
    <>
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
        {/* eslint-disable-next-line @next/next/no-before-interactive-script-outside-document -- renderizado dentro do layout raiz */}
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
    </>
  );
}
