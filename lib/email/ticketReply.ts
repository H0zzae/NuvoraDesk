// 답변 알림 메일 템플릿 (template = 'ticket_reply')
// 상담원·관리자가 고객에게 답변을 남기면 만들어진다. 답변 본문의 줄바꿈은 <br>로 바꾼다.

import { STATUS_LABEL, type Status } from "@/lib/types";
import { C, TEXT_FOOTER, esc, excerpt, fmtKst, layout, summaryTable, ticketUrl, type RenderedEmail } from "./layout";

export interface TicketReplyPayload {
  ticket_id: number;
  subject: string;
  status: Status;
  customer_name: string;
  agent_name: string;
  reply: string;
  replied_at: string;
}

export function renderTicketReply(p: TicketReplyPayload, appUrl: string): RenderedEmail {
  const url = ticketUrl(appUrl, p.ticket_id);
  const status = STATUS_LABEL[p.status] ?? p.status;
  const when = fmtKst(p.replied_at);
  const subject = `[NuvoraDesk] #${p.ticket_id} 문의에 답변이 등록되었습니다`;
  const preheader = `${p.agent_name}: ${excerpt(p.reply)}`;
  const reason = "문의에 답변이 등록될 때마다 가입하신 이메일로 알림을 보내 드립니다.";

  const contentHtml = `${summaryTable([
    ["티켓", `#${p.ticket_id}`], ["제목", esc(p.subject)], ["상태", esc(status)], ["담당자", esc(p.agent_name)], ["답변 시각", esc(when)],
  ])}
              <p style="margin:0 0 8px;font-size:13px;color:${C.muted};">답변 내용</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;">
                <tr>
                  <td style="background:${C.bg};border-left:4px solid ${C.brand};border-radius:6px;padding:16px 18px;font-size:15px;line-height:1.7;color:${C.text};word-break:keep-all;overflow-wrap:anywhere;">${esc(p.reply).replace(/\r?\n/g, "<br>")}</td>
                </tr>
              </table>`;

  const html = layout({
    subject, preheader, url, reason, contentHtml,
    heading: "문의에 답변이 등록되었습니다",
    greetingHtml: `${esc(p.customer_name)}님, 안녕하세요.<br>\n                남겨 주신 문의에 담당자가 답변을 남겼습니다.`,
  });

  const text = [
    "문의에 답변이 등록되었습니다", "",
    `${p.customer_name}님, 안녕하세요.`, "남겨 주신 문의에 담당자가 답변을 남겼습니다.", "",
    `티켓: #${p.ticket_id}`, `제목: ${p.subject}`, `상태: ${status}`, `담당자: ${p.agent_name}`, `답변 시각: ${when}`, "",
    "[답변 내용]", p.reply, "",
    `티켓에서 확인하기: ${url}`, "",
    TEXT_FOOTER[0], reason, TEXT_FOOTER[1],
  ].join("\n");

  return { subject, preheader, html, text };
}

export const SAMPLE_TICKET_REPLY: TicketReplyPayload = {
  ticket_id: 1049,
  subject: "CSV 파일 첨부가 실패합니다",
  status: "in_progress",
  customer_name: "김고객",
  agent_name: "담당자1",
  reply: "안녕하세요, NuvoraDesk 지원팀입니다.\nCSV 파일은 현재 첨부 형식에서 지원하지 않습니다. 파일을 PDF로 변환하거나 화면을 캡처해 이미지로 첨부해 주세요.\n추가로 궁금한 점이 있으면 이 티켓에 남겨 주세요.",
  replied_at: "2026-12-08T05:30:00Z",
};
