import Image from "next/image";
import { Award, BookOpen, CheckCircle2, ChevronDown, ChevronRight, Circle, Compass, House, LogOut, Menu, Play, Route, ShoppingCart, Tag, Undo2, UserRound, X } from "lucide-react";
import Cover from "@/components/escola/Cover";
import { plural, TRIAL_DAYS, type Featured, type SchoolCourse } from "@/lib/school";

/**
 * Telas do painel do aluno para a página inicial. Seguem o layout de app/aluno/(painel)
 * e usam o curso publicado de verdade, como uma conta nova vê (progresso em 0%).
 * Mudou o painel? Ajuste aqui também.
 */
export type View = "inicio" | "curso" | "aula" | "conta" | "certificado";
type P = { f: Featured; courses: SchoolCourse[]; m?: boolean };

const NAV = [
  [House, "Início"], [BookOpen, "Meus cursos"], [Compass, "Explorar cursos"], [Tag, "Planos e preços"], [Route, "Trilhas"],
  [Award, "Certificados"], [ShoppingCart, "Minhas compras"], [Undo2, "Reembolsos"], [UserRound, "Minha conta"], [LogOut, "Sair"],
] as const;
const KIND: Record<string, string> = { pdf: "Leitura", texto: "Leitura", audio: "Áudio" };
const black = "flex h-11 items-center justify-center rounded-md bg-[#0F0F0F] px-5 text-base font-semibold text-white";

function Panel({ on, m, children }: { on: string; m?: boolean; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col bg-white text-left text-base text-[#0F0F0F]">
      <div className="flex h-17 shrink-0 items-center gap-5 border-b border-[#DFE1E3] px-5">
        <Menu className="size-5.5" />
        <span className="flex flex-col leading-none"><span className="font-serif text-2xl font-black leading-none tracking-tight">monatiza</span><span className="mt-1 text-xs font-medium leading-none text-[#5B6065]">Escola de Negócios</span></span>
        {!m && <span className={`${black} ml-auto text-sm`}>Explorar cursos</span>}
        <span className={`flex size-9.5 items-center justify-center rounded-full bg-[#F2F2F0] ${m ? "ml-auto" : ""}`}><UserRound className="size-5" /></span>
      </div>
      <div className="flex min-h-0 flex-1">
        {!m && (
          <div className="w-65 shrink-0 border-r border-[#DFE1E3] p-3">
            {NAV.map(([Icon, label]) => <span key={label} className={`flex h-12.5 items-center gap-4 rounded-md px-3 text-base ${label === on ? "bg-[#F5F5F4] font-medium" : ""}`}><Icon className="size-5.5" strokeWidth={1.6} /> {label}</span>)}
          </div>
        )}
        <div className={`min-w-0 flex-1 overflow-hidden ${m ? "p-4" : "p-7"}`}>{children}</div>
      </div>
    </div>
  );
}

const Card = ({ c }: { c: SchoolCourse }) => (
  <span className="flex flex-col overflow-hidden rounded-xl border border-[#B9BDC1]">
    <Cover c={c} className="aspect-square w-full" />
    <span className="flex flex-1 flex-col p-4">
      <span className="text-sm text-[#6B7075]">{c.category || "Curso online"}</span>
      <span className="mt-1 line-clamp-2 text-lg font-semibold leading-snug">{c.title}</span>
      {c.in_plan && <span className="mt-2 text-sm text-[#44484C]">Incluído no plano</span>}
      <span className="mt-auto pt-4"><span className="flex h-9 items-center justify-center rounded-md border border-[#C9CCD0] text-sm font-semibold">Ver mais</span></span>
    </span>
  </span>
);

function Inicio({ courses, m }: P) {
  return (
    <Panel on="Início" m={m}>
      <div className={`mb-6 flex items-center justify-between gap-4 rounded-xl bg-[#F5F5F4] p-5 ${m ? "flex-col !items-start" : ""}`}><span>Você tem {TRIAL_DAYS} dias grátis para começar</span><span className={black}>Começar grátis</span></div>
      <div className={`relative isolate flex items-center overflow-hidden rounded-md bg-[#0F0F0F] px-8 text-white ${m ? "h-28" : "h-33"}`}>
        <Image src="/escola/grupo.jpg" alt="" fill sizes="800px" className="-z-10 object-cover object-[50%_35%] opacity-70 [mask-image:linear-gradient(to_right,transparent_25%,#000)]" />
        <span className={m ? "max-w-60 text-lg" : "text-xl"}>Escolha seu primeiro curso. <b className="font-semibold underline underline-offset-4">Explorar cursos</b></span>
      </div>
      <p className="mb-4 mt-7 text-xl font-semibold">Outros cursos</p>
      <span className={`grid gap-5 ${m ? "grid-cols-2 !gap-3" : "grid-cols-4"}`}>{courses.slice(0, 4).map((c) => <Card key={c.id} c={c} />)}</span>
    </Panel>
  );
}

function Curso({ f, m }: P) {
  const c = f.course;
  const facts = [plural(c.lessons, "aula", "aulas"), f.materials > 0 && plural(f.materials, "material", "materiais")].filter(Boolean) as string[];
  return (
    <Panel on="Meus cursos" m={m}>
      <div className={`relative isolate overflow-hidden rounded-xl bg-[#0F0F0F] text-white ${m ? "p-5" : "p-8"}`}>
        <div className={`grid items-center ${m ? "gap-5" : "grid-cols-[1.4fr_1fr] gap-9"}`}>
          <Cover c={c} className={`aspect-square rounded-xl ${m ? "w-45" : "order-last w-full"}`} />
          <div>
            <p className="text-sm text-white/75">{c.category || "Curso online"}</p>
            <p className={`mt-1 font-semibold leading-tight tracking-tight ${m ? "text-2xl" : "text-4xl"}`}>{c.title}</p>
            {c.description && <p className="mt-3 line-clamp-3 text-base leading-relaxed text-white/85">{c.description}</p>}
            <p className="mt-3 flex gap-5 text-sm text-white/80">{facts.map((x) => <span key={x}>{x}</span>)}</p>
            <div className="mt-5 flex max-w-80 items-center gap-3 text-sm"><span className="h-2 flex-1 rounded-full bg-white/25" /> 0%</div>
            <span className="mt-5 inline-flex h-11 items-center rounded-md bg-white px-6 text-base font-semibold text-[#0F0F0F]">Começar</span>
          </div>
        </div>
      </div>
      <p className="mb-3 mt-7 text-xl font-semibold">Aulas</p>
      <Modules f={f} />
    </Panel>
  );
}

/** Lista de módulos do painel. Na página inicial, só o primeiro mostra as aulas. */
function Modules({ f }: { f: Featured }) {
  return (
    <div className="space-y-3">
      {f.modules.map((x, i) => (
        <div key={x.id} className="rounded-xl border border-[#C9CCD0]">
          <div className="flex items-center justify-between gap-4 px-5 py-4 text-lg font-semibold leading-snug">{i + 1}. {x.title} {i ? <ChevronRight className="size-5" /> : <ChevronDown className="size-5" />}</div>
          {!i && (
            <div className="border-t border-[#E3E5E7] py-1.5">
              {x.lessons.slice(0, 5).map((l) => (
                <div key={l.id} className="flex items-center gap-3.5 px-5 py-3"><Circle className="size-5 shrink-0 text-[#B9BDC1]" /><span className="flex-1 text-base leading-snug">{l.title}</span><span className="text-sm text-[#6B7075]">{l.minutes ? `${l.minutes} min` : KIND[l.kind] ?? "Vídeo"}</span></div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Aula({ f, m }: P) {
  const [first] = f.modules;
  const now = first.lessons[0];
  return (
    <div className="absolute inset-0 flex flex-col bg-[#131314] text-left text-base text-white">
      <div className="flex shrink-0 items-center gap-4 border-b border-white/10 px-5 py-3">
        <X className="size-5" />
        <div><p className="text-base font-semibold leading-snug">{f.course.title}</p><p className="mt-1.5 flex items-center gap-2.5 text-xs leading-none text-white/60"><span className="h-1 w-40 rounded-full bg-white/15" /> 0%</p></div>
      </div>
      <div className={`flex min-h-0 flex-1 ${m ? "flex-col" : ""}`}>
        <div className={m ? "" : "min-w-0 flex-1"}>
          <div className="relative aspect-video overflow-hidden bg-black">
            <Cover c={f.course} className="!absolute inset-0 opacity-40" />
            <span className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full bg-white text-black"><Play className="size-6" fill="currentColor" /></span>
          </div>
          <div className={m ? "p-5" : "px-8 py-6"}>
            <p className="text-sm text-white/60">{first.title}</p>
            <p className="mt-1 text-2xl font-semibold leading-tight">{now?.title}</p>
            <div className="mt-5 flex flex-wrap gap-2.5 text-sm font-medium">
              <span className="flex h-11 items-center gap-2 rounded-full bg-white/10 px-5"><CheckCircle2 className="size-4" /> Marcar como concluída</span>
              <span className="flex h-11 items-center gap-2 rounded-full bg-white px-5 text-black">Próxima aula <ChevronRight className="size-4" /></span>
            </div>
          </div>
        </div>
        <div className={m ? "border-t border-white/10" : "w-90 shrink-0 border-l border-white/10"}>
          {f.modules.map((x, i) => (
            <div key={x.id} className="border-b border-white/10">
              <div className="flex items-center justify-between gap-3 px-5 py-4 text-base font-semibold leading-snug">{i + 1}. {x.title} <ChevronDown className={`size-4 shrink-0 text-white/50 ${i ? "" : "rotate-180"}`} /></div>
              {!i && x.lessons.slice(0, 5).map((l, k) => (
                <div key={l.id} className={`flex gap-3 px-5 py-3 ${k ? "" : "bg-white/10"}`}><Circle className="size-5 shrink-0 text-white/40" /><span><span className="block text-sm leading-snug">{l.title}</span><span className="text-xs text-white/55">{KIND[l.kind] ?? "Vídeo"}</span></span></div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Conta({ m }: P) {
  const box = "mt-1.5 flex h-10 w-full rounded-md border border-[#C9CCD0]";
  const rows: [string, React.ReactNode][] = [
    ["Perfil", <span key="p" className="block"><span className="flex items-center gap-5"><span className="flex size-18 items-center justify-center rounded-full bg-[#F2F2F0]"><UserRound className="size-8" /></span><span className="text-sm underline underline-offset-4">Trocar foto</span></span><span className="mt-4 block text-base">Nome<span className={box} /></span></span>],
    ["E-mail", <span key="e" className="text-sm underline underline-offset-4">Trocar e-mail</span>],
    ["Senha", <span key="s" className="block text-base">Nova senha<span className={box} /></span>],
    ["Assinatura", <span key="a" className="text-sm underline underline-offset-4">Conhecer os planos</span>],
  ];
  return (
    <Panel on="Minha conta" m={m}>
      <p className="mb-5 text-2xl font-semibold">Minha conta</p>
      {rows.map(([t, x]) => <div key={t} className={`border-t border-[#E1E3E1] py-5 ${m ? "space-y-3" : "grid max-w-180 grid-cols-[1fr_2.2fr]"}`}><p className="text-lg font-semibold">{t}</p><div>{x}</div></div>)}
    </Panel>
  );
}

const Certificado = ({ m }: P) => (
  <div className={`absolute inset-0 flex items-center justify-center bg-[#F0F4F9] text-left text-[#1F1F1F] ${m ? "p-4" : "p-12"}`}>
    <div className={`flex w-full flex-col bg-white ${m ? "p-7" : "h-full p-14"}`}>
      <p className="text-lg font-semibold">Escola de Negócios da Monatiza</p>
      <div className={m ? "my-14" : "my-auto"}>
        <p className="text-lg text-[#444746]">Certificamos que</p>
        <p className="mt-2 text-4xl font-semibold tracking-tight">Nome do aluno</p>
        <p className="mt-5 max-w-150 text-lg leading-relaxed text-[#444746]">concluiu o curso <b className="font-semibold text-[#1F1F1F]">nome do curso</b>, com a carga horária e a data de conclusão.</p>
      </div>
      <div className={`flex justify-between gap-6 border-t border-[#E1E3E1] pt-5 text-sm text-[#444746] ${m ? "flex-col" : ""}`}><span>Responsável pela emissão</span><span>Código para conferir a validade</span></div>
    </div>
  </div>
);

const VIEWS = { inicio: Inicio, curso: Curso, aula: Aula, conta: Conta, certificado: Certificado };

/** Janela do computador (m = false) ou celular (m = true). */
export default function Tela({ view, className = "", ...p }: P & { view: View; className?: string }) {
  const V = VIEWS[view];
  return p.m ? (
    <div aria-hidden className={`rounded-[13%/6.4%] bg-[#1F1F1F] p-[2.6%] ${className}`}>
      <div className="esc-tela esc-cel overflow-hidden rounded-[11.5%/5.6%] bg-white"><div className="relative aspect-[390/800]"><V {...p} /></div></div>
    </div>
  ) : (
    <div aria-hidden className={`esc-tela overflow-hidden rounded-xl bg-white md:rounded-2xl ${className}`}><div className="relative aspect-[1180/740]"><V {...p} /></div></div>
  );
}
