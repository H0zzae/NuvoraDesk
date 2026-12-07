"use client";
import { useRef, useState } from "react";
import { ACCEPT, ALLOWED_LABEL, MAX_BYTES, MAX_FILES, formatSize, validateFiles } from "@/lib/attachments";

export default function AttachmentPicker({ id, files, onChange, disabled }: {
  id: string; files: File[]; onChange: (files: File[]) => void; disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  function pick(list: FileList | null) {
    const { files: next, error: err } = validateFiles(files, Array.from(list ?? []));
    setError(err);
    onChange(next);
    if (input.current) input.current.value = ""; // 같은 파일을 다시 고를 수 있게
  }

  return (
    <div className="attach">
      <input ref={input} id={id} type="file" multiple accept={ACCEPT} disabled={disabled || files.length >= MAX_FILES}
        onChange={(e) => pick(e.target.files)} aria-describedby={`${id}-hint`} />
      <p id={`${id}-hint`} className="hint">{ALLOWED_LABEL} · 파일당 {formatSize(MAX_BYTES)} · 최대 {MAX_FILES}개</p>
      {error && <div className="err" role="alert">{error}</div>}
      {files.length > 0 && (
        <ul className="files">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              <span>{f.name} <small>({formatSize(f.size)})</small></span>
              <button type="button" className="btn" disabled={disabled} aria-label={`${f.name} 첨부 취소`}
                onClick={() => { setError(""); onChange(files.filter((_, j) => j !== i)); }}>삭제</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
