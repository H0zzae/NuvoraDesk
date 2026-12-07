// 로그인 후 돌아갈 경로로 안전한지 확인한다. (같은 사이트 내부 경로만 허용: 외부 주소로 보내는 공격 방지)
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}
