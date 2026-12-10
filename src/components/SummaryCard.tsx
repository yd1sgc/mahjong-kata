import React from 'react';
import { AnalysisResult, FilterCriteria } from '../types';

interface SummaryCardProps {
  result: AnalysisResult;
  filteredTotalCombinations: bigint;
  filteredShapesCount: number;
  filterCriteria: FilterCriteria;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  result,
  filteredTotalCombinations,
  filteredShapesCount,
  filterCriteria,
}) => {
  const isFiltered =
    filterCriteria.requiredTags.length > 0 ||
    filterCriteria.excludedTags.length > 0 ||
    filterCriteria.includeTileIds.length > 0 ||
    filterCriteria.excludeTileIds.length > 0;

  const totalCombNum = Number(result.totalCombinations);
  const filteredCombNum = Number(filteredTotalCombinations);
  const survivalRate = totalCombNum > 0 ? (filteredCombNum / totalCombNum) * 100 : 0;

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded grid grid-cols-2 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
      <div className="px-4 py-3 border-[var(--border)]">
        <div className="text-xs text-[var(--text-muted)]">全組合せ数</div>
        <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--text-primary)]">
          {result.totalCombinations.toLocaleString()}
          <span className="text-xs font-normal text-[var(--text-muted)] ml-1">通り</span>
        </div>
      </div>

      <div className="px-4 py-3 border-[var(--border)]">
        <div className="text-xs text-[var(--text-muted)]">牌姿パターン</div>
        <div className="text-lg font-bold font-mono tabular-nums mt-0.5 text-[var(--text-primary)]">
          {result.totalShapesCount}
          <span className="text-xs font-normal text-[var(--text-muted)] ml-1">
            種 ({result.distributionGroups.length}系統)
          </span>
        </div>
      </div>

      <div className="px-4 py-3 col-span-2 sm:col-span-1 border-[var(--border)]">
        <div className="text-xs text-[var(--text-muted)]">
          {isFiltered ? '絞り込み生存' : 'フィルター'}
        </div>
        <div
          className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
            isFiltered ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
          }`}
        >
          {isFiltered ? (
            <>
              {filteredShapesCount}種{' '}
              <span className="text-xs font-normal">
                ({survivalRate.toFixed(1)}% / {filteredTotalCombinations.toLocaleString()}通り)
              </span>
            </>
          ) : (
            <span className="text-sm font-medium">未適用</span>
          )}
        </div>
      </div>
    </div>
  );
};
