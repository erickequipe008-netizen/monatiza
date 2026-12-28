"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Sparkles,
  ImageIcon,
  ArrowUp,
  X,
  Loader2,
  CalendarDays,
  BookOpen,
  Star,
  MessageCircle,
  ChevronRight,
  Crown,
} from "lucide-react";
import {
  ensureProfile,
  getRecommendedProfiles,
  getTrendingHashtags,
  listPosts,
  createPost,
  type CommunityProfile,
  type Post,
} from "@/lib/premium/community";
import { fetchLatest, type ArticleCard } from "@/lib/premium/articles";
import { Avatar } from "@/components/premium/PostCard";
import { uploadMedia } from "@/lib/premium/upload";
import { timeAgo } from "@/components/premium/PremiumCards";

/** Cores do novo visual do app (fundo preto, cartões grafite, destaque em branco). */
const ACCENT = "var(--mz-accent)";
const CARD = "bg-[#18181b] border border-white/[0.06]";

type Ranked = { profile: CommunityProfile; score: number };

/** Ranking real: quem mais publicou e recebeu curtidas nas publicações recentes. */
function rankAuthors(posts: Post[]): Ranked[] {
  const map = new Map<string, Ranked>();
  for (const p of posts) {
    if (!p.author) continue;
    const r = map.get(p.user_id) ?? { profile: p.author, score: 0 };
    r.score += 1 + (p.likeCount || 0);
    map.set(p.user_id, r);
  }
  return [...map.values()].sort((a, b) => b.score - a.score).slice(0, 5);
}

/** Pilha de rostos (como no cartão do grupo). */
function Faces({ people, size = 34 }: { people: CommunityProfile[]; size?: number }) {
  return (
    <div className="flex -space-x-2.5">
      {people.slice(0, 4).map((p) => (
        <span key={p.user_id} className="rounded-full ring-2 ring-[#18181b]">
          <Avatar name={p.display_name || p.handle} url={p.avatar_url} size={size} />
        </span>
      ))}
    </div>
  );
}

const MAX = 500;

/** Caixa de publicação do Início: escreve, anexa foto/vídeo e publica sem sair da tela. */
function QuickComposer({
  me,
  trend,
  inputRef,
  onPosted,
}: {
  me: CommunityProfile | null;
  trend: string | null;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  onPosted: (p: Post) => void;
}) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const can = (text.trim().length > 0 || !!file) && !busy && !!me;

  function grow(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }

  function pick(f: File | null) {
    if (!f) return;
    if (!f.type.startsWith("image/") && !f.type.startsWith("video/")) return;
    if (f.size > 75 * 1024 * 1024) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function clearFile() {
    setFile(null);
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit() {
    if (!can) return;
    setBusy(true);
    let imageUrl: string | null = null;
    if (file) {
      const { url, error } = await uploadMedia(file, "posts");
      if (error || !url) {
        setBusy(false);
        return;
      }
      imageUrl = url;
    }
    const p = await createPost(text.trim(), null, imageUrl, null);
    setBusy(false);
    if (!p) return; // o texto fica na caixa para tentar de novo
    setText("");
    clearFile();
    if (inputRef.current) inputRef.current.style.height = "auto";
    onPosted(p);
  }

  return (
    <div className={`mt-5 rounded-[22px] ${CARD} p-4`}>
      <textarea
        ref={inputRef}
        value={text}
        onChange={(e) => {
          setText(e.target.value.slice(0, MAX));
          grow(e.target);
        }}
        placeholder="Comece uma publicação…"
        rows={2}
        className="block w-full resize-none border-0 bg-transparent text-[15px] leading-relaxed text-zinc-100 outline-none placeholder:text-zinc-400"
      />

      {preview && (
        <div className="relative mt-2 w-fit">
          {file?.type.startsWith("video/") ? (
            <video src={preview} controls playsInline className="max-h-56 rounded-2xl" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="prévia" className="max-h-56 rounded-2xl" />
          )}
          <button type="button" onClick={clearFile} aria-label="Remover arquivo" className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white">
            <X size={14} />
          </button>
        </div>
      )}


      <div className="mt-3 flex items-center justify-between gap-2">
        {text.length > 0 ? (
          <span className={`text-[12px] ${text.length > MAX - 50 ? "text-[#E0263B]" : "text-zinc-500"}`}>{text.length}/{MAX}</span>
        ) : (
          <Link
            href={trend ? `/app/busca?q=${encodeURIComponent(trend)}` : "/app/comunidade"}
            className="inline-flex max-w-[60%] items-center gap-1.5 truncate rounded-full bg-white/[0.07] px-3 py-1.5 text-[12.5px] text-zinc-200"
          >
            <Sparkles size={13} style={{ color: "var(--mz-accent-text)" }} />
            <span className="truncate">{trend ? `Em alta: ${trend}` : "Comunidade"}</span>
          </Link>
        )}
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => fileRef.current?.click()} aria-label="Adicionar foto ou vídeo" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.07] text-zinc-300">
            <ImageIcon size={16} />
          </button>
          <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] || null)} />
          <button
            type="button"
            onClick={submit}
            disabled={!can}
            aria-label="Publicar"
            className="flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition disabled:bg-white/[0.07] disabled:text-zinc-500"
            style={can ? { background: ACCENT, color: "var(--mz-on-accent)" } : undefined}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <ArrowUp size={16} />}
            Publicar
          </button>
        </div>
      </div>
    </div>
  );
}

const firstName = (p?: CommunityProfile | null) => (p?.display_name || p?.handle || "").split(" ")[0];

/**
 * Início do app no celular (rede social da Monatiza):
 * manchete · pessoas · publicar · comunidade/destaque/atalhos · ranking · notícias.
 */
export default function MobileHome() {
  const [me, setMe] = useState<CommunityProfile | null>(null);
  const [people, setPeople] = useState<CommunityProfile[]>([]);
  const [articles, setArticles] = useState<ArticleCard[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [trend, setTrend] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const focusComposer = () => {
    const el = composerRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus({ preventScroll: true });
  };

  useEffect(() => {
    (async () => {
      const [prof, ppl, arts, recent, tags] = await Promise.all([
        ensureProfile(),
        getRecommendedProfiles(10),
        fetchLatest(14),
        listPosts(60),
        getTrendingHashtags(1),
      ]);
      setMe(prof);
      setPeople(ppl);
      setArticles(arts);
      setPosts(recent);
      setTrend(tags[0]?.tag ?? null);
      setLoading(false);
    })();
  }, []);

  // quem está conversando agora (autores das publicações recentes, sem repetir)
  const active = useMemo(() => {
    const seen = new Set<string>();
    const out: CommunityProfile[] = [];
    for (const p of posts) if (p.author && !seen.has(p.user_id)) {
      seen.add(p.user_id);
      out.push(p.author);
    }
    return out;
  }, [posts]);
  const ranking = useMemo(() => rankAuthors(posts), [posts]);
  const featured = articles[0];
  const rest = articles.slice(1);
  const today = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).replace(".", "");

  return (
    <div className="mh-root -mt-6 pb-6 pt-1">
      {/* ── Manchete ── */}
      <h1 className="mt-2 text-[27px] font-medium leading-[1.12] tracking-[-0.02em] text-white">
        Sua <span className="font-extrabold">rede de negócios</span>
        <br />
        com a comunidade
      </h1>

      {/* ── Pessoas ── */}
      <div className="pro-scroll -mx-4 mt-5 flex gap-3.5 overflow-x-auto px-4 pb-1">
        <Link href="/app/descobrir" className="flex w-[60px] shrink-0 flex-col items-center gap-1.5">
          <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-white text-black">
            <Plus size={24} strokeWidth={2} />
          </span>
          <span className="w-full truncate text-center text-[11.5px] text-zinc-400">Descobrir</span>
        </Link>
        {people.map((p) => (
          <Link key={p.user_id} href={`/app/perfil/${p.handle}`} className="flex w-[60px] shrink-0 flex-col items-center gap-1.5">
            <Avatar name={p.display_name || p.handle} url={p.avatar_url} size={58} />
            <span className="w-full truncate text-center text-[11.5px] text-zinc-400">{firstName(p)}</span>
          </Link>
        ))}
      </div>

      {/* ── Publicar (direto daqui) ── */}
      <QuickComposer
        me={me}
        trend={trend}
        inputRef={composerRef}
        onPosted={(p) => setPosts((prev) => [{ ...p, author: p.author ?? me ?? undefined }, ...prev])}
      />

      {/* ── Grade: comunidade · destaque · atalhos ── */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        {/* Comunidade de hoje (cartão alto) */}
        <Link href="/app/comunidade" className={`row-span-2 flex min-h-[184px] flex-col justify-between rounded-[22px] ${CARD} p-4`}>
          <div className="flex items-start justify-between text-[12px] text-zinc-500">
            <span>{today}</span>
            <CalendarDays size={18} className="text-zinc-500" />
          </div>
          <div>
            <p className="text-[17px] font-medium leading-snug text-white">Conversas de hoje na Comunidade</p>
            <div className="mt-3 flex items-center gap-2">
              {active.length ? <Faces people={active} /> : <span className="text-[12px] text-zinc-500">Seja o primeiro a publicar</span>}
            </div>
          </div>
        </Link>

        {/* Destaque (matéria mais recente) */}
        <Link href={featured ? `/app/ler/${featured.slug}` : "/app/feed"} className={`flex min-h-[88px] flex-col justify-between rounded-[22px] ${CARD} p-3.5`}>
          <span className="inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--mz-on-accent)]" style={{ background: ACCENT }}>
            <Sparkles size={11} /> Em destaque
          </span>
          <p className="mt-2 line-clamp-2 text-[14px] font-medium leading-snug text-white">{featured?.title || "Últimas notícias"}</p>
        </Link>

        {/* Atalhos + publicar */}
        <div className={`flex items-center justify-between rounded-[22px] ${CARD} p-3`}>
          <div className="flex -space-x-2">
            {[
              { href: "/app/revistas", label: "Revistas", Icon: BookOpen },
              { href: "/app/exclusivo", label: "Exclusivo", Icon: Star },
              { href: "/app/mensagens", label: "Mensagens", Icon: MessageCircle },
            ].map(({ href, label, Icon }) => (
              <Link key={href} href={href} aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#26262a] text-zinc-300 ring-2 ring-[#18181b]">
                <Icon size={16} />
              </Link>
            ))}
          </div>
          <button type="button" onClick={focusComposer} aria-label="Publicar" className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black">
            <Plus size={20} />
          </button>
        </div>
      </div>

      {/* ── Ranking ── */}
      <section className={`mt-3 rounded-[22px] ${CARD} p-4`}>
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] text-zinc-400">Ranking da comunidade</h2>
          <Link href="/app/comunidade" className="flex items-center text-[12px] text-zinc-500">
            Ver <ChevronRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="mt-4 h-24 animate-pulse rounded-2xl bg-white/[0.04]" />
        ) : ranking.length === 0 ? (
          <p className="mt-3 text-[13px] text-zinc-500">Publique e participe para aparecer no ranking.</p>
        ) : (
          <>
            {/* pódio: 2º · 1º · 3º */}
            <div className="mt-3 flex items-end justify-center gap-6">
              {[ranking[1], ranking[0], ranking[2]].map((r, i) =>
                r ? (
                  <Link key={r.profile.user_id} href={`/app/perfil/${r.profile.handle}`} className="flex flex-col items-center">
                    {i === 1 && <Crown size={18} style={{ color: "var(--mz-accent-text)" }} className="mb-1" />}
                    <span className="rounded-full p-[3px]" style={{ background: i === 1 ? ACCENT : "rgba(255,255,255,0.08)" }}>
                      <Avatar name={r.profile.display_name || r.profile.handle} url={r.profile.avatar_url} size={i === 1 ? 62 : 46} />
                    </span>
                    <span className="mt-1.5 max-w-[80px] truncate text-[12px] text-zinc-300">{firstName(r.profile)}</span>
                    <span className="text-[11px] text-zinc-500">{i === 1 ? "1º" : i === 0 ? "2º" : "3º"}</span>
                  </Link>
                ) : (
                  <span key={i} className="w-[52px]" />
                )
              )}
            </div>
          </>
        )}
      </section>

      {/* ── Últimas notícias ── */}
      <div className="mb-2 mt-6 flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-white">Últimas notícias</h3>
        <Link href="/app/feed" className="flex items-center text-[12px] text-zinc-500">
          Ver todas <ChevronRight size={14} />
        </Link>
      </div>
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-[86px] animate-pulse rounded-[22px] bg-white/[0.04]" />
          ))}
        </div>
      ) : (
        <div className="space-y-2.5">
          {(featured ? [featured, ...rest] : rest).slice(0, 8).map((a) => (
            <Link key={a.id} href={`/app/ler/${a.slug}`} className={`flex gap-3 rounded-[22px] ${CARD} p-2.5`}>
              {a.image_url && (
                <div className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[16px] bg-white/5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.image_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                </div>
              )}
              <div className="min-w-0 flex-1 py-0.5">
                <span className="text-[11px] text-zinc-500">
                  {a.category} · {timeAgo(a.created_at || "")}
                </span>
                <h4 className="mt-0.5 line-clamp-2 text-[14px] font-medium leading-snug text-zinc-100">{a.title}</h4>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
