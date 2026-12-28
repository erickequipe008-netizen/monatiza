import type { Metadata } from "next";
import Breadcrumbs from "@/components/Breadcrumbs";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Política de Cookies | Monatiza",
  description: "Política de Cookies da Monatiza.",
  alternates: { canonical: `${SITE_URL}/cookies` },
};

export default function CookiesPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Política de Cookies", path: "/cookies" }]} />
      <main className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl font-bold text-neutral-900 mb-2">
          Política de Cookies
        </h1>
        <p className="text-sm text-neutral-500 mb-8">
          Última atualização: 22 de dezembro de 2026
        </p>

        <div className="space-y-8 text-[1.05rem] leading-relaxed text-neutral-800">
          <p>
            Este site, www.monatiza.com, projeto editorial do Grupo Monatiza, utiliza
            cookies para melhorar a experiência de navegação, entender como o
            conteúdo é consumido e personalizar a exibição de informações.
          </p>

          <section>
            <h2 className="text-xl font-bold text-neutral-900 mb-3">
              1. O que são cookies
            </h2>
            <p>
              Cookies são pequenos arquivos de texto armazenados no seu
              dispositivo quando você visita um site. Eles permitem que o site
              reconheça seu navegador e lembre certas informações.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-neutral-900 mb-3">
              2. Tipos de cookies que utilizamos
            </h2>
            <p>
              <span className="font-bold">Cookies essenciais</span> — necessários
              para o funcionamento básico do site.
            </p>
            <p>
              <span className="font-bold">Cookies de desempenho e análise</span> —
              ajudam a entender como os visitantes interagem com o site, como
              páginas mais acessadas e tempo de permanência.
            </p>
            <p>
              <span className="font-bold">Cookies de publicidade</span> —
              utilizados, quando aplicável, para exibir anúncios mais
              relevantes com base no comportamento de navegação.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-neutral-900 mb-3">
              3. Como gerenciar cookies
            </h2>
            <p>
              Você pode controlar e/ou excluir cookies conforme desejar,
              diretamente nas configurações do seu navegador. A desativação de
              cookies pode afetar algumas funcionalidades do site.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-neutral-900 mb-3">
              4. Cookies de terceiros
            </h2>
            <p>
              Podemos utilizar serviços de terceiros, como ferramentas de
              análise de tráfego, que também podem instalar cookies próprios
              durante sua visita ao site.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-neutral-900 mb-3">
              5. Publicidade e cookies do Google
            </h2>
            <p>
              Este site pode exibir anúncios do Google AdSense. Fornecedores
              terceiros, incluindo o Google, usam cookies para veicular anúncios
              com base em visitas anteriores do usuário a este e a outros sites.
            </p>
            <p>
              O uso de cookies de publicidade permite que o Google e seus
              parceiros exibam anúncios com base nas visitas dos usuários a
              este site e/ou a outros sites na internet.
            </p>
            <p>
              Você pode desativar a publicidade personalizada nas{" "}
              <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-neutral-600">
                Configurações de anúncios do Google
              </a>
              {" "}ou, para fornecedores terceiros, em{" "}
              <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-neutral-600">
                www.aboutads.info
              </a>
              . Saiba{" "}
              <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-neutral-600">
                como o Google usa as informações de sites que usam seus serviços
              </a>
              . Suas preferências de cookies também podem ser ajustadas a
              qualquer momento no aviso de cookies exibido no site.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-neutral-900 mb-3">
              6. Mais informações
            </h2>
            <p>
              Para dúvidas sobre esta Política de Cookies, entre em contato
              pelo e-mail{" "}
              <a
                href="mailto:contato@monatiza.com"
                className="underline underline-offset-2 hover:text-neutral-600"
              >
                contato@monatiza.com
              </a>
              . Veja também nossa{" "}
              <a
                href="/privacy"
                className="underline underline-offset-2 hover:text-neutral-600"
              >
                Política de Privacidade
              </a>
              .
            </p>
          </section>

        </div>
      </main>
    </>
  );
}