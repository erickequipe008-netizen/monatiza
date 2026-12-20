"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";

/**
 * Acesso direto do colunista ao painel, exibido somente na área /colunistas.
 * Com sessão ativa, vai direto para o painel; sem sessão, abre o login
 * (que, depois de entrar, encaminha para o painel).
 */
export function useColumnistEntry() {
  const [logged, setLogged] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) setLogged(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setLogged(!!session));
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return {
    logged,
    href: logged ? "/dashboard" : "/login",
    label: logged ? "Meu painel" : "Entrar como colunista",
  };
}

export default function ColumnistEnterButton({
  className,
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  const { href, label } = useColumnistEntry();
  return (
    <Link href={href} onClick={onClick} className={className}>
      {label}
    </Link>
  );
}
