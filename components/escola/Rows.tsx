/** Lista simples do painel: título, detalhe e o que vem à direita. */
export default function Rows({ rows }: { rows: { key: string | number; title: string; sub: string; side: React.ReactNode }[] }) {
  return (
    <ul className="mt-5 max-w-[860px] divide-y divide-[#E3E5E7] rounded-xl border border-[#C9CCD0]">
      {rows.map((r) => (
        <li key={r.key} className="flex items-center justify-between gap-5 px-5 py-4">
          <span className="min-w-0">
            <span className="block text-[16px] font-medium leading-snug">{r.title}</span>
            <span className="mt-0.5 block text-[14px] text-[#5B6065]">{r.sub}</span>
          </span>
          <span className="shrink-0 text-right text-[16px] tabular-nums">{r.side}</span>
        </li>
      ))}
    </ul>
  );
}
