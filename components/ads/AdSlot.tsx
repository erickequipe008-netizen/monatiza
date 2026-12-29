"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { ADSENSE_CLIENT, AD_SLOTS, type AdPlacement } from "@/lib/ads";
import { isAdEligiblePath } from "@/lib/ads-areas";
import { ADS_ENABLED } from "@/lib/adsFlag";
import { useAdsBlocked } from "@/components/ads/noAds";
import { useSubscriber } from "@/components/premium/SubscriberProvider";

type AdSlotProps = {
  /** Posição definida em lib/ads.ts */
  placement: AdPlacement;
  /** Formato do anúncio. "horizontal" para faixas, "rectangle" para sidebar/in-feed. */
  format?: "auto" | "horizontal" | "rectangle" | "vertical";
  /** Altura mínima reservada (evita layout shift / CLS). */
  minHeight?: number;
  /** Classes extras no container. */
  className?: string;
  /** Rótulo acima do anúncio (padrão: "Publicidade"). */
  label?: string;
};

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { pauseAdRequests?: number };
  }
}

/**
 * Espaço de anúncio reservado, padronizado e responsivo.
 *
 * - Reserva a altura no layout para não causar "pulo" (bom para Core Web Vitals).
 * - Mostra um rótulo discreto "Publicidade", como nos grandes portais.
 * - Se o slot ainda não foi configurado em lib/ads.ts:
 *     • em desenvolvimento → mostra um espaço reservado tracejado;
 *     • em produção → não renderiza nada (sem caixas vazias).
 */
export default function AdSlot({
  placement,
  format = "auto",
  minHeight = 280,
  className = "",
  label = "Publicidade",
}: AdSlotProps) {
  // chave geral desligada → nenhum bloco (sem rótulo, sem espaço vazio)
  const slot = ADS_ENABLED ? AD_SLOTS[placement] : "";
  const pushed = useRef(false);
  const { isSubscriber } = useSubscriber();
  const blocked = useAdsBlocked();
  const eligible = isAdEligiblePath(usePathname()) && !blocked;

  useEffect(() => {
    if (!slot || pushed.current || isSubscriber || !eligible) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      /* AdSense ainda carregando — ignora silenciosamente */
    }
  }, [slot, eligible]);

  // Só há anúncio em conteúdo editorial (home/matéria/categoria). Assinante,
  // áreas privadas e páginas rasas/transacionais: nada de anúncio.
  if (isSubscriber || !eligible) return null;

  // Sem slot configurado ainda: em produção não renderiza nada (nada de caixa
  // vazia "Publicidade" durante a revisão do AdSense). Em desenvolvimento,
  // mostra o espaço reservado tracejado para conferência de layout.
  if (!slot) {
    if (process.env.NODE_ENV === "production" || !ADS_ENABLED) return null;
    return (
      <div className={`w-full text-center ${className}`} style={{ minHeight }} aria-hidden="true">
        <span className="block text-[10px] uppercase tracking-[0.2em] text-zinc-400 mb-1 select-none">
          {label}
        </span>
        <div
          className="w-full flex items-center justify-center border border-dashed border-zinc-200 bg-zinc-50/70 text-[10px] uppercase tracking-widest text-zinc-300"
          style={{ minHeight: minHeight - 16 }}
        >
          {placement}
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full text-center ${className}`} style={{ minHeight }}>
      <span className="block text-[10px] uppercase tracking-[0.2em] text-zinc-400 mb-1 select-none">
        {label}
      </span>
      <ins
        className="adsbygoogle"
        style={{ display: "block", minHeight: minHeight - 16 }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
