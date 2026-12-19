/**
 * 여러 문서의 갱신 시각(ISO 문자열) 중 가장 최근 값을 돌려준다.
 * 값이 없거나 해석할 수 없거나 에포크(1970, "아직 저장된 적 없음"의 기본값)인 항목은 무시한다.
 * 유효한 값이 하나도 없으면 null.
 */
export function latestTimestamp(values: readonly (string | null | undefined)[]): string | null {
  let best: { ms: number; iso: string } | null = null;
  for (const v of values) {
    if (!v) continue;
    const ms = Date.parse(v);
    if (!Number.isFinite(ms) || ms <= 0) continue;
    if (!best || ms > best.ms) best = { ms, iso: v };
  }
  return best?.iso ?? null;
}
