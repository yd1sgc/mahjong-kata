import { describe, it, expect } from 'vitest';
import {
  DEFAULT_TAMENMATI_FILTER,
  TAMENMATI_EXAMPLES,
  buildTamenmatiDataset,
  clearTamenmatiCache,
  computeWaitCountDistribution,
  evaluateNanikiru,
  evaluateTenpaiHand,
  filterAndSortTamenmati,
  getTamenmatiDataset,
  isAgari1Suit,
  parseHandInput,
  searchTamenmatiHand,
} from '../src/lib/tamenmatiAnalyzer';
import { evaluateFinalWaits } from '../src/lib/suitEvaluator';

function toCounts(digits: string): number[] {
  const arr = new Array<number>(9).fill(0);
  for (const ch of digits) {
    const n = Number(ch);
    if (n >= 1 && n <= 9) arr[n - 1] += 1;
  }
  return arr;
}

describe('tamenmatiAnalyzer', () => {
  it('4枚・7枚・10枚・13枚代表形と4枚使い制限を正しく評価する', () => {
    // 4枚
    const r4a = evaluateTenpaiHand(toCounts('2345'));
    expect(r4a?.waits).toEqual([2, 5]);
    expect(r4a?.waitCount).toBe(2);
    expect(r4a?.totalWaitTiles).toBe(6);

    const r4b = evaluateTenpaiHand(toCounts('3456'));
    expect(r4b?.waits).toEqual([3, 6]);
    expect(r4b?.totalWaitTiles).toBe(6);

    // 7枚: 2223456 (5面17枚)
    const r7a = evaluateTenpaiHand(toCounts('2223456'));
    expect(r7a?.waits).toEqual([1, 3, 4, 6, 7]);
    expect(r7a?.waitCount).toBe(5);
    expect(r7a?.totalWaitTiles).toBe(17);

    // 7枚 4枚使い制限: 1111234 -> 1は5枚目不可、4単騎のみ
    const r7b = evaluateTenpaiHand(toCounts('1111234'));
    expect(r7b?.waits).toEqual([4]);
    expect(r7b?.totalWaitTiles).toBe(3);

    // 7枚 4枚使い制限: 2345555 -> 5は5枚目不可、2単騎のみ
    const r7c = evaluateTenpaiHand(toCounts('2345555'));
    expect(r7c?.waits).toEqual([2]);
    expect(r7c?.totalWaitTiles).toBe(3);

    // 10枚: 2223456788 (3面待ち: 2,5,8) と 2223456777 (6面待ち: 1,2,3,5,6,8)
    const r10a = evaluateTenpaiHand(toCounts('2223456788'));
    expect(r10a?.waits).toEqual([2, 5, 8]);
    expect(r10a?.waitCount).toBe(3);

    const r10b = evaluateTenpaiHand(toCounts('2223456777'));
    expect(r10b?.waits).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(r10b?.waitCount).toBe(8);

    // 13枚: 純正九蓮宝燈 1112345678999 (9面23枚待ち)
    const r13 = evaluateTenpaiHand(toCounts('1112345678999'));
    expect(r13?.waits).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(r13?.waitCount).toBe(9);
    expect(r13?.totalWaitTiles).toBe(23);
    expect(r13?.isConnected).toBe(true);
  });

  it('7枚形・10枚形の待ち判定が既存 suitEvaluator.evaluateFinalWaits と完全一致する', () => {
    const ds7 = getTamenmatiDataset(7, false);
    expect(ds7.totalValidHands).toBe(6030);
    // 7枚形は全聴牌形を検証
    for (const entry of ds7.entries) {
      const remPool = entry.counts.map((c) => 4 - c);
      const ref = evaluateFinalWaits(entry.counts, 2, 1, remPool);
      expect(entry.waits).toEqual(ref.waits);
      expect(entry.totalWaitTiles).toBe(ref.remainingTotal);
    }

    const ds10 = getTamenmatiDataset(10, false);
    expect(ds10.totalValidHands).toBe(32211);
    // 10枚形は等間隔サンプリングで100件検証
    for (let i = 0; i < ds10.entries.length; i += Math.max(1, Math.floor(ds10.entries.length / 100))) {
      const entry = ds10.entries[i];
      const remPool = entry.counts.map((c) => 4 - c);
      const ref = evaluateFinalWaits(entry.counts, 3, 1, remPool);
      expect(entry.waits).toEqual(ref.waits);
      expect(entry.totalWaitTiles).toBe(ref.remainingTotal);
    }
  });

  it('13枚形の七対子 ON/OFF および4枚使い否定が仕様通り動作する', () => {
    // 七対子専用聴牌: 1122445577889 (9単騎のみ)
    const chiitoiOnly = toCounts('1122445577889');
    expect(evaluateTenpaiHand(chiitoiOnly, false)).toBeNull();

    const onResult = evaluateTenpaiHand(chiitoiOnly, true);
    expect(onResult).not.toBeNull();
    expect(onResult?.waits).toEqual([9]);
    expect(onResult?.totalWaitTiles).toBe(3);
    expect(onResult?.hasChiitoitsuWait).toBe(true);
    expect(onResult?.isChiitoitsuOnly).toBe(true);

    // 4枚使い七対子否定: 1111335577992
    const fourOfKind = toCounts('1111335577992');
    expect(evaluateTenpaiHand(fourOfKind, true)).toBeNull();
    expect(isAgari1Suit(toCounts('11113355779922'), true)).toBe(false);

    // 通常・七対子複合形: 1122334455667 (1-4-7待ち)
    const hybrid = toCounts('1122334455667');
    const hybridOff = evaluateTenpaiHand(hybrid, false);
    const hybridOn = evaluateTenpaiHand(hybrid, true);
    expect(hybridOff?.waits).toEqual([1, 4, 7]);
    expect(hybridOff?.hasChiitoitsuWait).toBe(false);
    expect(hybridOn?.waits).toEqual([1, 4, 7]);
    expect(hybridOn?.hasChiitoitsuWait).toBe(true);
    expect(hybridOn?.isChiitoitsuOnly).toBe(false);
  });

  it('何切る評価で実質残り待ち枚数（切牌控除）とフリテンを正しく判定する', () => {
    // 14枚和了形 11123456789995 -> 打5は形23枚・切牌5を1枚控除で実質22枚・フリテン
    const res14 = evaluateNanikiru(toCounts('11123456789995'), false);
    expect(res14.isAlreadyAgari).toBe(true);
    expect(res14.targetHandSize).toBe(13);

    const cut5 = res14.candidates.find((c) => c.discardTile === 5);
    expect(cut5?.isTenpai).toBe(true);
    expect(cut5?.waitCount).toBe(9);
    expect(cut5?.shapeTotalWaitTiles).toBe(23);
    expect(cut5?.effectiveWaitTiles).toBe(22);
    expect(cut5?.isFuriten).toBe(true);

    // 8枚 22223456 -> 打2で 2223456 (5面17枚・2は待ちに無いため実質17枚・非フリテン)
    const res8 = evaluateNanikiru(toCounts('22223456'), false);
    expect(res8.isAlreadyAgari).toBe(false);
    const cut2 = res8.candidates.find((c) => c.discardTile === 2);
    expect(cut2?.afterDigits).toBe('2223456');
    expect(cut2?.waits).toEqual([1, 3, 4, 6, 7]);
    expect(cut2?.effectiveWaitTiles).toBe(17);
    expect(cut2?.isFuriten).toBe(false);

    // 14枚七対子和了形
    const resChiitoi14 = evaluateNanikiru(toCounts('11224455778899'), true);
    expect(resChiitoi14.isAlreadyAgari).toBe(true);
    expect(resChiitoi14.isAlreadyChiitoitsu).toBe(true);
  });

  it('入力パースの正規化とエラー判定が正しく動作する', () => {
    expect(parseHandInput('')).toEqual({ kind: 'empty' });
    expect(parseHandInput('   ')).toEqual({ kind: 'empty' });

    const p1 = parseHandInput('６５４３２２２p');
    expect(p1.kind).toBe('tenpai');
    if (p1.kind === 'tenpai') {
      expect(p1.handSize).toBe(7);
      expect(p1.handDigits).toBe('2223456');
    }

    const p2 = parseHandInput('111 234 567 8999 5m');
    expect(p2.kind).toBe('nanikiru');
    if (p2.kind === 'nanikiru') {
      expect(p2.handSize).toBe(14);
      expect(p2.targetHandSize).toBe(13);
    }

    expect(parseHandInput('1111123').kind).toBe('invalid');
    expect(parseHandInput('123456').kind).toBe('invalid');
    expect(parseHandInput('0123456').kind).toBe('invalid');
  });

  it('フィルター・ソート・分布集計・検索が一貫して動作する', () => {
    const ds7 = getTamenmatiDataset(7, false);
    const filtered = filterAndSortTamenmati(
      ds7.entries,
      {
        ...DEFAULT_TAMENMATI_FILTER,
        minWaitCount: 5,
        connectedOnly: true,
        includeTiles: [2],
        excludeTiles: [9],
        requiredWaits: [1, 7],
      },
      'types_desc'
    );
    expect(filtered.some((e) => e.handDigits === '2223456')).toBe(true);
    for (const e of filtered) {
      expect(e.waitCount).toBeGreaterThanOrEqual(5);
      expect(e.isConnected).toBe(true);
      expect(e.counts[1]).toBeGreaterThan(0);
      expect(e.counts[8]).toBe(0);
      expect(e.waits).toContain(1);
      expect(e.waits).toContain(7);
    }

    const dist = computeWaitCountDistribution(ds7.entries);
    const totalFromDist = dist.reduce((acc, b) => acc + b.shapeCount, 0);
    expect(totalFromDist).toBe(ds7.entries.length);

    const sr = searchTamenmatiHand(toCounts('2223456'), false);
    expect(sr.entry?.rankByTiles).toBeGreaterThanOrEqual(1);

    // rankByTypes の同率順位と順序整合性を検証
    const byTypes = filterAndSortTamenmati(
      ds7.entries,
      DEFAULT_TAMENMATI_FILTER,
      'types_desc'
    );
    let expectedRank = 1;
    for (let i = 0; i < byTypes.length; i++) {
      if (
        i > 0 &&
        (byTypes[i].waitCount !== byTypes[i - 1].waitCount ||
          byTypes[i].totalWaitTiles !== byTypes[i - 1].totalWaitTiles)
      ) {
        expectedRank = i + 1;
      }
      expect(byTypes[i].rankByTypes).toBe(expectedRank);
    }
  });

  it('TAMENMATI_EXAMPLES の全サンプルが妥当な入力であり聴牌サンプルは実際に聴牌している', () => {
    for (const [sizeStr, list] of Object.entries(TAMENMATI_EXAMPLES)) {
      const size = Number(sizeStr);
      for (const item of list) {
        const parsed = parseHandInput(item.digits);
        expect(parsed.kind).not.toBe('empty');
        expect(parsed.kind).not.toBe('invalid');
        if (parsed.kind === 'tenpai') {
          expect(parsed.handSize).toBe(size);
          const entry = evaluateTenpaiHand(parsed.counts, size === 13);
          expect(entry).not.toBeNull();
        }
      }
    }
  });

  it('13枚形の全件逆算生成が高速（300ms未満）に完了する', () => {
    clearTamenmatiCache();
    const start = performance.now();
    const ds13 = buildTamenmatiDataset(13, true);
    const elapsedMs = performance.now() - start;

    expect(ds13.totalValidHands).toBe(93600);
    expect(ds13.entries.length).toBeGreaterThan(20000);
    expect(ds13.maxWaitCount).toBe(9);
    expect(ds13.maxTotalWaitTiles).toBe(23);
    expect(elapsedMs).toBeLessThan(300);
  });
});
