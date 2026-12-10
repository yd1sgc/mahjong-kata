export type NumericSuit = 'man' | 'pin' | 'sou';

export type HeadFilter = 'all' | 'other' | 'same';

export type WaitCategory =
  | 'ryanmen_multi'
  | 'nobetan_aryanmen'
  | 'kanchan_penchan_shabo'
  | 'pure_tanki'
  | 'completed';

export interface TedashiParams {
  suit: NumericSuit;
  discards: [number] | [number, number];
  /** 現時点（手出し後）の 1〜9 各牌の未知残り枚数 (長さ9) */
  remainingCounts: number[];
  /** 相方ターツの有効牌残り枚数（デフォルト: 両面8枚） */
  otherWaitCount: number;
  /** 打牌選択時の最大受け入れからの許容ロス枚数（0 または 2） */
  maxLossTolerance: number;
  /** 純粋単騎（1種のみの単騎待ち）を除外するか */
  excludePureTanki: boolean;
  /** 1枚目手出し（1回手出し時はその手出し）が同色の他牌と連結（距離2以内）している形に限定するか */
  requireRelated: boolean;
  /** 2回手出し時、中間形で2枚目を残すことでシャンテン維持または有効牌増加に寄与することを必須とするか */
  requireKeepReason: boolean;
  /** 雀頭配置フィルタ */
  headFilter: HeadFilter;
  /** 同色先埋まり（完成ブロック・相方待ち）を確率分布に含めるか */
  includeCompleted: boolean;
}

export interface TedashiRoute {
  id: string;
  headLocation: 'other' | 'same';
  targetMentsu: number;
  targetHead: 0 | 1;
  initialCounts: number[];
  midCounts: number[];
  drawnTile: number | null;
  finalCounts: number[];
  initialString: string;
  midString: string;
  finalString: string;
  waits: number[];
  waitKey: string;
  waitLabel: string;
  waitCategory: WaitCategory;
  uPin: number;
  uOther: number;
  raceProbability: number;
  finalWaitRemaining: number;
  weight: number;
  probability: number;
  conditionalWaitProbability: number;
  frequency: string;
}

export interface WaitGroup {
  waitKey: string;
  waitLabel: string;
  waits: number[];
  waitCategory: WaitCategory;
  totalWeight: number;
  probability: number;
  conditionalProbability: number;
  frequency: string;
  routeCount: number;
}

export interface TedashiAnalysisResult {
  params: TedashiParams;
  routes: TedashiRoute[];
  waitGroups: WaitGroup[];
  completedProbability: number;
  suitWaitProbability: number;
  otherHeadShare: number;
  sameHeadShare: number;
  totalWeight: number;
}
