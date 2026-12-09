"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";

export default function Guard({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { profile, loading, signingOut } = useAuth();
  const router = useRouter();
  useEffect(() => {
    // 로그인 후 원래 보던 화면(예: 공유받은 티켓 링크)으로 돌아올 수 있게 경로를 넘긴다
    // 로그아웃 중이면 signOut()이 로그인 화면으로 보내므로 여기서는 아무것도 하지 않는다
    if (!loading && !profile && !signingOut) router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  }, [loading, profile, signingOut, router]);
  if (loading || !profile) return <p className="sub">불러오는 중…</p>;
  if (roles && !roles.includes(profile.role)) return <div className="callout">이 화면을 볼 권한이 없습니다. 상담원 또는 관리자 계정으로 로그인하세요.</div>;
  return <>{children}</>;
}
