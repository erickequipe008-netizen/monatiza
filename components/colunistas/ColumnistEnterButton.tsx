"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { isAdminUser, ADMIN_HOME, rememberAdminAccess } from "@/lib/admin";

/**
 * Acesso direto ao painel, exibido no cabeçalho do site.
 * Sem sessão abre o login; colunista logado vai para /dashboard;
 * a conta do painel central vai para /admin/dashboard.
 */
export function useColumnistEntry() {
  const [logged, setLogged] = useState(false);
  const [admin, setAdmin] = useState(false);

  useEffect(() => {
    let alive = true;
    const sync = async (session: { access_token: string; user: { id: string; email?: string } } | null) => {
      const isAdmin = session ? await isAdminUser(session.user) : false;
      if (!alive) return;
      // garante o acesso ao painel central mesmo após o navegador do celular fechar a aba
      if (isAdmin && session) rememberAdminAccess(session.access_token);
      setLogged(!!session);
      setAdmin(isAdmin);
    };
    supabase.auth.getSession().then(({ data }) => sync(data.session));
    // fora do callback: consultar o Supabase dentro de onAuthStateChange pode travar o cliente
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => sync(session), 0);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return {
    logged,
    href: admin ? ADMIN_HOME : logged ? "/dashboard" : "/login",
    label: admin ? "Painel central" : logged ? "Meu painel" : "Entrar como colunista",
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
