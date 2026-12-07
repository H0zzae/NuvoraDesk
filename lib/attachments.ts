import { supabase } from "./supabase";
import type { Attachment } from "./types";

export const BUCKET = "attachments";
export const MAX_FILES = 5;
export const MAX_BYTES = 10 * 1024 * 1024; // 10MB (Storage 버킷 설정과 같아야 함)

// 확장자 → MIME. 서버(버킷 allowed_mime_types, 테이블 check)도 같은 목록만 허용한다.
const EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
  gif: "image/gif", webp: "image/webp", pdf: "application/pdf",
};
const ALLOWED_MIME = new Set(Object.values(EXT_MIME));

// <input type="file">의 accept 값
export const ACCEPT = [...Object.keys(EXT_MIME).map((e) => `.${e}`), ...ALLOWED_MIME].join(",");
export const ALLOWED_LABEL = "JPG, PNG, GIF, WEBP, PDF";

const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

// 허용되는 파일이면 MIME을, 아니면 null을 돌려준다.
function mimeOf(file: File): string | null {
  const byExt = EXT_MIME[extOf(file.name)];
  if (!byExt) return null;
  // 브라우저가 type을 비워 두는 경우가 있어 확장자 기준 MIME을 사용한다.
  if (file.type && !ALLOWED_MIME.has(file.type)) return null;
  return byExt;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// 새로 고른 파일을 검사해 추가 가능한 파일과 오류 문구를 돌려준다.
export function validateFiles(current: File[], picked: File[]): { files: File[]; error: string } {
  const errors: string[] = [];
  const files = [...current];
  for (const f of picked) {
    if (!mimeOf(f)) { errors.push(`${f.name}: ${ALLOWED_LABEL} 파일만 첨부할 수 있습니다.`); continue; }
    if (f.size === 0) { errors.push(`${f.name}: 빈 파일은 첨부할 수 없습니다.`); continue; }
    if (f.size > MAX_BYTES) { errors.push(`${f.name}: 파일 하나당 ${formatSize(MAX_BYTES)}까지 첨부할 수 있습니다.`); continue; }
    if (files.length >= MAX_FILES) { errors.push(`파일은 최대 ${MAX_FILES}개까지 첨부할 수 있습니다.`); break; }
    files.push(f);
  }
  return { files, error: errors.join(" ") };
}

// 메시지에 파일을 올리고 메타데이터를 저장한다. 실패한 파일 이름 목록을 돌려준다.
export async function uploadAttachments(ticketId: number, messageId: number, files: File[]): Promise<string[]> {
  const failed: string[] = [];
  for (const file of files) {
    const mime = mimeOf(file);
    if (!mime) { failed.push(file.name); continue; }
    const path = `${ticketId}/${messageId}/${crypto.randomUUID()}.${extOf(file.name)}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: mime, upsert: false });
    if (upErr) { failed.push(file.name); continue; }
    const { error: dbErr } = await supabase.from("ticket_attachments").insert({
      ticket_id: ticketId, message_id: messageId, path, name: file.name.slice(0, 255), mime_type: mime, size_bytes: file.size,
    });
    if (dbErr) failed.push(file.name);
  }
  return failed;
}

// 티켓의 첨부 파일을 1시간짜리 서명 URL과 함께 불러온다. (RLS로 볼 수 있는 것만 반환됨)
export async function loadAttachments(ticketId: number): Promise<Attachment[]> {
  const { data } = await supabase.from("ticket_attachments").select("*").eq("ticket_id", ticketId).order("created_at");
  const rows = (data ?? []) as Attachment[];
  if (!rows.length) return rows;
  const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), 3600);
  const urlOf = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return rows.map((r) => ({ ...r, url: urlOf.get(r.path) ?? undefined }));
}

export function attachmentFailMessage(failed: string[]): string {
  return `첨부 파일을 올리지 못했습니다: ${failed.join(", ")}. 잠시 후 답변에 다시 첨부해 주세요.`;
}
