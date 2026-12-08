// 답변 알림 메일 템플릿 (template = 'ticket_reply')
//
// 메일 클라이언트 호환을 위해 표(table) 레이아웃과 인라인 스타일만 쓴다.
// (Gmail·Outlook은 <style>, flex/grid, 외부 CSS를 대부분 무시한다.)
// 값은 모두 HTML 이스케이프하고, 답변 본문의 줄바꿈은 <br>로 바꾼다.
// HTML을 못 읽는 클라이언트를 위해 같은 내용의 텍스트 버전도 함께 만든다.

import { STATUS_LABEL, type Status } from "@/lib/types";

export interface TicketReplyPayload {
  ticket_id: number;
  subject: string;
  status: Status;
  customer_name: string;
  agent_name: string;
  reply: string;
  replied_at: string;
}

export interface RenderedEmail { subject: string; preheader: string; html: string; text: string }

const BRAND = "#1f5fbf";
const TEXT = "#1d2433";
const MUTED = "#5b6475";
const LINE = "#e3e7ee";
const BG = "#f4f6fa";
const FONT = "'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',Arial,sans-serif";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function fmtKst(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

// 미리보기 줄(받은편지함 목록에 제목 옆으로 보이는 글)에 쓸 답변 앞부분
function excerpt(s: string, n = 80): string {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n)}…` : one;
}

export function renderTicketReply(p: TicketReplyPayload, appUrl: string): RenderedEmail {
  const url = `${appUrl.replace(/\/$/, "")}/tickets?id=${p.ticket_id}`;
  const status = STATUS_LABEL[p.status] ?? p.status;
  const when = fmtKst(p.replied_at);
  const subject = `[NuvoraDesk] #${p.ticket_id} 문의에 답변이 등록되었습니다`;
  const preheader = `${p.agent_name}: ${excerpt(p.reply)}`;
  const replyHtml = esc(p.reply).replace(/\r?\n/g, "<br>");

  const row = (label: string, value: string) => `
              <tr>
                <td style="padding:6px 0;width:72px;color:${MUTED};font-size:13px;vertical-align:top;">${label}</td>
                <td style="padding:6px 0;color:${TEXT};font-size:14px;vertical-align:top;">${value}</td>
              </tr>`;

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${BG};">
  <!-- 받은편지함 미리보기 문구 (화면에는 보이지 않음) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BG};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;font-family:${FONT};">
          <!-- 로고 -->
          <tr>
            <td style="padding:0 4px 16px;font-size:20px;font-weight:700;color:${TEXT};">
              Nuvora<span style="color:${BRAND};">Desk</span>
            </td>
          </tr>
          <!-- 본문 카드 -->
          <tr>
            <td style="background:#ffffff;border:1px solid ${LINE};border-radius:12px;padding:32px 28px;">
              <h1 style="margin:0 0 12px;font-size:20px;line-height:1.4;color:${TEXT};">문의에 답변이 등록되었습니다</h1>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:${TEXT};">
                ${esc(p.customer_name)}님, 안녕하세요.<br>
                남겨 주신 문의에 담당자가 답변을 남겼습니다.
              </p>

              <!-- 티켓 요약 -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${LINE};border-bottom:1px solid ${LINE};margin:0 0 24px;">
                <tr><td style="padding:10px 0;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${row("티켓", `#${p.ticket_id}`)}${row("제목", esc(p.subject))}${row("상태", esc(status))}${row("담당자", esc(p.agent_name))}${row("답변 시각", esc(when))}
                  </table>
                </td></tr>
              </table>

              <!-- 답변 내용 -->
              <p style="margin:0 0 8px;font-size:13px;color:${MUTED};">답변 내용</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;">
                <tr>
                  <td style="background:${BG};border-left:4px solid ${BRAND};border-radius:6px;padding:16px 18px;font-size:15px;line-height:1.7;color:${TEXT};word-break:keep-all;overflow-wrap:anywhere;">${replyHtml}</td>
                </tr>
              </table>

              <!-- 버튼 -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="border-radius:8px;background:${BRAND};">
                    <a href="${esc(url)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">티켓에서 확인하기</a>
                  </td>
                </tr>
              </table>
              <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:${MUTED};">
                버튼이 열리지 않으면 아래 주소를 브라우저에 붙여 넣으세요.<br>
                <a href="${esc(url)}" style="color:${BRAND};word-break:break-all;">${esc(url)}</a>
              </p>
            </td>
          </tr>
          <!-- 푸터 -->
          <tr>
            <td style="padding:20px 4px 0;font-size:12px;line-height:1.7;color:${MUTED};">
              이 메일은 발신 전용입니다. 추가 문의는 메일 답장이 아니라 티켓 화면에서 남겨 주세요.<br>
              문의에 답변이 등록될 때마다 가입하신 이메일로 알림을 보내 드립니다.<br>
              © NuvoraDesk
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    "문의에 답변이 등록되었습니다",
    "",
    `${p.customer_name}님, 안녕하세요.`,
    "남겨 주신 문의에 담당자가 답변을 남겼습니다.",
    "",
    `티켓: #${p.ticket_id}`,
    `제목: ${p.subject}`,
    `상태: ${status}`,
    `담당자: ${p.agent_name}`,
    `답변 시각: ${when}`,
    "",
    "[답변 내용]",
    p.reply,
    "",
    `티켓에서 확인하기: ${url}`,
    "",
    "이 메일은 발신 전용입니다. 추가 문의는 메일 답장이 아니라 티켓 화면에서 남겨 주세요.",
    "© NuvoraDesk",
  ].join("\n");

  return { subject, preheader, html, text };
}

// 발송 내역이 없을 때 템플릿만 미리 보기 위한 예시 데이터
export const SAMPLE_TICKET_REPLY: TicketReplyPayload = {
  ticket_id: 1049,
  subject: "CSV 파일 첨부가 실패합니다",
  status: "in_progress",
  customer_name: "김고객",
  agent_name: "담당자1",
  reply: "안녕하세요, NuvoraDesk 지원팀입니다.\nCSV 파일은 현재 첨부 형식에서 지원하지 않습니다. 파일을 PDF로 변환하거나 화면을 캡처해 이미지로 첨부해 주세요.\n추가로 궁금한 점이 있으면 이 티켓에 남겨 주세요.",
  replied_at: "2026-12-08T05:30:00Z",
};
