"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import AuthShell, { AuthError, AuthField, authBtn } from "@/components/premium/AuthShell";

// Chegou aqui pelo link do e-mail de recuperação: define a nova senha.
export default function RedefinirPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // o supabase-js processa o token do link automaticamente e cria a sessão
  useEffect(() => {
    const t = setTimeout(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) setError("Link inválido ou expirado. Peça um novo em Recuperar senha.");
      setReady(true);
    }, 600);
    return () => clearTimeout(t);
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 6) return setError("A senha deve ter no mínimo 6 caracteres.");
    if (password !== confirm) return setError("As senhas não coincidem.");
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) {
      setError("Não foi possível salvar. Tente novamente.");
      return;
    }
    // quem pediu pela Escola de Negócios volta para lá
    const back = localStorage.getItem("mz_redefinir_volta");
    localStorage.removeItem("mz_redefinir_volta");
    router.push(back === "/aluno" ? back : "/painel");
  }

  return (
    <AuthShell title="Criar nova senha">
      <form onSubmit={handleSave} className="space-y-5">
        <AuthField label="Nova senha" type="password" autoComplete="new-password" required minLength={6} hint="Use 6 caracteres ou mais." value={password} onChange={(e) => setPassword(e.target.value)} />
        <AuthField label="Repita a nova senha" type="password" autoComplete="new-password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <AuthError>{error}</AuthError>
        <button type="submit" disabled={loading || !ready} className={authBtn}>{loading ? "Salvando" : "Salvar nova senha"}</button>
      </form>
    </AuthShell>
  );
}
