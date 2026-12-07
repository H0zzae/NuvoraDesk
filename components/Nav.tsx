"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { ROLE_LABEL } from "@/lib/types";

export default function Nav() {
  const { profile } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const items = [["/submit", "문의 등록"], ["/tickets", "티켓 관리"]];
  if (profile && profile.role !== "customer") items.push(["/dashboard", "통계 대시보드"]);
  items.push(["/docs", "문서"]);
  return (
    <header>
      <Link href="/" className="logo">Nuvora<i>Desk</i></Link>
      <nav aria-label="주 메뉴">
        {items.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path.startsWith(href)}>{label}</Link>
        ))}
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
