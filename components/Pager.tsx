"use client";
import { useId } from "react";

export const PAGE_SIZES = [10, 20, 30];

// 현재 페이지 주변 번호만 보여 준다: 1 … 4 5 [6] 7 8 … 20
function pageList(cur: number, total: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - cur) <= 2) out.push(p);
    else if (out[out.length - 1] !== "…") out.push("…");
  }
  return out;
}

// 페이지 번호 + 페이지당 개수(10/20/30). total이 0이면 아무것도 그리지 않는다.
export default function Pager({ total, page, pageSize, onPage, onPageSize, label = "목록 페이지" }: {
  total: number; page: number; pageSize: number;
  onPage: (p: number) => void; onPageSize: (n: number) => void; label?: string;
}) {
  const id = useId();
  if (!total) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav className="pager" aria-label={label}>
      <div className="row">
        <button type="button" className="btn btn-o" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="이전 페이지">‹</button>
        {pageList(page, totalPages).map((p, i) => p === "…"
          ? <span key={`gap-${i}`} className="gap" aria-hidden="true">…</span>
          : <button key={p} type="button" className="btn btn-o pnum" aria-current={p === page ? "page" : undefined}
              aria-label={`${p}페이지`} onClick={() => onPage(p)}>{p}</button>)}
        <button type="button" className="btn btn-o" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="다음 페이지">›</button>
      </div>
      <div className="row">
        <span className="hint" style={{ margin: 0 }}>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} / {total}건</span>
        <label htmlFor={id} className="sr-only">페이지당 개수</label>
        <select id={id} value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} style={{ width: "auto" }}>
          {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}개씩</option>)}
        </select>
      </div>
    </nav>
  );
}
