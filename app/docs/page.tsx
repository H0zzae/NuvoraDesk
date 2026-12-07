"use client";
import { useState } from "react";
import { DOCS } from "@/lib/docs";

export default function Docs() {
  const [key, setKey] = useState("intro");
  return (
    <>
      <h1>NuvoraDesk 문서</h1>
      <p className="sub">제품을 처음 쓰는 사람도 이해하도록 설계한 문서 세트입니다.</p>
      <div className="doc">
        <aside>{Object.entries(DOCS).map(([k, v]) => (
          <button key={k} className="btn" aria-current={k === key} onClick={() => setKey(k)}>{v.title}</button>
        ))}</aside>
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>{DOCS[key].title}</h2>
          <div dangerouslySetInnerHTML={{ __html: DOCS[key].html }} />
        </section>
      </div>
    </>
  );
}
