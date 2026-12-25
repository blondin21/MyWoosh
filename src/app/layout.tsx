import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "MyWhoosh Dashboard",
  description: "Tableau de bord personnel MyWhoosh"
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
