"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Guard from "@/components/Guard";
import AttachmentList from "@/components/AttachmentList";
import AttachmentPicker from "@/components/AttachmentPicker";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { attachmentFailMessage, loadAttachments, uploadAttachments } from "@/lib/attachments";
import {
  EMPTY_FILTER, SORT_LABEL, applyFilter, isFiltered, isRangeInvalid, lastDays, type SortKey, type TicketFilter,
} from "@/lib/ticketFilter";

const DATE_PRESETS: [string, number][] = [["오늘", 1], ["최근 7일", 7], ["최근 30일", 30]];
import {
  CATEGORIES, PRIORITY_LABEL, STATUS_LABEL, STATUS_NEXT, friendlyError,
  type Attachment, type Message, type Priority, type Profile, type Status, type Ticket,
} from "@/lib/types";

function TicketsView() {
  const { profile } = useAuth();
  const params = useSearchParams();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [agents, setAgents] = useState<Profile[]>([]);
  const [sel, setSel] = useState<number | null>(params.get("id") ? Number(params.get("id")) : null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Status>("received");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState<Priority>("normal");
  const [reply, setReply] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");

  const isStaff = profile?.role !== "customer";
  const isAdmin = profile?.role === "admin";
  const ticket = tickets.find((t) => t.id === sel) ?? null;

  const [filter, setFilter] = useState<TicketFilter>(EMPTY_FILTER);
  const setF = <K extends keyof TicketFilter>(k: K, v: TicketFilter[K]) => setFilter((f) => ({ ...f, [k]: v }));
  const shown = useMemo(() => applyFilter(tickets, filter, profile?.id), [tickets, filter, profile?.id]);
  // 실제 데이터에 있는 유형도 목록에 포함한다 (기본 목록 밖의 값 대비)
  const categories = useMemo(() => Array.from(new Set([...CATEGORIES, ...tickets.map((t) => t.category)])), [tickets]);

  const loadTickets = useCallback(async () => {
    const { data } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
    const list = (data ?? []) as Ticket[];
    setTickets(list);
    setSel((cur) => cur ?? list[0]?.id ?? null);
  }, []);
  const loadMessages = useCallback(async (id: number) => {
    const [{ data }, atts] = await Promise.all([
      supabase.from("ticket_messages").select("*").eq("ticket_id", id).order("created_at"),
      loadAttachments(id),
    ]);
    setMessages((data ?? []) as Message[]);
    setAttachments(atts);
  }, []);

  useEffect(() => { loadTickets(); }, [loadTickets]);
  useEffect(() => {
    if (!isStaff) return;
    supabase.from("profiles").select("id,name,role").in("role", ["agent", "admin"]).then(({ data }) => setAgents((data ?? []) as Profile[]));
  }, [isStaff]);
  useEffect(() => {
    if (!ticket) return;
    setStatus(ticket.status); setAssignee(ticket.assignee_id ?? ""); setPriority(ticket.priority); setErr("");
    setFiles([]);
    loadMessages(ticket.id);
  }, [ticket?.id, ticket?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (id: string | null) => (id ? agents.find((a) => a.id === id)?.name ?? "배정됨" : "미배정");
  function flash(m: string) { setToast(m); setTimeout(() => setToast(""), 3000); }

  async function apply() {
    if (!ticket) return; setErr("");
    const { error } = await supabase.from("tickets").update({ status, priority, assignee_id: assignee || null }).eq("id", ticket.id);
    if (error) return setErr(friendlyError(error.message));
    flash("변경 사항을 저장했습니다."); await loadTickets();
  }
  async function send(kind: "customer" | "agent" | "note") {
    if (!ticket || sending) return;
    if (!reply.trim()) return flash("내용을 입력해 주세요.");
    setSending(true);
    const { data: m, error } = await supabase.from("ticket_messages").insert({ ticket_id: ticket.id, kind, body: reply.trim() }).select("id").single();
    if (error || !m) { setSending(false); return flash(friendlyError(error?.message ?? "메시지를 저장하지 못했습니다.")); }
    const failed = files.length ? await uploadAttachments(ticket.id, m.id, files) : [];
    setReply(""); setFiles([]); setSending(false);
    flash(failed.length ? attachmentFailMessage(failed) : kind === "note" ? "내부 메모를 저장했습니다." : "답변을 보냈습니다.");
    loadMessages(ticket.id);
  }

  return (
    <>
      <h1>티켓 관리</h1>
      <p className="sub">티켓을 선택해 상태, 담당자, 답변을 관리합니다.</p>
      {tickets.length === 0 && <div className="callout">등록된 티켓이 없습니다. 상단의 <b>문의 등록</b>에서 첫 문의를 등록해 보세요.</div>}
      {tickets.length > 0 && (
        <form className="panel filters" role="search" aria-label="티켓 필터" onSubmit={(e) => e.preventDefault()}>
          <div className="fq">
            <label htmlFor="fq">검색</label>
            <input id="fq" type="search" value={filter.q} onChange={(e) => setF("q", e.target.value)} placeholder="제목 또는 티켓 번호(#123)" />
          </div>
          <div><label htmlFor="fs">상태</label>
            <select id="fs" value={filter.status} onChange={(e) => setF("status", e.target.value as TicketFilter["status"])}>
              <option value="">전체</option>
              <option value="open">미완료 (접수·진행 중)</option>
              {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select></div>
          <div><label htmlFor="fp">긴급도</label>
            <select id="fp" value={filter.priority} onChange={(e) => setF("priority", e.target.value as TicketFilter["priority"])}>
              <option value="">전체</option>
              {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
            </select></div>
          <div><label htmlFor="fc">문의 유형</label>
            <select id="fc" value={filter.category} onChange={(e) => setF("category", e.target.value)}>
              <option value="">전체</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></div>
          {isStaff && (
            <div><label htmlFor="fa">담당자</label>
              <select id="fa" value={filter.assignee} onChange={(e) => setF("assignee", e.target.value)}>
                <option value="">전체</option>
                <option value="me">내 담당</option>
                <option value="none">미배정</option>
                {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select></div>
          )}
          <div><label htmlFor="fo">정렬</label>
            <select id="fo" value={filter.sort} onChange={(e) => setF("sort", e.target.value as SortKey)}>
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => <option key={k} value={k}>{SORT_LABEL[k]}</option>)}
            </select></div>
          <fieldset className="fdate">
            <legend>등록일</legend>
            <div className="row">
              <input id="ff" type="date" aria-label="등록일 시작" value={filter.from} max={filter.to || undefined}
                onChange={(e) => setF("from", e.target.value)} />
              <span aria-hidden="true">~</span>
              <input id="ft" type="date" aria-label="등록일 끝" value={filter.to} min={filter.from || undefined}
                onChange={(e) => setF("to", e.target.value)} />
              {DATE_PRESETS.map(([label, days]) => {
                const r = lastDays(days);
                const on = filter.from === r.from && filter.to === r.to;
                return <button key={label} type="button" className="btn btn-o" aria-pressed={on}
                  onClick={() => setFilter((f) => ({ ...f, ...r }))}>{label}</button>;
              })}
              {(filter.from || filter.to) && <button type="button" className="btn" onClick={() => setFilter((f) => ({ ...f, from: "", to: "" }))}>기간 해제</button>}
            </div>
            {isRangeInvalid(filter) && <div className="err" role="alert">시작일이 종료일보다 늦습니다. 날짜를 다시 선택해 주세요. (기간 조건은 적용되지 않았습니다)</div>}
          </fieldset>
          <div className="fmeta">
            <span role="status">{isFiltered(filter) ? `${shown.length}건 / 전체 ${tickets.length}건` : `전체 ${tickets.length}건`}</span>
            {isFiltered(filter) && <button type="button" className="btn btn-o" onClick={() => setFilter((f) => ({ ...EMPTY_FILTER, sort: f.sort }))}>필터 초기화</button>}
          </div>
        </form>
      )}
      <div className="layout">
        <div>
          {tickets.length > 0 && shown.length === 0 && <p className="hint">조건에 맞는 티켓이 없습니다. 필터를 바꾸거나 초기화해 보세요.</p>}
          {shown.map((t) => (
            <button key={t.id} className="tk" aria-pressed={t.id === sel} onClick={() => setSel(t.id)}>
              <b>#{t.id} {t.subject}</b>
              <small><span className={`tag s-${t.status}`}>{STATUS_LABEL[t.status]}</span><span className={`tag p-${t.priority}`}>{PRIORITY_LABEL[t.priority]}</span>{nameOf(t.assignee_id)}</small>
            </button>
          ))}
        </div>
        {ticket && (
          <div className="panel">
            <h2 style={{ marginTop: 0 }}>#{ticket.id} {ticket.subject}</h2>
            <p className="hint">담당자 {nameOf(ticket.assignee_id)} · 등록 {new Date(ticket.created_at).toLocaleString("ko-KR")}</p>
            <div className="steps">{(Object.keys(STATUS_LABEL) as Status[]).map((s) => <span key={s} className={s === ticket.status ? "on" : ""}>{STATUS_LABEL[s]}</span>)}</div>
            {isStaff && (
              <>
                <div className="grid2">
                  <div><label htmlFor="st">상태 변경</label>
                    <select id="st" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                      <option value={ticket.status}>{STATUS_LABEL[ticket.status]}</option>
                      {STATUS_NEXT[ticket.status].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select></div>
                  <div><label htmlFor="as">담당자 {isAdmin ? "" : "(관리자만 변경)"}</label>
                    <select id="as" value={assignee} disabled={!isAdmin} onChange={(e) => setAssignee(e.target.value)}>
                      <option value="">미배정</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select></div>
                  <div><label htmlFor="pr">우선순위</label>
                    <select id="pr" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                      {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                    </select></div>
                </div>
                {err && <div className="err">{err}</div>}
                <div style={{ marginTop: 10 }}><button className="btn btn-p" onClick={apply}>변경 저장</button></div>
              </>
            )}
            <h3>대화 내역</h3>
            {messages.map((m) => (
              <div key={m.id} className={`msg ${m.kind === "note" ? "note" : m.kind === "agent" ? "agent" : ""}`}>
                <small>{m.kind === "note" ? "내부 메모 (고객에게 보이지 않음)" : m.kind === "agent" ? "상담원" : "고객"} · {new Date(m.created_at).toLocaleString("ko-KR")}</small>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
                <AttachmentList items={attachments.filter((a) => a.message_id === m.id)} />
              </div>
            ))}
            {ticket.status === "closed" ? (
              <p className="hint">종료된 티켓에는 답변을 추가할 수 없습니다. 새 문의를 등록해 주세요.</p>
            ) : (
              <>
                <label htmlFor="rb">{isStaff ? "답변 작성" : "추가 문의"}</label>
                <textarea id="rb" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} />
                <label htmlFor="rf">파일 첨부 (선택)</label>
                <AttachmentPicker id="rf" files={files} onChange={setFiles} disabled={sending} />
                <div className="row" style={{ marginTop: 8 }}>
                  <button className="btn btn-p" disabled={sending} onClick={() => send(isStaff ? "agent" : "customer")}>{sending ? "보내는 중…" : isStaff ? "고객에게 답변" : "보내기"}</button>
                  {isStaff && <button className="btn btn-o" disabled={sending} onClick={() => send("note")}>내부 메모로 저장</button>}
                </div>
              </>
            )}
          </div>
        )}
      </div>
      {toast && <div id="toast" role="status" style={{ display: "block" }}>{toast}</div>}
    </>
  );
}

export default function Tickets() {
  return <Guard><Suspense fallback={<p className="sub">불러오는 중…</p>}><TicketsView /></Suspense></Guard>;
}
