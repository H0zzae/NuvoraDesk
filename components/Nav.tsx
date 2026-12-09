"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { ROLE_LABEL } from "@/lib/types";
import { DOCS_URL } from "@/lib/links";

export default function Nav() {
  const { profile } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const items = [["/submit", "문의 등록"], ["/tickets", "티켓 관리"]];
  if (profile && profile.role !== "customer") items.push(["/dashboard", "통계 대시보드"]);
  if (profile?.role === "admin") items.push(["/emails", "메일 발송 내역"], ["/users", "사용자 권한"]);
  return (
    <header>
      <Link href="/" className="logo">Nuvora<i>Desk</i></Link>
      <nav aria-label="주 메뉴">
        {items.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path.startsWith(href)}>{label}</Link>
        ))}
        <a href={DOCS_URL} target="_blank" rel="noopener noreferrer">문서<span aria-hidden="true"> ↗</span><span className="sr-only"> (새 탭에서 열림)</span></a>
      </nav>
      {profile ? (
        <div className="row">
          <span className="hint">{profile.name} · {ROLE_LABEL[profile.role]}</span>
          <button className="btn btn-o" onClick={async () => { await supabase.auth.signOut(); router.push("/login"); }}>로그아웃</button>
        </div>
      ) : <Link href="/login" className="btn btn-o">로그인</Link>}
    </header>
  );
}
