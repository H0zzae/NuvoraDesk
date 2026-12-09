"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "./supabase";
import type { Profile } from "./types";

interface Ctx {
  profile: Profile | null; loading: boolean; refresh: () => Promise<void>;
  // 로그아웃 중이면 true: 보호된 화면이 '로그인 후 돌아올 경로(?next=)'를 붙이지 않게 한다
  signingOut: boolean; signOut: () => Promise<void>;
}
const AuthCtx = createContext<Ctx>({ profile: null, loading: true, refresh: async () => {}, signingOut: false, signOut: async () => {} });
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const router = useRouter();

  async function refresh() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setProfile(null); setLoading(false); return; }
    const { data } = await supabase.from("profiles").select("id,name,role").eq("id", session.user.id).single();
    setProfile((data as Profile) ?? null);
    setLoading(false);
  }
  useEffect(() => {
    refresh();
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") setSigningOut(false); // 다시 로그인하면 로그아웃 상태 표시를 지운다
      refresh();
    });
    return () => sub.subscription.unsubscribe();
  }, []);
  // 로그아웃하면 어느 화면에 있었든 로그인 화면으로 보낸다
  async function signOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.replace("/login");
  }
  return <AuthCtx.Provider value={{ profile, loading, refresh, signingOut, signOut }}>{children}</AuthCtx.Provider>;
}
