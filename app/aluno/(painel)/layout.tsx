import StudentShell from "@/components/escola/StudentShell";

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
