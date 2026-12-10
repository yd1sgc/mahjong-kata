import { NumericSuit, WaitCategory } from '../types';

/**
 * counts(長さ9) から抜ける (mentsu -> 最大 tatsu) 配列を返すグローバルメモ
 */
const structureMemo = new Map<string, number[]>();

function mergeMaxTatsu(target: number[], source: number[], addMentsu: number, addTatsu: number) {
  for (let m = 0; m < source.length; m++) {
    const t = source[m];
    if (t < 0) continue;
    const nm = m + addMentsu;
    const nt = t + addTatsu;
    while (target.length <= nm) {
      target.push(-1);
    }
    if (nt > target[nm]) {
      target[nm] = nt;
    }
  }
}

/**
 * 1色の枚数配列(長さ9)から取り出せる全ての面子数・ターツ数の組み合わせを抽出する
 * 戻り値の index m に対し、達成可能な最大ターツ数 t（不可時は -1）が入る
 */
export function extractStructures(counts: number[]): number[] {
  const key = counts.join('');
  const cached = structureMemo.get(key);
  if (cached) return cached;

  let firstIdx = -1;
  for (let i = 0; i < 9; i++) {
    if (counts[i] > 0) {
      firstIdx = i;
      break;
    }
  }

  if (firstIdx === -1) {
    const base = [0];
    structureMemo.set(key, base);
    return base;
  }

  const res: number[] = [-1];
  const i = firstIdx;

  // 1. 暗刻
  if (counts[i] >= 3) {
    counts[i] -= 3;
    mergeMaxTatsu(res, extractStructures(counts), 1, 0);
    counts[i] += 3;
  }

  // 2. 順子
  if (i <= 6 && counts[i] >= 1 && counts[i + 1] >= 1 && counts[i + 2] >= 1) {
    counts[i] -= 1;
    counts[i + 1] -= 1;
    counts[i + 2] -= 1;
    mergeMaxTatsu(res, extractStructures(counts), 1, 0);
    counts[i] += 1;
    counts[i + 1] += 1;
    counts[i + 2] += 1;
  }

  // 3. 対子
  if (counts[i] >= 2) {
    counts[i] -= 2;
    mergeMaxTatsu(res, extractStructures(counts), 0, 1);
    counts[i] += 2;
  }

  // 4. 両面・辺張
  if (i <= 7 && counts[i] >= 1 && counts[i + 1] >= 1) {
    counts[i] -= 1;
    counts[i + 1] -= 1;
    mergeMaxTatsu(res, extractStructures(counts), 0, 1);
    counts[i] += 1;
    counts[i + 1] += 1;
  }

  // 5. 嵌張
  if (i <= 6 && counts[i] >= 1 && counts[i + 2] >= 1) {
    counts[i] -= 1;
    counts[i + 2] -= 1;
    mergeMaxTatsu(res, extractStructures(counts), 0, 1);
    counts[i] += 1;
    counts[i + 2] += 1;
  }

  // 6. 孤立牌として1枚スキップ
  counts[i] -= 1;
  mergeMaxTatsu(res, extractStructures(counts), 0, 0);
  counts[i] += 1;

  structureMemo.set(key, res);
  return res;
}

function getStructDeficitNoHead(counts: number[], targetM: number): number {
  const maxTatsuByM = extractStructures(counts);
  let best = targetM * 2;
  for (let m = 0; m < maxTatsuByM.length; m++) {
    const t = maxTatsuByM[m];
    if (t < 0) continue;
    const mUse = Math.min(m, targetM);
    const tUse = Math.min(t, targetM - mUse);
    const d = 2 * targetM - 2 * mUse - tUse;
    if (d < best) {
      best = d;
    }
  }
  return best;
}

export function sumCounts(counts: number[]): number {
  let s = 0;
  for (let i = 0; i < 9; i++) s += counts[i];
  return s;
}

/**
 * 固定目標 (targetM 面子 + targetP 雀頭) に対する局所シャンテン数（不足枚数下限含む）
 */
export function getLocalShanten(
  counts: number[],
  targetM: number,
  targetP: 0 | 1
): number {
  const work = [...counts];
  let dStruct: number;

  if (targetP === 0) {
    dStruct = getStructDeficitNoHead(work, targetM);
  } else {
    // 雀頭を取らない場合は +1
    dStruct = getStructDeficitNoHead(work, targetM) + 1;
    for (let i = 0; i < 9; i++) {
      if (work[i] >= 2) {
        work[i] -= 2;
        const d = getStructDeficitNoHead(work, targetM);
        if (d < dStruct) dStruct = d;
        work[i] += 2;
      }
    }
  }

  const totalTiles = sumCounts(work);
  const neededTiles = 3 * targetM + 2 * targetP;
  return Math.max(dStruct, neededTiles - totalTiles);
}

/**
 * ちょうど 3*targetM + 2*targetP 枚で目標構成を完成しているか判定する
 */
export function isCompletedHand(
  counts: number[],
  targetM: number,
  targetP: 0 | 1
): boolean {
  return (
    sumCounts(counts) === 3 * targetM + 2 * targetP &&
    getLocalShanten(counts, targetM, targetP) === 0
  );
}

export interface EffectiveTilesResult {
  tiles: { index: number; number: number; remaining: number }[];
  totalCount: number;
}

/**
 * 局所シャンテン数が1つ以上改善する有効牌と残り枚数合計を求める
 */
export function getEffectiveTiles(
  counts: number[],
  targetM: number,
  targetP: 0 | 1,
  remainingPool: number[]
): EffectiveTilesResult {
  const d0 = getLocalShanten(counts, targetM, targetP);
  const tiles: { index: number; number: number; remaining: number }[] = [];
  let totalCount = 0;

  if (d0 <= 0) {
    return { tiles, totalCount };
  }

  const work = [...counts];
  for (let i = 0; i < 9; i++) {
    const rem = remainingPool[i];
    if (rem <= 0 || work[i] >= 4) continue;
    work[i] += 1;
    const d1 = getLocalShanten(work, targetM, targetP);
    work[i] -= 1;
    if (d1 < d0) {
      tiles.push({ index: i, number: i + 1, remaining: rem });
      totalCount += rem;
    }
  }

  return { tiles, totalCount };
}

export interface FinalWaitsResult {
  waits: number[];
  remainingTotal: number;
  waitCategory: WaitCategory | null;
}

/**
 * 最終聴牌形 (3*targetM + 2*targetP - 1 枚) の待ち牌と実質残り枚数を評価する
 */
export function evaluateFinalWaits(
  counts: number[],
  targetM: number,
  targetP: 0 | 1,
  remainingPool: number[]
): FinalWaitsResult {
  const expected = 3 * targetM + 2 * targetP - 1;
  if (sumCounts(counts) !== expected) {
    return { waits: [], remainingTotal: 0, waitCategory: null };
  }

  const waits: number[] = [];
  let remainingTotal = 0;
  const work = [...counts];

  for (let i = 0; i < 9; i++) {
    if (work[i] >= 4) continue;
    work[i] += 1;
    if (isCompletedHand(work, targetM, targetP)) {
      waits.push(i + 1);
      remainingTotal += Math.max(0, remainingPool[i]);
    }
    work[i] -= 1;
  }

  if (waits.length === 0) {
    return { waits: [], remainingTotal: 0, waitCategory: null };
  }

  let waitCategory: WaitCategory;
  if (targetP === 1) {
    if (waits.length === 1) {
      waitCategory = 'pure_tanki';
    } else if (waits.length === 2 && waits.every((w) => counts[w - 1] === 2)) {
      waitCategory = 'kanchan_penchan_shabo';
    } else {
      waitCategory = 'nobetan_aryanmen';
    }
  } else {
    waitCategory = waits.length === 1 ? 'kanchan_penchan_shabo' : 'ryanmen_multi';
  }

  return { waits, remainingTotal, waitCategory };
}

export const FULL_SUIT_POOL = [4, 4, 4, 4, 4, 4, 4, 4, 4];

export interface RemovableUnit {
  unit: number[];
  tileIndices: number[];
  nextM: number;
  nextP: 0 | 1;
}

/**
 * 長さ9の配列の要素ごとの差 (a - b) を返す
 */
export function subtractCounts(a: number[], b: number[]): number[] {
  const res = new Array<number>(9);
  for (let i = 0; i < 9; i++) {
    res[i] = a[i] - b[i];
  }
  return res;
}

/**
 * 2つの数値配列が要素順も含めて完全一致するか判定する
 */
export function sameNumberArray(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * 手牌から最低必要枚数 minReq を残しつつ取り除ける完成面子・雀頭候補を列挙する
 */
export function getRemovableUnits(
  counts: number[],
  minReq: number[],
  targetM: number,
  targetP: 0 | 1
): RemovableUnit[] {
  const units: RemovableUnit[] = [];

  if (targetM >= 2) {
    for (let i = 0; i < 9; i++) {
      if (counts[i] - 3 >= minReq[i]) {
        const unit = new Array<number>(9).fill(0);
        unit[i] = 3;
        units.push({
          unit,
          tileIndices: [i],
          nextM: targetM - 1,
          nextP: targetP,
        });
      }
    }
    for (let i = 0; i <= 6; i++) {
      if (
        counts[i] - 1 >= minReq[i] &&
        counts[i + 1] - 1 >= minReq[i + 1] &&
        counts[i + 2] - 1 >= minReq[i + 2]
      ) {
        const unit = new Array<number>(9).fill(0);
        unit[i] = 1;
        unit[i + 1] = 1;
        unit[i + 2] = 1;
        units.push({
          unit,
          tileIndices: [i, i + 1, i + 2],
          nextM: targetM - 1,
          nextP: targetP,
        });
      }
    }
  }

  if (targetP === 1 && targetM >= 1) {
    for (let i = 0; i < 9; i++) {
      if (counts[i] - 2 >= minReq[i]) {
        const unit = new Array<number>(9).fill(0);
        unit[i] = 2;
        units.push({
          unit,
          tileIndices: [i],
          nextM: targetM,
          nextP: 0,
        });
      }
    }
  }

  return units;
}

/**
 * フルプール基準での有効牌インデックス (0-indexed) 一覧を返す
 */
export function getEffectiveTileIndices(
  counts: number[],
  targetM: number,
  targetP: 0 | 1
): number[] {
  return getEffectiveTiles(counts, targetM, targetP, FULL_SUIT_POOL).tiles.map(
    (t) => t.index
  );
}

/**
 * 1枚切った際に最小シャンテンを達成する全打牌候補の有効牌インデックス和集合を返す
 */
export function getAllMinShantenEffectiveIndices(
  counts: number[],
  targetM: number,
  targetP: 0 | 1
): Set<number> {
  const result = new Set<number>();
  let minShanten = Infinity;
  const cands: { shanten: number; handAfter: number[] }[] = [];

  for (let x = 0; x < 9; x++) {
    if (counts[x] <= 0) continue;
    const cand = [...counts];
    cand[x] -= 1;
    const d = getLocalShanten(cand, targetM, targetP);
    if (d < minShanten) minShanten = d;
    cands.push({ shanten: d, handAfter: cand });
  }

  for (const c of cands) {
    if (c.shanten !== minShanten) continue;
    for (const idx of getEffectiveTileIndices(c.handAfter, targetM, targetP)) {
      result.add(idx);
    }
  }

  return result;
}

/**
 * 1枚切った際に聴牌となる全打牌候補の最終待ちインデックス (0-indexed) 和集合を返す
 */
export function getAllTenpaiWaitIndices(
  counts: number[],
  targetM: number,
  targetP: 0 | 1
): Set<number> {
  const result = new Set<number>();
  for (let x = 0; x < 9; x++) {
    if (counts[x] <= 0) continue;
    const cand = [...counts];
    cand[x] -= 1;
    const fw = evaluateFinalWaits(cand, targetM, targetP, FULL_SUIT_POOL);
    for (const w of fw.waits) {
      result.add(w - 1);
    }
  }
  return result;
}

/**
 * 指定牌(0-indexed)が同色の他種牌と距離2以内に連結しているか判定する
 */
export function isRelatedTile(counts: number[], tileIndex: number): boolean {
  for (let j = 0; j < 9; j++) {
    if (j === tileIndex) continue;
    if (counts[j] > 0 && Math.abs(j - tileIndex) <= 2) {
      return true;
    }
  }
  return false;
}

/**
 * 1色の手牌ブロック全体が距離2以内で1つの連結塊になっているか判定する
 */
export function isConnectedBlock(counts: number[]): boolean {
  let prevIdx = -1;
  for (let i = 0; i < 9; i++) {
    if (counts[i] > 0) {
      if (prevIdx !== -1 && i - prevIdx > 2) {
        return false;
      }
      prevIdx = i;
    }
  }
  return prevIdx !== -1;
}

/**
 * 1色の枚数配列をコンパクト表記（例: "2233345p"）にフォーマットする
 */
export function formatSuitCounts(counts: number[], suit: NumericSuit): string {
  const suffix = suit[0];
  let digits = '';
  for (let i = 0; i < 9; i++) {
    for (let c = 0; c < counts[i]; c++) {
      digits += String(i + 1);
    }
  }
  return digits.length > 0 ? `${digits}${suffix}` : '';
}

/**
 * 待ち番号配列から表示用のキーとラベルを作成する
 */
export function formatWaitInfo(
  waits: number[],
  suit: NumericSuit
): { waitKey: string; waitLabel: string } {
  if (waits.length === 0) {
    return { waitKey: 'completed', waitLabel: '完成（相方待ち）' };
  }
  const suffix = suit[0];
  const waitKey = waits.join('-');
  return { waitKey, waitLabel: `${waitKey}${suffix}待ち` };
}
