import React from 'react';
import { TedashiAnalysisResult, WaitCategory } from '../../types';
import { getSuitLabel } from '../../lib/tedashiAnalyzer';
import { WaitChips } from '../TileChip';

interface TedashiWaitChartProps {
  result: TedashiAnalysisResult;
  selectedWaitKey: string | null;
  onSelectWaitKey: (key: string | null) => void;
}

const WAIT_CATEGORY_LABEL: Record<WaitCategory, string> = {
  ryanmen_multi: '両面・多面',
  nobetan_aryanmen: '亜両面',
  kanchan_penchan_shabo: '愚形',
  pure_tanki: '単騎',
  completed: '完成',
};

export const TedashiWaitChart: React.FC<TedashiWaitChartProps> = ({
  result,
  selectedWaitKey,
  onSelectWaitKey,
}) => {
  const {
    params,
    routes,
    waitGroups,
    completedProbability,
    suitWaitProbability,
    otherHeadShare,
    sameHeadShare,
  } = result;

  const suitLabel = getSuitLabel(params.suit);
  const topWait = waitGroups[0];
  const useWholeScale = params.includeCompleted;

  const topGroups = waitGroups.slice(0, 12);
  const completedCount = params.includeCompleted
    ? routes.filter((r) => r.waitCategory === 'completed').length
    : 0;

  const maxPct = Math.max(
    0.01,
    ...(params.includeCompleted ? [completedProbability * 100] : []),
    ...topGroups.map((g) => (useWholeScale ? g.probability : g.conditionalProbability) * 100)
  );

  const handleRowClick = (waitKey: string) => {
    onSelectWaitKey(selectedWaitKey === waitKey ? null : waitKey);
  };

  return (
    <div className="space-y-4">
      {/* 1行メトリクス帯 */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">{suitLabel}待ち確率</div>
          <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--accent)]">
            {(suitWaitProbability * 100).toFixed(1)}%
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono tabular-nums">
            先埋まり {(completedProbability * 100).toFixed(1)}%
          </div>
        </div>

        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">最有力待ち</div>
          {topWait ? (
            <div className="mt-1 flex items-center gap-2">
              <WaitChips waits={topWait.waits} suit={params.suit} />
              <span className="text-xs font-mono font-semibold tabular-nums text-[var(--text-muted)]">
                {((useWholeScale ? topWait.probability : topWait.conditionalProbability) * 100).toFixed(1)}%
              </span>
            </div>
          ) : (
            <div className="text-sm font-mono text-[var(--text-muted)] mt-1">該当なし</div>
          )}
        </div>

        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">雀頭比率</div>
          <div className="text-sm font-semibold font-mono tabular-nums mt-1.5 text-[var(--text-primary)]">
            他色 {(otherHeadShare * 100).toFixed(0)}% / 同色 {(sameHeadShare * 100).toFixed(0)}%
          </div>
        </div>

        <div className="px-4 py-3 border-[var(--border)]">
          <div className="text-xs text-[var(--text-muted)]">成立ルート</div>
          <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--text-primary)]">
            {routes.length.toLocaleString()}
            <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
              件 ({waitGroups.length}種)
            </span>
          </div>
        </div>
      </div>

      {/* 最終待ち分布ランキング */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border)]">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            最終待ち分布（上位12種）
          </h2>
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>行クリックで絞り込み</span>
            {selectedWaitKey !== null && (
              <button
                type="button"
                onClick={() => onSelectWaitKey(null)}
                className="px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-soft-border)] text-[var(--accent-soft-text)] font-medium cursor-pointer"
              >
                解除
              </button>
            )}
          </div>
        </div>

        {topGroups.length === 0 && !params.includeCompleted ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            条件に一致する最終待ちルートがありません
          </div>
        ) : (
          <div className="space-y-1.5">
            {params.includeCompleted && completedProbability > 0 && (() => {
              const pct = completedProbability * 100;
              const widthPct = Math.max(2, (pct / maxPct) * 100);
              const isSelected = selectedWaitKey === 'completed';
              const isDimmed = selectedWaitKey !== null && !isSelected;
              return (
                <button
                  type="button"
                  onClick={() => handleRowClick('completed')}
                  style={{ opacity: isDimmed ? 0.45 : 1 }}
                  className={`w-full px-2 py-1.5 rounded flex items-center gap-3 text-left transition cursor-pointer ${
                    isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="w-24 shrink-0">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      完成（相方待）
                    </span>
                  </div>
                  <div className="w-20 shrink-0 text-xs text-[var(--text-muted)]">
                    先埋まり
                  </div>
                  <div className="flex-1 h-4 rounded-xs overflow-hidden bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-xs transition-all"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: 'var(--bar-muted)',
                      }}
                    />
                  </div>
                  <div className="w-14 text-right text-xs font-mono font-bold tabular-nums text-[var(--text-primary)]">
                    {pct.toFixed(1)}%
                  </div>
                  <div className="w-14 text-right text-xs font-mono tabular-nums text-[var(--text-muted)] hidden sm:block">
                    {completedCount}件
                  </div>
                </button>
              );
            })()}

            {topGroups.map((g, idx) => {
              const pct = (useWholeScale ? g.probability : g.conditionalProbability) * 100;
              const widthPct = Math.max(2, (pct / maxPct) * 100);
              const isSelected = selectedWaitKey === g.waitKey;
              const isDimmed = selectedWaitKey !== null && !isSelected;
              const barColor =
                idx === 0
                  ? 'var(--bar-main)'
                  : idx < 3
                  ? 'var(--bar-sub)'
                  : 'var(--bar-muted)';

              return (
                <button
                  key={g.waitKey}
                  type="button"
                  onClick={() => handleRowClick(g.waitKey)}
                  style={{ opacity: isDimmed ? 0.45 : 1 }}
                  className={`w-full px-2 py-1.5 rounded flex items-center gap-3 text-left transition cursor-pointer ${
                    isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="w-24 shrink-0 flex items-center">
                    <WaitChips waits={g.waits} suit={params.suit} />
                  </div>
                  <div className="w-20 shrink-0 text-xs text-[var(--text-muted)]">
                    {WAIT_CATEGORY_LABEL[g.waitCategory]}
                  </div>
                  <div className="flex-1 h-4 rounded-xs overflow-hidden bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-xs transition-all"
                      style={{ width: `${widthPct}%`, backgroundColor: barColor }}
                    />
                  </div>
                  <div className="w-14 text-right text-xs font-mono font-bold tabular-nums text-[var(--text-primary)]">
                    {pct.toFixed(1)}%
                  </div>
                  <div className="w-14 text-right text-xs font-mono tabular-nums text-[var(--text-muted)] hidden sm:block">
                    {g.routeCount}件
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
