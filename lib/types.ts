export type Role = "customer" | "agent" | "admin";
export type Status = "received" | "in_progress" | "resolved" | "closed";
export type Priority = "urgent" | "high" | "normal" | "low";
export type Kind = "customer" | "agent" | "note";

export interface Profile { id: string; name: string; role: Role }
export interface Ticket {
  id: number; subject: string; category: string; priority: Priority; status: Status;
  customer_id: string; assignee_id: string | null; created_at: string; updated_at: string;
}
export interface Message {
  id: number; ticket_id: number; author_id: string; kind: Kind; body: string; created_at: string;
  author?: { name: string } | null; // 작성자 프로필 (상담원·관리자만 읽을 수 있음, 고객에게는 null)
}
export interface Attachment {
  id: number; ticket_id: number; message_id: number; uploader_id: string;
  path: string; name: string; mime_type: string; size_bytes: number; created_at: string;
  url?: string; // 서명 URL (클라이언트에서 채움)
}

export const ROLE_LABEL: Record<Role, string> = { customer: "고객", agent: "상담원", admin: "관리자" };
export const STATUS_LABEL: Record<Status, string> = { received: "접수", in_progress: "진행 중", resolved: "해결", closed: "종료" };
export const PRIORITY_LABEL: Record<Priority, string> = { urgent: "긴급", high: "높음", normal: "보통", low: "낮음" };
export const STATUS_NEXT: Record<Status, Status[]> = {
  received: ["in_progress"], in_progress: ["resolved"], resolved: ["closed", "in_progress"], closed: [],
};
export const CATEGORIES = ["결제·구독", "계정", "파일 첨부", "API", "기타"];

// DB 오류를 사용자가 이해할 수 있는 안내 문구로 바꾼다.
export function friendlyError(message: string): string {
  if (message.includes("assign an agent")) return "담당자가 미배정인 티켓은 진행 중으로 바꿀 수 없습니다. 먼저 담당자를 지정하세요.";
  if (message.includes("closed tickets cannot be changed")) return "종료된 티켓은 변경할 수 없습니다.";
  if (message.includes("closed tickets cannot receive")) return "종료된 티켓에는 답변을 추가할 수 없습니다. 새 문의를 등록해 주세요.";
  if (message.includes("invalid status transition")) return "허용되지 않는 상태 변경입니다. 접수 → 진행 중 → 해결 → 종료 순서로 변경하세요.";
  if (message.includes("only the assignee can modify")) return "담당자만 이 티켓의 상태와 우선순위를 바꿀 수 있습니다. 내부 메모로 의견을 남겨 주세요.";
  if (message.includes("only the assignee can reply")) return "담당자만 고객에게 답변할 수 있습니다. 내부 메모로 의견을 남겨 주세요.";
  if (message.includes("cannot change your own role")) return "본인의 역할은 바꿀 수 없습니다. 다른 관리자에게 요청하세요.";
  const open = message.match(/user has (\d+) open assigned tickets/);
  if (open) return `담당 중인 미완료 티켓이 ${open[1]}건 있어 고객으로 바꿀 수 없습니다. 티켓 관리에서 먼저 담당자를 바꾸세요.`;
  if (message.includes("only admins can list users")) return "사용자 목록은 관리자만 볼 수 있습니다.";
  if (message.includes("only admins")) return "담당자는 관리자만 변경할 수 있습니다.";
  if (message.includes("row-level security")) return "이 작업을 할 권한이 없습니다.";
  return message;
}
