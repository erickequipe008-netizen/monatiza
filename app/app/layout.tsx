import { appFont } from "@/components/premium/appFont";
import PremiumGuard from "@/components/premium/PremiumGuard";

// Área privada do assinante: fora dos índices de busca.
export const metadata = {
  title: { absolute: "Monatiza Plus" },
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={appFont.className}>
      <PremiumGuard>{children}</PremiumGuard>
    </div>
  );
}
