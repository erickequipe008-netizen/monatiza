"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { isAdminUser, ADMIN_HOME, rememberAdminAccess } from "@/lib/admin";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import AuthShell, { authInput, authIcon, authPrimary, authSecondary } from "@/components/auth/AuthShell";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // conta do painel central já logada (ex.: celular que perdeu o cookie de /admin):
  // recria o acesso e segue direto para o painel, sem pedir a senha de novo
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session && (await isAdminUser(data.session.user))) {
        rememberAdminAccess(data.session.access_token);
        router.replace(ADMIN_HOME);
      }
    })();
  }, [router]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setErrorMsg("E-mail ou senha incorretos. Tente novamente.");
      setLoading(false);
      return;
    }

    document.cookie = `sb-access-token=${data.session.access_token}; path=/`;

    // roteia por papel: admin → painel central; colunista → painel próprio
    if (await isAdminUser(data.user)) {
      rememberAdminAccess(data.session.access_token);
      router.push(ADMIN_HOME);
    } else {
      router.push("/dashboard");
    }
  }

  async function handleGoogleLogin() {
    try {
      setGoogleLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) setErrorMsg(error.message);
    } catch {
      setErrorMsg("Erro ao conectar com o Google.");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <AuthShell active="login" title="Bem-vindo de volta" subtitle="Acesse sua conta para publicar e acompanhar suas matérias.">
      <form onSubmit={handleLogin} className="space-y-4">
        {errorMsg && (
          <div role="alert" className="rounded-2xl bg-[#fdecea] px-4 py-3 text-[14px] text-[#a3192a]">
            {errorMsg}
          </div>
        )}

        <div className="relative">
          <Mail className={authIcon} />
          <input
            type="email"
            placeholder="E-mail"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className={authInput}
          />
        </div>

        <div className="relative">
          <Lock className={authIcon} />
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Senha"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className={`${authInput} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8a8b91] hover:text-[#1b1b1d]"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
          >
            {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        </div>

        <div className="flex justify-end">
          <Link href="/login/reset" className="text-[13px] text-[#6b6c72] hover:text-[#e0263b] transition-colors">
            Esqueci minha senha
          </Link>
        </div>

        <button type="submit" disabled={loading} className={authPrimary}>
          {loading ? "Entrando..." : "Entrar"}
        </button>

        <div className="flex items-center gap-3 py-1">
          <span className="h-px flex-1 bg-black/[0.08]" />
          <span className="text-[12px] text-[#8a8b91]">ou</span>
          <span className="h-px flex-1 bg-black/[0.08]" />
        </div>

        <button type="button" onClick={handleGoogleLogin} disabled={googleLoading} className={authSecondary}>
          <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.47c-.28 1.5-1.13 2.77-2.4 3.62v3.01h3.86c2.26-2.08 3.56-5.15 3.56-8.66z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.86-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.1C3.24 21.3 7.28 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.86 12c0-.79.14-1.56.39-2.28v-3.1H1.27A11.94 11.94 0 0 0 0 12c0 1.93.46 3.76 1.27 5.38l4-3.1z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.28 0 3.24 2.7 1.27 6.62l4 3.1C6.22 6.87 8.87 4.75 12 4.75z" />
            </svg>
          {googleLoading ? "Conectando..." : "Continuar com o Google"}
        </button>
      </form>
    </AuthShell>
  );
}
