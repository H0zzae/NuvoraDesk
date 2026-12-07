"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { safeNext } from "@/lib/redirect";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  // 로그인 전 보던 화면(?next=)이 있으면 그곳으로, 없으면 티켓 관리로 이동한다
  const dest = () => safeNext(new URLSearchParams(window.location.search).get("next")) ?? "/tickets";

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setInfo("");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setErr("이메일 또는 비밀번호가 올바르지 않습니다.");
      router.push(dest());
    } else {
      if (password.length < 6) return setErr("비밀번호는 6자 이상 입력해 주세요.");
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
      if (error) return setErr(error.message);
      if (!data.session) setInfo("가입 확인 메일을 보냈습니다. 메일의 링크를 선택한 뒤 로그인하세요.");
      else router.push(dest());
    }
  }
  return (
    <>
      <h1>{mode === "in" ? "로그인" : "회원가입"}</h1>
      <p className="sub">가입하면 고객 계정이 만들어집니다. 상담원·관리자 권한은 관리자가 지정합니다.</p>
      <form className="panel" style={{ maxWidth: 420 }} onSubmit={submit}>
        {mode === "up" && (<><label htmlFor="n">이름</label><input id="n" value={name} onChange={(e) => setName(e.target.value)} required /></>)}
        <label htmlFor="e">이메일</label><input id="e" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor="p">비밀번호</label><input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {err && <div className="err">{err}</div>}
        {info && <div className="callout">{info}</div>}
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn btn-p">{mode === "in" ? "로그인" : "가입하기"}</button>
          <button type="button" className="btn" onClick={() => setMode(mode === "in" ? "up" : "in")}>{mode === "in" ? "계정 만들기" : "로그인으로 돌아가기"}</button>
        </div>
      </form>
    </>
  );
}
