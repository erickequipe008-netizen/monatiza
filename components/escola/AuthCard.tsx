import Link from "next/link";
import { StudentDrawing } from "@/components/escola/Drawings";

export const inputCls =
  "h-12 w-full rounded-xl border-2 border-transparent bg-[#F4F4F6] px-4 text-[16px] text-black outline-none placeholder:text-[#66666E] focus:border-black";
export const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-black px-7 text-[16px] font-semibold text-white transition-colors hover:bg-[#2B2B30] disabled:opacity-50";

/** Moldura das telas de entrar, criar conta e recuperar senha. */
export default function AuthCard({ title, children, footer }: { title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F0F0F3] md:p-8">
      <div className="grid min-h-screen w-full max-w-[980px] overflow-hidden bg-white md:min-h-[620px] md:grid-cols-2 md:rounded-[28px]">
        <div className="hidden flex-col justify-between bg-[#F4F4F6] md:flex">
          <Link href="/escola" className="esc-display p-10 text-[44px]">Escola de Negócios</Link>
          <StudentDrawing className="mx-auto w-[88%]" />
        </div>
        <div className="flex flex-col px-6 py-10 md:justify-center md:px-12">
          <Link href="/escola" className="esc-display mb-14 text-[24px] md:hidden">Escola de Negócios</Link>
          <h1 className="text-[42px]">{title}</h1>
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-7 text-[15px] text-[#55555D]">{footer}</div>}
        </div>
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
