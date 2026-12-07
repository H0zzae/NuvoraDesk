"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import type { Profile } from "./types";

interface Ctx { profile: Profile | null; loading: boolean; refresh: () => Promise<void> }
const AuthCtx = createContext<Ctx>({ profile: null, loading: true, refresh: async () => {} });
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setProfile(null); setLoading(false); return; }
    const { data } = await supabase.from("profiles").select("id,name,role").eq("id", session.user.id).single();
    setProfile((data as Profile) ?? null);
    setLoading(false);
  }
  useEffect(() => {
    refresh();
    const { data: sub } = supabase.auth.onAuthStateChange(() => { refresh(); });
    return () => sub.subscription.unsubscribe();
  }, []);
  return <AuthCtx.Provider value={{ profile, loading, refresh }}>{children}</AuthCtx.Provider>;
}
