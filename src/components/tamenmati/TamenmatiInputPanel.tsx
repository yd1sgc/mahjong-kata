import React from 'react';
import {
  NumericSuit,
  ParsedHandInput,
  TamenmatiFilter,
  TamenmatiHandSize,
} from '../../types';
import {
  DEFAULT_TAMENMATI_FILTER,
  TAMENMATI_EXAMPLES,
} from '../../lib/tamenmatiAnalyzer';

interface TamenmatiInputPanelProps {
  suit: NumericSuit;
  handSize: TamenmatiHandSize;
  includeChiitoitsu: boolean;
  searchText: string;
  parsedInput: ParsedHandInput;
  filter: TamenmatiFilter;
  maxWaitCount: number;
  onSuitChange: (suit: NumericSuit) => void;
  onHandSizeChange: (size: TamenmatiHandSize) => void;
  onIncludeChiitoitsuChange: (val: boolean) => void;
  onSearchTextChange: (text: string) => void;
  onFilterChange: (next: TamenmatiFilter) => void;
}

const SUIT_OPTIONS: { value: NumericSuit; short: string }[] = [
  { value: 'man', short: '萬' },
  { value: 'pin', short: '筒' },
  { value: 'sou', short: '索' },
];

const HAND_SIZES: TamenmatiHandSize[] = [4, 7, 10, 13];

function toggleTileInList(list: number[], tile: number): number[] {
  return list.includes(tile)
    ? list.filter((t) => t !== tile)
    : [...list, tile].sort((a, b) => a - b);
}

export const TamenmatiInputPanel: React.FC<TamenmatiInputPanelProps> = ({
  suit,
  handSize,
  includeChiitoitsu,
  searchText,
  parsedInput,
  filter,
  maxWaitCount,
  onSuitChange,
  onHandSizeChange,
  onIncludeChiitoitsuChange,
  onSearchTextChange,
  onFilterChange,
}) => {
  const examples = TAMENMATI_EXAMPLES[handSize];
  const minWaitOptions = [1, 2, 3, 4, 5, 6, 7].filter(
    (n) => n === 1 || n <= maxWaitCount
  );

  const hasActiveFilter =
    filter.minWaitCount > 1 ||
    filter.connectedOnly ||
    filter.includeTiles.length > 0 ||
    filter.excludeTiles.length > 0 ||
    filter.requiredWaits.length > 0;

  const handleToggleInclude = (tile: number) => {
    const nextInclude = toggleTileInList(filter.includeTiles, tile);
    const nextExclude = filter.excludeTiles.filter((t) => t !== tile);
    onFilterChange({
      ...filter,
      includeTiles: nextInclude,
      excludeTiles: nextExclude,
    });
  };

  const handleToggleExclude = (tile: number) => {
    const nextExclude = toggleTileInList(filter.excludeTiles, tile);
    const nextInclude = filter.includeTiles.filter((t) => t !== tile);
    onFilterChange({
      ...filter,
      includeTiles: nextInclude,
      excludeTiles: nextExclude,
    });
  };

  const handleToggleWait = (tile: number) => {
    onFilterChange({
      ...filter,
      requiredWaits: toggleTileInList(filter.requiredWaits, tile),
    });
  };

  return (
    <div className="space-y-4">
      {/* 基本設定・検索 */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-4">
        <div className="grid grid-cols-1 gap-3">
          <div>
            <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
              表示色
            </div>
            <div className="grid grid-cols-3 p-0.5 rounded bg-[var(--bg-control)] border border-[var(--border-strong)]">
              {SUIT_OPTIONS.map((opt) => {
                const active = suit === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onSuitChange(opt.value)}
                    className={`text-xs py-1 rounded-[3px] font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
              対象枚数（清一色）
            </div>
            <div className="grid grid-cols-4 p-0.5 rounded bg-[var(--bg-control)] border border-[var(--border-strong)]">
              {HAND_SIZES.map((size) => {
                const active = handSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onHandSizeChange(size)}
                    className={`text-xs py-1 rounded-[3px] font-medium font-mono tabular-nums transition cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {size}枚
                  </button>
                );
              })}
            </div>
          </div>

          {handSize === 13 && (
            <label className="flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={includeChiitoitsu}
                onChange={(e) => onIncludeChiitoitsuChange(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>七対子を含む（相異なる7対子）</span>
            </label>
          )}
        </div>

        {/* 手牌検索・何切る */}
        <div className="pt-3.5 border-t border-[var(--border)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">
              手牌検索 / 何切る（4,7,10,13 / 5,8,11,14枚）
            </span>
            {searchText.length > 0 && (
              <button
                type="button"
                onClick={() => onSearchTextChange('')}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
              >
                クリア
              </button>
            )}
          </div>

          <input
            type="text"
            value={searchText}
            onChange={(e) => onSearchTextChange(e.target.value)}
            placeholder={
              handSize === 13
                ? '例: 1112345678999 / 14枚で何切る'
                : handSize === 10
                ? '例: 2223456788'
                : handSize === 7
                ? '例: 2223456'
                : '例: 2345'
            }
            className="w-full bg-[var(--bg-subtle)] border border-[var(--border-strong)] rounded px-2.5 py-1.5 text-xs font-mono tabular-nums text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />

          {parsedInput.kind === 'invalid' && (
            <div className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded px-2.5 py-1.5">
              {parsedInput.message}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {examples.map((ex) => {
              const active =
                parsedInput.kind !== 'empty' &&
                parsedInput.kind !== 'invalid' &&
                parsedInput.handDigits === ex.digits;
              return (
                <button
                  key={ex.digits}
                  type="button"
                  onClick={() => onSearchTextChange(ex.digits)}
                  className={`text-xs px-2 py-1 rounded border font-mono tabular-nums transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent-soft-text)] font-medium'
                      : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
                  }`}
                >
                  {ex.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* フィルター */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            絞り込みフィルター
          </span>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => onFilterChange(DEFAULT_TAMENMATI_FILTER)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              リセット
            </button>
          )}
        </div>

        {/* 待ち種類数下限 */}
        <div>
          <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
            待ち種類数下限
          </div>
          <div className="flex flex-wrap gap-1">
            {minWaitOptions.map((n) => {
              const active = filter.minWaitCount === n;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => onFilterChange({ ...filter, minWaitCount: n })}
                  className={`text-xs px-2.5 py-1 rounded border font-mono tabular-nums transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)] font-semibold'
                      : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
                  }`}
                >
                  {n === 1 ? 'すべて' : `${n}面+`}
                </button>
              );
            })}
          </div>
        </div>

        {/* 連結塊限定 */}
        <label className="flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer">
          <input
            type="checkbox"
            checked={filter.connectedOnly}
            onChange={(e) =>
              onFilterChange({ ...filter, connectedOnly: e.target.checked })
            }
            className="accent-[var(--accent)]"
          />
          <span>連結塊のみ（隣接牌の間隔2以内）</span>
        </label>

        {/* 手牌に含む牌 */}
        <div className="pt-2.5 border-t border-[var(--border)]">
          <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
            手牌に含む牌（AND）
          </div>
          <div className="grid grid-cols-9 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
              const active = filter.includeTiles.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleToggleInclude(n)}
                  className={`py-1 text-xs font-mono font-semibold tabular-nums rounded border transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)]'
                      : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        {/* 手牌から除外する牌 */}
        <div>
          <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
            手牌から除外する牌
          </div>
          <div className="grid grid-cols-9 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
              const active = filter.excludeTiles.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleToggleExclude(n)}
                  className={`py-1 text-xs font-mono font-semibold tabular-nums rounded border transition cursor-pointer ${
                    active
                      ? 'bg-[var(--danger)] border-[var(--danger)] text-white'
                      : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--danger-border)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>

        {/* 待ち牌で絞り込み */}
        <div>
          <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
            待ち牌を含む（AND）
          </div>
          <div className="grid grid-cols-9 gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
              const active = filter.requiredWaits.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleToggleWait(n)}
                  className={`py-1 text-xs font-mono font-semibold tabular-nums rounded border transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent-soft-text)]'
                      : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
