import React from 'react';
import {
  NumericSuit,
  TamenmatiEntry,
  TamenmatiSortKey,
} from '../../types';
import { TileSequenceFromCounts, WaitChips } from '../TileChip';

interface TamenmatiRankingTableProps {
  suit: NumericSuit;
  entries: TamenmatiEntry[];
  sortKey: TamenmatiSortKey;
  page: number;
  pageSize?: number;
  onSortKeyChange: (key: TamenmatiSortKey) => void;
  onPageChange: (page: number) => void;
  onSelectEntry: (digits: string) => void;
}

const SORT_OPTIONS: { key: TamenmatiSortKey; label: string }[] = [
  { key: 'tiles_desc', label: '待ち枚数順' },
  { key: 'types_desc', label: '待ち種類数順' },
  { key: 'hand_asc', label: '牌姿昇順' },
];

export const TamenmatiRankingTable: React.FC<TamenmatiRankingTableProps> = ({
  suit,
  entries,
  sortKey,
  page,
  pageSize = 50,
  onSortKeyChange,
  onPageChange,
  onSelectEntry,
}) => {
  const totalPages = Math.max(1, Math.ceil(entries.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const visibleEntries = entries.slice(startIdx, startIdx + pageSize);

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            聴牌ランキング一覧
          </h2>
          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
            ({entries.length.toLocaleString()}件)
          </span>
        </div>

        <div className="inline-flex bg-[var(--bg-subtle)] p-0.5 rounded border border-[var(--border)] self-start sm:self-auto">
          {SORT_OPTIONS.map((opt) => {
            const active = sortKey === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onSortKeyChange(opt.key)}
                className={`text-xs px-2.5 py-1 rounded-[3px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleEntries.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--text-muted)]">
          条件に一致する聴牌形がありません
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                  <th className="py-2 px-2 font-medium">順位</th>
                  <th className="py-2 px-2 font-medium">手牌</th>
                  <th className="py-2 px-2 font-medium">待ち牌</th>
                  <th className="py-2 px-2 font-medium text-right">種類</th>
                  <th className="py-2 px-2 font-medium text-right">待ち枚数</th>
                  <th className="py-2 px-2 font-medium text-right">特徴</th>
                </tr>
              </thead>
              <tbody>
                {visibleEntries.map((entry, idx) => {
                  const displayRank =
                    sortKey === 'types_desc'
                      ? entry.rankByTypes
                      : sortKey === 'tiles_desc'
                      ? entry.rankByTiles
                      : startIdx + idx + 1;

                  return (
                    <tr
                      key={entry.key}
                      onClick={() => onSelectEntry(entry.handDigits)}
                      className="border-b border-[var(--border)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                    >
                      <td className="py-2 px-2 font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                        {displayRank.toLocaleString()}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <TileSequenceFromCounts
                          counts={entry.counts}
                          suit={suit}
                          size="sm"
                        />
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap">
                        <WaitChips waits={entry.waits} suit={suit} />
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                        {entry.waitCount}種
                      </td>
                      <td className="py-2 px-2 text-right font-mono font-bold tabular-nums text-[var(--accent)] whitespace-nowrap">
                        {entry.totalWaitTiles}枚
                      </td>
                      <td className="py-2 px-2 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {entry.isConnected && (
                            <span className="px-1.5 py-0.5 rounded-[3px] bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-muted)]">
                              連結
                            </span>
                          )}
                          {entry.hasChiitoitsuWait && (
                            <span className="px-1.5 py-0.5 rounded-[3px] bg-[var(--accent-soft)] border border-[var(--accent-soft-border)] text-[var(--accent-soft-text)]">
                              七対子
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

          {totalPages > 1 && (
            <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
              <div className="font-mono tabular-nums text-[var(--text-muted)]">
                {(startIdx + 1).toLocaleString()}〜
                {Math.min(startIdx + pageSize, entries.length).toLocaleString()} /{' '}
                {entries.length.toLocaleString()}件
              </div>

              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => onPageChange(1)}
                  className="px-2 py-1 rounded bg-[var(--bg-control)] border border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  最初
                </button>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => onPageChange(safePage - 1)}
                  className="px-2.5 py-1 rounded bg-[var(--bg-control)] border border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  前へ
                </button>
                <span className="px-2 font-mono tabular-nums text-[var(--text-primary)]">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => onPageChange(safePage + 1)}
                  className="px-2.5 py-1 rounded bg-[var(--bg-control)] border border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  次へ
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => onPageChange(totalPages)}
                  className="px-2 py-1 rounded bg-[var(--bg-control)] border border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  最後
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
