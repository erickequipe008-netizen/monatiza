"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Pix e boleto podem demorar a confirmar: confere de novo por cerca de 5 minutos. */
export default function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    let left = 40;
    const t = setInterval(() => {
      if (left-- <= 0) return clearInterval(t);
      router.refresh();
    }, 8000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
