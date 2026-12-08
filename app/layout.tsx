import type { ReactNode } from "react";
import { Analytics } from "@vercel/analytics/next"
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import Nav from "@/components/Nav";

export const metadata = { title: "NuvoraDesk – 고객 문의 통합 관리 시스템", description: "문의 접수부터 해결까지 한곳에서 관리하는 고객지원 SaaS (포트폴리오 프로젝트)" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <AuthProvider>
          <Nav />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
