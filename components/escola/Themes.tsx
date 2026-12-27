import ThemeArt from "@/components/escola/ThemeArt";
import { THEME_COLORS } from "@/lib/school";

const THEMES = [
  {
    name: "Negócios",
    seed: 4,
    text: "Para quem quer vender mais, organizar o caixa e tomar decisões com menos achismo.",
    topics: ["Vendas e atendimento", "Finanças da empresa", "Gestão e liderança", "Marketing"],
  },
  {
    name: "Inteligência Artificial",
    seed: 11,
    text: "Para usar as ferramentas de IA no trabalho, com critério e sem depender de programador.",
    topics: ["IA no dia a dia", "Textos, imagens e pesquisa", "Automação de tarefas", "Uso responsável"],
  },
  {
    name: "Tecnologia",
    seed: 7,
    text: "Para entender o que muda no mercado e escolher bem as ferramentas da sua empresa.",
    topics: ["Ferramentas digitais", "Segurança e dados", "Presença online", "Tendências"],
  },
  {
    name: "Saúde",
    seed: 3,
    text: "Para cuidar da rotina e acompanhar um dos setores que mais movimentam a economia.",
    topics: ["Bem-estar no trabalho", "Hábitos e rotina", "Mercado da saúde", "Inovação no setor"],
  },
];

/** Os quatro temas: quadros grandes que se empilham conforme a página rola. */
export default function Themes() {
  return (
    <div className="mt-8 space-y-4 md:mt-12 md:space-y-6">
      {THEMES.map((t, i) => {
        const { bg, fg } = THEME_COLORS[t.name];
        return (
          <article
            key={t.name}
            className="sticky grid overflow-hidden rounded-[24px] md:min-h-[430px] md:grid-cols-2"
            style={{ background: bg, color: fg, top: `calc(var(--topo) + ${i * 14}px)` }}
          >
            <div className="flex flex-col p-7 md:p-12">
              <h3 className="esc-display text-[34px] md:text-[54px]">{t.name}</h3>
              <p className="mt-3 max-w-[36ch] text-[17px] leading-[1.5] md:mt-4 md:text-[19px]">{t.text}</p>
              <ul className="mt-6 grid gap-x-8 gap-y-1.5 text-[16px] font-medium md:mt-auto md:grid-cols-2 md:pt-8">
                {t.topics.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </div>
            <div className="relative h-[170px] md:h-auto">
              <ThemeArt theme={t.name} seed={t.seed} className="absolute inset-0 h-full w-full" />
            </div>
          </article>
        );
      })}
    </div>
  );
}
