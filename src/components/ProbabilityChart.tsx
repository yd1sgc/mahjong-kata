import React from 'react';
import { DistributionGroup, HandShape, TileType } from '../types';
import { TileSequenceFromHand } from './TileChip';

interface ProbabilityChartProps {
  tiles: TileType[];
  groups: DistributionGroup[];
  shapes: HandShape[];
  viewMode: 'shapes' | 'groups';
  onViewModeChange: (mode: 'shapes' | 'groups') => void;
}

export const ProbabilityChart: React.FC<ProbabilityChartProps> = ({
  tiles,
  groups,
  shapes,
  viewMode,
  onViewModeChange,
}) => {
  const topShapes = shapes.slice(0, 10);
  const topGroups = groups.slice(0, 10);

  const maxPct =
    viewMode === 'shapes'
      ? Math.max(0.01, ...topShapes.map((s) => s.probability * 100))
      : Math.max(0.01, ...topGroups.map((g) => g.probability * 100));

  const isEmpty = viewMode === 'shapes' ? topShapes.length === 0 : topGroups.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          出現確率分布
        </h2>

        <div className="inline-flex bg-[var(--bg-subtle)] p-0.5 rounded border border-[var(--border)]">
          <button
            type="button"
            onClick={() => onViewModeChange('shapes')}
            className={`text-xs px-3 py-1 rounded-[3px] font-medium transition cursor-pointer ${
              viewMode === 'shapes'
                ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            牌姿別
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('groups')}
            className={`text-xs px-3 py-1 rounded-[3px] font-medium transition cursor-pointer ${
              viewMode === 'groups'
                ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            グループ別
          </button>
        </div>
      </div>

      {isEmpty ? (
        <div className="py-8 text-center text-xs text-[var(--text-muted)]">
          条件に一致するパターンがありません
        </div>
      ) : viewMode === 'shapes' ? (
        <div className="space-y-2">
          {topShapes.map((shape, idx) => {
            const pct = shape.probability * 100;
            const widthPct = Math.max(2, (pct / maxPct) * 100);
            const barColor =
              idx === 0
                ? 'var(--bar-main)'
                : idx < 3
                ? 'var(--bar-sub)'
                : 'var(--bar-muted)';

            return (
              <div key={shape.id} className="flex items-center gap-3">
                <div className="w-32 sm:w-40 shrink-0 overflow-x-auto">
                  <TileSequenceFromHand
                    tiles={tiles}
                    drawCounts={shape.drawCounts}
                    size="sm"
                  />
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
                <div className="w-24 text-right text-xs font-mono tabular-nums text-[var(--text-muted)] hidden sm:block">
                  {shape.combinations.toLocaleString()}通り
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {topGroups.map((group, idx) => {
            const pct = group.probability * 100;
            const widthPct = Math.max(2, (pct / maxPct) * 100);
            const barColor =
              idx === 0
                ? 'var(--bar-main)'
                : idx < 3
                ? 'var(--bar-sub)'
                : 'var(--bar-muted)';

            return (
              <div key={group.distribution.join('-')} className="flex items-center gap-3">
                <div className="w-24 sm:w-28 shrink-0 font-mono text-xs font-semibold text-[var(--text-primary)]">
                  {group.distribution.join('+')}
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
                <div className="w-28 text-right text-xs truncate text-[var(--text-muted)] hidden sm:block">
                  {group.patternName}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
