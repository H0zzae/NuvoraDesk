"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Guard from "@/components/Guard";
import Pager, { PAGE_SIZES } from "@/components/Pager";
import { supabase } from "@/lib/supabase";
import { appUrl } from "@/lib/links";
import { renderTicketReply, SAMPLE_TICKET_REPLY, type TicketReplyPayload } from "@/lib/email/ticketReply";

interface OutboxRow {
  id: number; ticket_id: number; to_email: string; to_name: string | null;
  payload: TicketReplyPayload; status: "simulated" | "sent" | "failed"; created_at: string;
}

const STATUS_TEXT: Record<OutboxRow["status"], string> = { simulated: "발송 시뮬레이션", sent: "발송됨", failed: "발송 실패" };

function EmailsView() {
  const [rows, setRows] = useState<OutboxRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [sel, setSel] = useState<number | "sample" | null>(null);
  const [view, setView] = useState<"html" | "text">("html");
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    supabase.from("email_outbox").select("id,ticket_id,to_email,to_name,payload,status,created_at")
      .order("created_at", { ascending: false }).limit(500)
      .then(({ data, error }) => {
        if (error) setLoadErr("발송 내역을 불러오지 못했습니다.");
        const list = (data ?? []) as OutboxRow[];
        setRows(list); setSel(list[0]?.id ?? "sample"); setLoaded(true);
      });
  }, []);

  const curPage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  const pageItems = rows.slice((curPage - 1) * pageSize, curPage * pageSize);
  useEffect(() => { setPage(1); }, [pageSize]);

  const current = sel === "sample" ? null : rows.find((r) => r.id === sel) ?? null;
  const mail = useMemo(() => {
    const payload = sel === "sample" ? SAMPLE_TICKET_REPLY : current?.payload;
    return payload ? renderTicketReply(payload, appUrl()) : null;
  }, [sel, current]);
  const to = current ? `${current.to_name ? `${current.to_name} ` : ""}<${current.to_email}>` : "김고객 <customer@example.com>";

  function download() {
    if (!mail) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([mail.html], { type: "text/html;charset=utf-8" }));
    a.download = `ticket-reply-${sel}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <h1>메일 발송 내역</h1>
      <p className="sub">상담원이 고객에게 답변을 남기면 고객의 가입 이메일로 보낼 알림 메일이 여기에 쌓입니다.</p>
      <div className="callout">포트폴리오 데모라 메일은 실제로 발송되지 않습니다. 발송 대기열(outbox)에 기록만 하고, 아래에서 실제 메일과 같은 모습으로 미리 볼 수 있습니다. 내부 메모 작성시에는 메일을 발송하지 않습니다.</div>
      {loadErr && <div className="err">{loadErr}</div>}
      {!loaded ? <p className="sub">불러오는 중…</p> : (
        <div className="layout">
          <div className="tlist">
            <button className="tk" aria-pressed={sel === "sample"} onClick={() => setSel("sample")}>
              <b>템플릿 예시</b>
              <small>예시 데이터로 본 답변 알림 메일</small>
            </button>
            {rows.length === 0 && <p className="hint">아직 기록된 메일이 없습니다. 티켓에 고객 답변을 남기면 여기에 표시됩니다.</p>}
            {pageItems.map((r) => (
              <button key={r.id} className="tk" aria-pressed={r.id === sel} onClick={() => setSel(r.id)}>
                <b>#{r.ticket_id} {r.payload.subject}</b>
                <small>
                  <span className="tag">{STATUS_TEXT[r.status]}</span>
                  {r.to_name ?? r.to_email} · {new Date(r.created_at).toLocaleString("ko-KR")}
                </small>
              </button>
            ))}
            <Pager total={rows.length} page={curPage} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} label="메일 목록 페이지" />
          </div>
          {mail && (
            <div className="panel mailview">
              <dl className="mailmeta">
                <dt>보낸 사람</dt><dd>NuvoraDesk 지원팀 &lt;no-reply@nuvoradesk.test&gt;</dd>
                <dt>받는 사람</dt><dd>{to}</dd>
                <dt>제목</dt><dd><b>{mail.subject}</b></dd>
                <dt>미리보기</dt><dd className="hint">{mail.preheader}</dd>
                {current && <><dt>티켓</dt><dd><Link href={`/tickets?id=${current.ticket_id}`}>#{current.ticket_id} 티켓 열기</Link></dd></>}
              </dl>
              <div className="row mailtabs">
                <div role="tablist" aria-label="메일 형식" className="row">
                  <button role="tab" className="btn" aria-selected={view === "html"} onClick={() => setView("html")}>HTML</button>
                  <button role="tab" className="btn" aria-selected={view === "text"} onClick={() => setView("text")}>텍스트</button>
                </div>
                <button type="button" className="btn btn-o" onClick={download}>HTML 다운로드</button>
              </div>
              {view === "html"
                ? <iframe className="mailframe" title="메일 미리보기" srcDoc={mail.html} sandbox="allow-popups allow-popups-to-escape-sandbox" />
                : <pre className="mailtext">{mail.text}</pre>}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export default function Emails() {
  return <Guard roles={["admin"]}><EmailsView /></Guard>;
}
