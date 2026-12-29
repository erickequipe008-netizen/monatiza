import Link from "next/link";

const EDITORIAS = [
  { label: "Negócios", href: "/negocios" },
  { label: "Inteligência Artificial", href: "/ia" },
  { label: "Tecnologia", href: "/tech" },
  { label: "Mercado", href: "/mercado" },
  { label: "Política", href: "/politica" },
  { label: "Brasil", href: "/brasil" },
];

const EMPRESA = [
  { label: "Sobre", href: "/about" },
  { label: "Política editorial", href: "/editorial-policy" },
  { label: "Revista Monatiza", href: "/revista" },
  { label: "Escola de Negócios", href: "/escola" },
  { label: "Seja colunista", href: "/colunistas" },
  { label: "Anuncie", href: "/anuncios" },
  { label: "Contato", href: "/contact" },
];

const LEGAL = [
  { label: "Privacidade", href: "/privacy" },
  { label: "Cookies", href: "/cookies" },
  { label: "Termos de uso", href: "/termos" },
  { label: "Disclaimer", href: "/disclaimer" },
  { label: "Acessibilidade", href: "/acessibilidade" },
];

function Col({ title, items }: { title: string; items: { label: string; href: string }[] }) {
  return (
    <div>
      <h3 className="mb-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-zinc-400">{title}</h3>
      <ul className="space-y-2.5 text-[14px] text-zinc-300">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="transition hover:text-white">
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Rodapé na mesma cor do cabeçalho (#1b1b1b).
export default function Footer() {
  return (
    <footer className="bg-[#1b1b1b] text-white">
      <div className="mx-auto max-w-[1280px] px-4 pb-10 pt-14 md:px-6 md:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="font-serif text-[34px] font-black leading-none tracking-tight">
              monatiza
            </Link>
            <p className="mt-4 max-w-[340px] text-[14px] leading-6 text-zinc-400">
              Portal brasileiro de notícias sobre tecnologia, inteligência artificial, negócios, economia e inovação.
            </p>
          </div>

          <Col title="Editorias" items={EDITORIAS} />
          <Col title="Empresa" items={EMPRESA} />
          <Col title="Legal" items={LEGAL} />
        </div>

        <div className="mt-12 border-t border-white/10 pt-6">
          <p className="text-[13px] text-zinc-500">
            © {new Date().getFullYear()} Grupo Monatiza. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
