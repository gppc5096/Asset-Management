import { describe, expect, it } from "vitest";
import {
  accountNumberOptionsFor,
  accountTypeMap,
  accountTypePieData,
  brokerOptionsForCountry,
  currencyPieData,
  filterHoldings,
  listBrokers,
  positionValueByTicker,
  tickerOptionsFor,
  tickerShareByCountry,
} from "@/lib/assetStats";
import { netPositions } from "@/lib/holdings";
import { makeHolding } from "@/test/factories";

const H = [
  makeHolding({ id: "1", ticker: "삼성", country: "KOR", broker: "A증권", accountNumber: "111", accountType: "일반계좌", date: "2026-08-01", quantity: 10, unitPrice: 70000 }),
  makeHolding({ id: "2", ticker: "카카오", country: "KOR", broker: "A증권", accountNumber: "112", accountType: "ISA", date: "2026-09-01", quantity: 4, unitPrice: 50000 }),
  makeHolding({ id: "3", ticker: "VOO", country: "USA", broker: "B증권", accountNumber: "222", accountType: "ISA", date: "2026-07-01", quantity: 3, unitPrice: 400 }),
  makeHolding({ id: "4", ticker: "QQQ", country: "USA", broker: "", accountNumber: "", accountType: "일반계좌", date: "2026-06-01", quantity: 1, unitPrice: 300 }),
];

describe("옵션 목록", () => {
  it("listBrokers: 빈 증권사 제외, 중복 제거", () => {
    expect(listBrokers(H)).toEqual(["A증권", "B증권"]);
    expect(listBrokers([])).toEqual([]);
  });

  it("국가 → 증권사 → 종목/계좌번호 계단식 옵션", () => {
    expect(brokerOptionsForCountry(H, "KOR")).toEqual(["A증권"]);
    expect(brokerOptionsForCountry(H, "USA")).toEqual(["B증권"]); // 빈 증권사 제외
    expect(tickerOptionsFor(H, "KOR", "")).toEqual(["삼성", "카카오"]); // 증권사 미선택 → 국가 전체
    expect(tickerOptionsFor(H, "USA", "B증권")).toEqual(["VOO"]);
    expect(accountNumberOptionsFor(H, "KOR", "A증권")).toEqual(["111", "112"]);
    expect(accountNumberOptionsFor(H, "USA", "")).toEqual(["222"]); // 빈 계좌번호 제외
  });

  it("accountTypeMap: 계좌번호 → 계좌유형, 같은 번호면 나중 항목이 우선", () => {
    const m = accountTypeMap([
      makeHolding({ accountNumber: "9", accountType: "일반계좌" }),
      makeHolding({ accountNumber: "9", accountType: "ISA" }),
    ]);
    expect(m.get("9")).toBe("ISA");
    expect(accountTypeMap(H).get("222")).toBe("ISA");
  });
});

describe("filterHoldings", () => {
  it("'전체'는 제한 없음, 최신 거래일 순 정렬", () => {
    const out = filterHoldings(H, { accountType: "전체", broker: "전체", search: "" });
    expect(out.map((h) => h.id)).toEqual(["2", "1", "3", "4"]);
  });

  it("계좌유형·증권사·검색어를 모두 만족해야 포함(검색은 대소문자 무시)", () => {
    expect(filterHoldings(H, { accountType: "ISA", broker: "전체", search: "" }).map((h) => h.id)).toEqual(["2", "3"]);
    expect(filterHoldings(H, { accountType: "ISA", broker: "B증권", search: "" }).map((h) => h.id)).toEqual(["3"]);
    expect(filterHoldings(H, { accountType: "전체", broker: "전체", search: "voo" }).map((h) => h.id)).toEqual(["3"]);
    expect(filterHoldings(H, { accountType: "ISA", broker: "A증권", search: "voo" })).toEqual([]);
  });

  it("원본 배열을 변경하지 않는다", () => {
    const copy = H.map((h) => h.id);
    filterHoldings(H, { accountType: "전체", broker: "전체", search: "" });
    expect(H.map((h) => h.id)).toEqual(copy);
  });
});

describe("차트 데이터", () => {
  const positions = netPositions(H);

  it("currencyPieData: KRW/USD(환산) 두 조각", () => {
    expect(currencyPieData({ krwAssets: 100, usdAssetsKrw: 250 })).toEqual([
      { name: "KRW 자산", value: 100 },
      { name: "USD 자산 (KRW환산)", value: 250 },
    ]);
  });

  it("accountTypePieData: 계좌유형별 평가금액 합", () => {
    expect(accountTypePieData(positions)).toEqual([
      { name: "일반계좌", value: 10 * 70000 + 1 * 300 },
      { name: "ISA", value: 4 * 50000 + 3 * 400 },
    ]);
    expect(accountTypePieData([])).toEqual([]);
  });

  it("tickerShareByCountry: KOR은 krw, 그 외는 usd로 순보유수량 합산", () => {
    expect(tickerShareByCountry(positions)).toEqual({
      krw: { 삼성: 10, 카카오: 4 },
      usd: { VOO: 3, QQQ: 1 },
    });
  });
});

describe("positionValueByTicker", () => {
  it("같은 종목을 여러 계좌에 보유하면 한 항목으로 합산하고 평가금액 큰 순으로 정렬", () => {
    const positions = netPositions([
      makeHolding({ id: "a", ticker: "QQQM", country: "USA", accountNumber: "111", accountType: "ISA", date: "2026-08-01", quantity: 10, unitPrice: 200 }),
      makeHolding({ id: "b", ticker: "QQQM", country: "USA", accountNumber: "222", accountType: "일반계좌", date: "2026-08-02", quantity: 5, unitPrice: 210 }),
      makeHolding({ id: "c", ticker: "SMH", country: "USA", accountNumber: "111", accountType: "ISA", date: "2026-08-03", quantity: 1, unitPrice: 300 }),
      makeHolding({ id: "d", ticker: "삼성", country: "KOR", accountNumber: "333", accountType: "일반계좌", date: "2026-08-04", quantity: 100, unitPrice: 70000 }),
    ]);
    expect(positions.filter((p) => p.ticker === "QQQM")).toHaveLength(2); // 계좌별로는 둘로 나뉜다
    // 환율 1,000: 해외 종목은 달러 평가금액 × 환율로 원화 환산해 합산
    expect(positionValueByTicker(positions, 1000)).toEqual([
      { ticker: "삼성", value: 7_000_000 },
      { ticker: "QQQM", value: (10 * 200 + 5 * 210) * 1000 }, // 3,050,000
      { ticker: "SMH", value: 300 * 1000 },
    ]);
  });

  it("해외 종목이 원화 종목과 같은 기준으로 비교된다(환산 전에는 1,000배 이상 작게 보이던 문제)", () => {
    const positions = netPositions([
      makeHolding({ id: "k", ticker: "삼성", country: "KOR", accountNumber: "1", date: "2026-08-01", quantity: 10, unitPrice: 70000 }), // 700,000원
      makeHolding({ id: "u", ticker: "VOO", country: "USA", accountNumber: "2", date: "2026-08-01", quantity: 2, unitPrice: 400 }), // $800
    ]);
    const [first, second] = positionValueByTicker(positions, 1400);
    expect(first).toEqual({ ticker: "VOO", value: 1_120_000 }); // $800 × 1,400 > 700,000원
    expect(second).toEqual({ ticker: "삼성", value: 700_000 });
  });

  it("환율이 없거나 올바르지 않으면 해외 종목은 0원으로 처리(요약 카드와 동일)", () => {
    const positions = netPositions([
      makeHolding({ id: "u", ticker: "VOO", country: "USA", accountNumber: "2", date: "2026-08-01", quantity: 2, unitPrice: 400 }),
    ]);
    for (const rate of [0, -1, NaN]) {
      expect(positionValueByTicker(positions, rate)).toEqual([{ ticker: "VOO", value: 0 }]);
    }
  });

  it("보유 종목이 없으면 빈 배열", () => {
    expect(positionValueByTicker([], 1400)).toEqual([]);
  });
});
