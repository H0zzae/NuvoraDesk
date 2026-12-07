"use client";
import { useEffect, useId, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { isNarrow } from "@/lib/ui";
import {
  EMPTY_FILTER, SORT_LABEL, isFiltered, isRangeInvalid, lastDays, type SortKey, type TicketFilter,
} from "@/lib/ticketFilter";
import { CATEGORIES, PRIORITY_LABEL, STATUS_LABEL, type Priority, type Profile, type Status, type Ticket } from "@/lib/types";

const DATE_PRESETS: [string, number][] = [["오늘", 1], ["최근 7일", 7], ["최근 30일", 30]];

// 티켓 목록 필터 (검색·상태·긴급도·유형·담당자·정렬·등록일) + 열고 닫기
// staff를 넘기지 않으면 담당자 조건은 표시하지 않는다 (예: 이미 한 상담원으로 좁혀진 목록)
export default function TicketFilterPanel({ tickets, shownCount, filter, setFilter, staff, label = "티켓 필터" }: {
  tickets: Ticket[];              // 필터 전 전체 목록 (건수·유형 목록 계산용)
  shownCount: number;             // 필터 후 건수
  filter: TicketFilter;
  setFilter: Dispatch<SetStateAction<TicketFilter>>;
  staff?: Profile[];
  label?: string;
}) {
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const setF = <K extends keyof TicketFilter>(k: K, v: TicketFilter[K]) => setFilter((f) => ({ ...f, [k]: v }));
  // 실제 데이터에 있는 유형도 목록에 포함한다 (기본 목록 밖의 값 대비)
  const categories = useMemo(() => Array.from(new Set([...CATEGORIES, ...tickets.map((t) => t.category)])), [tickets]);
  const activeCount = [filter.q.trim(), filter.status, filter.priority, filter.category, staff ? filter.assignee : "", filter.from || filter.to]
    .filter(Boolean).length;

  // 넓은 화면은 펼친 상태, 좁은 화면은 접은 상태로 시작
  const [open, setOpen] = useState(true);
  useEffect(() => { if (isNarrow()) setOpen(false); }, []);

  return (
    <section className="panel fbox" aria-label={label}>
      <div className="fhead">
        <button type="button" className="btn btn-o ftoggle" aria-expanded={open} aria-controls={id("body")} onClick={() => setOpen((o) => !o)}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 5h18l-7 8v6l-4 2v-8z" /></svg>
          {open ? "필터 닫기" : "필터 열기"}
          {activeCount > 0 && <span className="badge" aria-label={`적용된 조건 ${activeCount}개`}>{activeCount}</span>}
          <svg className="chev" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </button>
        <span role="status" className="fcount">{isFiltered(filter) ? `${shownCount}건 / 전체 ${tickets.length}건` : `전체 ${tickets.length}건`}</span>
        {isFiltered(filter) && <button type="button" className="btn btn-o" onClick={() => setFilter((f) => ({ ...EMPTY_FILTER, sort: f.sort }))}>필터 초기화</button>}
      </div>
      {open && (
        <form id={id("body")} className="filters" role="search" aria-label="티켓 검색 조건" onSubmit={(e) => e.preventDefault()}>
          <div className="fq">
            <label htmlFor={id("q")}>검색</label>
            <input id={id("q")} type="search" value={filter.q} onChange={(e) => setF("q", e.target.value)} placeholder="제목 또는 티켓 번호(#123)" />
          </div>
          <div><label htmlFor={id("s")}>상태</label>
            <select id={id("s")} value={filter.status} onChange={(e) => setF("status", e.target.value as TicketFilter["status"])}>
              <option value="">전체</option>
              <option value="open">미완료 (접수·진행 중)</option>
              {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select></div>
          <div><label htmlFor={id("p")}>긴급도</label>
            <select id={id("p")} value={filter.priority} onChange={(e) => setF("priority", e.target.value as TicketFilter["priority"])}>
              <option value="">전체</option>
              {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
            </select></div>
          <div><label htmlFor={id("c")}>문의 유형</label>
            <select id={id("c")} value={filter.category} onChange={(e) => setF("category", e.target.value)}>
              <option value="">전체</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></div>
          {staff && (
            <div><label htmlFor={id("a")}>담당자</label>
              <select id={id("a")} value={filter.assignee} onChange={(e) => setF("assignee", e.target.value)}>
                <option value="">전체</option>
                <option value="me">내 담당</option>
                <option value="none">미배정</option>
                {staff.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select></div>
          )}
          <div><label htmlFor={id("o")}>정렬</label>
            <select id={id("o")} value={filter.sort} onChange={(e) => setF("sort", e.target.value as SortKey)}>
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => <option key={k} value={k}>{SORT_LABEL[k]}</option>)}
            </select></div>
          <fieldset className="fdate">
            <legend>등록일</legend>
            <div className="row">
              <input type="date" aria-label="등록일 시작" value={filter.from} max={filter.to || undefined}
                onChange={(e) => setF("from", e.target.value)} />
              <span aria-hidden="true">~</span>
              <input type="date" aria-label="등록일 끝" value={filter.to} min={filter.from || undefined}
                onChange={(e) => setF("to", e.target.value)} />
              {DATE_PRESETS.map(([text, days]) => {
                const r = lastDays(days);
                const on = filter.from === r.from && filter.to === r.to;
                return <button key={text} type="button" className="btn btn-o" aria-pressed={on}
                  onClick={() => setFilter((f) => ({ ...f, ...r }))}>{text}</button>;
              })}
              {(filter.from || filter.to) && <button type="button" className="btn" onClick={() => setFilter((f) => ({ ...f, from: "", to: "" }))}>기간 해제</button>}
            </div>
            {isRangeInvalid(filter) && <div className="err" role="alert">시작일이 종료일보다 늦습니다. 날짜를 다시 선택해 주세요. (기간 조건은 적용되지 않았습니다)</div>}
          </fieldset>
        </form>
      )}
    </section>
  );
}
