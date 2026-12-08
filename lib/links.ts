// 별도로 배포하는 문서 사이트(docs-site) 주소. 배포 시 NEXT_PUBLIC_DOCS_URL로 지정합니다.
export const DOCS_URL = process.env.NEXT_PUBLIC_DOCS_URL || "http://localhost:3200";

// 메일 속 "티켓에서 확인하기" 링크에 쓰는 앱 주소. 지정하지 않으면 지금 열려 있는 주소를 쓴다.
export function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || (typeof window === "undefined" ? "http://localhost:3000" : window.location.origin);
}
