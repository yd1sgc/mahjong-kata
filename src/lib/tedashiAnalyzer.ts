import {
  TedashiParams,
  TedashiRoute,
  TedashiAnalysisResult,
  WaitGroup,
  WaitCategory,
  NumericSuit,
} from '../types';
import { binomial, multinomialProduct } from './combinatorics';
import { formatFrequency } from './analyzer';
import {
  getLocalShanten,
  isCompletedHand,
  getEffectiveTiles,
  evaluateFinalWaits,
  isRelatedTile,
  isConnectedBlock,
  formatSuitCounts,
  formatWaitInfo,
} from './suitEvaluator';

function isConnectedRelated(counts: number[], tileIndex: number): boolean {
  return isRelatedTile(counts, tileIndex) && isConnectedBlock(counts);
}

/** 他色・字牌の標準的な未知残り枚数定数 */
const OTHER_SUITS_REMAINING = 70;

interface SystemConfig {
  k0: number;
  k1: number;
  targetM: number;
  targetP: 0 | 1;
  headLocation: 'other' | 'same';
}

const TWO_DISCARD_CONFIGS: SystemConfig[] = [
  { k0: 4, k1: 3, targetM: 1, targetP: 0, headLocation: 'other' },
  { k0: 6, k1: 5, targetM: 1, targetP: 1, headLocation: 'same' },
  { k0: 7, k1: 6, targetM: 2, targetP: 0, headLocation: 'other' },
];

const ONE_DISCARD_WAIT_CONFIGS: {
  k1: number;
  targetM: number;
  targetP: 0 | 1;
  headLocation: 'other' | 'same';
}[] = [
  { k1: 3, targetM: 1, targetP: 0, headLocation: 'other' },
  { k1: 5, targetM: 1, targetP: 1, headLocation: 'same' },
  { k1: 6, targetM: 2, targetP: 0, headLocation: 'other' },
];

const ONE_DISCARD_COMPLETED_CONFIGS: {
  k1: number;
  targetM: number;
  targetP: 0 | 1;
  headLocation: 'other' | 'same';
}[] = [
  { k1: 4, targetM: 1, targetP: 0, headLocation: 'other' },
  { k1: 6, targetM: 1, targetP: 1, headLocation: 'same' },
  { k1: 7, targetM: 2, targetP: 0, headLocation: 'other' },
];

function enumerateHandsFromPool(
  pool: number[],
  targetSum: number,
  minRequirements: number[]
): number[][] {
  const results: number[][] = [];
  const current = new Array<number>(9).fill(0);

  // 必要最低枚数と最大可能枚数のサフィックス和
  const suffixMax = new Array<number>(10).fill(0);
  const suffixMin = new Array<number>(10).fill(0);
  for (let i = 8; i >= 0; i--) {
    suffixMax[i] = suffixMax[i + 1] + pool[i];
    suffixMin[i] = suffixMin[i + 1] + minRequirements[i];
  }

  if (suffixMin[0] > targetSum || suffixMax[0] < targetSum) {
    return results;
  }

  function dfs(idx: number, rem: number) {
    if (idx === 9) {
      if (rem === 0) results.push([...current]);
      return;
    }
    const minC = minRequirements[idx];
    const maxC = Math.min(pool[idx], rem - suffixMin[idx + 1]);
    if (minC > maxC) return;
    if (rem > pool[idx] + suffixMax[idx + 1]) return;

    for (let c = minC; c <= maxC; c++) {
      current[idx] = c;
      if (rem - c <= suffixMax[idx + 1]) {
        dfs(idx + 1, rem - c);
      }
    }
    current[idx] = 0;
  }

  dfs(0, targetSum);
  return results;
}

function buildRemainingPool(
  pool0: number[],
  hand: number[],
  extraUsedCounts: number[]
): number[] {
  const rem = new Array<number>(9);
  for (let i = 0; i < 9; i++) {
    rem[i] = Math.max(0, pool0[i] - hand[i] - extraUsedCounts[i]);
  }
  return rem;
}

function hypergeometricWeight(pool0: number[], hand: number[], handTotal: number): number {
  const suitComb = Number(multinomialProduct(pool0, hand));
  if (suitComb <= 0) return 0;
  const otherComb = Number(binomial(OTHER_SUITS_REMAINING, 14 - handTotal));
  return suitComb * otherComb;
}

function createRouteId(
  headLocation: 'other' | 'same',
  targetM: number,
  targetP: 0 | 1,
  initial: number[],
  mid: number[],
  drawn: number | null,
  finalCounts: number[]
): string {
  return `${headLocation}-${targetM}${targetP}-${initial.join('')}-${mid.join('')}-${drawn ?? 'x'}-${finalCounts.join('')}`;
}

function analyzeTwoDiscards(
  params: TedashiParams,
  pool0: number[],
  x1: number,
  x2: number
): TedashiRoute[] {
  const routes: TedashiRoute[] = [];
  const {
    suit,
    otherWaitCount,
    maxLossTolerance,
    excludePureTanki,
    requireRelated,
    requireKeepReason,
    headFilter,
  } = params;

  const minReq = new Array<number>(9).fill(0);
  minReq[x1] += 1;
  minReq[x2] += 1;

  const configs = TWO_DISCARD_CONFIGS.filter(
    (c) => headFilter === 'all' || c.headLocation === headFilter
  );

  for (const cfg of configs) {
    const hands = enumerateHandsFromPool(pool0, cfg.k0, minReq);

    for (const h0 of hands) {
      if (requireRelated && !isConnectedRelated(h0, x1)) continue;

      // 1枚目打牌の評価
      interface FirstDiscardEval {
        tileIndex: number;
        handAfter: number[];
        shanten: number;
        u: number;
        effTiles: { index: number; number: number; remaining: number }[];
      }

      const evals1: FirstDiscardEval[] = [];
      let minShanten = Infinity;

      for (let x = 0; x < 9; x++) {
        if (h0[x] <= 0) continue;
        const cand = [...h0];
        cand[x] -= 1;
        const d = getLocalShanten(cand, cfg.targetM, cfg.targetP);
        if (d < minShanten) minShanten = d;

        const usedExtra = new Array<number>(9).fill(0);
        usedExtra[x] = 1;
        const remPool = buildRemainingPool(pool0, cand, usedExtra);
        const eff = getEffectiveTiles(cand, cfg.targetM, cfg.targetP, remPool);
        evals1.push({
          tileIndex: x,
          handAfter: cand,
          shanten: d,
          u: eff.totalCount,
          effTiles: eff.tiles,
        });
      }

      const x1Eval = evals1.find((e) => e.tileIndex === x1);
      // H1 は必ず局所1シャンテン（未完成）であり、最小シャンテン打牌でなければならない
      if (!x1Eval || x1Eval.shanten !== minShanten || x1Eval.shanten !== 1) continue;

      const bestCands1 = evals1.filter((e) => e.shanten === minShanten);
      let maxU = -1;
      for (const e of bestCands1) {
        if (e.u > maxU) maxU = e.u;
      }

      if (maxU - x1Eval.u > maxLossTolerance) continue;

      const passed1 = bestCands1.filter((e) => maxU - e.u <= maxLossTolerance);
      const kTie1 = passed1.length;
      if (kTie1 === 0) continue;

      const h1 = x1Eval.handAfter;
      const uPin = x1Eval.u;
      const denom = uPin + otherWaitCount;
      if (denom <= 0) continue;

      if (requireKeepReason && h1[x2] > 0) {
        const h1WithoutX2 = [...h1];
        h1WithoutX2[x2] -= 1;
        const dWithout = getLocalShanten(h1WithoutX2, cfg.targetM, cfg.targetP);
        if (dWithout < x1Eval.shanten) continue;
        if (dWithout === x1Eval.shanten) {
          const usedX1 = new Array<number>(9).fill(0);
          usedX1[x1] = 1;
          const remH1 = buildRemainingPool(pool0, h1, usedX1);
          const uWithout = getEffectiveTiles(
            h1WithoutX2,
            cfg.targetM,
            cfg.targetP,
            remH1
          ).totalCount;
          if (uPin <= uWithout) continue;
        }
      }

      const wH0 = hypergeometricWeight(pool0, h0, cfg.k0);
      if (wH0 <= 0) continue;

      const initialStr = formatSuitCounts(h0, suit);
      const midStr = formatSuitCounts(h1, suit);

      // ケース1: 相方先埋まり -> H1 から x2 を切って最終形 H2
      if (h1[x2] > 0) {
        interface SecondWaitEval {
          tileIndex: number;
          handAfter: number[];
          waits: number[];
          remainingTotal: number;
          waitCategory: WaitCategory;
        }
        const waitEvals: SecondWaitEval[] = [];
        let maxW = -1;

        for (let y = 0; y < 9; y++) {
          if (h1[y] <= 0) continue;
          const cand2 = [...h1];
          cand2[y] -= 1;
          const usedExtra = new Array<number>(9).fill(0);
          usedExtra[x1] += 1;
          usedExtra[y] += 1;
          const remPool = buildRemainingPool(pool0, cand2, usedExtra);
          const fw = evaluateFinalWaits(cand2, cfg.targetM, cfg.targetP, remPool);
          if (
            fw.waits.length > 0 &&
            fw.remainingTotal > 0 &&
            fw.waitCategory !== null &&
            (!excludePureTanki || fw.waitCategory !== 'pure_tanki')
          ) {
            if (fw.remainingTotal > maxW) maxW = fw.remainingTotal;
            waitEvals.push({
              tileIndex: y,
              handAfter: cand2,
              waits: fw.waits,
              remainingTotal: fw.remainingTotal,
              waitCategory: fw.waitCategory,
            });
          }
        }

        const x2Eval = waitEvals.find((e) => e.tileIndex === x2);
        if (x2Eval && maxW - x2Eval.remainingTotal <= maxLossTolerance) {
          const passed2 = waitEvals.filter((e) => maxW - e.remainingTotal <= maxLossTolerance);
          const kTie2 = passed2.length;
          if (kTie2 > 0) {
            const raceProb = otherWaitCount / denom;
            const weight = wH0 * (1 / kTie1) * raceProb * (1 / kTie2);
            const { waitKey, waitLabel } = formatWaitInfo(x2Eval.waits, suit);
            const finalStr = formatSuitCounts(x2Eval.handAfter, suit);

            routes.push({
              id: createRouteId(
                cfg.headLocation,
                cfg.targetM,
                cfg.targetP,
                h0,
                h1,
                null,
                x2Eval.handAfter
              ),
              headLocation: cfg.headLocation,
              targetMentsu: cfg.targetM,
              targetHead: cfg.targetP,
              initialCounts: h0,
              midCounts: h1,
              drawnTile: null,
              finalCounts: x2Eval.handAfter,
              initialString: initialStr,
              midString: midStr,
              finalString: finalStr,
              waits: x2Eval.waits,
              waitKey,
              waitLabel,
              waitCategory: x2Eval.waitCategory,
              uPin,
              uOther: otherWaitCount,
              raceProbability: raceProb,
              finalWaitRemaining: x2Eval.remainingTotal,
              weight,
              probability: 0,
              conditionalWaitProbability: 0,
              frequency: '',
            });
          }
        }
      }

      // ケース2: 同色先埋まり -> 有効牌 t を引いて H1+t から x2 を切って完成
      for (const eff of x1Eval.effTiles) {
        const tIdx = eff.index;
        const h1Plus = [...h1];
        h1Plus[tIdx] += 1;

        const completedCands: number[] = [];
        for (let y = 0; y < 9; y++) {
          if (h1Plus[y] <= 0) continue;
          const cand2 = [...h1Plus];
          cand2[y] -= 1;
          if (isCompletedHand(cand2, cfg.targetM, cfg.targetP)) {
            completedCands.push(y);
          }
        }

        if (completedCands.includes(x2)) {
          const kTie2 = completedCands.length;
          const h2 = [...h1Plus];
          h2[x2] -= 1;
          const raceProb = eff.remaining / denom;
          const weight = wH0 * (1 / kTie1) * raceProb * (1 / kTie2);
          const { waitKey, waitLabel } = formatWaitInfo([], suit);
          const finalStr = formatSuitCounts(h2, suit);

          routes.push({
            id: createRouteId(
              cfg.headLocation,
              cfg.targetM,
              cfg.targetP,
              h0,
              h1,
              eff.number,
              h2
            ),
            headLocation: cfg.headLocation,
            targetMentsu: cfg.targetM,
            targetHead: cfg.targetP,
            initialCounts: h0,
            midCounts: h1,
            drawnTile: eff.number,
            finalCounts: h2,
            initialString: initialStr,
            midString: midStr,
            finalString: finalStr,
            waits: [],
            waitKey,
            waitLabel,
            waitCategory: 'completed',
            uPin,
            uOther: otherWaitCount,
            raceProbability: raceProb,
            finalWaitRemaining: 0,
            weight,
            probability: 0,
            conditionalWaitProbability: 0,
            frequency: '',
          });
        }
      }
    }
  }

  return routes;
}

function analyzeOneDiscard(
  params: TedashiParams,
  pool0: number[],
  x: number
): TedashiRoute[] {
  const routes: TedashiRoute[] = [];
  const { suit, otherWaitCount, maxLossTolerance, excludePureTanki, requireRelated, headFilter } =
    params;

  const minReq = new Array<number>(9).fill(0);
  minReq[x] = 1;

  // 1. 待ち残し系統
  const waitConfigs = ONE_DISCARD_WAIT_CONFIGS.filter(
    (c) => headFilter === 'all' || c.headLocation === headFilter
  );
  for (const cfg of waitConfigs) {
    const hands = enumerateHandsFromPool(pool0, cfg.k1, minReq);
    for (const h1 of hands) {
      if (requireRelated && !isConnectedRelated(h1, x)) continue;
      // すでに目標構成が完成している形からの完成崩し打牌(B2)を除外する
      if (getLocalShanten(h1, cfg.targetM, cfg.targetP) === 0) continue;

      const waitEvals: {
        tileIndex: number;
        handAfter: number[];
        waits: number[];
        remainingTotal: number;
        waitCategory: WaitCategory;
      }[] = [];
      let maxW = -1;

      for (let y = 0; y < 9; y++) {
        if (h1[y] <= 0) continue;
        const cand2 = [...h1];
        cand2[y] -= 1;
        const usedExtra = new Array<number>(9).fill(0);
        usedExtra[y] = 1;
        const remPool = buildRemainingPool(pool0, cand2, usedExtra);
        const fw = evaluateFinalWaits(cand2, cfg.targetM, cfg.targetP, remPool);
        if (
          fw.waits.length > 0 &&
          fw.remainingTotal > 0 &&
          fw.waitCategory !== null &&
          (!excludePureTanki || fw.waitCategory !== 'pure_tanki')
        ) {
          if (fw.remainingTotal > maxW) maxW = fw.remainingTotal;
          waitEvals.push({
            tileIndex: y,
            handAfter: cand2,
            waits: fw.waits,
            remainingTotal: fw.remainingTotal,
            waitCategory: fw.waitCategory,
          });
        }
      }

      const xEval = waitEvals.find((e) => e.tileIndex === x);
      if (!xEval || maxW - xEval.remainingTotal > maxLossTolerance) continue;

      const passed = waitEvals.filter((e) => maxW - e.remainingTotal <= maxLossTolerance);
      const kTie2 = passed.length;
      if (kTie2 === 0) continue;

      const wH1 = hypergeometricWeight(pool0, h1, cfg.k1);
      if (wH1 <= 0) continue;

      const weight = wH1 / kTie2;
      const midStr = formatSuitCounts(h1, suit);
      const finalStr = formatSuitCounts(xEval.handAfter, suit);
      const { waitKey, waitLabel } = formatWaitInfo(xEval.waits, suit);

      routes.push({
        id: createRouteId(
          cfg.headLocation,
          cfg.targetM,
          cfg.targetP,
          h1,
          h1,
          null,
          xEval.handAfter
        ),
        headLocation: cfg.headLocation,
        targetMentsu: cfg.targetM,
        targetHead: cfg.targetP,
        initialCounts: h1,
        midCounts: h1,
        drawnTile: null,
        finalCounts: xEval.handAfter,
        initialString: midStr,
        midString: midStr,
        finalString: finalStr,
        waits: xEval.waits,
        waitKey,
        waitLabel,
        waitCategory: xEval.waitCategory,
        uPin: 0,
        uOther: otherWaitCount,
        raceProbability: 1,
        finalWaitRemaining: xEval.remainingTotal,
        weight,
        probability: 0,
        conditionalWaitProbability: 0,
        frequency: '',
      });
    }
  }

  // 2. 完成切り系統（すでに同色内で完成＋1枚余剰から x を切って完成形を残す）
  const compConfigs = ONE_DISCARD_COMPLETED_CONFIGS.filter(
    (c) => headFilter === 'all' || c.headLocation === headFilter
  );
  for (const cfg of compConfigs) {
    const hands = enumerateHandsFromPool(pool0, cfg.k1, minReq);
    for (const h1 of hands) {
      if (requireRelated && !isConnectedRelated(h1, x)) continue;

      const completedCands: number[] = [];
      for (let y = 0; y < 9; y++) {
        if (h1[y] <= 0) continue;
        const cand2 = [...h1];
        cand2[y] -= 1;
        if (isCompletedHand(cand2, cfg.targetM, cfg.targetP)) {
          completedCands.push(y);
        }
      }

      if (!completedCands.includes(x)) continue;

      const wH1 = hypergeometricWeight(pool0, h1, cfg.k1);
      if (wH1 <= 0) continue;

      const h2 = [...h1];
      h2[x] -= 1;
      const weight = wH1 / completedCands.length;
      const midStr = formatSuitCounts(h1, suit);
      const finalStr = formatSuitCounts(h2, suit);
      const { waitKey, waitLabel } = formatWaitInfo([], suit);

      routes.push({
        id: createRouteId(cfg.headLocation, cfg.targetM, cfg.targetP, h1, h1, null, h2),
        headLocation: cfg.headLocation,
        targetMentsu: cfg.targetM,
        targetHead: cfg.targetP,
        initialCounts: h1,
        midCounts: h1,
        drawnTile: null,
        finalCounts: h2,
        initialString: midStr,
        midString: midStr,
        finalString: finalStr,
        waits: [],
        waitKey,
        waitLabel,
        waitCategory: 'completed',
        uPin: 0,
        uOther: otherWaitCount,
        raceProbability: 1,
        finalWaitRemaining: 0,
        weight,
        probability: 0,
        conditionalWaitProbability: 0,
        frequency: '',
      });
    }
  }

  return routes;
}

/**
 * 手出し履歴と周辺牌の残り枚数から最終形・最終待ちの確率分布を算出する
 */
export function analyzeTedashi(params: TedashiParams): TedashiAnalysisResult {
  const discardCounts = new Array<number>(9).fill(0);
  for (const d of params.discards) {
    if (d >= 1 && d <= 9) discardCounts[d - 1] += 1;
  }

  const pool0 = new Array<number>(9);
  for (let i = 0; i < 9; i++) {
    const rem = Math.max(0, Math.min(4, params.remainingCounts[i] ?? 0));
    pool0[i] = Math.min(4, rem + discardCounts[i]);
  }

  const rawRoutes =
    params.discards.length === 2
      ? analyzeTwoDiscards(params, pool0, params.discards[0] - 1, params.discards[1] - 1)
      : analyzeOneDiscard(params, pool0, params.discards[0] - 1);

  // 全ルート基準で埋まり率と待ちあり率・雀頭シェアを計算
  let allWeight = 0;
  let completedWeight = 0;
  let waitWeight = 0;
  let otherHeadWeight = 0;
  let sameHeadWeight = 0;

  for (const r of rawRoutes) {
    allWeight += r.weight;
    if (r.waitCategory === 'completed') {
      completedWeight += r.weight;
    } else {
      waitWeight += r.weight;
    }
    if (r.headLocation === 'other') {
      otherHeadWeight += r.weight;
    } else {
      sameHeadWeight += r.weight;
    }
  }

  const completedProbability = allWeight > 0 ? completedWeight / allWeight : 0;
  const suitWaitProbability = allWeight > 0 ? waitWeight / allWeight : 0;
  const otherHeadShare = allWeight > 0 ? otherHeadWeight / allWeight : 0;
  const sameHeadShare = allWeight > 0 ? sameHeadWeight / allWeight : 0;

  // 表示対象の絞り込み（includeCompleted = false なら完成ブロック除外）
  const visibleRoutes = params.includeCompleted
    ? rawRoutes
    : rawRoutes.filter((r) => r.waitCategory !== 'completed');

  const displayTotalWeight = visibleRoutes.reduce((acc, r) => acc + r.weight, 0);

  const normalizedRoutes: TedashiRoute[] = visibleRoutes
    .map((r) => {
      const prob = displayTotalWeight > 0 ? r.weight / displayTotalWeight : 0;
      const condWaitProb =
        r.waitCategory === 'completed' || waitWeight <= 0 ? 0 : r.weight / waitWeight;
      return {
        ...r,
        probability: prob,
        conditionalWaitProbability: condWaitProb,
        frequency: formatFrequency(prob),
      };
    })
    .sort((a, b) => b.weight - a.weight);

  // 待ちごとの集計（待ちありルートのみ）
  const waitMap = new Map<
    string,
    {
      waitKey: string;
      waitLabel: string;
      waits: number[];
      waitCategory: WaitCategory;
      totalWeight: number;
      routeCount: number;
    }
  >();

  for (const r of rawRoutes) {
    if (r.waitCategory === 'completed') continue;
    let group = waitMap.get(r.waitKey);
    if (!group) {
      group = {
        waitKey: r.waitKey,
        waitLabel: r.waitLabel,
        waits: r.waits,
        waitCategory: r.waitCategory,
        totalWeight: 0,
        routeCount: 0,
      };
      waitMap.set(r.waitKey, group);
    }
    group.totalWeight += r.weight;
    group.routeCount += 1;
  }

  const waitGroups: WaitGroup[] = Array.from(waitMap.values())
    .map((g) => {
      const prob = displayTotalWeight > 0 ? g.totalWeight / displayTotalWeight : 0;
      const condProb = waitWeight > 0 ? g.totalWeight / waitWeight : 0;
      return {
        ...g,
        probability: prob,
        conditionalProbability: condProb,
        frequency: formatFrequency(params.includeCompleted ? prob : condProb),
      };
    })
    .sort((a, b) => b.totalWeight - a.totalWeight);

  return {
    params,
    routes: normalizedRoutes,
    waitGroups,
    completedProbability,
    suitWaitProbability,
    otherHeadShare,
    sameHeadShare,
    totalWeight: displayTotalWeight,
  };
}

/**
 * 初期プリセット生成ヘルパー
 */
export function createTedashiPreset(
  presetId: 'interval_2p' | 'interval_2p_4p2' | 'interval_1p' | 'single_4p'
): TedashiParams {
  if (presetId === 'interval_2p_4p2') {
    return {
      suit: 'pin',
      discards: [2, 2],
      remainingCounts: [4, 2, 4, 2, 4, 4, 4, 4, 4],
      otherWaitCount: 8,
      maxLossTolerance: 0,
      excludePureTanki: true,
      requireRelated: true,
      requireKeepReason: true,
      headFilter: 'all',
      includeCompleted: true,
    };
  }
  if (presetId === 'interval_1p') {
    return {
      suit: 'pin',
      discards: [1, 1],
      remainingCounts: [2, 4, 4, 4, 4, 4, 4, 4, 4],
      otherWaitCount: 8,
      maxLossTolerance: 0,
      excludePureTanki: true,
      requireRelated: true,
      requireKeepReason: true,
      headFilter: 'all',
      includeCompleted: true,
    };
  }
  if (presetId === 'single_4p') {
    return {
      suit: 'pin',
      discards: [4],
      remainingCounts: [4, 4, 4, 3, 4, 4, 4, 4, 4],
      otherWaitCount: 8,
      maxLossTolerance: 0,
      excludePureTanki: true,
      requireRelated: true,
      requireKeepReason: true,
      headFilter: 'all',
      includeCompleted: true,
    };
  }
  return {
    suit: 'pin',
    discards: [2, 2],
    remainingCounts: [4, 2, 4, 4, 4, 4, 4, 4, 4],
    otherWaitCount: 8,
    maxLossTolerance: 0,
    excludePureTanki: true,
    requireRelated: true,
    requireKeepReason: true,
    headFilter: 'all',
    includeCompleted: true,
  };
}

export function getSuitLabel(suit: NumericSuit): string {
  if (suit === 'man') return '萬子';
  if (suit === 'pin') return '筒子';
  return '索子';
}
