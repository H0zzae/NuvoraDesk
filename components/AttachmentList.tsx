import { formatSize } from "@/lib/attachments";
import type { Attachment } from "@/lib/types";

export default function AttachmentList({ items }: { items: Attachment[] }) {
  if (!items.length) return null;
  return (
    <ul className="files">
      {items.map((a) => (
        <li key={a.id}>
          {a.url ? (
            <a href={a.url} target="_blank" rel="noopener noreferrer">
              {a.mime_type.startsWith("image/") && <img src={a.url} alt="" className="thumb" loading="lazy" />}
              {a.mime_type === "application/pdf" ? "PDF · " : ""}{a.name}
            </a>
          ) : <span>{a.name} (불러오지 못함)</span>}
          <small>{formatSize(a.size_bytes)}</small>
        </li>
      ))}
    </ul>
  );
}
