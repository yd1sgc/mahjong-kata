import React from 'react';
import {
  NanikiruResult,
  NumericSuit,
  TamenmatiHandSize,
  TamenmatiSearchResult,
} from '../../types';
import { TileChip, TileSequenceFromCounts, WaitChips } from '../TileChip';

interface TamenmatiSearchCardProps {
  suit: NumericSuit;
  activeHandSize: TamenmatiHandSize;
  searchResult: TamenmatiSearchResult | null;
  nanikiruResult: NanikiruResult | null;
  onSelectDigits: (digits: string, targetSize?: TamenmatiHandSize) => void;
}

export const TamenmatiSearchCard: React.FC<TamenmatiSearchCardProps> = ({
  suit,
  activeHandSize,
  searchResult,
  nanikiruResult,
  onSelectDigits,
}) => {
  if (!searchResult && !nanikiruResult) {
    return null;
  }

  const suffix = suit[0];

  if (searchResult) {
    const { entry, handDigits, handSize, counts, totalTenpaiCount } = searchResult;
    const isDiffSize = handSize !== activeHandSize;

    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              手牌検索結果（{handSize}枚形）
            </h2>
            {isDiffSize && (
              <button
                type="button"
                onClick={() => onSelectDigits(handDigits, handSize)}
                className="text-xs px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-soft-border)] text-[var(--accent-soft-text)] cursor-pointer"
              >
                一覧を{handSize}枚へ切替
              </button>
            )}
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
            正規化: {handDigits}{suffix}
          </span>
        </div>

        <div className="overflow-x-auto pb-1">
          <TileSequenceFromCounts counts={counts} suit={suit} size="md" />
        </div>

        {entry ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div className="bg-[var(--bg-subtle)] border border-[var(--border)] rounded p-3 md:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)]">待ち牌と残り枚数</span>
                <div className="flex items-center gap-1.5">
                  {entry.isConnected && (
                    <span className="text-xs px-1.5 py-0.5 rounded-[3px] bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-muted)]">
                      連結
                    </span>
                  )}
                  {entry.hasChiitoitsuWait && (
                    <span className="text-xs px-1.5 py-0.5 rounded-[3px] bg-[var(--accent-soft)] border border-[var(--accent-soft-border)] text-[var(--accent-soft-text)]">
                      {entry.isChiitoitsuOnly ? '七対子のみ' : '七対子含む'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <WaitChips waits={entry.waits} suit={suit} />
              </div>

              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[var(--text-muted)]">
                {entry.waitDetails.map((d) => (
                  <span key={d.tile}>
                    {d.tile}{suffix}: 残{d.remaining}枚
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-[var(--bg-subtle)] border border-[var(--border)] rounded p-3 flex flex-col justify-between gap-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-[var(--text-muted)]">待ち規模</span>
                <span className="text-base font-bold font-mono tabular-nums text-[var(--accent)]">
                  {entry.waitCount}種 {entry.totalWaitTiles}枚
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">枚数順順位</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {entry.rankByTiles.toLocaleString()}位 / {totalTenpaiCount.toLocaleString()}形
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">種類順順位</span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    {entry.rankByTypes.toLocaleString()}位
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-[var(--text-muted)] bg-[var(--bg-subtle)] border border-[var(--border)] rounded px-3 py-2.5">
            この手牌は聴牌していません（ノーテン）。
          </div>
        )}
      </div>
    );
  }

  if (!nanikiruResult) return null;

  const {
    handSize,
    targetHandSize,
    handDigits,
    counts,
    isAlreadyAgari,
    isAlreadyChiitoitsu,
    candidates,
  } = nanikiruResult;

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            何切る比較（{handSize}枚 → {targetHandSize}枚）
          </h2>
          {isAlreadyAgari && (
            <span className="text-xs px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-soft-border)] text-[var(--accent-soft-text)] font-medium">
              {isAlreadyChiitoitsu ? '和了形（七対子含む）' : '和了形'}
            </span>
          )}
        </div>
        <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
          {handDigits}{suffix}
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <TileSequenceFromCounts counts={counts} suit={suit} size="md" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
              <th className="py-2 px-2 font-medium">打牌</th>
              <th className="py-2 px-2 font-medium">打牌後手牌</th>
              <th className="py-2 px-2 font-medium">待ち牌</th>
              <th className="py-2 px-2 font-medium text-right">種類</th>
              <th className="py-2 px-2 font-medium text-right">実質待ち</th>
              <th className="py-2 px-2 font-medium text-right">状態 / 順位</th>
            </tr>
          </thead>
          <tbody>
            {candidates.map((cand) => {
              const hasDiffFromShape =
                cand.isTenpai && cand.effectiveWaitTiles !== cand.shapeTotalWaitTiles;
              return (
                <tr
                  key={cand.discardTile}
                  onClick={() => {
                    if (cand.isTenpai) {
                      onSelectDigits(cand.afterDigits, targetHandSize);
                    }
                  }}
                  className={`border-b border-[var(--border)] transition ${
                    cand.isTenpai
                      ? 'hover:bg-[var(--bg-hover)] cursor-pointer'
                      : 'opacity-55'
                  }`}
                >
                  <td className="py-2 px-2 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <span className="font-mono text-[var(--danger)] font-semibold">打</span>
                      <TileChip suit={suit} num={cand.discardTile} size="sm" />
                    </div>
                  </td>
                  <td className="py-2 px-2 whitespace-nowrap">
                    <TileSequenceFromCounts
                      counts={cand.afterCounts}
                      suit={suit}
                      size="sm"
                    />
                  </td>
                  <td className="py-2 px-2 whitespace-nowrap">
                    {cand.isTenpai ? (
                      <WaitChips waits={cand.waits} suit={suit} />
                    ) : (
                      <span className="text-[var(--text-muted)]">ノーテン</span>
                    )}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[var(--text-primary)]">
                    {cand.isTenpai ? `${cand.waitCount}種` : '-'}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {cand.isTenpai ? (
                      <>
                        <span className="font-bold text-[var(--accent)]">
                          {cand.effectiveWaitTiles}枚
                        </span>
                        {hasDiffFromShape && (
                          <span className="text-[var(--text-muted)] ml-1">
                            (形{cand.shapeTotalWaitTiles})
                          </span>
                        )}
                      </>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="py-2 px-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {cand.isFuriten && (
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger)] font-medium">
                          フリテン
                        </span>
                      )}
                      {cand.isChiitoitsuOnly && (
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-[var(--accent-soft)] border border-[var(--accent-soft-border)] text-[var(--accent-soft-text)]">
                          七対子
                        </span>
                      )}
                      {cand.rankByTiles !== null && (
                        <span className="font-mono tabular-nums text-[var(--text-muted)]">
                          {cand.rankByTiles.toLocaleString()}位
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
