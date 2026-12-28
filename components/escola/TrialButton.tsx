"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { schoolApi, useStudent } from "@/components/escola/StudentShell";

/** Começa o teste grátis neste curso e abre a página dele. */
export default function TrialButton({ id, className, children }: { id: number; className: string; children: React.ReactNode }) {
  const { reload } = useStudent();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <button
        disabled={busy}
        className={className}
        onClick={async () => {
          setBusy(true);
          setErr("");
          const { ok, json } = await schoolApi("/api/escola/teste", { course_id: id });
          if (ok) {
            await reload();
            router.push(`/aluno/curso/${id}`);
          } else setErr(json.error || "Não foi possível começar o teste. Tente de novo.");
          setBusy(false);
        }}
      >
        {busy ? "Liberando" : children}
      </button>
      {err && <p role="alert" className="w-full text-[14px] text-[#B3261E]">{err}</p>}
    </>
  );
}
