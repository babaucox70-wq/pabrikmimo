import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PabrikMiMo",
  description: "Industrial Q-PPM co-pilot powered by Xiaomi MiMo V2.5"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <header className="topbar">
          <div className="brand">🏭 PabrikMiMo</div>
          <nav>
            <a href="/">Dashboard</a>
            <a href="/defects">Defects</a>
            <a href="/rca">RCA</a>
            <a href="/huddle">Huddle</a>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
