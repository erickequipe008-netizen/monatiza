import { brl, SCHOOL_PLANS, TRIAL_DAYS } from "@/lib/school";
import { SUPPORT_EMAIL } from "@/lib/support";

const { mensal, anual } = SCHOOL_PLANS;

/** Cada resposta segue o que o código faz hoje. Mudou uma regra? Revise aqui. */
export const FAQ: { q: string; a: string }[] = [
  { q: `Como funcionam os ${TRIAL_DAYS} dias grátis?`, a: `Você cria a conta, entra no painel e escolhe o curso para começar. As aulas dele ficam abertas por ${TRIAL_DAYS} dias. Para abrir todos os cursos do plano, é só assinar. O período gratuito vale uma vez por conta.` },
  { q: "Preciso informar cartão para começar?", a: "Não. O período gratuito não pede cartão e não vira cobrança sozinho. Os dados de pagamento só são pedidos quando você decide assinar um plano ou comprar um curso." },
  { q: "Preciso ter experiência ou empresa aberta?", a: "Não. A página de cada curso mostra do que ele trata e o conteúdo do primeiro módulo. Quando há nível ou pré-requisito, a informação também está lá." },
  { q: "Como acesso os cursos?", a: "Pelo navegador, no painel do aluno. Entre com e-mail e senha ou com a conta do Google, abra o curso e escolha a aula." },
  { q: "Posso estudar pelo celular?", a: "Sim. O painel se adapta à tela do celular e abre no navegador, sem instalar aplicativo. O progresso fica na sua conta, então dá para começar em um aparelho e continuar em outro." },
  { q: "Como funciona o painel do aluno?", a: "É a sua área de estudos. Nele ficam os cursos disponíveis, os que você está fazendo, o progresso, as trilhas, os certificados e o histórico de compras. Em Minha conta você atualiza seus dados e cuida da assinatura." },
  { q: "Qual a diferença entre o plano mensal e o anual?", a: `Os cursos incluídos são os mesmos. O mensal custa ${brl(mensal.charge)} por mês, no cartão, e renova até você cancelar. O anual custa ${brl(anual.charge)} em uma única compra, no cartão ou Pix, e vale 12 meses. Dá o equivalente a ${brl(anual.perMonth)} por mês.` },
  { q: "Posso comprar apenas um curso?", a: "Alguns cursos também são vendidos separadamente, com pagamento único no cartão ou Pix. Quando essa opção existe, o preço aparece na página do curso, dentro do painel." },
  { q: "Como cancelo a assinatura mensal?", a: "No painel, em Minha conta. O acesso continua até o fim do período já pago e não há nova cobrança. Se mudar de ideia antes disso, você pode reativar no mesmo lugar." },
  { q: "O plano anual renova automaticamente?", a: "Não. Ao fim dos 12 meses o acesso termina e você decide se quer assinar de novo." },
  { q: "Como funciona o certificado?", a: "Nem todo curso oferece certificado; quando oferece, isso aparece na página dele. Você emite o documento no painel depois de concluir as aulas e as avaliações obrigatórias. Cada certificado tem um código que permite conferir a validade no site." },
  { q: "Já tenho uma conta Monatiza. Preciso criar outra?", a: "Não. Entre com o mesmo e-mail e senha que você já usa na Monatiza." },
  { q: "E se eu me arrepender da compra?", a: `Você tem 7 dias após o pagamento para desistir e receber o valor de volta. Escreva para ${SUPPORT_EMAIL} com o e-mail da sua conta.` },
];
