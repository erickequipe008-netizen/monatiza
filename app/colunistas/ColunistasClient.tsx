"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase/client";
import { COLUMNIST_PLANS, formatBRL } from "@/lib/columnist";
import { useColumnistEntry } from "@/components/colunistas/ColumnistEnterButton";

const AREAS = [
  "Negócios & Empreendedorismo",
  "Tecnologia",
  "Política",
  "Economia",
  "Gastronomia",
  "Saúde & Vida",
  "Moda",
  "Esportes",
  "Cultura & Eventos",
];

const NAV = [
  { href: "#sobre", label: "Sobre" },
  { href: "#como-funciona", label: "Como funciona" },
  { href: "#planos", label: "Planos" },
  { href: "#colunistas", label: "Colunistas" },
  { href: "#termos", label: "Termos" },
  { href: "#cadastro", label: "Cadastro" },
];

const AUDIENCE = [
  {
    title: "Especialistas",
    text: "Pesquisadores, consultores e profissionais com domínio técnico de um tema e vontade de explicá-lo com clareza.",
  },
  {
    title: "Profissionais liberais",
    text: "Advogados, médicos, contadores, jornalistas e comunicadores que acompanham de perto o que acontece na sua área.",
  },
  {
    title: "Escritórios independentes",
    text: "Consultorias, agências e escritórios que querem assinar análises e aproximar sua marca de novos leitores.",
  },
];

const STEPS = [
  {
    title: "Cadastro e plano",
    text: "Você escolhe um dos três planos, aceita os termos de uso e conta sua região e área de cobertura.",
  },
  {
    title: "Produção do conteúdo",
    text: "Escreve artigos, envia fotos e vídeos — de sua autoria ou com a fonte original devidamente citada.",
  },
  {
    title: "Revisão da Redação",
    text: "Nossos jornalistas revisam, ajustam e aprovam (ou pedem revisão) antes de qualquer publicação.",
  },
  {
    title: "Publicação e divulgação",
    text: "O artigo vai ao ar no site e é divulgado nas redes sociais da Monatiza, sempre assinado por você.",
  },
];

const COLUMNISTS = [
  {
    name: "Luciana Paula",
    area: "Comunicação & Negócios",
    img: "/colunistas/luciana-paula.jpg",
    quote: "Comunicação não é falar, é impactar — e cada coluna é uma conversa com a minha região.",
    verified: "Verificada",
  },
  {
    name: "Pedro Henrique",
    area: "Tecnologia & Startups",
    img: "/colunistas/pedro-henrique.jpg",
    quote: "Cubro lançamentos de tecnologia e startups no interior — pautas que precisam de quem conhece o terreno.",
    verified: "Verificado",
  },
  {
    name: "Fábio Martins",
    area: "Esportes & Cultura",
    img: "/colunistas/fabio-martins.jpg",
    quote: "De peças teatrais a campeonatos amadores, minha coluna dá palco a quem ainda não tinha vitrine.",
    verified: "Verificado",
  },
];

const TERMS = [
  <>Todo material enviado deve ser <b>de sua autoria</b>, exceto quando a fonte, o autor ou o veículo original forem citados.</>,
  <>Toda foto, ilustração ou infográfico deve trazer o <b>nome do fotógrafo, autor ou fonte</b> de origem.</>,
  <>Não há <b>vínculo empregatício</b>. Todo conteúdo publicado é sem fins lucrativos para o colaborador.</>,
  <>O Jornal se reserva o direito de <b>negar ou editar</b> qualquer material enviado.</>,
  <>Não publicamos conteúdo <b>pornográfico, racista ou apologista</b>, nem que exponha ou prejudique terceiros.</>,
  <>O Jornal <b>não se responsabiliza</b> por danos causados pelo conteúdo do colaborador, isentando-se de ações judiciais.</>,
  <>A parceria tem duração mínima de <b>4 meses</b>. Após esse período, o colunista pode se desligar quando quiser.</>,
];

export default function ColunistasClient() {
  const [selected, setSelected] = useState<1 | 2 | 3 | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loggedEmail, setLoggedEmail] = useState<string | null>(null);

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [regiao, setRegiao] = useState("");
  const [area, setArea] = useState(AREAS[0]);
  const [site, setSite] = useState("");
  const [bio, setBio] = useState("");

  const entry = useColumnistEntry();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setLoggedEmail(user.email ?? "");
        setEmail(user.email ?? "");
        const meta = (user.user_metadata ?? {}) as { name?: string; display_name?: string };
        if (meta.display_name || meta.name) setNome(meta.display_name || meta.name || "");
      }
    })();
  }, []);

  // rolagem suave só enquanto esta página estiver aberta (antes vazava para o site todo)
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "smooth";
    return () => {
      html.style.scrollBehavior = prev;
    };
  }, []);

  // entrada suave das seções ao rolar (desativada para quem prefere menos movimento)
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    root.classList.add("anim");
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  function pickPlan(id: 1 | 2 | 3) {
    setSelected(id);
    // leva direto ao formulário de cadastro; adiado para depois do re-render
    // (a suavidade vem do scroll-behavior do documento — smooth via JS é cancelado pelo re-render)
    setTimeout(() => {
      document.getElementById("cadastro")?.scrollIntoView({ block: "start" });
    }, 80);
  }

  // No celular, voltar do Stripe restaura a página da memória (bfcache) com o
  // botão ainda em "Abrindo pagamento…". Ao reaparecer, libera o botão.
  useEffect(() => {
    const onShow = (ev: PageTransitionEvent) => {
      if (ev.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!selected) {
      setError("Escolha um plano acima antes de enviar o cadastro.");
      document.getElementById("planos")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (!accepted) {
      setError("É preciso aceitar os termos de uso do colaborador.");
      return;
    }
    if (!nome.trim()) return setError("Digite seu nome completo.");
    if (!email.trim()) return setError("Digite seu e-mail.");
    const phoneDigits = telefone.replace(/\D/g, "");
    if (phoneDigits.length < 10) return setError("Digite um telefone válido com DDD.");

    setBusy(true);
    // rede do celular pode travar: nenhuma etapa espera mais que 25 s
    const TIMEOUT = "timeout";
    const limit = <T,>(pr: Promise<T>, ms = 25000) =>
      Promise.race([pr, new Promise<never>((_, rej) => setTimeout(() => rej(new Error(TIMEOUT)), ms))]);
    try {
      // garante uma conta logada (o painel do colunista usa a mesma conta);
      // senha forte e aleatória: a pessoa cria a dela pelo link do e-mail de boas-vindas
      const initialPassword = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");
      let {
        data: { session },
      } = await limit(supabase.auth.getSession());
      if (!session) {
        const { data: up, error: upErr } = await limit(supabase.auth.signUp({
          email: email.trim(),
          password: initialPassword,
          options: { data: { name: nome.trim() } },
        }));
        if (upErr && !upErr.message.toLowerCase().includes("already registered")) {
          setError(upErr.message);
          setBusy(false);
          return;
        }
        session = up?.session ?? null;
        if (!session) {
          const { data: si, error: inErr } = await limit(
            supabase.auth.signInWithPassword({
              email: email.trim(),
              password: initialPassword,
            })
          );
          if (inErr || !si.session) {
            setError(
              inErr?.message.includes("Invalid")
                ? "Este e-mail já possui uma conta. Use a opção \"Já sou colunista\" logo abaixo para entrar e depois conclua o cadastro. Se não tem a senha, toque em \"Esqueci minha senha\"."
                : "Conta criada! Confirme seu e-mail e volte a esta página para concluir."
            );
            setBusy(false);
            return;
          }
          session = si.session;
        }
      }

      const ctrl = new AbortController();
      const abortTimer = setTimeout(() => ctrl.abort(), 30000);
      const res = await fetch("/api/colunista/checkout", {
        signal: ctrl.signal,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          plan: selected,
          profile: {
            full_name: nome.trim(),
            phone: telefone.trim(),
            region: regiao.trim(),
            area,
            site: site.trim(),
            bio: bio.trim(),
          },
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      clearTimeout(abortTimer);
      if (!res.ok || !json.url) {
        setError(json.error || "Não foi possível iniciar o pagamento. Tente novamente.");
        setBusy(false);
        return;
      }
      window.location.assign(json.url);
    } catch (err) {
      const slow = err instanceof Error && (err.message === TIMEOUT || err.name === "AbortError");
      setError(
        slow
          ? "A conexão está lenta e o pagamento não abriu. Verifique a internet e toque em continuar de novo."
          : "Erro inesperado. Tente novamente."
      );
      setBusy(false);
    }
  }

  const plans = [COLUMNIST_PLANS[1], COLUMNIST_PLANS[2], COLUMNIST_PLANS[3]];

  return (
    <div className="colu" ref={rootRef}>
      <style>{CSS}</style>

      {/* ABERTURA */}
      <header className="hero">
        <div className="glow" aria-hidden />
        <div className="wrap narrow center">
          <span className="eyebrow">
            <span className="dot" /> Programa de colunistas · Chamada permanente
          </span>
          <h1 className="display">
            Seu conhecimento merece <span className="grad">espaço editorial</span>.
          </h1>
          <p className="lede">
            A Monatiza abre espaço para especialistas, profissionais e escritórios independentes que têm
            conhecimento e experiência para contribuir com o debate público e levar informação relevante aos
            leitores.
          </p>
          <div className="cta-row">
            <a href="#planos" className="btn primary">
              Conhecer os planos
            </a>
            <a href={entry.href} className="btn tonal">
              {entry.logged ? "Ir para meu painel" : "Já sou colunista · Entrar"}
            </a>
          </div>
        </div>

        <figure className="wrap hero-figure" data-reveal>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/colunistas/microfone.jpg" alt="Microfone de estúdio sobre uma mesa" />
          <figcaption>&ldquo;Toda pauta começa em algum lugar que o jornal ainda não cobriu.&rdquo;</figcaption>
        </figure>
      </header>

      {/* NAVEGAÇÃO DA PÁGINA (atalhos para as seções) */}
      <nav className="chipnav" aria-label="Seções da página">
        <div className="chipnav-inner">
          {NAV.map((n) => (
            <a key={n.href} href={n.href}>
              {n.label}
            </a>
          ))}
          <a href={entry.href} className="chip-enter">
            {entry.logged ? "Meu painel" : "Entrar"}
          </a>
        </div>
      </nav>

      {/* SOBRE */}
      <section className="sec" id="sobre">
        <div className="wrap narrow center" data-reveal>
          <p className="label">Sobre o programa</p>
          <h2 className="h2">Um canal permanente para quem tem algo relevante a dizer</h2>
          <p className="body">
            A <b>Revista Monatiza</b> é referência em <b>negócios, empreendedorismo e tecnologia</b>, com
            cobertura também em política, economia, gastronomia, saúde e vida, moda e esportes — além de
            matérias e cobertura de eventos, shows, lançamentos de livros, CDs e peças teatrais em todo o país.
          </p>
          <p className="body">
            O programa de colunistas é um canal permanente para <b>colaboradores externos</b>: pessoas com uma
            pauta relevante podem se cadastrar e publicar artigos no site, sempre com apoio e revisão de uma
            equipe de jornalistas antes da publicação. A colaboração é organizada em planos mensais, que
            definem quantos artigos podem ser publicados por mês.
          </p>
          <p className="small-label">Áreas de cobertura aceitas</p>
          <div className="chips">
            {AREAS.map((a) => (
              <span key={a} className="chip">
                {a}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* QUEM PODE PARTICIPAR */}
      <section className="sec soft">
        <div className="wrap center">
          <div className="narrow" data-reveal>
            <p className="label">Quem pode participar</p>
            <h2 className="h2">Vozes com experiência real no assunto</h2>
          </div>
          <div className="grid3">
            {AUDIENCE.map((a) => (
              <article key={a.title} className="tile" data-reveal>
                <h3>{a.title}</h3>
                <p>{a.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section className="sec" id="como-funciona">
        <div className="wrap center">
          <div className="narrow" data-reveal>
            <p className="label">Como funciona</p>
            <h2 className="h2">Do cadastro à publicação, em quatro etapas</h2>
            <p className="body">Todo colunista passa pelo mesmo processo, com acompanhamento da Redação.</p>
          </div>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="step" data-reveal>
                <span className="num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* PLANOS */}
      <section className="sec soft" id="planos">
        <div className="wrap center">
          <div className="narrow" data-reveal>
            <p className="label">Investimento</p>
            <h2 className="h2">Planos de colunista</h2>
            <p className="body">
              A colaboração funciona por assinatura mensal. Cada plano define <b>quantos artigos você pode
              publicar por mês</b> no site — e, conforme o plano, seus artigos também são publicados no
              Instagram da Monatiza. Assim que o pagamento é confirmado, seu acesso de colunista é liberado
              automaticamente. Ao selecionar um plano, você será levado ao formulário de cadastro.
            </p>
          </div>

          <div className="plans">
            {plans.map((p) => {
              const isSel = selected === p.id;
              return (
                <button
                  type="button"
                  key={p.id}
                  className={`plan${isSel ? " selected" : ""}${p.id === 1 ? " featured" : ""}`}
                  onClick={() => pickPlan(p.id)}
                  aria-pressed={isSel}
                  data-reveal
                >
                  <span className="plan-badge">{p.badge}</span>
                  <span className="price">
                    {formatBRL(p.amount).replace(",00", "")}
                    <small> / mês</small>
                  </span>
                  <span className="cadence">Assinatura mensal · renovação automática</span>
                  <ul>
                    {p.perks.map((perk) => (
                      <li key={perk.text} className={perk.included ? "" : "off"}>
                        <span className="tick" aria-hidden>
                          {perk.included ? "✓" : "–"}
                        </span>
                        <span>{perk.text}</span>
                      </li>
                    ))}
                  </ul>
                  <span className="pick">{isSel ? "Plano selecionado ✓" : "Selecionar este plano"}</span>
                </button>
              );
            })}
          </div>

          <p className="plan-note" data-reveal>
            <b>Permanência mínima de 4 meses</b> em qualquer plano. Depois desse período, o colunista pode
            encerrar a colaboração quando quiser, sem multa.
          </p>
        </div>
      </section>

      {/* COLUNISTAS */}
      <section className="sec" id="colunistas">
        <div className="wrap center">
          <div className="narrow" data-reveal>
            <p className="label">Quem já escreve na Monatiza</p>
            <h2 className="h2">Colunistas de diferentes regiões e áreas</h2>
          </div>
          <div className="grid3">
            {COLUMNISTS.map((c) => (
              <figure key={c.name} className="person" data-reveal>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.img} alt={c.name} />
                <span className="person-area">{c.area}</span>
                <figcaption>
                  <b>{c.name}</b>
                  <span className="verified">✓ {c.verified}</span>
                </figcaption>
                <blockquote>&ldquo;{c.quote}&rdquo;</blockquote>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* TERMOS */}
      <section className="sec soft" id="termos">
        <div className="wrap narrow center">
          <div data-reveal>
            <p className="label">Regras da colaboração</p>
            <h2 className="h2">Termos de uso do colaborador</h2>
            <p className="body">Ao se cadastrar, todo colunista concorda com as regras abaixo:</p>
          </div>
          <ol className="terms">
            {TERMS.map((t, i) => (
              <li key={i} data-reveal>
                <span className="tnum">{String(i + 1).padStart(2, "0")}</span>
                <p>{t}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* CADASTRO */}
      <section className="sec" id="cadastro">
        <div className="wrap form-wrap">
          <div className="center" data-reveal>
            <p className="label">Cadastro</p>
            <h2 className="h2">Comece a publicar na Monatiza</h2>
            <p className="body">
              Preencha os dados abaixo, confira o plano escolhido e conclua o pagamento. Com o pagamento
              confirmado, seu acesso de colunista é liberado e você já pode enviar seus artigos.
            </p>
          </div>

          <form className="form" onSubmit={submit} data-reveal>
            <div className={`plan-summary${selected ? " on" : ""}`}>
              <span className="ps-label">Plano selecionado</span>
              <b>
                {selected
                  ? `${COLUMNIST_PLANS[selected].name} — ${formatBRL(COLUMNIST_PLANS[selected].amount)}/mês (${COLUMNIST_PLANS[selected].credits === 1 ? "1 artigo" : `até ${COLUMNIST_PLANS[selected].credits} artigos`} por mês)`
                  : "nenhum — escolha um plano acima"}
              </b>
              <a href="#planos">{selected ? "Trocar" : "Ver planos"}</a>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="nome">Nome completo</label>
                <input id="nome" required placeholder="Seu nome" value={nome} onChange={(e) => setNome(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="email">E-mail</label>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder="voce@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={!!loggedEmail}
                />
              </div>
              <div className="field">
                <label htmlFor="telefone">Telefone / WhatsApp</label>
                <input
                  id="telefone"
                  type="tel"
                  required
                  placeholder="(11) 90000-0000"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="regiao">Cidade / Região</label>
                <input id="regiao" required placeholder="Ex: Vale do Paraíba, SP" value={regiao} onChange={(e) => setRegiao(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="area">Área de cobertura</label>
                <select id="area" value={area} onChange={(e) => setArea(e.target.value)}>
                  {AREAS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="site">Site ou portal próprio (opcional — Plano 3)</label>
                <input id="site" placeholder="https://seusite.com.br" value={site} onChange={(e) => setSite(e.target.value)} />
              </div>
              <div className="field full">
                <label htmlFor="sobre-voce">Fale sobre você e sua pauta</label>
                <textarea
                  id="sobre-voce"
                  placeholder="Conte um pouco da sua experiência e o que pretende cobrir."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            </div>

            <label className="accept" htmlFor="accept-terms">
              <input type="checkbox" id="accept-terms" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
              <span>
                Li e aceito os <a href="#termos">termos de uso</a> do colaborador/colunista, incluindo a
                permanência mínima de 4 meses na parceria.
              </span>
            </label>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn primary submit" disabled={!accepted || busy}>
              {busy ? "Abrindo pagamento seguro…" : "Continuar para o pagamento"}
            </button>
            <p className="pay-hint">
              O pagamento é processado em ambiente seguro e criptografado. Concluída a confirmação, você será
              direcionado ao painel do colunista, onde poderá redigir e enviar suas matérias para a revisão da
              Redação antes da publicação.
            </p>
          </form>

          <div className="login-card" data-reveal>
            <div>
              <p className="login-title">Já sou colunista</p>
              <p className="login-sub">
                {entry.logged
                  ? "Você já está conectado. Acesse seu painel para publicar e acompanhar suas matérias."
                  : "Acesse seu painel para publicar e acompanhar suas matérias."}
              </p>
            </div>
            <a href={entry.href} className="btn dark">
              {entry.logged ? "Ir para meu painel" : "Entrar no painel"}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

const CSS = `
.colu{
  --bg:#ffffff; --surface:#f7f7f5; --surface-2:#efeeeb;
  --ink:#1b1b1d; --ink-2:#4a4b50; --ink-3:#8a8b91;
  --line:rgba(20,20,25,.08);
  --red:#e0263b; --amber:#f08a3c; --gold:#d9a441;
  --grad:linear-gradient(100deg,#e0263b 0%,#ef5a3c 45%,#f0a43c 100%);
  --sans:"Inter","SF Pro Text",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  --r-lg:28px; --r-md:20px; --r-sm:14px;
  background:var(--bg); color:var(--ink); font-family:var(--sans); line-height:1.6;
  -webkit-font-smoothing:antialiased; overflow-x:clip;
}
.colu *{box-sizing:border-box;}
.colu a{color:inherit; text-decoration:none;}
.colu ::selection{background:#fde2d4;}
.colu b{font-weight:600; color:var(--ink);}
.colu .wrap{max-width:1120px; margin:0 auto; padding:0 24px;}
.colu .narrow{max-width:760px; margin-left:auto; margin-right:auto;}
.colu .center{text-align:center;}

/* animação discreta */
.colu.anim [data-reveal]{opacity:0; transform:translateY(16px); transition:opacity .7s ease, transform .7s cubic-bezier(.2,.7,.2,1);}
.colu.anim [data-reveal].in{opacity:1; transform:none;}

/* ABERTURA */
.colu .hero{position:relative; padding:72px 0 24px; isolation:isolate;}
.colu .glow{position:absolute; inset:0 0 auto 0; height:620px; z-index:-1; pointer-events:none;
  background:
    radial-gradient(42% 55% at 30% 30%, rgba(224,38,59,.12), transparent 70%),
    radial-gradient(40% 50% at 72% 26%, rgba(240,164,60,.16), transparent 70%),
    radial-gradient(60% 60% at 50% 70%, rgba(255,214,196,.25), transparent 75%);
  filter:blur(8px);}
.colu .eyebrow{display:inline-flex; align-items:center; gap:8px; font-size:13px; font-weight:500; color:var(--ink-2);
  background:rgba(255,255,255,.75); backdrop-filter:blur(8px); border:1px solid var(--line); border-radius:999px; padding:7px 16px;}
.colu .eyebrow .dot{width:7px; height:7px; border-radius:50%; background:var(--grad);}
@media (max-width:480px){
  .colu .hero{padding-top:36px;}
  .colu .eyebrow{font-size:12px; padding:6px 12px; white-space:nowrap;}
}
.colu .display{font-size:clamp(38px,6.4vw,72px); line-height:1.05; letter-spacing:-.035em; font-weight:500; margin:26px auto 22px; max-width:900px;}
.colu .grad{background:var(--grad); -webkit-background-clip:text; background-clip:text; color:transparent;}
.colu .lede{font-size:clamp(17px,2vw,20px); line-height:1.65; color:var(--ink-2); max-width:680px; margin:0 auto;}
.colu .cta-row{display:flex; flex-wrap:wrap; gap:12px; justify-content:center; margin-top:34px;}
.colu .btn{display:inline-flex; align-items:center; justify-content:center; gap:8px; height:50px; padding:0 26px; border-radius:999px;
  font-size:15px; font-weight:600; border:0; cursor:pointer; transition:transform .2s ease, background .2s ease, box-shadow .2s ease, opacity .2s;}
.colu .btn:hover{transform:translateY(-1px);}
.colu .btn.primary{background:var(--ink); color:#fff; box-shadow:0 6px 20px -8px rgba(20,20,25,.5);}
.colu .btn.primary:hover{background:#000;}
.colu .btn.tonal{background:rgba(255,255,255,.85); color:var(--ink); border:1px solid var(--line); backdrop-filter:blur(8px);}
.colu .btn.tonal:hover{background:#fff;}
.colu .btn.dark{background:var(--ink); color:#fff; height:46px;}
.colu .btn:disabled{opacity:.4; cursor:not-allowed; transform:none; box-shadow:none;}
.colu .hero-figure{margin:64px auto 0;}
.colu .hero-figure img{display:block; width:100%; height:clamp(240px,42vw,460px); object-fit:cover; border-radius:var(--r-lg);}
.colu .hero-figure figcaption{margin-top:16px; text-align:center; font-size:14px; color:var(--ink-3); font-style:italic;}

/* NAVEGAÇÃO EM CHIPS */
/* não é sticky: o CSS global (overflow-x:hidden em html/body) impede position:sticky */
.colu .chipnav{position:relative; z-index:2; display:flex; justify-content:center; padding:36px 16px 0; pointer-events:none;}
.colu .chipnav-inner{pointer-events:auto; display:flex; gap:2px; align-items:center; max-width:100%; overflow-x:auto; scrollbar-width:none;
  background:rgba(255,255,255,.82); backdrop-filter:saturate(160%) blur(14px); -webkit-backdrop-filter:saturate(160%) blur(14px);
  border:1px solid var(--line); border-radius:999px; padding:5px; box-shadow:0 8px 30px -14px rgba(20,20,25,.25);}
.colu .chipnav-inner::-webkit-scrollbar{display:none;}
.colu .chipnav a{white-space:nowrap; font-size:13.5px; font-weight:500; color:var(--ink-2); padding:8px 14px; border-radius:999px; transition:background .2s,color .2s;}
.colu .chipnav a:hover{background:var(--surface-2); color:var(--ink);}
.colu .chipnav a.chip-enter{background:var(--ink); color:#fff; margin-left:4px;}
.colu .chipnav a.chip-enter:hover{background:#000;}

/* SEÇÕES */
.colu .sec{padding:96px 0; scroll-margin-top:130px;}
@media (max-width:640px){ .colu .sec{padding:72px 0; scroll-margin-top:110px;} }
.colu .sec.soft{background:var(--surface);}
.colu .label{display:inline-block; font-size:13px; font-weight:600; letter-spacing:.02em; margin:0 0 14px; background:var(--grad); -webkit-background-clip:text; background-clip:text; color:transparent;}
.colu .h2{font-size:clamp(28px,4vw,44px); line-height:1.12; letter-spacing:-.03em; font-weight:500; margin:0 0 20px;}
.colu .body{font-size:17px; line-height:1.75; color:var(--ink-2); margin:0 0 16px;}
.colu .small-label{font-size:13px; font-weight:500; color:var(--ink-3); margin:36px 0 14px;}
.colu .chips{display:flex; flex-wrap:wrap; justify-content:center; gap:8px;}
.colu .chip{font-size:14px; padding:8px 16px; border-radius:999px; background:var(--surface); color:var(--ink-2);}

.colu .grid3{display:grid; grid-template-columns:repeat(3,1fr); gap:20px; margin-top:44px; text-align:left;}
@media (max-width:900px){ .colu .grid3{grid-template-columns:1fr; max-width:520px; margin-left:auto; margin-right:auto;} }
.colu .tile{background:#fff; border-radius:var(--r-lg); padding:30px 28px;}
.colu .tile h3{font-size:19px; font-weight:600; letter-spacing:-.01em; margin:0 0 10px;}
.colu .tile p{font-size:15px; color:var(--ink-2); margin:0; line-height:1.65;}

/* ETAPAS */
.colu .steps{list-style:none; padding:0; margin:52px 0 0; display:grid; grid-template-columns:repeat(4,1fr); gap:28px; position:relative; text-align:center;}
.colu .steps::before{content:""; position:absolute; top:22px; left:12.5%; right:12.5%; height:1px; background:linear-gradient(90deg,transparent,rgba(224,38,59,.35),rgba(240,164,60,.35),transparent);}
.colu .step .num{position:relative; display:inline-flex; width:44px; height:44px; border-radius:50%; align-items:center; justify-content:center;
  background:#fff; border:1px solid var(--line); font-weight:600; font-size:15px; box-shadow:0 4px 14px -8px rgba(224,38,59,.5);}
.colu .step h3{font-size:17px; font-weight:600; margin:18px 0 8px;}
.colu .step p{font-size:14.5px; color:var(--ink-2); margin:0 auto; max-width:240px; line-height:1.65;}
@media (max-width:900px){
  .colu .steps{grid-template-columns:1fr; max-width:460px; margin-left:auto; margin-right:auto; text-align:left; gap:26px;}
  .colu .steps::before{top:22px; bottom:22px; left:22px; right:auto; width:1px; height:auto; background:linear-gradient(180deg,rgba(224,38,59,.35),rgba(240,164,60,.35));}
  .colu .step{display:grid; grid-template-columns:44px 1fr; column-gap:18px;}
  .colu .step .num{grid-row:span 2;}
  .colu .step h3{margin:9px 0 4px;}
  .colu .step p{max-width:none; margin:0;}
}

/* PLANOS */
.colu .plans{display:grid; grid-template-columns:repeat(3,1fr); gap:20px; margin-top:48px; text-align:left; align-items:stretch;}
@media (max-width:900px){ .colu .plans{grid-template-columns:1fr; max-width:440px; margin-left:auto; margin-right:auto;} }
.colu .plan{position:relative; display:flex; flex-direction:column; width:100%; font:inherit; color:inherit; text-align:left; cursor:pointer;
  background:#fff; border:1.5px solid transparent; border-radius:var(--r-lg); padding:30px 28px 26px;
  transition:transform .25s ease, box-shadow .25s ease, border-color .25s ease;}
.colu .plan:hover{transform:translateY(-3px); box-shadow:0 18px 40px -24px rgba(20,20,25,.35);}
.colu .plan:focus-visible{outline:2px solid var(--red); outline-offset:3px;}
.colu .plan.featured{box-shadow:0 18px 40px -26px rgba(224,38,59,.45);}
.colu .plan.selected{border-color:transparent; background:linear-gradient(#fff,#fff) padding-box, var(--grad) border-box; box-shadow:0 20px 46px -24px rgba(224,38,59,.5);}
.colu .plan-badge{align-self:flex-start; font-size:12.5px; font-weight:600; color:var(--ink-2); background:var(--surface); padding:6px 12px; border-radius:999px;}
.colu .plan.featured .plan-badge{background:#fdecea; color:#b81d2f;}
.colu .price{display:block; font-size:44px; font-weight:500; letter-spacing:-.035em; line-height:1; margin:26px 0 8px;}
.colu .price small{font-size:16px; font-weight:400; color:var(--ink-3); letter-spacing:0;}
.colu .cadence{display:block; font-size:13px; color:var(--ink-3); margin-bottom:22px;}
.colu .plan ul{list-style:none; padding:22px 0 0; margin:0 0 26px; border-top:1px solid var(--line); display:grid; gap:12px; flex:1;}
.colu .plan li{display:flex; gap:10px; font-size:14.5px; line-height:1.5; color:var(--ink);}
.colu .plan li .tick{flex-shrink:0; width:20px; height:20px; border-radius:50%; background:#fdecea; color:var(--red); font-size:11px; font-weight:700; display:inline-flex; align-items:center; justify-content:center; margin-top:1px;}
.colu .plan li.off{color:var(--ink-3);}
.colu .plan li.off span:last-child{text-decoration:line-through;}
.colu .plan li.off .tick{background:var(--surface-2); color:var(--ink-3);}
.colu .pick{display:flex; align-items:center; justify-content:center; height:46px; border-radius:999px; font-size:14.5px; font-weight:600; background:var(--surface); color:var(--ink); transition:background .2s,color .2s;}
.colu .plan:hover .pick{background:var(--surface-2);}
.colu .plan.selected .pick{background:var(--ink); color:#fff;}
.colu .plan-note{max-width:640px; margin:32px auto 0; font-size:14.5px; color:var(--ink-2); line-height:1.65;}

/* COLUNISTAS */
.colu .person{margin:0; text-align:center; padding:8px 12px;}
.colu .person img{width:112px; height:112px; border-radius:50%; object-fit:cover; display:block; margin:0 auto 18px; box-shadow:0 0 0 6px #fff, 0 0 0 7px var(--line);}
.colu .person-area{font-size:12.5px; font-weight:600; color:var(--red); letter-spacing:.02em;}
.colu .person figcaption{display:flex; justify-content:center; align-items:center; gap:8px; margin:6px 0 12px; font-size:18px;}
.colu .verified{font-size:12px; font-weight:500; color:#137a4b; background:#e8f6ee; padding:3px 9px; border-radius:999px;}
.colu .person blockquote{margin:0 auto; max-width:300px; font-size:15.5px; line-height:1.65; color:var(--ink-2);}

/* TERMOS */
.colu .terms{list-style:none; padding:0; margin:36px 0 0; text-align:left; display:grid; gap:10px;}
.colu .terms li{display:flex; gap:18px; align-items:flex-start; background:#fff; border-radius:var(--r-md); padding:18px 22px;}
.colu .terms .tnum{flex-shrink:0; font-size:13px; font-weight:600; color:var(--ink-3); font-variant-numeric:tabular-nums; padding-top:2px;}
.colu .terms p{margin:0; font-size:15.5px; line-height:1.65; color:var(--ink-2);}

/* CADASTRO */
.colu .form-wrap{max-width:760px;}
.colu .form{margin-top:40px; background:var(--surface); border-radius:var(--r-lg); padding:32px; text-align:left;}
@media (max-width:640px){ .colu .form{padding:22px 18px;} }
.colu .plan-summary{display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; background:#fff; border-radius:var(--r-md); padding:16px 20px; margin-bottom:26px; font-size:14.5px;}
.colu .plan-summary .ps-label{font-size:12.5px; color:var(--ink-3); width:100%;}
.colu .plan-summary b{flex:1; min-width:200px; font-weight:600; color:var(--ink-3);}
.colu .plan-summary.on b{color:var(--ink);}
.colu .plan-summary a{font-size:13.5px; font-weight:600; color:var(--red);}
.colu .form-grid{display:grid; grid-template-columns:1fr 1fr; gap:18px;}
@media (max-width:640px){ .colu .form-grid{grid-template-columns:1fr;} }
.colu .field{display:flex; flex-direction:column; gap:7px;}
.colu .field.full{grid-column:1/-1;}
.colu .field label{font-size:13px; font-weight:500; color:var(--ink-2); padding-left:4px;}
.colu .field input,.colu .field select,.colu .field textarea{font:inherit; font-size:15px; color:var(--ink); background:#fff; border:1px solid transparent; border-radius:var(--r-sm);
  padding:13px 16px; outline:none; transition:border-color .2s, box-shadow .2s; width:100%;}
.colu .field select{appearance:none; background-image:linear-gradient(45deg,transparent 50%,#8a8b91 50%),linear-gradient(135deg,#8a8b91 50%,transparent 50%);
  background-position:calc(100% - 20px) 52%, calc(100% - 15px) 52%; background-size:5px 5px; background-repeat:no-repeat; padding-right:40px;}
.colu .field textarea{min-height:120px; resize:vertical;}
.colu .field input:focus,.colu .field select:focus,.colu .field textarea:focus{border-color:rgba(224,38,59,.45); box-shadow:0 0 0 4px rgba(224,38,59,.08);}
.colu .field input[readonly]{color:var(--ink-3);}
.colu .accept{display:flex; gap:12px; align-items:flex-start; margin:24px 0 0; font-size:14.5px; color:var(--ink-2); line-height:1.55; cursor:pointer;}
.colu .accept input{width:18px; height:18px; margin-top:2px; accent-color:var(--red); flex-shrink:0;}
.colu .accept a{color:var(--red); font-weight:600;}
.colu .form-error{margin-top:18px; background:#fdecea; color:#a3192a; border-radius:var(--r-sm); padding:12px 16px; font-size:14px;}
.colu .submit{width:100%; height:54px; margin-top:24px; font-size:15.5px;}
.colu .pay-hint{font-size:13px; color:var(--ink-3); line-height:1.6; margin:14px 0 0; text-align:center;}
.colu .login-card{margin-top:20px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px;
  border:1px solid var(--line); border-radius:var(--r-lg); padding:22px 26px;}
.colu .login-title{font-size:17px; font-weight:600; margin:0;}
.colu .login-sub{font-size:14px; color:var(--ink-2); margin:4px 0 0;}
@media (max-width:640px){ .colu .login-card{flex-direction:column; align-items:stretch; text-align:center;} }

@media (prefers-reduced-motion: reduce){ .colu *{transition:none !important;} }
`;
