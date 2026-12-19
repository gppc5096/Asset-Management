/**
 * 종목 마스터: 종목코드 → 표준 종목명. 화면마다 표기가 갈리는 것을 막는 기준표.
 * aliases에는 기존 데이터에 실제로 들어 있던 변형(오타·접미사 누락 등)을 적는다.
 * 대소문자·공백 차이는 비교할 때 무시하므로 aliases에 적지 않아도 된다.
 */
export type TickerMasterEntry = {
  code: string;
  name: string;
  aliases?: readonly string[];
};

export const TICKER_MASTER: readonly TickerMasterEntry[] = [
  {
    code: "498400",
    name: "KODEX 200타겟위클리커버드콜(월중)",
    aliases: ["KODEX 200타겟위클리커버드콜", "KODEX 200타겟위클리카버드콜"],
  },
  {
    code: "472150",
    name: "Tiger 배당커버드콜액티브(월초)",
    aliases: ["Tiger 배당커버드콜액티브"],
  },
];

/** 대소문자·공백 차이를 무시하는 비교 키. 괄호 표기(월중/월초)는 의미가 있어 그대로 둔다. */
function tickerKey(name: string): string {
  return name.normalize("NFC").toLowerCase().replace(/\s+/g, "");
}

function buildLookup(master: readonly TickerMasterEntry[]): Map<string, TickerMasterEntry> {
  const lookup = new Map<string, TickerMasterEntry>();
  for (const entry of master) {
    for (const variant of [entry.name, entry.code, ...(entry.aliases ?? [])]) {
      lookup.set(tickerKey(variant), entry);
    }
  }
  return lookup;
}

const LOOKUP = buildLookup(TICKER_MASTER);

/** 마스터에 있는 종목이면 표준 종목명을, 없으면 null. 종목코드만 입력해도 표준명을 돌려준다. */
export function canonicalTickerName(name: string): string | null {
  return LOOKUP.get(tickerKey(name.trim()))?.name ?? null;
}

/** 입력값을 표준명으로 보정. 마스터에 없는 종목은 그대로 둔다. */
export function normalizeTickerName(name: string): string {
  return canonicalTickerName(name) ?? name;
}

export type TickerRename = { from: string; to: string; count: number };

/** 표준명과 다르게 적힌 종목명을 모아, 무엇이 몇 건 바뀌는지 미리 계산한다. */
export function planTickerRenames(items: readonly { ticker: string }[]): TickerRename[] {
  const counts = new Map<string, TickerRename>();
  for (const { ticker } of items) {
    const to = canonicalTickerName(ticker);
    if (to === null || to === ticker) continue;
    const cur = counts.get(ticker);
    if (cur) cur.count += 1;
    else counts.set(ticker, { from: ticker, to, count: 1 });
  }
  return [...counts.values()];
}

/** 종목명을 표준명으로 바꾼 사본. 바뀐 항목이 없으면 같은 배열 내용을 그대로 복사해 돌려준다. */
export function applyTickerRenames<T extends { ticker: string }>(items: readonly T[]): T[] {
  return items.map((item) => {
    const to = canonicalTickerName(item.ticker);
    return to === null || to === item.ticker ? item : { ...item, ticker: to };
  });
}
