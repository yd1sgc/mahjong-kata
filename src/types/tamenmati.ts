export type TamenmatiHandSize = 4 | 7 | 10 | 13;

export type TamenmatiSortKey = 'tiles_desc' | 'types_desc' | 'hand_asc';

export interface TamenmatiWaitDetail {
  tile: number;
  remaining: number;
}

export interface TamenmatiEntry {
  key: number;
  handDigits: string;
  counts: number[];
  waits: number[];
  waitMask: number;
  waitDetails: TamenmatiWaitDetail[];
  waitCount: number;
  totalWaitTiles: number;
  isConnected: boolean;
  hasChiitoitsuWait: boolean;
  isChiitoitsuOnly: boolean;
  rankByTiles: number;
  rankByTypes: number;
}

export interface TamenmatiDataset {
  handSize: TamenmatiHandSize;
  includeChiitoitsu: boolean;
  totalValidHands: number;
  entries: TamenmatiEntry[];
  entryByDigits: Map<string, TamenmatiEntry>;
  maxTotalWaitTiles: number;
  maxWaitCount: number;
}

export interface TamenmatiFilter {
  minWaitCount: number;
  connectedOnly: boolean;
  includeTiles: number[];
  excludeTiles: number[];
  requiredWaits: number[];
}

export interface TamenmatiWaitBucket {
  waitCount: number;
  shapeCount: number;
}

export type ParsedHandInput =
  | { kind: 'empty' }
  | { kind: 'invalid'; message: string }
  | {
      kind: 'tenpai';
      handSize: TamenmatiHandSize;
      handDigits: string;
      counts: number[];
    }
  | {
      kind: 'nanikiru';
      handSize: 5 | 8 | 11 | 14;
      targetHandSize: TamenmatiHandSize;
      handDigits: string;
      counts: number[];
    };

export interface TamenmatiSearchResult {
  handSize: TamenmatiHandSize;
  handDigits: string;
  counts: number[];
  entry: TamenmatiEntry | null;
  totalTenpaiCount: number;
  includeChiitoitsu: boolean;
}

export interface NanikiruCandidate {
  discardTile: number;
  afterDigits: string;
  afterCounts: number[];
  isTenpai: boolean;
  waits: number[];
  waitDetails: TamenmatiWaitDetail[];
  waitCount: number;
  effectiveWaitTiles: number;
  shapeTotalWaitTiles: number;
  isFuriten: boolean;
  isChiitoitsuOnly: boolean;
  hasChiitoitsuWait: boolean;
  rankByTiles: number | null;
}

export interface NanikiruResult {
  handSize: 5 | 8 | 11 | 14;
  targetHandSize: TamenmatiHandSize;
  handDigits: string;
  counts: number[];
  isAlreadyAgari: boolean;
  isAlreadyChiitoitsu: boolean;
  candidates: NanikiruCandidate[];
  includeChiitoitsu: boolean;
}
