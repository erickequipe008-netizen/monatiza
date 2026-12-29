"use client";

import { useEffect, useRef, useState } from "react";
import { ADMIN_HOME, isAdminUser, rememberAdminAccess } from "@/lib/admin";
import { MIN_PASSWORD, type RecoverArea } from "@/lib/recover";
import { supabase } from "@/lib/supabase/client";

const post = async (url: string, body: unknown) => {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const json = ((await res?.json().catch(() => null)) ?? {}) as { error?: string; expired?: boolean; email?: string };
  return { ok: !!res?.ok, ...json, error: res?.ok ? "" : json.error || "Sem conexão. Tente de novo." };
};

/** "Esqueci minha senha": pede o link por e-mail. */
export function useAskReset(area: RecoverArea) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const r = await post("/api/conta/recuperar", { email: email.trim(), area });
    setBusy(false);
    if (r.ok) setSent(true);
    else setError(r.error);
  }
  return { email, setEmail, busy, sent, error, submit };
}

/** Chegou pelo link do e-mail: grava a nova senha, entra e segue para a área certa. */
export function useNewPassword(area: RecoverArea) {
  const token = useRef("");
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const t = new URLSearchParams(window.location.hash.slice(1)).get("t");
    if (t) {
      token.current = t;
      // tira o código do endereço: não fica no histórico nem vai para o Analytics
      window.history.replaceState(null, "", window.location.pathname);
    }
    // sem código: link antigo do Supabase, que cria a sessão sozinho
    const timer = setTimeout(async () => {
      if (!token.current) {
        const { data } = await supabase.auth.getSession();
        if (!data.session) setExpired(true);
      }
      setReady(true);
    }, token.current ? 0 : 800);
    return () => clearTimeout(timer);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD) return setError(`Use uma senha com pelo menos ${MIN_PASSWORD} caracteres.`);
    if (password !== confirm) return setError("As senhas não são iguais.");
    setBusy(true);
    let user = null;
    if (token.current) {
      const r = await post("/api/conta/nova-senha", { token: token.current, password });
      if (!r.ok) {
        setBusy(false);
        if (r.expired) setExpired(true);
        return setError(r.error);
      }
      user = (await supabase.auth.signInWithPassword({ email: r.email ?? "", password })).data.user;
    } else {
      const { data, error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setBusy(false);
        return setError("Não foi possível salvar. Escolha uma senha diferente da atual.");
      }
      user = data.user;
    }
    // quem mais estiver usando a conta em outro aparelho precisa entrar de novo
    if (user) await supabase.auth.signOut({ scope: "others" }).catch(() => {});
    let to = { colunista: "/dashboard", app: "/app", escola: "/aluno" }[area] as string;
    if (area === "colunista" && (await isAdminUser(user))) {
      rememberAdminAccess();
      to = ADMIN_HOME;
    }
    if (!user) to = { colunista: "/login", app: "/painel/login", escola: "/aluno/entrar" }[area];
    window.location.assign(to);
  }
  return { ready, expired, password, setPassword, confirm, setConfirm, busy, error, submit };
}
