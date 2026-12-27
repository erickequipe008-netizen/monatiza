// Ilustrações próprias da Escola, em traço preto.
const S = { fill: "none", stroke: "#000", strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Aluna acenando atrás do notebook. A base encosta na borda do cartão. */
export function StudentDrawing({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 260" aria-hidden className={className}>
      {/* cabelo atrás */}
      <path d="M118 92c-16-46 14-78 52-78 40 0 66 32 52 80 14 18 10 46-6 58H124c-18-14-20-42-6-60Z" fill="#000" />
      <circle cx="170" cy="18" r="17" fill="#000" />
      {/* braço acenando */}
      <path d="M112 236c-26-12-48-38-56-72l24-8c8 20 20 32 38 38" {...S} style={{ fill: "#fff" }} />
      <path d="M57 166c-12-10-20-26-22-40-1-7 8-9 11-3l6 13-7-32c-2-8 9-11 12-3l7 28-2-32c0-8 11-9 12-1l4 33 6-22c2-7 12-5 11 3-1 20-5 38-14 50Z" {...S} style={{ fill: "#fff" }} />
      {/* corpo */}
      <path d="M98 262c0-52 20-78 52-82h42c34 4 54 30 54 82Z" fill="#000" />
      <path d="M152 156v24c4 16 32 16 38 0v-24" {...S} style={{ fill: "#fff" }} />
      {/* rosto */}
      <path d="M130 92c0 48 14 76 41 76s41-28 41-76c-22 2-40-8-50-24-6 14-16 22-32 24Z" {...S} style={{ fill: "#fff" }} />
      <circle cx="152" cy="110" r="15" {...S} />
      <circle cx="190" cy="110" r="15" {...S} />
      <path d="M167 108q4-4 8 0M137 107l-6-3M205 107l6-3" {...S} />
      <circle cx="153" cy="111" r="3.4" fill="#000" />
      <circle cx="189" cy="111" r="3.4" fill="#000" />
      <path d="M171 116l-3 14h6M157 143c8 10 22 10 29 0" {...S} />
      {/* notebook */}
      <path d="M150 208h112a8 8 0 0 1 8 8v46H142v-46a8 8 0 0 1 8-8Z" {...S} style={{ fill: "#fff" }} />
      <circle cx="206" cy="237" r="6" fill="#000" />
    </svg>
  );
}

/** Livro aberto com uma lâmpada acesa. */
export function BookDrawing({ className = "", light = false }: { className?: string; light?: boolean }) {
  const c = light ? "#fff" : "#000";
  const paper = light ? "#000" : "#fff";
  const s = { ...S, stroke: c };
  return (
    <svg viewBox="0 0 160 150" aria-hidden className={className}>
      <path d="M80 122C62 108 38 104 12 108V60c26-4 50 0 68 14 18-14 42-18 68-14v48c-26-4-50 0-68 14Z" {...s} style={{ fill: paper }} />
      <path d="M80 74v48M26 76c14-1 26 1 38 6M26 90c14-1 26 1 38 6M134 76c-14-1-26 1-38 6M134 90c-14-1-26 1-38 6M12 122c26-4 50 0 68 14 18-14 42-18 68-14" {...s} />
      <path d="M71 62c0-8-13-12-13-27a22 22 0 0 1 44 0c0 15-13 19-13 27Z" {...s} style={{ fill: paper }} />
      <path d="M73 38l7 7 7-7M80 45v16M42 14l-7-6M34 34h-9M118 14l7-6M126 34h9" {...s} />
    </svg>
  );
}
