import React from 'react';
import { FilterCriteria, TileType } from '../types';
import { TileChip } from './TileChip';

interface FilterPanelProps {
  tiles: TileType[];
  allTags: string[];
  criteria: FilterCriteria;
  onCriteriaChange: (newCriteria: FilterCriteria) => void;
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  tiles,
  allTags,
  criteria,
  onCriteriaChange,
}) => {
  const cycleTileState = (tileId: string) => {
    const isIncluded = criteria.includeTileIds.includes(tileId);
    const isExcluded = criteria.excludeTileIds.includes(tileId);

    let nextInclude = [...criteria.includeTileIds];
    let nextExclude = [...criteria.excludeTileIds];

    if (!isIncluded && !isExcluded) {
      nextInclude.push(tileId);
    } else if (isIncluded) {
      nextInclude = nextInclude.filter((id) => id !== tileId);
      nextExclude.push(tileId);
    } else {
      nextExclude = nextExclude.filter((id) => id !== tileId);
    }

    onCriteriaChange({
      ...criteria,
      includeTileIds: nextInclude,
      excludeTileIds: nextExclude,
    });
  };

  const cycleTagState = (tag: string) => {
    const isReq = criteria.requiredTags.includes(tag);
    const isExc = criteria.excludedTags.includes(tag);

    let nextReq = [...criteria.requiredTags];
    let nextExc = [...criteria.excludedTags];

    if (!isReq && !isExc) {
      nextReq.push(tag);
    } else if (isReq) {
      nextReq = nextReq.filter((t) => t !== tag);
      nextExc.push(tag);
    } else {
      nextExc = nextExc.filter((t) => t !== tag);
    }

    onCriteriaChange({
      ...criteria,
      requiredTags: nextReq,
      excludedTags: nextExc,
    });
  };

  const handleReset = () => {
    onCriteriaChange({
      requiredTags: [],
      excludedTags: [],
      includeTileIds: [],
      excludeTileIds: [],
    });
  };

  const hasFilter =
    criteria.requiredTags.length > 0 ||
    criteria.excludedTags.length > 0 ||
    criteria.includeTileIds.length > 0 ||
    criteria.excludeTileIds.length > 0;

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-muted)]">
          消去法フィルター
        </span>
        <div className="flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] inline-block" />
            必須
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--danger)] inline-block" />
            除外
          </span>
          {hasFilter && (
            <button
              type="button"
              onClick={handleReset}
              className="underline hover:text-[var(--text-primary)] cursor-pointer"
            >
              解除
            </button>
          )}
        </div>
      </div>

      {/* 牌の指定 */}
      <div className="flex flex-wrap gap-1.5">
        {tiles.map((tile) => {
          const isIncluded = criteria.includeTileIds.includes(tile.id);
          const isExcluded = criteria.excludeTileIds.includes(tile.id);

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => cycleTileState(tile.id)}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-xs font-mono font-medium transition cursor-pointer ${
                isIncluded
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent-soft-text)]'
                  : isExcluded
                  ? 'bg-[var(--danger-soft)] border-[var(--danger-border)] text-[var(--danger)] line-through'
                  : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
              }`}
            >
              <TileChip suit={tile.suit} num={tile.number} size="sm" />
              <span>{tile.id}</span>
            </button>
          );
        })}
      </div>

      {/* 特徴タグ */}
      {allTags.length > 0 && (
        <div className="pt-2.5 border-t border-[var(--border)] flex flex-wrap gap-1.5">
          {allTags.map((tag) => {
            const isReq = criteria.requiredTags.includes(tag);
            const isExc = criteria.excludedTags.includes(tag);

            return (
              <button
                key={tag}
                type="button"
                onClick={() => cycleTagState(tag)}
                className={`px-2 py-1 rounded border text-xs font-medium transition cursor-pointer ${
                  isReq
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent-soft-text)]'
                    : isExc
                    ? 'bg-[var(--danger-soft)] border-[var(--danger-border)] text-[var(--danger)] line-through'
                    : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
