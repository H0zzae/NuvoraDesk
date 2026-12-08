"use client";
import { useEffect } from "react";
import { DOCS_URL } from "@/lib/links";

// 문서는 별도 문서 사이트(docs-site)로 옮겼습니다. 예전 /docs 링크는 그쪽으로 보냅니다.
export default function Docs() {
  useEffect(() => { window.location.replace(DOCS_URL); }, []);
  return (
    <p className="sub">문서 사이트로 이동합니다. 이동하지 않으면 <a href={DOCS_URL}>여기</a>를 선택하세요.</p>
  );
}
