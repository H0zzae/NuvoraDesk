import { CATEGORIES, PRIORITY_LABEL, STATUS_LABEL, type Priority, type Status, type Ticket } from "./types";

export interface Stats {
  total: number;
  open: number;          // 접수 + 진행 중
  rate: number;          // 해결률(%) = (해결 + 종료) / 전체
  firstReplyH: number | null;  // 평균 첫 응답 시간(시간)
  handleH: number | null;      // 평균 처리 시간(시간): 해결·종료 티켓의 등록 → 마지막 변경
  unassigned: number;
  byStatus: [string, number][];
  byPriority: [string, number][];
  byCategory: [string, number][];
}

const hours = (from: string, to: string) => (new Date(to).getTime() - new Date(from).getTime()) / 3600000;
const avg = (xs: number[]) => (xs.length ? xs.reduce((p, c) => p + c, 0) / xs.length : null);

// firstReply: 티켓 id → 첫 상담원 답변 시각
export function computeStats(list: Ticket[], firstReply: Map<number, string>): Stats {
  const count = (s: Status) => list.filter((t) => t.status === s).length;
  const done = list.filter((t) => t.status === "resolved" || t.status === "closed");
  const cats = Array.from(new Set([...CATEGORIES, ...list.map((t) => t.category)]));
  return {
    total: list.length,
    open: count("received") + count("in_progress"),
    rate: list.length ? Math.round((done.length / list.length) * 100) : 0,
    firstReplyH: avg(list.filter((t) => firstReply.has(t.id)).map((t) => hours(t.created_at, firstReply.get(t.id)!))),
    handleH: avg(done.map((t) => hours(t.created_at, t.updated_at))),
    unassigned: list.filter((t) => !t.assignee_id).length,
    byStatus: (Object.keys(STATUS_LABEL) as Status[]).map((s) => [STATUS_LABEL[s], count(s)]),
    byPriority: (Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => [PRIORITY_LABEL[p], list.filter((t) => t.priority === p).length]),
    byCategory: cats.map((c) => [c, list.filter((t) => t.category === c).length] as [string, number]).filter(([, n], i) => n > 0 || i < CATEGORIES.length),
  };
}

export function fmtHours(h: number | null): string {
  if (h === null) return "–";
  if (h >= 48) return `${(h / 24).toFixed(1)}일`;
  return `${h.toFixed(1)}시간`;
}
