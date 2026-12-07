"use client";
import { useEffect, useState } from "react";
import Guard from "@/components/Guard";
import { supabase } from "@/lib/supabase";
import { STATUS_LABEL, type Profile, type Status, type Ticket } from "@/lib/types";

function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return <>{rows.map(([l, n]) => <div className="bar" key={l}><span>{l}</span><div style={{ width: `${(n / max) * 100}%`, minWidth: 4 }} /><b>{n}</b></div>)}</>;
}

export default function Dashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [agents, setAgents] = useState<Profile[]>([]);
  const [firstReply, setFirstReply] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: t }, { data: a }, { data: m }] = await Promise.all([
        supabase.from("tickets").select("*"),
        supabase.from("profiles").select("id,name,role").in("role", ["agent", "admin"]),
        supabase.from("ticket_messages").select("ticket_id,kind,created_at").eq("kind", "agent").order("created_at"),
      ]);
      const list = (t ?? []) as Ticket[];
      setTickets(list); setAgents((a ?? []) as Profile[]);
      // 평균 첫 응답 시간: 티켓 등록 시각 → 첫 상담원 답변 시각
      const first = new Map<number, string>();
      (m ?? []).forEach((x: { ticket_id: number; created_at: string }) => { if (!first.has(x.ticket_id)) first.set(x.ticket_id, x.created_at); });
      const diffs = list.filter((x) => first.has(x.id)).map((x) => (new Date(first.get(x.id)!).getTime() - new Date(x.created_at).getTime()) / 3600000);
      setFirstReply(diffs.length ? diffs.reduce((p, c) => p + c, 0) / diffs.length : null);
    })();
  }, []);

  const count = (s: Status) => tickets.filter((t) => t.status === s).length;
  const done = count("resolved") + count("closed");
  const rate = tickets.length ? Math.round((done / tickets.length) * 100) : 0;
  return (
    <Guard roles={["agent", "admin"]}>
      <h1>통계 대시보드</h1>
      <p className="sub">등록된 티켓 기준 실시간 지표입니다.</p>
      <div className="kpis">
        <div className="panel kpi"><b>{tickets.length}건</b><span>전체 문의량</span></div>
        <div className="panel kpi"><b>{rate}%</b><span>해결률</span></div>
        <div className="panel kpi"><b>{firstReply === null ? "–" : `${firstReply.toFixed(1)}시간`}</b><span>평균 첫 응답 시간</span></div>
        <div className="panel kpi"><b>{tickets.filter((t) => !t.assignee_id).length}건</b><span>담당자 미배정</span></div>
      </div>
      <div className="grid2">
        <div className="panel"><h3 style={{ marginTop: 0 }}>상태별 티켓</h3><Bars rows={(Object.keys(STATUS_LABEL) as Status[]).map((s) => [STATUS_LABEL[s], count(s)])} /></div>
        <div className="panel"><h3 style={{ marginTop: 0 }}>상담원별 담당 티켓</h3>
          <Bars rows={[["미배정", tickets.filter((t) => !t.assignee_id).length], ...agents.map((a) => [a.name, tickets.filter((t) => t.assignee_id === a.id).length] as [string, number])]} /></div>
      </div>
    </Guard>
  );
}
