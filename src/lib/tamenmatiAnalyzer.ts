import {
  NanikiruCandidate,
  NanikiruResult,
  ParsedHandInput,
  TamenmatiDataset,
  TamenmatiEntry,
  TamenmatiFilter,
  TamenmatiHandSize,
  TamenmatiSearchResult,
  TamenmatiSortKey,
  TamenmatiWaitBucket,
  TamenmatiWaitDetail,
} from '../types';
import { isConnectedBlock } from './suitEvaluator';

/** 1色9種（各牌0〜4枚）における枚数別の有効手牌総数 */
export const TOTAL_VALID_HANDS: Record<TamenmatiHandSize, number> = {
  4: 495,
  7: 6030,
  10: 32211,
  13: 93600,
};

export const DEFAULT_TAMENMATI_FILTER: TamenmatiFilter = {
  minWaitCount: 1,
  connectedOnly: false,
  includeTiles: [],
  excludeTiles: [],
  requiredWaits: [],
};

export const TAMENMATI_EXAMPLES: Record<
  TamenmatiHandSize,
  { label: string; digits: string }[]
> = {
  4: [
    { label: '2345 (2-5待)', digits: '2345' },
    { label: '3345 (3-6待)', digits: '3345' },
    { label: '2344 (1-4待)', digits: '2344' },
  ],
  7: [
    { label: '2223456 (5面)', digits: '2223456' },
    { label: '3334567 (5面)', digits: '3334567' },
    { label: '2333456 (4面)', digits: '2333456' },
    { label: '22223456 (何切る)', digits: '22223456' },
  ],
  10: [
    { label: '2223456777 (8面)', digits: '2223456777' },
    { label: '2223456788 (3面)', digits: '2223456788' },
    { label: '2223456789 (3面)', digits: '2223456789' },
  ],
  13: [
    { label: '1112345678999 (九蓮9面)', digits: '1112345678999' },
    { label: '2223456788899', digits: '2223456788899' },
    { label: '1122445577889 (七対子)', digits: '1122445577889' },
    { label: '11123456789995 (何切る)', digits: '11123456789995' },
  ],
};

/** 16種面子（0..8: 刻子, 9..15: 順子）の牌インデックス構成 */
const MELDS: readonly (readonly number[])[] = [
  [0, 0, 0],
  [1, 1, 1],
  [2, 2, 2],
  [3, 3, 3],
  [4, 4, 4],
  [5, 5, 5],
  [6, 6, 6],
  [7, 7, 7],
  [8, 8, 8],
  [0, 1, 2],
  [1, 2, 3],
  [2, 3, 4],
  [3, 4, 5],
  [4, 5, 6],
  [5, 6, 7],
  [6, 7, 8],
];

const datasetCache = new Map<string, TamenmatiDataset>();

export function clearTamenmatiCache(): void {
  datasetCache.clear();
}

export function packCounts(counts: number[]): number {
  let key = 0;
  for (let i = 0; i < 9; i++) {
    key |= (counts[i] & 7) << (i * 3);
  }
  return key;
}

export function unpackKey(key: number): number[] {
  const counts = new Array<number>(9);
  for (let i = 0; i < 9; i++) {
    counts[i] = (key >> (i * 3)) & 7;
  }
  return counts;
}

const REPEAT_DIGIT: readonly (readonly string[])[] = [
  ['', '1', '11', '111', '1111'],
  ['', '2', '22', '222', '2222'],
  ['', '3', '33', '333', '3333'],
  ['', '4', '44', '444', '4444'],
  ['', '5', '55', '555', '5555'],
  ['', '6', '66', '666', '6666'],
  ['', '7', '77', '777', '7777'],
  ['', '8', '88', '888', '8888'],
  ['', '9', '99', '999', '9999'],
];

export function countsToDigits(counts: number[]): string {
  return (
    REPEAT_DIGIT[0][counts[0]] +
    REPEAT_DIGIT[1][counts[1]] +
    REPEAT_DIGIT[2][counts[2]] +
    REPEAT_DIGIT[3][counts[3]] +
    REPEAT_DIGIT[4][counts[4]] +
    REPEAT_DIGIT[5][counts[5]] +
    REPEAT_DIGIT[6][counts[6]] +
    REPEAT_DIGIT[7][counts[7]] +
    REPEAT_DIGIT[8][counts[8]]
  );
}

function sumCountsArray(counts: number[]): number {
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += counts[i];
  }
  return sum;
}

function validateAgariInput(counts: number[]): number | null {
  if (counts.length !== 9) return null;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const c = counts[i];
    if (!Number.isInteger(c) || c < 0 || c > 4) return null;
    sum += c;
  }
  if (sum !== 2 && sum !== 5 && sum !== 8 && sum !== 11 && sum !== 14) {
    return null;
  }
  return sum;
}

function canDecomposeAllMelds(counts: number[]): boolean {
  const w = counts.slice();
  for (let i = 0; i < 9; i++) {
    const rem = w[i] % 3;
    if (rem > 0) {
      if (i > 6 || w[i + 1] < rem || w[i + 2] < rem) {
        return false;
      }
      w[i + 1] -= rem;
      w[i + 2] -= rem;
    }
  }
  return true;
}

/**
 * 1色七対子（相異なる7種の対子、4枚使い2対子は不可）の和了判定
 */
export function isChiitoitsuAgari(counts: number[]): boolean {
  if (counts.length !== 9) return false;
  let pairCount = 0;
  for (let i = 0; i < 9; i++) {
    const c = counts[i];
    if (c === 2) {
      pairCount += 1;
    } else if (c !== 0) {
      return false;
    }
  }
  return pairCount === 7;
}

/**
 * 1色（3n+2枚: 2, 5, 8, 11, 14枚）の和了判定
 */
export function isAgari1Suit(
  counts: number[],
  includeChiitoitsu = false
): boolean {
  const sum = validateAgariInput(counts);
  if (sum === null) return false;

  if (includeChiitoitsu && sum === 14 && isChiitoitsuAgari(counts)) {
    return true;
  }

  for (let h = 0; h < 9; h++) {
    if (counts[h] >= 2) {
      counts[h] -= 2;
      const ok = canDecomposeAllMelds(counts);
      counts[h] += 2;
      if (ok) return true;
    }
  }
  return false;
}

function generateMeldKeySet(targetM: number): Set<number> {
  const meldKeys = new Set<number>();
  const counts = new Array<number>(9).fill(0);

  function dfs(startIdx: number, depth: number): void {
    if (depth === targetM) {
      meldKeys.add(packCounts(counts));
      return;
    }
    for (let m = startIdx; m < MELDS.length; m++) {
      const meld = MELDS[m];
      counts[meld[0]] += 1;
      counts[meld[1]] += 1;
      counts[meld[2]] += 1;
      if (
        counts[meld[0]] <= 4 &&
        counts[meld[1]] <= 4 &&
        counts[meld[2]] <= 4
      ) {
        dfs(m, depth + 1);
      }
      counts[meld[0]] -= 1;
      counts[meld[1]] -= 1;
      counts[meld[2]] -= 1;
    }
  }

  dfs(0, 0);
  return meldKeys;
}

function generateChiitoitsuWaitMap(): Map<number, number> {
  const waitMap = new Map<number, number>();
  const counts = new Array<number>(9).fill(0);

  function dfs(startIdx: number, depth: number): void {
    if (depth === 7) {
      const agariKey = packCounts(counts);
      for (let w = 0; w < 9; w++) {
        if (counts[w] === 2) {
          const tKey = agariKey - (1 << (w * 3));
          waitMap.set(tKey, (waitMap.get(tKey) ?? 0) | (1 << w));
        }
      }
      return;
    }
    const maxStart = 9 - (7 - depth);
    for (let i = startIdx; i <= maxStart; i++) {
      counts[i] = 2;
      dfs(i + 1, depth + 1);
      counts[i] = 0;
    }
  }

  dfs(0, 0);
  return waitMap;
}

function compareDigits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * 和了形逆算により、指定枚数の全聴牌形データセットを生成する
 */
export function buildTamenmatiDataset(
  handSize: TamenmatiHandSize,
  includeChiitoitsu = false
): TamenmatiDataset {
  const effectiveChiitoi = handSize === 13 && includeChiitoitsu;
  const targetM = (handSize - 1) / 3;

  const meldKeys = generateMeldKeySet(targetM);
  const standardAgariSet = new Set<number>();

  for (const mKey of meldKeys) {
    for (let h = 0; h < 9; h++) {
      const countH = (mKey >> (h * 3)) & 7;
      if (countH <= 2) {
        standardAgariSet.add(mKey + (2 << (h * 3)));
      }
    }
  }

  const standardWaitMap = new Map<number, number>();
  for (const agariKey of standardAgariSet) {
    for (let w = 0; w < 9; w++) {
      if (((agariKey >> (w * 3)) & 7) > 0) {
        const tKey = agariKey - (1 << (w * 3));
        standardWaitMap.set(tKey, (standardWaitMap.get(tKey) ?? 0) | (1 << w));
      }
    }
  }

  const chiitoiWaitMap = effectiveChiitoi ? generateChiitoitsuWaitMap() : null;

  const entries: TamenmatiEntry[] = [];
  let maxTotalWaitTiles = 0;
  let maxWaitCount = 0;

  const appendEntry = (
    key: number,
    standardMask: number,
    chiitoiMask: number
  ): void => {
    const waitMask = standardMask | chiitoiMask;
    if (waitMask === 0) return;

    const counts = unpackKey(key);
    const waits: number[] = [];
    const waitDetails: TamenmatiWaitDetail[] = [];
    let totalWaitTiles = 0;

    for (let w = 0; w < 9; w++) {
      if ((waitMask & (1 << w)) !== 0) {
        const tile = w + 1;
        const remaining = 4 - counts[w];
        waits.push(tile);
        waitDetails.push({ tile, remaining });
        totalWaitTiles += remaining;
      }
    }

    const waitCount = waits.length;
    if (totalWaitTiles > maxTotalWaitTiles) maxTotalWaitTiles = totalWaitTiles;
    if (waitCount > maxWaitCount) maxWaitCount = waitCount;

    entries.push({
      key,
      handDigits: countsToDigits(counts),
      counts,
      waits,
      waitMask,
      waitDetails,
      waitCount,
      totalWaitTiles,
      isConnected: isConnectedBlock(counts),
      hasChiitoitsuWait: chiitoiMask !== 0,
      isChiitoitsuOnly: standardMask === 0 && chiitoiMask !== 0,
      rankByTiles: 0,
      rankByTypes: 0,
    });
  };

  for (const [key, standardMask] of standardWaitMap) {
    const chiitoiMask = chiitoiWaitMap ? (chiitoiWaitMap.get(key) ?? 0) : 0;
    appendEntry(key, standardMask, chiitoiMask);
  }

  if (chiitoiWaitMap) {
    for (const [key, chiitoiMask] of chiitoiWaitMap) {
      if (!standardWaitMap.has(key)) {
        appendEntry(key, 0, chiitoiMask);
      }
    }
  }

  // 待ち種類数順位（waitCount降順 -> totalWaitTiles降順、同率同順位）を O(N) バケット累積和で算出
  const TYPE_STRIDE = 36;
  const typeBucketCounts = new Int32Array(10 * TYPE_STRIDE);
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    typeBucketCounts[e.waitCount * TYPE_STRIDE + e.totalWaitTiles] += 1;
  }
  const typeRankTable = new Int32Array(10 * TYPE_STRIDE);
  let cumulativeRank = 1;
  for (let w = 9; w >= 1; w--) {
    const base = w * TYPE_STRIDE;
    for (let t = TYPE_STRIDE - 1; t >= 1; t--) {
      const cnt = typeBucketCounts[base + t];
      if (cnt > 0) {
        typeRankTable[base + t] = cumulativeRank;
        cumulativeRank += cnt;
      }
    }
  }
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    e.rankByTypes = typeRankTable[e.waitCount * TYPE_STRIDE + e.totalWaitTiles];
  }

  // デフォルト順＆待ち枚数順位（totalWaitTiles降順 -> waitCount降順 -> handDigits昇順）
  entries.sort(
    (a, b) =>
      b.totalWaitTiles - a.totalWaitTiles ||
      b.waitCount - a.waitCount ||
      compareDigits(a.handDigits, b.handDigits)
  );
  for (let i = 0; i < entries.length; i++) {
    if (
      i > 0 &&
      entries[i].totalWaitTiles === entries[i - 1].totalWaitTiles &&
      entries[i].waitCount === entries[i - 1].waitCount
    ) {
      entries[i].rankByTiles = entries[i - 1].rankByTiles;
    } else {
      entries[i].rankByTiles = i + 1;
    }
  }

  const entryByDigits = new Map<string, TamenmatiEntry>();
  for (const entry of entries) {
    entryByDigits.set(entry.handDigits, entry);
  }

  return {
    handSize,
    includeChiitoitsu: effectiveChiitoi,
    totalValidHands: TOTAL_VALID_HANDS[handSize],
    entries,
    entryByDigits,
    maxTotalWaitTiles,
    maxWaitCount,
  };
}

/**
 * キャッシュ付きデータセット取得
 */
export function getTamenmatiDataset(
  handSize: TamenmatiHandSize,
  includeChiitoitsu = false
): TamenmatiDataset {
  const effectiveChiitoi = handSize === 13 && includeChiitoitsu;
  const cacheKey = `${handSize}:${effectiveChiitoi ? 1 : 0}`;
  const cached = datasetCache.get(cacheKey);
  if (cached) return cached;

  const built = buildTamenmatiDataset(handSize, effectiveChiitoi);
  datasetCache.set(cacheKey, built);
  return built;
}

/**
 * 単体の聴牌形（4/7/10/13枚）を評価し、該当エントリーまたは null を返す
 */
export function evaluateTenpaiHand(
  counts: number[],
  includeChiitoitsu = false
): TamenmatiEntry | null {
  if (counts.length !== 9) return null;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const c = counts[i];
    if (!Number.isInteger(c) || c < 0 || c > 4) return null;
    sum += c;
  }
  if (sum !== 4 && sum !== 7 && sum !== 10 && sum !== 13) return null;
  const dataset = getTamenmatiDataset(sum, includeChiitoitsu);
  return dataset.entryByDigits.get(countsToDigits(counts)) ?? null;
}

/**
 * 入力文字列を正規化・検証し、検索(4/7/10/13枚)または何切る(5/8/11/14枚)へ分類する
 */
export function parseHandInput(raw: string): ParsedHandInput {
  const halfWidth = raw.replace(/[０-９]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  );
  const cleaned = halfWidth.replace(/[\s\-_mMpPsS萬筒索,，、]/g, '');

  if (cleaned.length === 0) {
    return { kind: 'empty' };
  }

  if (!/^[1-9]+$/.test(cleaned)) {
    return {
      kind: 'invalid',
      message: '1〜9の数字（空白・m/p/s可）のみ入力してください',
    };
  }

  const counts = new Array<number>(9).fill(0);
  for (const ch of cleaned) {
    const idx = Number(ch) - 1;
    counts[idx] += 1;
    if (counts[idx] > 4) {
      return {
        kind: 'invalid',
        message: `同じ牌（${ch}）は4枚までです`,
      };
    }
  }

  const len = cleaned.length;
  const handDigits = countsToDigits(counts);

  if (len === 4 || len === 7 || len === 10 || len === 13) {
    return {
      kind: 'tenpai',
      handSize: len,
      handDigits,
      counts,
    };
  }

  if (len === 5 || len === 8 || len === 11 || len === 14) {
    return {
      kind: 'nanikiru',
      handSize: len,
      targetHandSize: (len - 1) as TamenmatiHandSize,
      handDigits,
      counts,
    };
  }

  return {
    kind: 'invalid',
    message: `現在${len}枚です。4・7・10・13枚（検索）または5・8・11・14枚（何切る）を入力してください`,
  };
}

/**
 * 4/7/10/13枚の手牌検索
 */
export function searchTamenmatiHand(
  counts: number[],
  includeChiitoitsu = false
): TamenmatiSearchResult {
  const sum = sumCountsArray(counts) as TamenmatiHandSize;
  const effectiveChiitoi = sum === 13 && includeChiitoitsu;
  const dataset = getTamenmatiDataset(sum, effectiveChiitoi);
  const handDigits = countsToDigits(counts);
  return {
    handSize: sum,
    handDigits,
    counts: counts.slice(),
    entry: dataset.entryByDigits.get(handDigits) ?? null,
    totalTenpaiCount: dataset.entries.length,
    includeChiitoitsu: effectiveChiitoi,
  };
}

/**
 * 5/8/11/14枚入力時の何切る（打牌ごとの待ち・実質枚数・フリテン比較）を評価する
 */
export function evaluateNanikiru(
  counts: number[],
  includeChiitoitsu = false
): NanikiruResult {
  const handSize = sumCountsArray(counts) as 5 | 8 | 11 | 14;
  const targetHandSize = (handSize - 1) as TamenmatiHandSize;
  const effectiveChiitoi = targetHandSize === 13 && includeChiitoitsu;
  const dataset = getTamenmatiDataset(targetHandSize, effectiveChiitoi);

  const isAlreadyChiitoitsu =
    handSize === 14 && effectiveChiitoi && isChiitoitsuAgari(counts);
  const isAlreadyAgari = isAgari1Suit(counts, effectiveChiitoi);

  const candidates: NanikiruCandidate[] = [];

  for (let i = 0; i < 9; i++) {
    if (counts[i] <= 0) continue;
    const discardTile = i + 1;
    const afterCounts = counts.slice();
    afterCounts[i] -= 1;
    const afterDigits = countsToDigits(afterCounts);
    const entry = dataset.entryByDigits.get(afterDigits) ?? null;

    if (!entry) {
      candidates.push({
        discardTile,
        afterDigits,
        afterCounts,
        isTenpai: false,
        waits: [],
        waitDetails: [],
        waitCount: 0,
        effectiveWaitTiles: 0,
        shapeTotalWaitTiles: 0,
        isFuriten: false,
        isChiitoitsuOnly: false,
        hasChiitoitsuWait: false,
        rankByTiles: null,
      });
      continue;
    }

    const waitDetails: TamenmatiWaitDetail[] = [];
    let effectiveWaitTiles = 0;
    for (const w of entry.waits) {
      // 切牌自身も河に見えているため、元手牌枚数 counts[w - 1] を4から引く
      const remaining = Math.max(0, 4 - counts[w - 1]);
      waitDetails.push({ tile: w, remaining });
      effectiveWaitTiles += remaining;
    }

    candidates.push({
      discardTile,
      afterDigits,
      afterCounts,
      isTenpai: true,
      waits: entry.waits,
      waitDetails,
      waitCount: entry.waitCount,
      effectiveWaitTiles,
      shapeTotalWaitTiles: entry.totalWaitTiles,
      isFuriten: entry.waits.includes(discardTile),
      isChiitoitsuOnly: entry.isChiitoitsuOnly,
      hasChiitoitsuWait: entry.hasChiitoitsuWait,
      rankByTiles: entry.rankByTiles,
    });
  }

  candidates.sort((a, b) => {
    if (a.isTenpai !== b.isTenpai) return a.isTenpai ? -1 : 1;
    if (b.effectiveWaitTiles !== a.effectiveWaitTiles) {
      return b.effectiveWaitTiles - a.effectiveWaitTiles;
    }
    if (b.waitCount !== a.waitCount) return b.waitCount - a.waitCount;
    if (a.isFuriten !== b.isFuriten) return a.isFuriten ? 1 : -1;
    return a.discardTile - b.discardTile;
  });

  return {
    handSize,
    targetHandSize,
    handDigits: countsToDigits(counts),
    counts: counts.slice(),
    isAlreadyAgari,
    isAlreadyChiitoitsu,
    candidates,
    includeChiitoitsu: effectiveChiitoi,
  };
}

/**
 * フィルター・ソート適用
 */
export function filterAndSortTamenmati(
  entries: TamenmatiEntry[],
  filter: TamenmatiFilter,
  sortKey: TamenmatiSortKey
): TamenmatiEntry[] {
  let reqWaitsMask = 0;
  for (const w of filter.requiredWaits) {
    if (w >= 1 && w <= 9) {
      reqWaitsMask |= 1 << (w - 1);
    }
  }

  const filtered = entries.filter((entry) => {
    if (entry.waitCount < filter.minWaitCount) return false;
    if (filter.connectedOnly && !entry.isConnected) return false;

    for (const t of filter.includeTiles) {
      if (entry.counts[t - 1] <= 0) return false;
    }
    for (const t of filter.excludeTiles) {
      if (entry.counts[t - 1] > 0) return false;
    }
    if (reqWaitsMask !== 0 && (entry.waitMask & reqWaitsMask) !== reqWaitsMask) {
      return false;
    }
    return true;
  });

  if (sortKey === 'tiles_desc') {
    // entries 自体はすでに tiles_desc で並んでいる
    return filtered;
  }

  const sorted = filtered.slice();
  if (sortKey === 'types_desc') {
    sorted.sort(
      (a, b) =>
        b.waitCount - a.waitCount ||
        b.totalWaitTiles - a.totalWaitTiles ||
        compareDigits(a.handDigits, b.handDigits)
    );
  } else {
    sorted.sort((a, b) => compareDigits(a.handDigits, b.handDigits));
  }
  return sorted;
}

/**
 * 待ち種類数（1〜9面）ごとの分布集計
 */
export function computeWaitCountDistribution(
  entries: TamenmatiEntry[]
): TamenmatiWaitBucket[] {
  const countsByWait = new Map<number, number>();
  for (const e of entries) {
    countsByWait.set(e.waitCount, (countsByWait.get(e.waitCount) ?? 0) + 1);
  }
  return Array.from(countsByWait.entries())
    .map(([waitCount, shapeCount]) => ({ waitCount, shapeCount }))
    .sort((a, b) => a.waitCount - b.waitCount);
}
