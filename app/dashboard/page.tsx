"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Guard from "@/components/Guard";
import TicketFilterPanel from "@/components/TicketFilterPanel";
import Pager, { PAGE_SIZES } from "@/components/Pager";
import { EMPTY_FILTER, applyFilter, type TicketFilter } from "@/lib/ticketFilter";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { computeStats, fmtHours, type Stats } from "@/lib/stats";
import { PRIORITY_LABEL, ROLE_LABEL, STATUS_LABEL, type Profile, type Ticket } from "@/lib/types";

// onPick(i)가 있으면 해당 행 이름을 버튼으로 표시한다. canPick으로 행별 선택 가능 여부를 정한다.
function Bars({ rows, onPick, canPick }: { rows: [string, number][]; onPick?: (i: number) => void; canPick?: (i: number) => boolean }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return <>{rows.map(([l, n], i) => (
    <div className="bar" key={`${l}-${i}`}>
      {onPick && (canPick?.(i) ?? true) ? <button type="button" className="linkish" onClick={() => onPick(i)}>{l}</button> : <span>{l}</span>}
      <div style={{ width: `${(n / max) * 100}%`, minWidth: 4 }} /><b>{n}</b>
    </div>
  ))}</>;
}

function Kpi({ value, label }: { value: string; label: string }) {
  return <div className="panel kpi"><b>{value}</b><span>{label}</span></div>;
}

// 한 상담원(또는 본인)의 상세 통계
function AgentDetail({ stats, tickets }: { stats: Stats; tickets: Ticket[] }) {
  // 담당 티켓 목록: 티켓 관리와 같은 필터·정렬·페이지네이션 (담당자는 이미 정해져 있어 조건에서 뺀다)
  const [filter, setFilter] = useState<TicketFilter>(EMPTY_FILTER);
  const shown = useMemo(() => applyFilter(tickets, filter, undefined), [tickets, filter]);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [filter, pageSize]);
  const curPage = Math.min(page, Math.max(1, Math.ceil(shown.length / pageSize)));
  const pageItems = shown.slice((curPage - 1) * pageSize, curPage * pageSize);
  if (!stats.total) return <div className="callout">담당 중인 티켓이 없습니다.</div>;
  return (
    <>
      <div className="kpis">
        <Kpi value={`${stats.total}건`} label="담당 티켓" />
        <Kpi value={`${stats.open}건`} label="미완료 (접수·진행 중)" />
        <Kpi value={`${stats.rate}%`} label="해결률" />
        <Kpi value={fmtHours(stats.firstReplyH)} label="평균 첫 응답 시간" />
        <Kpi value={fmtHours(stats.handleH)} label="평균 처리 시간" />
      </div>
      <div className="grid3">
        <div className="panel"><h3 style={{ marginTop: 0 }}>상태별</h3><Bars rows={stats.byStatus} /></div>
        <div className="panel"><h3 style={{ marginTop: 0 }}>긴급도별</h3><Bars rows={stats.byPriority} /></div>
        <div className="panel"><h3 style={{ marginTop: 0 }}>문의 유형별</h3><Bars rows={stats.byCategory} /></div>
      </div>
      <h2>담당 티켓</h2>
      <TicketFilterPanel tickets={tickets} shownCount={shown.length} filter={filter} setFilter={setFilter} label="담당 티켓 필터" />
      <div className="panel">
        {shown.length === 0 ? <p className="hint" style={{ margin: 0 }}>조건에 맞는 티켓이 없습니다. 필터를 바꾸거나 초기화해 보세요.</p> : (
          <div className="wrap"><table>
            <thead><tr><th>번호</th><th>제목</th><th>상태</th><th>긴급도</th><th>유형</th><th>등록</th></tr></thead>
            <tbody>{pageItems.map((t) => (
              <tr key={t.id}>
                <td>#{t.id}</td>
                <td><Link href={`/tickets?id=${t.id}`}>{t.subject}</Link></td>
                <td><span className={`tag s-${t.status}`}>{STATUS_LABEL[t.status]}</span></td>
                <td><span className={`tag p-${t.priority}`}>{PRIORITY_LABEL[t.priority]}</span></td>
                <td>{t.category}</td>
                <td>{new Date(t.created_at).toLocaleDateString("ko-KR")}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <div style={{ marginTop: 10 }}>
          <Pager total={shown.length} page={curPage} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} label="담당 티켓 페이지" />
        </div>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>평균 처리 시간은 해결·종료된 티켓의 등록 시각부터 마지막 변경 시각까지입니다.</p>
    </>
  );
}

function DashboardView() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === "admin";
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [firstReply, setFirstReply] = useState<Map<number, string>>(new Map());
  const [loaded, setLoaded] = useState(false);
  const [agentId, setAgentId] = useState(""); // 관리자가 선택한 상담원 ("" = 전체)

  useEffect(() => {
    (async () => {
      const [{ data: t }, { data: a }, { data: m }] = await Promise.all([
        supabase.from("tickets").select("*"),
        supabase.from("profiles").select("id,name,role").in("role", ["agent", "admin"]).order("name"),
        supabase.from("ticket_messages").select("ticket_id,created_at").eq("kind", "agent").order("created_at"),
      ]);
      // 첫 응답: 티켓별 첫 상담원 답변 시각
      const first = new Map<number, string>();
      (m ?? []).forEach((x: { ticket_id: number; created_at: string }) => { if (!first.has(x.ticket_id)) first.set(x.ticket_id, x.created_at); });
      setTickets((t ?? []) as Ticket[]); setStaff((a ?? []) as Profile[]); setFirstReply(first); setLoaded(true);
    })();
  }, []);

  // 상담원은 본인 담당 티켓만, 관리자는 전체 또는 선택한 상담원의 티켓
  const scopeId = isAdmin ? agentId : profile?.id ?? "";
  const scoped = useMemo(() => (scopeId ? tickets.filter((t) => t.assignee_id === scopeId) : tickets), [tickets, scopeId]);
  const stats = useMemo(() => computeStats(scoped, firstReply), [scoped, firstReply]);
  const perAgent = useMemo(() => staff.map((s) => {
    const mine = tickets.filter((t) => t.assignee_id === s.id);
    return { s, st: computeStats(mine, firstReply) };
  }), [staff, tickets, firstReply]);

  if (!loaded) return <p className="sub">불러오는 중…</p>;

  // 상담원: 본인 통계만
  if (!isAdmin) {
    return (
      <>
        <h1>내 통계</h1>
        <p className="sub">{profile?.name}님이 담당하는 티켓 기준 지표입니다.</p>
        <AgentDetail stats={stats} tickets={scoped} />
      </>
    );
  }

  const selected = staff.find((s) => s.id === agentId);
  return (
    <>
      <h1>통계 대시보드</h1>
      <p className="sub">{selected ? `${selected.name} (${ROLE_LABEL[selected.role]}) 담당 티켓 기준 지표입니다.` : "전체 티켓 기준 지표입니다. 상담원을 선택하면 상세 통계를 볼 수 있습니다."}</p>
      <div className="row" style={{ marginBottom: 16 }}>
        <label htmlFor="ag" style={{ margin: 0 }}>상담원</label>
        <select id="ag" value={agentId} onChange={(e) => setAgentId(e.target.value)} style={{ width: "auto", minWidth: 200 }}>
          <option value="">전체 보기</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name} ({ROLE_LABEL[s.role]})</option>)}
        </select>
        {selected && <button type="button" className="btn btn-o" onClick={() => setAgentId("")}>전체 보기로 돌아가기</button>}
      </div>

      {selected ? <AgentDetail key={selected.id} stats={stats} tickets={scoped} /> : (
        <>
          <div className="kpis">
            <Kpi value={`${stats.total}건`} label="전체 문의량" />
            <Kpi value={`${stats.rate}%`} label="해결률" />
            <Kpi value={fmtHours(stats.firstReplyH)} label="평균 첫 응답 시간" />
            <Kpi value={`${stats.unassigned}건`} label="담당자 미배정" />
          </div>
          <div className="grid2">
            <div className="panel"><h3 style={{ marginTop: 0 }}>상태별 티켓</h3><Bars rows={stats.byStatus} /></div>
            <div className="panel"><h3 style={{ marginTop: 0 }}>상담원별 담당 티켓</h3>
              <Bars rows={[["미배정", stats.unassigned], ...perAgent.map(({ s, st }) => [s.name, st.total] as [string, number])]}
                canPick={(i) => i > 0} onPick={(i) => setAgentId(perAgent[i - 1].s.id)} />
              <p className="hint">상담원 이름을 선택하면 상세 통계로 이동합니다.</p>
            </div>
          </div>
          <div className="panel" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>상담원별 비교</h3>
            <div className="wrap"><table>
              <thead><tr><th>상담원</th><th>담당</th><th>미완료</th><th>해결률</th><th>평균 첫 응답</th><th>평균 처리</th><th></th></tr></thead>
              <tbody>{perAgent.map(({ s, st }) => (
                <tr key={s.id}>
                  <td>{s.name} <small className="hint">{ROLE_LABEL[s.role]}</small></td>
                  <td>{st.total}건</td><td>{st.open}건</td><td>{st.total ? `${st.rate}%` : "–"}</td>
                  <td>{fmtHours(st.firstReplyH)}</td><td>{fmtHours(st.handleH)}</td>
                  <td><button type="button" className="btn btn-o" onClick={() => setAgentId(s.id)}>자세히</button></td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>
        </>
      )}
    </>
  );
}

export default function Dashboard() {
  return <Guard roles={["agent", "admin"]}><DashboardView /></Guard>;
}
