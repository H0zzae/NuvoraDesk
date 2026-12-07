import type { Priority, Status, Ticket } from "./types";

export type StatusFilter = "" | "open" | Status; // open = 접수 + 진행 중
export type AssigneeFilter = "" | "me" | "none" | string; // string = 담당자 id
export type SortKey = "newest" | "oldest" | "priority" | "updated";

export interface TicketFilter {
  q: string;
  status: StatusFilter;
  priority: "" | Priority;
  category: string;
  assignee: AssigneeFilter;
  from: string; // 등록일 시작 "YYYY-MM-DD" (포함, 사용자 현지 시간 기준)
  to: string;   // 등록일 끝 "YYYY-MM-DD" (포함)
  sort: SortKey;
}

export const EMPTY_FILTER: TicketFilter = { q: "", status: "", priority: "", category: "", assignee: "", from: "", to: "", sort: "newest" };

// Date → 현지 시간 기준 "YYYY-MM-DD" (<input type="date"> 값 형식)
export function toDateInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// 오늘을 포함한 최근 days일 범위
export function lastDays(days: number): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), to.getDate() - (days - 1));
  return { from: toDateInput(from), to: toDateInput(to) };
}

// 시작일이 종료일보다 늦으면 잘못된 범위
export const isRangeInvalid = (f: TicketFilter) => Boolean(f.from && f.to && f.from > f.to);

// "YYYY-MM-DD"를 현지 시간 자정의 timestamp로 바꾼다
const localDay = (s: string, plusDays = 0) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d + plusDays).getTime(); };

export const SORT_LABEL: Record<SortKey, string> = {
  newest: "최신 등록순", oldest: "오래된 등록순", priority: "긴급도 높은순", updated: "최근 변경순",
};

const PRIORITY_RANK: Record<Priority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
const time = (s: string) => new Date(s).getTime();

export function isFiltered(f: TicketFilter): boolean {
  return Boolean(f.q.trim() || f.status || f.priority || f.category || f.assignee || f.from || f.to);
}

export function applyFilter(list: Ticket[], f: TicketFilter, myId: string | undefined): Ticket[] {
  // 검색어: 공백으로 나눈 단어가 모두 제목에 있어야 한다. "#1049"나 "1049"는 티켓 번호로도 찾는다.
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const idQuery = /^#?\d+$/.test(f.q.trim()) ? Number(f.q.trim().replace("#", "")) : null;
  // 범위가 잘못되면(시작 > 끝) 날짜 조건은 적용하지 않는다. 화면에 안내 문구를 띄운다.
  const useRange = !isRangeInvalid(f);
  const fromMs = useRange && f.from ? localDay(f.from) : null;
  const toMs = useRange && f.to ? localDay(f.to, 1) : null; // 종료일 다음 날 자정 미만

  const out = list.filter((t) => {
    const created = time(t.created_at);
    if (fromMs !== null && created < fromMs) return false;
    if (toMs !== null && created >= toMs) return false;
    if (words.length) {
      const subject = t.subject.toLowerCase();
      if (!(idQuery !== null && t.id === idQuery) && !words.every((w) => subject.includes(w))) return false;
    }
    if (f.status === "open" ? !(t.status === "received" || t.status === "in_progress") : f.status && t.status !== f.status) return false;
    if (f.priority && t.priority !== f.priority) return false;
    if (f.category && t.category !== f.category) return false;
    if (f.assignee === "me" && t.assignee_id !== myId) return false;
    if (f.assignee === "none" && t.assignee_id) return false;
    if (f.assignee && f.assignee !== "me" && f.assignee !== "none" && t.assignee_id !== f.assignee) return false;
    return true;
  });

  const by: Record<SortKey, (a: Ticket, b: Ticket) => number> = {
    newest: (a, b) => time(b.created_at) - time(a.created_at),
    oldest: (a, b) => time(a.created_at) - time(b.created_at),
    priority: (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || time(b.created_at) - time(a.created_at),
    updated: (a, b) => time(b.updated_at) - time(a.updated_at),
  };
  return out.sort(by[f.sort]);
}
