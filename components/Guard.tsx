"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";

export default function Guard({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { profile, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !profile) router.replace("/login"); }, [loading, profile, router]);
  if (loading || !profile) return <p className="sub">불러오는 중…</p>;
  if (roles && !roles.includes(profile.role)) return <div className="callout">이 화면을 볼 권한이 없습니다. 상담원 또는 관리자 계정으로 로그인하세요.</div>;
  return <>{children}</>;
}
