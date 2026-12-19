import { describe, it, expect } from "vitest";
import { latestTimestamp } from "@/lib/lastUpdated";

describe("latestTimestamp", () => {
  it("여러 시각 중 가장 최근 값을 원본 문자열 그대로 돌려준다", () => {
    expect(
      latestTimestamp([
        "2026-07-20T00:00:00.000Z",
        "2026-12-18T09:30:00.000Z",
        "2026-10-02T00:00:00.000Z",
      ])
    ).toBe("2026-12-18T09:30:00.000Z");
  });

  it("없음·빈 값·해석 불가·에포크(저장된 적 없음)는 무시하고, 전부 그렇다면 null", () => {
    expect(
      latestTimestamp([null, undefined, "", "not-a-date", new Date(0).toISOString(), "2026-10-02T00:00:00.000Z"])
    ).toBe("2026-10-02T00:00:00.000Z");
    expect(latestTimestamp([null, undefined, new Date(0).toISOString()])).toBeNull();
    expect(latestTimestamp([])).toBeNull();
  });
});
