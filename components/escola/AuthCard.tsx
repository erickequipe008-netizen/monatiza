import Link from "next/link";

export const inputCls =
  "h-12 w-full rounded-md border border-[#C9D3CF] bg-white px-3.5 text-[16px] text-[#14211D] outline-none focus:border-[#143D33] focus:ring-2 focus:ring-[#143D33]/20";
export const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#143D33] px-6 text-[16px] font-semibold text-white transition-colors hover:bg-[#0E2C25] disabled:opacity-50";

/** Moldura das telas de entrar, criar conta e recuperar senha. */
export default function AuthCard({ title, children, footer }: { title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col bg-white">
      <div className="bg-[#143D33] px-5 py-5 md:px-8">
        <Link href="/escola" className="text-[18px] font-bold tracking-[-0.02em] text-white">
          Escola de Negócios
        </Link>
      </div>
      <div className="mx-auto w-full max-w-[400px] px-5 py-12 md:py-20">
        <h1 className="text-[32px] font-bold tracking-[-0.03em]">{title}</h1>
        <div className="mt-7">{children}</div>
        {footer && <div className="mt-7 text-[15px] text-[#46534E]">{footer}</div>}
      </div>
    </main>
  );
}

export function Field({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-[14px] font-medium">
      {label}
      <input {...p} className={`${inputCls} mt-1.5`} />
    </label>
  );
}
