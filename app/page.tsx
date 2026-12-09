"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { homeFor } from "@/lib/redirect";

export default function Home() {
  const { profile, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading) router.replace(profile ? homeFor(profile.role) : "/login"); }, [loading, profile, router]);
  return <p className="sub">불러오는 중…</p>;
}
