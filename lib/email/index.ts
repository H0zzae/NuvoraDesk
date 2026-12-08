// email_outbox.template 값에 맞는 템플릿으로 메일을 만든다.
import type { RenderedEmail } from "./layout";
import { renderTicketReply, SAMPLE_TICKET_REPLY, type TicketReplyPayload } from "./ticketReply";
import { renderTicketStatus, SAMPLE_TICKET_STATUS, type TicketStatusPayload } from "./ticketStatus";

export type EmailTemplate = "ticket_reply" | "ticket_status";
export type { RenderedEmail };

export const TEMPLATE_LABEL: Record<EmailTemplate, string> = { ticket_reply: "답변 알림", ticket_status: "상태 변경" };

export function renderEmail(template: EmailTemplate, payload: unknown, appUrl: string): RenderedEmail {
  return template === "ticket_status"
    ? renderTicketStatus(payload as TicketStatusPayload, appUrl)
    : renderTicketReply(payload as TicketReplyPayload, appUrl);
}

export const SAMPLES: Record<EmailTemplate, TicketReplyPayload | TicketStatusPayload> = {
  ticket_reply: SAMPLE_TICKET_REPLY,
  ticket_status: SAMPLE_TICKET_STATUS,
};
