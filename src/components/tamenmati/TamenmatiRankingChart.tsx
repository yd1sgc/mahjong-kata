import React, { useState } from 'react';
import {
  NumericSuit,
  TamenmatiDataset,
  TamenmatiEntry,
  TamenmatiWaitBucket,
} from '../../types';
import { TileSequenceFromCounts, WaitChips } from '../TileChip';

interface TamenmatiRankingChartProps {
  suit: NumericSuit;
  dataset: TamenmatiDataset;
  filteredEntries: TamenmatiEntry[];
  waitDistribution: TamenmatiWaitBucket[];
  minWaitCount: number;
  onSelectEntry: (digits: string) => void;
  onSelectMinWaitCount: (minWaitCount: number) => void;
}

export const TamenmatiRankingChart: React.FC<TamenmatiRankingChartProps> = ({
  suit,
  dataset,
  filteredEntries,
  waitDistribution,
  minWaitCount,
  onSelectEntry,
  onSelectMinWaitCount,
}) => {
  const [chartView, setChartView] = useState<'top15' | 'distribution'>('top15');

  const tenpaiRate = (dataset.entries.length / dataset.totalValidHands) * 100;
  const top15 = filteredEntries.slice(0, 15);
  const maxTopTiles = Math.max(1, ...top15.map((e) => e.totalWaitTiles));
  const maxBucketShapes = Math.max(1, ...waitDistribution.map((b) => b.shapeCount));

  let filteredMaxTiles = 0;
  let filteredMaxTypes = 0;
  for (let i = 0; i < filteredEntries.length; i++) {
    const e = filteredEntries[i];
    if (e.totalWaitTiles > filteredMaxTiles) filteredMaxTiles = e.totalWaitTiles;
    if (e.waitCount > filteredMaxTypes) filteredMaxTypes = e.waitCount;
  }

  return (
    <div className="space-y-4">
      {/* 1行メトリクス帯 */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">
            {dataset.handSize}枚形 聴牌数
          </div>
          <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--accent)]">
            {dataset.entries.length.toLocaleString()}
            <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
              ({tenpaiRate.toFixed(1)}%)
            </span>
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
            全{dataset.totalValidHands.toLocaleString()}形中
          </div>
        </div>

        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">絞り込み件数</div>
          <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--text-primary)]">
            {filteredEntries.length.toLocaleString()}
            <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
              形
            </span>
          </div>
        </div>

        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">最多待ち枚数</div>
          <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--text-primary)]">
            {filteredMaxTiles}
            <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
              枚 (全体最大 {dataset.maxTotalWaitTiles})
            </span>
          </div>
        </div>

        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">最多待ち種類</div>
          <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--text-primary)]">
            {filteredMaxTypes}
            <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
              面 (全体最大 {dataset.maxWaitCount})
            </span>
          </div>
        </div>
      </div>

      {/* 分布グラフ */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {chartView === 'top15'
              ? '待ち枚数 上位分布（最大15形）'
              : '待ち種類数別 聴牌形分布'}
          </h2>

          <div className="inline-flex bg-[var(--bg-subtle)] p-0.5 rounded border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setChartView('top15')}
              className={`text-xs px-3 py-1 rounded-[3px] font-medium transition cursor-pointer ${
                chartView === 'top15'
                  ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              上位15形
            </button>
            <button
              type="button"
              onClick={() => setChartView('distribution')}
              className={`text-xs px-3 py-1 rounded-[3px] font-medium transition cursor-pointer ${
                chartView === 'distribution'
                  ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              待ち種類数分布
            </button>
          </div>
        </div>

        {chartView === 'top15' ? (
          top15.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-muted)]">
              条件に一致する聴牌形がありません
            </div>
          ) : (
            <div className="space-y-1.5">
              {top15.map((entry, idx) => {
                const widthPct = Math.max(
                  3,
                  (entry.totalWaitTiles / maxTopTiles) * 100
                );
                const barColor =
                  idx === 0
                    ? 'var(--bar-main)'
                    : idx < 3
                    ? 'var(--bar-sub)'
                    : 'var(--bar-muted)';

                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => onSelectEntry(entry.handDigits)}
                    className="w-full px-2 py-1 rounded flex items-center gap-3 text-left hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    <div className="w-8 shrink-0 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                      #{entry.rankByTiles}
                    </div>
                    <div className="w-40 sm:w-56 shrink-0 overflow-x-auto">
                      <TileSequenceFromCounts
                        counts={entry.counts}
                        suit={suit}
                        size="sm"
                      />
                    </div>
                    <div className="flex-1 h-4 rounded-xs overflow-hidden bg-[var(--bg-subtle)] min-w-16">
                      <div
                        className="h-full rounded-xs transition-all"
                        style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <div className="w-20 text-right text-xs font-mono font-bold tabular-nums text-[var(--text-primary)] shrink-0">
                      {entry.totalWaitTiles}枚 ({entry.waitCount}種)
                    </div>
                    <div className="hidden lg:flex items-center shrink-0 min-w-28 justify-end">
                      <WaitChips waits={entry.waits} suit={suit} />
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : waitDistribution.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            条件に一致する聴牌形がありません
          </div>
        ) : (
          <div className="space-y-1.5">
            {waitDistribution.map((bucket) => {
              const widthPct = Math.max(
                2,
                (bucket.shapeCount / maxBucketShapes) * 100
              );
              const isSelected = minWaitCount === bucket.waitCount;
              const barColor =
                bucket.waitCount >= 7
                  ? 'var(--bar-main)'
                  : bucket.waitCount >= 4
                  ? 'var(--bar-sub)'
                  : 'var(--bar-muted)';

              return (
                <button
                  key={bucket.waitCount}
                  type="button"
                  onClick={() =>
                    onSelectMinWaitCount(
                      isSelected ? 1 : bucket.waitCount
                    )
                  }
                  className={`w-full px-2 py-1.5 rounded flex items-center gap-3 text-left transition cursor-pointer ${
                    isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="w-16 shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                    {bucket.waitCount}面待ち
                  </div>
                  <div className="flex-1 h-4 rounded-xs overflow-hidden bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-xs transition-all"
                      style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <div className="w-24 text-right text-xs font-mono font-bold tabular-nums text-[var(--text-primary)]">
                    {bucket.shapeCount.toLocaleString()}形
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
