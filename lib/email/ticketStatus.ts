// 상태 변경 알림 메일 템플릿 (template = 'ticket_status')
// 상담원·관리자가 티켓 상태를 바꾸면 만들어진다. 바뀐 상태에 따라 제목과 안내 문구가 달라진다.

import { STATUS_LABEL, type Status } from "@/lib/types";
import { C, TEXT_FOOTER, esc, fmtKst, layout, summaryTable, ticketUrl, type RenderedEmail } from "./layout";

export interface TicketStatusPayload {
  ticket_id: number;
  subject: string;
  old_status: Status;
  status: Status;
  customer_name: string;
  agent_name: string;
  changed_at: string;
}

// 바뀐 상태별 메일 제목(제목줄·본문 제목)과 고객이 할 일 안내
const COPY: Record<Status, { heading: string; message: string }> = {
  received: { heading: "문의가 접수 상태로 바뀌었습니다", message: "담당자가 확인한 뒤 다시 안내해 드리겠습니다." },
  in_progress: { heading: "문의 처리가 시작되었습니다", message: "담당자가 문의 내용을 확인하고 처리하고 있습니다. 진행 중에 필요한 내용이 있으면 티켓에 남겨 주세요." },
  resolved: { heading: "문의가 해결되었습니다", message: "문제가 해결되었는지 확인해 주세요. 아직 해결되지 않았다면 티켓에 추가 문의를 남겨 주시면 다시 처리해 드립니다." },
  closed: { heading: "문의가 종료되었습니다", message: "종료된 티켓에는 더 이상 답변을 남길 수 없습니다. 같은 문제가 다시 생기면 새 문의를 등록하고 이 티켓 번호를 함께 적어 주세요." },
};

// 받침에 맞춰 '로'/'으로'를 붙인다. (받침 없음·ㄹ받침 → 로, 그 외 받침 → 으로)
function withRo(word: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}(으)로`;
  const jong = code % 28;
  return `${word}${jong === 0 || jong === 8 ? "로" : "으로"}`;
}

const FLOW: Status[] = ["received", "in_progress", "resolved", "closed"];

// 접수 → 진행 중 → 해결 → 종료 단계 표시. 현재 단계는 강조하고 지난 단계는 체크한다.
function steps(current: Status): string {
  const idx = FLOW.indexOf(current);
  const cells = FLOW.map((s, i) => {
    const on = i === idx;
    const done = i < idx;
    const style = on
      ? `background:${C.brand};color:#ffffff;font-weight:700;`
      : done ? `background:#e3edfb;color:${C.brand};` : `background:${C.bg};color:${C.muted};`;
    return `<td align="center" style="${style}padding:8px 4px;font-size:13px;border-radius:6px;">${done ? "✓ " : ""}${STATUS_LABEL[s]}</td>`;
  });
  return `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="4" border="0" style="margin:0 0 24px;table-layout:fixed;">
                <tr>${cells.join("")}</tr>
              </table>`;
}

export function renderTicketStatus(p: TicketStatusPayload, appUrl: string): RenderedEmail {
  const url = ticketUrl(appUrl, p.ticket_id);
  const from = STATUS_LABEL[p.old_status] ?? p.old_status;
  const to = STATUS_LABEL[p.status] ?? p.status;
  const when = fmtKst(p.changed_at);
  const copy = COPY[p.status] ?? { heading: "문의 상태가 변경되었습니다", message: "" };
  const subject = `[NuvoraDesk] #${p.ticket_id} ${copy.heading}`;
  const preheader = `${from} → ${to} · ${p.subject}`;
  const reason = "문의 상태가 바뀔 때마다 가입하신 이메일로 알림을 보내 드립니다.";

  const contentHtml = `${steps(p.status)}${summaryTable([
    ["티켓", `#${p.ticket_id}`],
    ["제목", esc(p.subject)],
    ["상태", `${esc(from)} → <b style="color:${C.brand};">${esc(to)}</b>`],
    ["담당자", esc(p.agent_name)],
    ["변경 시각", esc(when)],
  ])}
              <p style="margin:0 0 28px;font-size:15px;line-height:1.7;color:${C.text};">${esc(copy.message)}</p>`;

  const html = layout({
    subject, preheader, url, reason, contentHtml,
    heading: copy.heading,
    greetingHtml: `${esc(p.customer_name)}님, 안녕하세요.<br>\n                남겨 주신 문의의 상태가 <b>${esc(to)}</b>${esc(withRo(to).slice(to.length))} 바뀌었습니다.`,
  });

  const text = [
    copy.heading, "",
    `${p.customer_name}님, 안녕하세요.`, `남겨 주신 문의의 상태가 ${withRo(to)} 바뀌었습니다.`, "",
    `티켓: #${p.ticket_id}`, `제목: ${p.subject}`, `상태: ${from} → ${to}`, `담당자: ${p.agent_name}`, `변경 시각: ${when}`, "",
    copy.message, "",
    `티켓에서 확인하기: ${url}`, "",
    TEXT_FOOTER[0], reason, TEXT_FOOTER[1],
  ].join("\n");

  return { subject, preheader, html, text };
}

export const SAMPLE_TICKET_STATUS: TicketStatusPayload = {
  ticket_id: 1049,
  subject: "CSV 파일 첨부가 실패합니다",
  old_status: "in_progress",
  status: "resolved",
  customer_name: "김고객",
  agent_name: "담당자1",
  changed_at: "2026-12-08T06:10:00Z",
};
