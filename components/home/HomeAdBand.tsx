"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import AdSlot from "@/components/ads/AdSlot";
import { AD_SLOTS, type AdPlacement } from "@/lib/ads";
import { isAdEligiblePath } from "@/lib/ads-areas";
import { ADS_ENABLED } from "@/lib/adsFlag";
import { useSubscriber } from "@/components/premium/SubscriberProvider";
import { CommercialAd, type CommercialAdData } from "@/components/home/CommercialAd";

/**
 * Faixa cinza de publicidade entre as seções da capa (padrão dos grandes portais).
 *
 * Mostra, nesta ordem: o anúncio comercial próprio (painel → Publicidade), se
 * houver, ou o bloco do Google AdSense da posição. Sem nenhum dos dois, a faixa
 * não aparece — nada de caixa cinza vazia (regra de qualidade do AdSense).
 * Respeita as mesmas regras do AdSlot: assinante e áreas sem anúncio não veem.
 *
 * NEXT_PUBLIC_AD_PREVIEW=1 mostra as faixas vazias para conferir o layout
 * localmente; não deve ser definido na Vercel.
 */
export function HomeAdBand({
  placement,
  ad,
  className = "",
}: {
  placement: AdPlacement;
  ad?: CommercialAdData | null;
  className?: string;
}) {
  const { isSubscriber } = useSubscriber();
  const eligible = isAdEligiblePath(usePathname());
  const preview = process.env.NEXT_PUBLIC_AD_PREVIEW === "1";

  const hasCommercial = !!ad && ad.active && !!(ad.desktop_image_url || ad.mobile_image_url);
  const hasAdsense = ADS_ENABLED && !!AD_SLOTS[placement];

  if (isSubscriber || !eligible) return null;
  if (!hasCommercial && !hasAdsense && !preview) return null;

  return (
    <div className={`w-full bg-[#f2f2f2] ${className}`}>
      <div className="mx-auto max-w-[1000px] px-4 py-5 md:py-7">
        {/* O AdSlot já escreve "Publicidade"; nos demais casos, escrevemos aqui. */}
        {(hasCommercial || !hasAdsense) && (
          <p className="mb-2 text-center text-[10px] uppercase tracking-[0.2em] text-zinc-400 select-none">Publicidade</p>
        )}
        {hasCommercial ? (
          <CommercialAd ad={ad} bare />
        ) : hasAdsense ? (
          <AdSlot placement={placement} format="auto" minHeight={250} />
        ) : (
          <div className="mx-auto flex h-[250px] max-w-[970px] items-center justify-center bg-[#e6e6e6] text-[11px] uppercase tracking-widest text-zinc-400">
            {placement}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Caixa cinza de publicidade da lateral (300×250 ou 300×600).
 * Mesmas regras da faixa: anúncio comercial (arte quadrada/vertical do painel)
 * ou AdSense; sem conteúdo, não aparece.
 */
/** true quando a tela tem pelo menos `px` de largura (no servidor: false). */
function useMinWidth(px?: number) {
  return useSyncExternalStore(
    (cb) => {
      if (!px) return () => {};
      const mq = window.matchMedia(`(min-width: ${px}px)`);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => (px ? window.matchMedia(`(min-width: ${px}px)`).matches : true),
    () => !px,
  );
}

export function HomeAdBox({
  placement,
  ad,
  tall = false,
  minWidth,
  plain = false,
  label = "Publicidade",
}: {
  /** Sem caixa cinza: só o rótulo pequeno e o anúncio (padrão dentro do texto). */
  plain?: boolean;
  label?: string;
  /** Só monta o anúncio a partir dessa largura de tela (ex.: 1024 = só no computador).
   *  Evita pedir anúncio para um espaço escondido. */
  minWidth?: number;
  /** Bloco do AdSense; sem ele, a caixa só mostra o anúncio comercial. */
  placement?: AdPlacement;
  ad?: CommercialAdData | null;
  tall?: boolean;
}) {
  const { isSubscriber } = useSubscriber();
  const eligible = isAdEligiblePath(usePathname());
  const preview = process.env.NEXT_PUBLIC_AD_PREVIEW === "1";

  const wideEnough = useMinWidth(minWidth);

  const image = ad && ad.active ? ad.mobile_image_url || ad.desktop_image_url : null;
  const hasAdsense = ADS_ENABLED && !!placement && !!AD_SLOTS[placement];

  if (isSubscriber || !eligible || !wideEnough) return null;
  if (!image && !hasAdsense && !preview) return null;

  const h = tall ? 600 : 250;

  // AdSense: largura total da coluna (300/330px) para caber o 300×250;
  // o próprio AdSlot já escreve "Publicidade".
  if (plain) {
    return (
      <div className="w-full text-center">
        {hasAdsense && placement && !image ? (
          <AdSlot placement={placement} format="auto" minHeight={h} label={label} className="[&>span]:mb-2 [&>span]:text-[10px] [&>span]:tracking-[0.18em] [&>span]:text-zinc-500" />
        ) : (
          <>
            <p className="mb-2 text-center text-[10px] uppercase tracking-[0.18em] text-zinc-500 select-none">{label}</p>
            {image && ad ? (
              <a
                href={ad.target_url || undefined}
                target={ad.target_url ? "_blank" : undefined}
                rel={ad.target_url ? "noopener noreferrer sponsored" : undefined}
                aria-label={`Publicidade: ${ad.name}`}
                className="mx-auto block w-full max-w-[728px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt={ad.name || "Publicidade"} loading="lazy" className="block w-full" />
              </a>
            ) : (
              <div className="mx-auto flex w-full items-center justify-center bg-[#f2f2f2] text-[11px] uppercase tracking-widest text-zinc-400" style={{ height: h }}>
                anúncio
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  if (!image && hasAdsense && placement) {
    return (
      <div className="overflow-hidden bg-[#f2f2f2] py-3">
        <AdSlot placement={placement} format="auto" minHeight={h} />
      </div>
    );
  }

  return (
    <div className="bg-[#f2f2f2] p-3">
      <p className="mb-2 text-center text-[10px] uppercase tracking-[0.2em] text-zinc-400 select-none">Publicidade</p>
      {image && ad ? (
        <a
          href={ad.target_url || undefined}
          target={ad.target_url ? "_blank" : undefined}
          rel={ad.target_url ? "noopener noreferrer sponsored" : undefined}
          aria-label={`Publicidade: ${ad.name}`}
          className="group mx-auto block w-full max-w-[300px] overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={ad.name || "Publicidade"}
            loading="lazy"
            className="block w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        </a>
      ) : (
        <div
          className="mx-auto flex w-full max-w-[300px] items-center justify-center bg-[#e6e6e6] text-[11px] uppercase tracking-widest text-zinc-400"
          style={{ height: h }}
        >
          300 × {h}
        </div>
      )}
    </div>
  );
}
