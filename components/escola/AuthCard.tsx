import Image from "next/image";
import Link from "next/link";

export const inputCls =
  "h-12 w-full rounded-xl border border-[#C4C7C5] bg-white px-4 text-[16px] text-[#1F1F1F] outline-none placeholder:text-[#5F6368] focus:border-[#1F1F1F] focus:ring-1 focus:ring-[#1F1F1F]";
export const primaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1F1F1F] px-7 text-[15px] font-medium text-white transition-colors hover:bg-[#444746] disabled:opacity-50";

/** Moldura das telas de entrar, criar conta e recuperar senha. */
export default function AuthCard({ title, children, footer }: { title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="grid min-h-screen bg-white md:grid-cols-2">
      <div className="flex flex-col px-6 py-7 md:px-14">
        <Link href="/escola" className="text-[18px] font-semibold tracking-[-0.02em]">Escola de Negócios</Link>
        <div className="mx-auto w-full max-w-[380px] py-14 md:my-auto">
          <h1 className="text-[40px]">{title}</h1>
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-7 text-[15px] text-[#5F6368]">{footer}</div>}
        </div>
      </div>
      <div className="relative m-3 hidden overflow-hidden rounded-[32px] md:block">
        <Image src="/escola/entrar.jpg" alt="" fill priority sizes="50vw" className="object-cover" />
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
