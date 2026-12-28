import { redirect } from "next/navigation";

/** Cadastro antigo, que registrava qualquer pessoa como jornalista. O cadastro do leitor é o do app. */
export default function RegisterPage() {
  redirect("/painel/cadastro");
}
