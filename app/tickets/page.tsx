"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Guard from "@/components/Guard";
import AttachmentList from "@/components/AttachmentList";
import AttachmentPicker from "@/components/AttachmentPicker";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { copyText } from "@/lib/clipboard";
import { attachmentFailMessage, loadAttachments, uploadAttachments } from "@/lib/attachments";
import TicketFilterPanel from "@/components/TicketFilterPanel";
import Pager, { PAGE_SIZES } from "@/components/Pager";
import { isNarrow, scrollToEl } from "@/lib/ui";
import { EMPTY_FILTER, applyFilter, type TicketFilter } from "@/lib/ticketFilter";
import {
  PRIORITY_LABEL, STATUS_LABEL, STATUS_NEXT, friendlyError,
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
  const [replyTouched, setReplyTouched] = useState(false);
  const [replyErr, setReplyErr] = useState("");
  const replyEmptyErr = replyTouched && !reply.trim() ? "내용을 입력해 주세요." : "";
  const [toast, setToast] = useState("");
  const [loaded, setLoaded] = useState(false);

  // 티켓을 고르면 주소창도 /tickets?id=번호로 맞춘다 (새로고침·주소 복사 시 같은 티켓이 열림)
  function select(id: number) {
    setSel(id);
    window.history.replaceState(null, "", `/tickets?id=${id}`);
    // 좁은 화면에서는 상세가 목록 아래에 있으므로 상세로 스크롤한다
    if (isNarrow()) requestAnimationFrame(() => scrollToEl(detailRef.current));
  }
  const detailRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    if (!ticket) return;
    const ok = await copyText(`${window.location.origin}/tickets?id=${ticket.id}`);
    flash(ok ? `#${ticket.id} 티켓 링크를 복사했습니다.` : "링크를 복사하지 못했습니다. 주소창의 주소를 복사해 주세요.");
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 1500); }
  }

  const isStaff = profile?.role !== "customer";
  const isAdmin = profile?.role === "admin";
  const ticket = tickets.find((t) => t.id === sel) ?? null;
  // 담당자가 정해진 티켓은 그 담당자와 관리자만 상태·우선순위 변경과 고객 답변을 할 수 있다 (DB에서도 강제)
  const isOwner = Boolean(ticket && (isAdmin || !ticket.assignee_id || ticket.assignee_id === profile?.id));

  // 기본값: 최신 등록순. 상담원·관리자는 '미완료(접수·진행 중)'로, 상담원은 추가로 '내 담당'으로 시작한다.
  // 단, 공유 링크(?id=)로 들어온 경우에는 남의 티켓이거나 이미 해결된 티켓일 수 있으므로 조건 없이 시작한다.
  const [filter, setFilter] = useState<TicketFilter>(() => {
    const viaLink = Boolean(params.get("id"));
    const role = profile?.role;
    return {
      ...EMPTY_FILTER,
      assignee: role === "agent" && !viaLink ? "me" : "",
      status: (role === "agent" || role === "admin") && !viaLink ? "open" : "",
    };
  });
  const shown = useMemo(() => applyFilter(tickets, filter, profile?.id), [tickets, filter, profile?.id]);

  // 처음 열 때 선택된 티켓이 없으면, 필터가 적용된 목록의 첫 티켓을 보여 준다
  useEffect(() => { if (loaded && sel === null && shown[0]) setSel(shown[0].id); }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  // 페이지네이션 (필터·정렬·페이지 크기가 바뀌면 1페이지로)
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [filter, pageSize]);
  const totalPages = Math.max(1, Math.ceil(shown.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const pageItems = shown.slice((curPage - 1) * pageSize, curPage * pageSize);
  function goPage(p: number) {
    setPage(p);
    // 목록 맨 위가 화면 밖으로 올라가 있을 때만 목록 처음으로 스크롤
    if (listRef.current && listRef.current.getBoundingClientRect().top < 0) scrollToEl(listRef.current);
  }

  // 링크(?id=)로 들어온 경우: 그 티켓이 있는 페이지를 열고, 좁은 화면이면 상세로 스크롤 (처음 한 번만)
  const linkHandled = useRef(false);
  useEffect(() => {
    if (!loaded || linkHandled.current) return;
    linkHandled.current = true;
    if (!params.get("id")) return;
    const i = shown.findIndex((t) => t.id === sel);
    if (i >= 0) setPage(Math.floor(i / pageSize) + 1);
    if (isNarrow()) setTimeout(() => scrollToEl(detailRef.current, false), 0);
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadTickets = useCallback(async () => {
    const { data } = await supabase.from("tickets").select("*").order("created_at", { ascending: false });
    const list = (data ?? []) as Ticket[];
    setTickets(list);
    setLoaded(true);
  }, []);
  const loadMessages = useCallback(async (id: number) => {
    const [{ data }, atts] = await Promise.all([
      supabase.from("ticket_messages").select("*,author:profiles(name)").eq("ticket_id", id).order("created_at"),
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
    setFiles([]); setReplyTouched(false); setReplyErr("");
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
    setReplyErr("");
    if (!reply.trim()) { setReplyTouched(true); return; }
    setSending(true);
    const { data: m, error } = await supabase.from("ticket_messages").insert({ ticket_id: ticket.id, kind, body: reply.trim() }).select("id").single();
    if (error || !m) { setSending(false); return setReplyErr(friendlyError(error?.message ?? "메시지를 저장하지 못했습니다.")); }
    const failed = files.length ? await uploadAttachments(ticket.id, m.id, files) : [];
    setReply(""); setFiles([]); setSending(false); setReplyTouched(false);
    flash(failed.length ? attachmentFailMessage(failed) : kind === "note" ? "내부 메모를 저장했습니다." : "답변을 보냈습니다.");
    loadMessages(ticket.id);
  }

  return (
    <>
      <h1>티켓 관리</h1>
      <p className="sub">티켓을 선택해 상태, 담당자, 답변을 관리합니다.</p>
      {tickets.length === 0 && <div className="callout">등록된 티켓이 없습니다. 상단의 <b>문의 등록</b>에서 첫 문의를 등록해 보세요.</div>}
      {tickets.length > 0 && (
        <TicketFilterPanel tickets={tickets} shownCount={shown.length} filter={filter} setFilter={setFilter} staff={isStaff ? agents : undefined} />
      )}
      <div className="layout">
        <div ref={listRef} className="tlist">
          {tickets.length > 0 && shown.length === 0 && <p className="hint">조건에 맞는 티켓이 없습니다. 필터를 바꾸거나 초기화해 보세요.</p>}
          {pageItems.map((t) => (
            <button key={t.id} className="tk" aria-pressed={t.id === sel} onClick={() => select(t.id)}>
              <b>#{t.id} {t.subject}</b>
              <small><span className={`tag s-${t.status}`}>{STATUS_LABEL[t.status]}</span><span className={`tag p-${t.priority}`}>{PRIORITY_LABEL[t.priority]}</span>{nameOf(t.assignee_id)}</small>
            </button>
          ))}
          <Pager total={shown.length} page={curPage} pageSize={pageSize} onPage={goPage} onPageSize={setPageSize} label="티켓 목록 페이지" />
        </div>
        {loaded && sel !== null && !ticket && tickets.length > 0 && (
          <div className="callout">#{sel} 티켓을 찾을 수 없거나 볼 권한이 없습니다. 목록에서 다른 티켓을 선택하세요.</div>
        )}
        {ticket && (
          <div className="panel tdetail" ref={detailRef}>
            <button type="button" className="btn only-narrow back" onClick={() => scrollToEl(listRef.current)}>↑ 목록으로</button>
            <div className="thead">
              <h2 style={{ marginTop: 0 }}>#{ticket.id} {ticket.subject}</h2>
              {isStaff && (
                <button type="button" className="btn btn-o icon-btn" onClick={copyLink}
                  aria-label={`#${ticket.id} 티켓 링크 복사`} data-tip={copied ? "복사됨" : "링크 복사"}>
                  {copied ? (
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </svg>
                  )}
                </button>
              )}
            </div>
            <p className="hint">담당자 {nameOf(ticket.assignee_id)} · 등록 {new Date(ticket.created_at).toLocaleString("ko-KR")}</p>
            <div className="steps">{(Object.keys(STATUS_LABEL) as Status[]).map((s) => <span key={s} className={s === ticket.status ? "on" : ""}>{STATUS_LABEL[s]}</span>)}</div>
            {isStaff && !isOwner && (
              <div className="callout">담당자({nameOf(ticket.assignee_id)})만 상태·우선순위를 바꾸고 고객에게 답변할 수 있습니다. 내부 메모는 남길 수 있습니다.</div>
            )}
            {isStaff && (
              <>
                <div className="grid2">
                  <div><label htmlFor="st">상태 변경</label>
                    <select id="st" value={status} disabled={!isOwner} onChange={(e) => setStatus(e.target.value as Status)}>
                      <option value={ticket.status}>{STATUS_LABEL[ticket.status]}</option>
                      {STATUS_NEXT[ticket.status].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select></div>
                  <div><label htmlFor="as">담당자 {isAdmin ? "" : "(관리자만 변경)"}</label>
                    <select id="as" value={assignee} disabled={!isAdmin} onChange={(e) => setAssignee(e.target.value)}>
                      <option value="">미배정</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                    </select></div>
                  <div><label htmlFor="pr">우선순위</label>
                    <select id="pr" value={priority} disabled={!isOwner} onChange={(e) => setPriority(e.target.value as Priority)}>
                      {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                    </select></div>
                </div>
                {err && <div className="err">{err}</div>}
                <div style={{ marginTop: 10 }}><button className="btn btn-p" disabled={!isOwner} onClick={apply}>변경 저장</button></div>
              </>
            )}
            <h3>대화 내역</h3>
            {messages.map((m) => (
              <div key={m.id} className={`msg ${m.kind === "note" ? "note" : m.kind === "agent" ? "agent" : ""}`}>
                <small>
                  {m.kind === "note"
                    ? <>내부 메모 · <b className="author">{m.author?.name ?? "알 수 없음"}{m.author_id === profile?.id && " (나)"}</b> (고객에게 보이지 않음)</>
                    : m.kind === "agent" ? "상담원" : "고객"} · {new Date(m.created_at).toLocaleString("ko-KR")}
                </small>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.body}</div>
                <AttachmentList items={attachments.filter((a) => a.message_id === m.id)} />
              </div>
            ))}
            {ticket.status === "closed" ? (
              <p className="hint">종료된 티켓에는 답변을 추가할 수 없습니다. 새 문의를 등록해 주세요.</p>
            ) : (
              <>
                <label htmlFor="rb">{!isStaff ? "추가 문의" : isOwner ? "답변 작성" : "내부 메모 작성"}</label>
                <textarea id="rb" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} onBlur={() => setReplyTouched(true)}
                  aria-invalid={Boolean(replyEmptyErr)} aria-describedby={replyEmptyErr ? "rb-err" : undefined} />
                {replyEmptyErr && <div id="rb-err" className="err">{replyEmptyErr}</div>}
                <label htmlFor="rf">파일 첨부 (선택)</label>
                <AttachmentPicker id="rf" files={files} onChange={setFiles} disabled={sending} />
                {replyErr && <div className="err">{replyErr}</div>}
                <div className="row" style={{ marginTop: 8 }}>
                  {(!isStaff || isOwner) && (
                    <button className="btn btn-p" disabled={sending || !reply.trim()} onClick={() => send(isStaff ? "agent" : "customer")}>{sending ? "보내는 중…" : isStaff ? "고객에게 답변" : "보내기"}</button>
                  )}
                  {isStaff && <button className={`btn ${isOwner ? "btn-o" : "btn-p"}`} disabled={sending || !reply.trim()} onClick={() => send("note")}>내부 메모로 저장</button>}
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
