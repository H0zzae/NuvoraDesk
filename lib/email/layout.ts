// 알림 메일 공통 레이아웃과 도우미
//
// 메일 클라이언트 호환을 위해 표(table) 레이아웃과 인라인 스타일만 쓴다.
// (Gmail·Outlook은 <style>, flex/grid, 외부 CSS를 대부분 무시한다.)
// 값은 모두 HTML 이스케이프한다. HTML을 못 읽는 클라이언트를 위해 템플릿마다 텍스트 버전도 함께 만든다.

export interface RenderedEmail { subject: string; preheader: string; html: string; text: string }

export const C = {
  brand: "#1f5fbf",
  text: "#1d2433",
  muted: "#5b6475",
  line: "#e3e7ee",
  bg: "#f4f6fa",
  font: "'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',Arial,sans-serif",
};

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function fmtKst(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
}

// 받은편지함 미리보기 줄에 쓸 앞부분
export function excerpt(s: string, n = 80): string {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n)}…` : one;
}

export function ticketUrl(appUrl: string, ticketId: number): string {
  return `${appUrl.replace(/\/$/, "")}/tickets?id=${ticketId}`;
}

// 티켓 요약 표 (라벨, 이미 이스케이프된 HTML 값)
export function summaryTable(rows: [string, string][]): string {
  const tr = rows.map(([label, value]) => `
              <tr>
                <td style="padding:6px 0;width:72px;color:${C.muted};font-size:13px;vertical-align:top;">${label}</td>
                <td style="padding:6px 0;color:${C.text};font-size:14px;vertical-align:top;">${value}</td>
              </tr>`).join("");
  return `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};border-bottom:1px solid ${C.line};margin:0 0 24px;">
                <tr><td style="padding:10px 0;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${tr}
                  </table>
                </td></tr>
              </table>`;
}

function button(url: string): string {
  return `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="border-radius:8px;background:${C.brand};">
                    <a href="${esc(url)}" target="_blank" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">티켓에서 확인하기</a>
                  </td>
                </tr>
              </table>
              <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:${C.muted};">
                버튼이 열리지 않으면 아래 주소를 브라우저에 붙여 넣으세요.<br>
                <a href="${esc(url)}" style="color:${C.brand};word-break:break-all;">${esc(url)}</a>
              </p>`;
}

// 로고 · 본문 카드(제목, 인사말, 내용, 버튼) · 푸터로 이루어진 메일 전체 HTML
export function layout(o: {
  subject: string; preheader: string; heading: string; greetingHtml: string; contentHtml: string; url: string; reason: string;
}): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${esc(o.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.bg};">
  <!-- 받은편지함 미리보기 문구 (화면에는 보이지 않음) -->
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(o.preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.bg};">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;font-family:${C.font};">
          <!-- 로고 -->
          <tr>
            <td style="padding:0 4px 16px;font-size:20px;font-weight:700;color:${C.text};">
              Nuvora<span style="color:${C.brand};">Desk</span>
            </td>
          </tr>
          <!-- 본문 카드 -->
          <tr>
            <td style="background:#ffffff;border:1px solid ${C.line};border-radius:12px;padding:32px 28px;">
              <h1 style="margin:0 0 12px;font-size:20px;line-height:1.4;color:${C.text};">${esc(o.heading)}</h1>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.7;color:${C.text};">${o.greetingHtml}</p>
${o.contentHtml}
${button(o.url)}
            </td>
          </tr>
          <!-- 푸터 -->
          <tr>
            <td style="padding:20px 4px 0;font-size:12px;line-height:1.7;color:${C.muted};">
              이 메일은 발신 전용입니다. 추가 문의는 메일 답장이 아니라 티켓 화면에서 남겨 주세요.<br>
              ${esc(o.reason)}<br>
              © NuvoraDesk
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export const TEXT_FOOTER = ["이 메일은 발신 전용입니다. 추가 문의는 메일 답장이 아니라 티켓 화면에서 남겨 주세요.", "© NuvoraDesk"];
