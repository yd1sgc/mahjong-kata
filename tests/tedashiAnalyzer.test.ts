import { describe, it, expect } from 'vitest';
import {
  getLocalShanten,
  evaluateFinalWaits,
  isConnectedBlock,
} from '../src/lib/suitEvaluator';
import {
  analyzeTedashi,
  createTedashiPreset,
} from '../src/lib/tedashiAnalyzer';

function toCounts(digits: string): number[] {
  const arr = new Array<number>(9).fill(0);
  for (const ch of digits) {
    const n = Number(ch);
    if (n >= 1 && n <= 9) arr[n - 1] += 1;
  }
  return arr;
}

describe('suitEvaluator', () => {
  it('局所シャンテン数を枚数下限チェック込みで正しく算出する', () => {
    expect(getLocalShanten(toCounts('345'), 1, 0)).toBe(0);
    expect(getLocalShanten(toCounts('45'), 1, 0)).toBe(1);
    // 234 は 1面子完成だが 1面子+1雀頭(5枚) に対して枚数不足のためシャンテン数2
    expect(getLocalShanten(toCounts('234'), 1, 1)).toBe(2);
    expect(getLocalShanten(toCounts('3456'), 1, 1)).toBe(1);
    expect(getLocalShanten(toCounts('34566'), 1, 1)).toBe(0);
    expect(getLocalShanten(toCounts('233345'), 2, 0)).toBe(1);
  });

  it('最終形の待ち牌・分類・4枚使い制限を正しく判定する', () => {
    const fullPool = [4, 4, 4, 4, 4, 4, 4, 4, 4];

    const r1 = evaluateFinalWaits(toCounts('45'), 1, 0, fullPool);
    expect(r1.waits).toEqual([3, 6]);
    expect(r1.waitCategory).toBe('ryanmen_multi');

    const r2 = evaluateFinalWaits(toCounts('33345'), 2, 0, fullPool);
    expect(r2.waits).toEqual([3, 6]);
    expect(r2.waitCategory).toBe('ryanmen_multi');

    // 5が4枚使いの 2345555 (234+555+5) は本来 2-5待ちだが 5枚目の5を待ちに含めない
    const r3 = evaluateFinalWaits(toCounts('2345555'), 2, 1, fullPool);
    expect(r3.waits).toEqual([2]);
    expect(r3.waitCategory).toBe('pure_tanki');

    const r4 = evaluateFinalWaits(toCounts('3456'), 1, 1, fullPool);
    expect(r4.waits).toEqual([3, 6]);
    expect(r4.waitCategory).toBe('nobetan_aryanmen');

    const r5 = evaluateFinalWaits(toCounts('2344'), 1, 1, fullPool);
    expect(r5.waits).toEqual([1, 4]);
    expect(r5.waitCategory).toBe('nobetan_aryanmen');

    const r6 = evaluateFinalWaits(toCounts('3457'), 1, 1, fullPool);
    expect(r6.waits).toEqual([7]);
    expect(r6.waitCategory).toBe('pure_tanki');

    const r7 = evaluateFinalWaits(toCounts('2244'), 1, 1, fullPool);
    expect(r7.waits).toEqual([2, 4]);
    expect(r7.waitCategory).toBe('kanchan_penchan_shabo');
  });

  it('連結塊判定 isConnectedBlock が分離ブロックを正しく弾く', () => {
    expect(isConnectedBlock(toCounts('2245'))).toBe(true);
    expect(isConnectedBlock(toCounts('2233345'))).toBe(true);
    expect(isConnectedBlock(toCounts('224478'))).toBe(false);
    expect(isConnectedBlock(toCounts('112278'))).toBe(false);
  });
});

describe('tedashiAnalyzer', () => {
  it('2回手出しで確率合計が1.0に正規化され、不合理打牌(246->打2, 224->打2)が除外される', () => {
    const params = createTedashiPreset('interval_2p');
    const result = analyzeTedashi(params);

    expect(result.routes.length).toBeGreaterThan(0);
    const totalProb = result.routes.reduce((acc, r) => acc + r.probability, 0);
    expect(totalProb).toBeCloseTo(1, 9);
    expect(result.suitWaitProbability + result.completedProbability).toBeCloseTo(1, 9);

    // 246 -> 46 や 224 -> 24 などの不合理ルートが存在しないこと
    const badInitials = result.routes.filter(
      (r) => r.initialString === '246p' || r.initialString === '224p'
    );
    expect(badInitials.length).toBe(0);
  });

  it('2233345p -> 233345p -> 33345p (3-6p待ち) が条件に応じて正しく判定される', () => {
    // 1. 全牌残りMAX・厳密最大(0枚ロス)では、2233345p は 打5p(10枚) に負けて 打2p(9枚) が除外される
    const strictMax = analyzeTedashi(createTedashiPreset('interval_2p'));
    const strictFound = strictMax.routes.some(
      (r) =>
        r.initialString === '2233345p' &&
        r.midString === '233345p' &&
        r.finalString === '33345p'
    );
    expect(strictFound).toBe(false);

    // 2. ロス許容 2枚以内なら 2233345p -> 233345p -> 33345p [3-6p待ち] が検出される
    const loss2Params = { ...createTedashiPreset('interval_2p'), maxLossTolerance: 2 };
    const loss2Res = analyzeTedashi(loss2Params);
    const loss2Found = loss2Res.routes.find(
      (r) =>
        r.initialString === '2233345p' &&
        r.midString === '233345p' &&
        r.finalString === '33345p'
    );
    expect(loss2Found).toBeDefined();
    expect(loss2Found?.waitKey).toBe('3-6');

    // 3. 4p残り2枚（場況変化）なら厳密最大(0枚ロス)でも通過する
    const fieldRes = analyzeTedashi(createTedashiPreset('interval_2p_4p2'));
    const fieldFound = fieldRes.routes.find(
      (r) =>
        r.initialString === '2233345p' &&
        r.midString === '233345p' &&
        r.finalString === '33345p'
    );
    expect(fieldFound).toBeDefined();
    expect(fieldFound?.waitKey).toBe('3-6');
  });

  it('相方ターツの有効牌が減ると同色先埋まり確率(completedProbability)が上昇する', () => {
    const ryanmenOther = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      otherWaitCount: 8,
    });
    const kanchanOther = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      otherWaitCount: 4,
    });

    expect(kanchanOther.completedProbability).toBeGreaterThan(
      ryanmenOther.completedProbability
    );
    expect(kanchanOther.suitWaitProbability).toBeLessThan(
      ryanmenOther.suitWaitProbability
    );
  });

  it('周辺牌(3p, 6p)の残り枚数を減らすと3-6待ちの出現確率が減少する', () => {
    const base = analyzeTedashi(createTedashiPreset('interval_2p'));
    const base36 = base.waitGroups.find((g) => g.waitKey === '3-6');

    const depletedParams = createTedashiPreset('interval_2p');
    depletedParams.remainingCounts = [4, 2, 1, 4, 4, 1, 4, 4, 4]; // 3p, 6p を各1枚へ減少
    const depleted = analyzeTedashi(depletedParams);
    const dep36 = depleted.waitGroups.find((g) => g.waitKey === '3-6');

    expect(base36).toBeDefined();
    expect((dep36?.probability ?? 0)).toBeLessThan(base36!.probability);
  });

  it('雀頭フィルタ(headFilter=same)で他色雀頭系統(2245->245->45)が除外される', () => {
    const allRes = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      requireKeepReason: false,
    });
    const has2245InAll = allRes.routes.some(
      (r) => r.initialString === '2245p' && r.finalString === '45p'
    );
    expect(has2245InAll).toBe(true);

    const sameRes = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      requireKeepReason: false,
      headFilter: 'same',
    });
    expect(sameRes.otherHeadShare).toBe(0);
    const has2245InSame = sameRes.routes.some((r) => r.initialString === '2245p');
    expect(has2245InSame).toBe(false);
  });

  it('1回手出しモード(4p手出しリーチ)が正しく確率1.0で計算される', () => {
    const res = analyzeTedashi(createTedashiPreset('single_4p'));
    expect(res.routes.length).toBeGreaterThan(0);
    expect(res.waitGroups.length).toBeGreaterThan(0);
    const totalProb = res.routes.reduce((acc, r) => acc + r.probability, 0);
    expect(totalProb).toBeCloseTo(1, 9);
  });

  it('1回手出し(2p)で完成面子崩し(234->34, 123->13, 222->22)が除外される', () => {
    const res = analyzeTedashi({
      ...createTedashiPreset('single_4p'),
      discards: [2],
      remainingCounts: [4, 3, 4, 4, 4, 4, 4, 4, 4],
    });
    const badBroken = res.routes.filter(
      (r) =>
        (r.midString === '234p' && r.finalString === '34p') ||
        (r.midString === '123p' && r.finalString === '13p') ||
        (r.midString === '222p' && r.finalString === '22p')
    );
    expect(badBroken.length).toBe(0);
  });

  it('requireRelated=true の2回手出し(2p)で分離ブロック(224478p, 223378p)が除外される', () => {
    const res = analyzeTedashi(createTedashiPreset('interval_2p'));
    const disconnected = res.routes.filter(
      (r) => r.initialString === '224478p' || r.initialString === '223378p'
    );
    expect(disconnected.length).toBe(0);
  });

  it('1p間隔トイツ落としプリセット(interval_1p)で1134pが除外され、1135p・1123344pが通過し2-5pが1位にならない', () => {
    const res = analyzeTedashi(createTedashiPreset('interval_1p'));
    expect(res.routes.length).toBeGreaterThan(0);
    const totalProb = res.routes.reduce((acc, r) => acc + r.probability, 0);
    expect(totalProb).toBeCloseTo(1, 9);

    expect(res.routes.some((r) => r.initialString === '1134p')).toBe(false);
    expect(
      res.routes.some((r) => r.initialString === '1135p' && r.finalString === '35p')
    ).toBe(true);
    expect(
      res.routes.some(
        (r) => r.initialString === '1123344p' && r.finalString === '23344p'
      )
    ).toBe(true);

    const w25 = res.waitGroups.find((g) => g.waitKey === '2-5');
    const w4 = res.waitGroups.find((g) => g.waitKey === '4');
    expect(w25).toBeDefined();
    expect(w4).toBeDefined();
    expect(res.waitGroups[0].waitKey).not.toBe('2-5');
    expect(w25!.probability).toBeLessThan(w4!.probability);
  });

  it('2p間隔トイツ落とし(interval_2p)で2245pが除外され、2246p・2234455pが通過する', () => {
    const res = analyzeTedashi(createTedashiPreset('interval_2p'));
    expect(res.routes.some((r) => r.initialString === '2245p')).toBe(false);
    expect(
      res.routes.some((r) => r.initialString === '2246p' && r.finalString === '46p')
    ).toBe(true);
    expect(
      res.routes.some(
        (r) => r.initialString === '2234455p' && r.finalString === '34455p'
      )
    ).toBe(true);
  });

  it('2->5切り順で複合・牌効率逆転・同色1シャンテンを網羅し、独立付属面子を除外する', () => {
    const res = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      discards: [2, 5],
      remainingCounts: [4, 3, 4, 4, 3, 4, 4, 4, 4],
    });

    // 残るべき形
    expect(
      res.routes.some(
        (r) =>
          r.initialString === '2455p' &&
          r.finalString === '45p' &&
          r.waitKey === '3-6'
      )
    ).toBe(true);
    expect(
      res.routes.some(
        (r) =>
          r.initialString === '2455678p' &&
          r.finalString === '45678p' &&
          r.waitKey === '3-6-9'
      )
    ).toBe(true);
    expect(
      res.routes.some(
        (r) =>
          r.initialString === '1112355p' &&
          r.finalString === '11135p' &&
          r.waitKey === '4'
      )
    ).toBe(true);
    expect(
      res.routes.some(
        (r) => r.initialString === '245577p' && r.finalString === '4577p'
      )
    ).toBe(true);

    // 4p・7p が薄い場況では自家消費暗刻を含む 2455666p -> 45666p (3-6p) も除外されずに出現する
    const depleted47 = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      discards: [2, 5],
      remainingCounts: [4, 3, 4, 2, 3, 4, 1, 4, 4],
    });
    expect(
      depleted47.routes.some(
        (r) =>
          r.initialString === '2455666p' &&
          r.finalString === '45666p' &&
          r.waitKey === '3-6'
      )
    ).toBe(true);

    // 同色内1シャンテン -> 同色ツモ -> 打5p 聴牌
    expect(
      res.routes.some(
        (r) =>
          r.initialString === '245578p' &&
          r.midString === '45578p' &&
          r.drawnTile === 3 &&
          r.finalString === '34578p' &&
          r.waitKey === '6-9'
      )
    ).toBe(true);
    expect(
      res.routes.some(
        (r) =>
          r.initialString === '245578p' &&
          r.midString === '45578p' &&
          r.drawnTile === 6 &&
          r.finalString === '45678p' &&
          r.waitKey === '3-6-9'
      )
    ).toBe(true);
    expect(
      res.routes.some(
        (r) =>
          r.initialString === '245578p' &&
          r.midString === '45578p' &&
          r.drawnTile === 9 &&
          r.finalString === '45789p' &&
          r.waitKey === '3-6'
      )
    ).toBe(true);

    // 独立付属面子は除外されること
    expect(res.routes.some((r) => r.initialString === '2455789p')).toBe(false);
    expect(res.routes.some((r) => r.initialString === '2455777p')).toBe(false);
    expect(res.routes.some((r) => r.initialString === '1112455p')).toBe(false);
  });

  it('独立付属雀頭を除外し、亜両面は維持する', () => {
    const res2p = analyzeTedashi(createTedashiPreset('interval_2p'));
    // 224688p の独立雀頭ルート (1M1P: 4688p) は除外されること
    expect(
      res2p.routes.some(
        (r) => r.initialString === '224688p' && r.finalString === '4688p'
      )
    ).toBe(false);

    const res1p = analyzeTedashi(createTedashiPreset('interval_1p'));
    // 113577p の独立雀頭ルート (1M1P: 3577p) は除外されること
    expect(
      res1p.routes.some(
        (r) => r.initialString === '113577p' && r.finalString === '3577p'
      )
    ).toBe(false);

    const res15Loss2 = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      discards: [1, 5],
      remainingCounts: [3, 4, 4, 4, 3, 4, 4, 4, 4],
      maxLossTolerance: 2,
    });
    expect(
      res15Loss2.routes.some(
        (r) =>
          r.initialString === '133455p' &&
          r.finalString === '3345p' &&
          r.waitKey === '3-6'
      )
    ).toBe(true);

    const resOne6p = analyzeTedashi({
      ...createTedashiPreset('single_4p'),
      discards: [6],
      remainingCounts: [4, 4, 4, 4, 4, 3, 4, 4, 4],
    });
    expect(
      resOne6p.routes.some(
        (r) =>
          r.midString === '23446p' &&
          r.finalString === '2344p' &&
          r.waitKey === '1-4'
      )
    ).toBe(true);
  });

  it('1回手出しで独立付属を除外し、k1=6の二重重み付けを行わない', () => {
    const res4p = analyzeTedashi(createTedashiPreset('single_4p'));
    expect(res4p.routes.some((r) => r.midString === '2344678p')).toBe(false);

    // 112344p -> 打4p -> 11234p は 2M0P(待ち) と 1M1P(完成) の2解釈が存在するが、合算重みが1手牌分(wH1)を超えない
    const dupRoutes = res4p.routes.filter(
      (r) => r.midString === '112344p' && r.finalString === '11234p'
    );
    expect(dupRoutes.length).toBe(2);
    const sumDupWeight = dupRoutes.reduce((acc, r) => acc + r.weight, 0);
    // C(4,2)*C(4,1)*C(4,1)*C(4,2) * C(70,8) = 576 * 9,440,350,920 = 5,437,642,129,920
    const singleHandWeight = 576 * 9440350920;
    expect(sumDupWeight).toBeLessThanOrEqual(singleHandWeight);

    const res2p = analyzeTedashi({
      ...createTedashiPreset('single_4p'),
      discards: [2],
      remainingCounts: [4, 3, 4, 4, 4, 4, 4, 4, 4],
    });
    expect(res2p.routes.some((r) => r.midString === '245789p')).toBe(false);
  });

  it('excludePureTanki=falseのときのみ0M1P単騎が出現する', () => {
    const oneOff = analyzeTedashi({
      ...createTedashiPreset('single_4p'),
      discards: [2],
      remainingCounts: [4, 3, 4, 4, 4, 4, 4, 4, 4],
      excludePureTanki: false,
    });
    expect(
      oneOff.routes.some(
        (r) => r.midString === '24p' && r.finalString === '4p' && r.waitKey === '4'
      )
    ).toBe(true);

    const twoOff = analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      discards: [2, 6],
      remainingCounts: [4, 3, 4, 4, 4, 3, 4, 4, 4],
      excludePureTanki: false,
      requireKeepReason: false,
    });
    expect(
      twoOff.routes.some(
        (r) =>
          r.initialString === '246p' &&
          r.midString === '46p' &&
          r.finalString === '4p' &&
          r.waitKey === '4'
      )
    ).toBe(true);
  });

  it('2回手出し計算が200ms以内で完了する', () => {
    const start1 = performance.now();
    analyzeTedashi(createTedashiPreset('interval_2p'));
    const elapsed1 = performance.now() - start1;
    expect(elapsed1).toBeLessThan(200);

    const start2 = performance.now();
    analyzeTedashi({
      ...createTedashiPreset('interval_2p'),
      discards: [2, 5],
      remainingCounts: [4, 3, 4, 4, 3, 4, 4, 4, 4],
    });
    const elapsed2 = performance.now() - start2;
    expect(elapsed2).toBeLessThan(200);
  });
});
