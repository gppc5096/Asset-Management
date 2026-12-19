import { describe, it, expect } from "vitest";
import {
  applyTickerRenames,
  canonicalTickerName,
  normalizeTickerName,
  planTickerRenames,
} from "@/lib/tickerMaster";

const STD = "KODEX 200타겟위클리커버드콜(월중)";

describe("tickerMaster", () => {
  it("대소문자·공백 차이, 알려진 변형(오타 포함), 종목코드를 표준명으로 매핑", () => {
    for (const v of [
      "kodex 200타겟위클리커버드콜(월중)", // 특별·비과세계좌 표기
      "KODEX 200타겟위클리카버드콜", // 일반계좌 오타
      "KODEX 200타겟위클리커버드콜", // 자산관리 표기
      " KODEX  200타겟위클리커버드콜(월중) ",
      "498400",
    ]) {
      expect(canonicalTickerName(v)).toBe(STD);
    }
    expect(canonicalTickerName("tiger 배당커버드콜액티브(월초)")).toBe("Tiger 배당커버드콜액티브(월초)");
    expect(canonicalTickerName("472150")).toBe("Tiger 배당커버드콜액티브(월초)");
  });

  it("472150: Tiger/TIGER 대소문자 표기와 (월초) 누락 표기를 모두 표준명으로 통일", () => {
    const STD_TIGER = "Tiger 배당커버드콜액티브(월초)";
    for (const v of [
      "Tiger 배당커버드콜액티브(월초)", // 이미 표준명
      "TIGER 배당커버드콜액티브(월초)", // 대문자 표기
      "TIGER 배당커버드콜액티브", // 자산관리 표기((월초) 없음)
      "tiger배당커버드콜액티브(월초)", // 공백 없는 소문자
    ]) {
      expect(canonicalTickerName(v)).toBe(STD_TIGER);
    }
    // (월중)은 다른 지급주기 상품이므로 같은 종목으로 취급하지 않는다
    expect(canonicalTickerName("TIGER 배당커버드콜액티브(월중)")).toBeNull();
  });

  it("마스터에 없는 종목은 건드리지 않는다", () => {
    expect(canonicalTickerName("삼성전자")).toBeNull();
    expect(normalizeTickerName("삼성전자")).toBe("삼성전자");
    // 괄호 표기는 의미가 있으므로 다른 종목으로 취급
    expect(canonicalTickerName("KODEX 200타겟위클리커버드콜(월초)")).toBeNull();
  });

  it("planTickerRenames: 표준명과 다른 표기만 건수와 함께 모은다", () => {
    const items = [
      { ticker: "kodex 200타겟위클리커버드콜(월중)" },
      { ticker: "kodex 200타겟위클리커버드콜(월중)" },
      { ticker: STD }, // 이미 표준명
      { ticker: "삼성전자" }, // 마스터에 없음
      { ticker: "KODEX 200타겟위클리카버드콜" },
    ];
    expect(planTickerRenames(items)).toEqual([
      { from: "kodex 200타겟위클리커버드콜(월중)", to: STD, count: 2 },
      { from: "KODEX 200타겟위클리카버드콜", to: STD, count: 1 },
    ]);
    expect(planTickerRenames([{ ticker: STD }, { ticker: "삼성전자" }])).toEqual([]);
  });

  it("applyTickerRenames: 종목명만 바꾸고 나머지 필드·원본 배열은 그대로", () => {
    const original = [
      { id: "1", ticker: "KODEX 200타겟위클리카버드콜", quantity: 10 },
      { id: "2", ticker: "삼성전자", quantity: 5 },
    ];
    const out = applyTickerRenames(original);
    expect(out).toEqual([
      { id: "1", ticker: STD, quantity: 10 },
      { id: "2", ticker: "삼성전자", quantity: 5 },
    ]);
    expect(original[0].ticker).toBe("KODEX 200타겟위클리카버드콜");
    expect(out[1]).toBe(original[1]);
  });
});
