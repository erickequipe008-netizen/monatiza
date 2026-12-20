"use client";

import { usePathname } from "next/navigation";
import AdSlot from "@/components/ads/AdSlot";
import { AD_SLOTS, type AdPlacement } from "@/lib/ads";
import { isAdEligiblePath } from "@/lib/ads-areas";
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
  const hasAdsense = !!AD_SLOTS[placement];

  if (isSubscriber || !eligible) return null;
  if (!hasCommercial && !hasAdsense && !preview) return null;

  return (
    <div className={`w-full bg-[#f2f2f2] ${className}`}>
      <div className="mx-auto max-w-[1000px] px-4 py-5 md:py-7">
        <p className="mb-2 text-center text-[10px] uppercase tracking-[0.2em] text-zinc-400 select-none">Publicidade</p>
        {hasCommercial ? (
          <CommercialAd ad={ad} bare />
        ) : hasAdsense ? (
          <AdSlot placement={placement} format="horizontal" minHeight={250} />
        ) : (
          <div className="mx-auto flex h-[250px] max-w-[970px] items-center justify-center rounded-lg bg-[#e6e6e6] text-[11px] uppercase tracking-widest text-zinc-400">
            {placement}
          </div>
        )}
      </div>
    </div>
  );
}
