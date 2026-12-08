"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Guard from "@/components/Guard";
import AttachmentPicker from "@/components/AttachmentPicker";
import { supabase } from "@/lib/supabase";
import { attachmentFailMessage, uploadAttachments } from "@/lib/attachments";
import { CATEGORIES, PRIORITY_LABEL, friendlyError, type Priority } from "@/lib/types";

export default function Submit() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState<Priority>("normal");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  // 입력창을 한 번 거친 뒤 비어 있으면 안내 문구를 보여 준다.
  const [touched, setTouched] = useState({ subject: false, body: false });
  const subjectErr = touched.subject && !subject.trim() ? "제목을 입력해 주세요." : "";
  const bodyErr = touched.body && !body.trim() ? "내용을 입력해 주세요." : "";
  const ready = Boolean(subject.trim() && body.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ subject: true, body: true });
    setErrs({});
    if (!ready || busy) return;
    setBusy(true);
    const { data: t, error } = await supabase.from("tickets").insert({ subject: subject.trim(), category, priority }).select("id").single();
    if (error || !t) { setErrs({ form: friendlyError(error?.message ?? "문의를 등록하지 못했습니다.") }); setBusy(false); return; }
    const { data: m, error: e2 } = await supabase.from("ticket_messages").insert({ ticket_id: t.id, kind: "customer", body: body.trim() }).select("id").single();
    if (e2 || !m) { setErrs({ form: friendlyError(e2?.message ?? "문의 내용을 저장하지 못했습니다.") }); setBusy(false); return; }
    if (files.length) {
      const failed = await uploadAttachments(t.id, m.id, files);
      // 티켓은 이미 만들어졌으므로, 첨부 실패 시 안내만 하고 티켓 화면으로 이동한다.
      if (failed.length) alert(`문의는 #${t.id}로 등록되었습니다.\n${attachmentFailMessage(failed)}`);
    }
    router.push(`/tickets?id=${t.id}`);
  }
  return (
    <Guard>
      <div className="page-narrow">
      <h1>문의 등록</h1>
      <p className="sub">문제를 자세히 적을수록 답변이 빨라집니다.</p>
      <form className="panel form-panel" onSubmit={submit}>
        <label htmlFor="s">제목</label>
        <input id="s" maxLength={60} value={subject} onChange={(e) => setSubject(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, subject: true }))}
          aria-invalid={Boolean(subjectErr)} aria-describedby={subjectErr ? "s-err" : undefined} placeholder="예: CSV 파일 첨부가 실패합니다" />
        {subjectErr && <div id="s-err" className="err">{subjectErr}</div>}
        <div className="grid2">
          <div><label htmlFor="c">문의 유형</label><select id="c" value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label htmlFor="p">긴급도</label><select id="p" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
            {(["normal", "urgent", "high", "low"] as Priority[]).map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}</select></div>
        </div>
        <label htmlFor="b">내용</label>
        <textarea id="b" rows={8} value={body} onChange={(e) => setBody(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, body: true }))}
          aria-invalid={Boolean(bodyErr)} aria-describedby={bodyErr ? "b-err" : undefined} placeholder="발생 시점, 화면에 표시된 메시지, 시도해 본 방법을 적어 주세요." />
        {bodyErr && <div id="b-err" className="err">{bodyErr}</div>}
        <label htmlFor="f">파일 첨부 (선택)</label>
        <AttachmentPicker id="f" files={files} onChange={setFiles} disabled={busy} />
        {errs.form && <div className="err">{errs.form}</div>}
        <div className="form-actions"><button className="btn btn-p" disabled={busy || !ready}>{busy && files.length ? "파일 올리는 중…" : "문의 제출"}</button></div>
      </form>
      </div>
    </Guard>
  );
}
