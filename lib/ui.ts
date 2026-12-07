// globals.css의 한 단 레이아웃 기준(760px)과 같아야 한다
export const isNarrow = () => window.matchMedia("(max-width: 760px)").matches;

// 요소를 화면 위로 스크롤한다. 상단 고정 헤더 높이만큼 띄워서 헤더에 가려지지 않게 한다.
export function scrollToEl(el: HTMLElement | null, smooth = true) {
  if (!el) return;
  const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - header - 12, behavior: smooth ? "smooth" : "auto" });
}
