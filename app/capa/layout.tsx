import Script from "next/script";
import { Bodoni_Moda, Urbanist } from "next/font/google";
import { META_PIXEL_ID } from "@/lib/capa";
import s from "./capa.module.css";

// Bodoni: nome da revista, preço e simulador (próxima à das capas). Urbanist: o resto da página.
const display = Bodoni_Moda({ subsets: ["latin"], display: "swap", variable: "--capa-display" });
const text = Urbanist({ subsets: ["latin"], display: "swap", variable: "--capa-text" });

export default function CapaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div id="capa" className={`${display.variable} ${text.variable} ${s.root}`}>
      <Script id="meta-pixel-capa" strategy="afterInteractive">
        {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`}
      </Script>
      {children}
    </div>
  );
}
