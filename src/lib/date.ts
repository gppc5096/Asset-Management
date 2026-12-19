/** 로컬(KST) 기준 YYYY-MM-DD. toISOString()은 UTC라 자정 근처에 하루가 밀린다. */
export function localDateString(d = new Date()) {
  return d.toLocaleDateString("sv-SE");
}

/** 로컬 기준 달력상 지난달 키 (YYYY-MM). */
export function previousMonthKey(d = new Date()) {
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  const y = prev.getFullYear();
  const m = String(prev.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/** 특정 일자(YYYY-MM-DD) 기준 전달 키 (YYYY-MM). */
export function previousMonthKeyFromDate(dateStr: string) {
  const y = Number(dateStr.slice(0, 4));
  const m = Number(dateStr.slice(5, 7));
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    return previousMonthKey();
  }
  const prev = new Date(y, m - 2, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * YYYY-MM-DD 문자열 날짜 기준 최신순(내림차순) 정렬 사본.
 * 같은 날짜끼리는 원래 순서를 유지한다(안정 정렬). 화면 표시와 CSV 내보내기가 같은 순서를 쓰도록 공용으로 둔다.
 */
export function sortByDateDesc<T extends { date: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
