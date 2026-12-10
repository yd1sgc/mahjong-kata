import React from 'react';
import { NumericSuit, TileSuit, TileType } from '../types';
import { HONOR_NAMES } from '../lib/tiles';

interface TileChipProps {
  suit: TileSuit;
  num: number;
  size?: 'sm' | 'md';
}

const SUIT_LABEL_SHORT: Record<NumericSuit, string> = {
  man: '萬',
  pin: '筒',
  sou: '索',
};

const SUIT_COLOR: Record<NumericSuit, string> = {
  man: 'var(--suit-man)',
  pin: 'var(--suit-pin)',
  sou: 'var(--suit-sou)',
};

function getHonorColor(num: number): string {
  if (num === 6) return 'var(--suit-sou)';
  if (num === 7) return 'var(--suit-man)';
  return 'var(--suit-honor)';
}

export const TileChip: React.FC<TileChipProps> = ({ suit, num, size = 'sm' }) => {
  const sizeClass = size === 'sm' ? 'tile-chip tile-chip-sm' : 'tile-chip';

  if (suit === 'honor') {
    const label = HONOR_NAMES[num - 1] ?? `${num}z`;
    return (
      <span className={sizeClass} aria-label={label}>
        <span className="tile-chip-honor" style={{ color: getHonorColor(num) }}>
          {label}
        </span>
      </span>
    );
  }

  const color = SUIT_COLOR[suit];
  const shortLabel = SUIT_LABEL_SHORT[suit];
  const aria = `${num}${suit[0]}`;

  return (
    <span className={sizeClass} aria-label={aria}>
      <span className="tile-chip-num" style={{ color }}>
        {num}
      </span>
      <span className="tile-chip-suit" style={{ color }}>
        {shortLabel}
      </span>
    </span>
  );
};

interface TileSequenceFromCountsProps {
  counts: number[];
  suit: NumericSuit;
  size?: 'sm' | 'md';
}

export const TileSequenceFromCounts: React.FC<TileSequenceFromCountsProps> = ({
  counts,
  suit,
  size = 'sm',
}) => {
  const nums: number[] = [];
  for (let i = 0; i < counts.length; i++) {
    for (let c = 0; c < counts[i]; c++) {
      nums.push(i + 1);
    }
  }

  return (
    <span className="inline-flex items-center gap-0.5 align-middle">
      {nums.map((n, idx) => (
        <TileChip key={`${n}-${idx}`} suit={suit} num={n} size={size} />
      ))}
    </span>
  );
};

interface TileSequenceFromHandProps {
  tiles: TileType[];
  drawCounts: number[];
  size?: 'sm' | 'md';
}

export const TileSequenceFromHand: React.FC<TileSequenceFromHandProps> = ({
  tiles,
  drawCounts,
  size = 'sm',
}) => {
  const items: { suit: TileSuit; num: number; key: string }[] = [];
  for (let i = 0; i < tiles.length; i++) {
    const count = drawCounts[i] ?? 0;
    const tile = tiles[i];
    for (let c = 0; c < count; c++) {
      items.push({
        suit: tile.suit,
        num: tile.number,
        key: `${tile.id}-${c}`,
      });
    }
  }

  return (
    <span className="inline-flex items-center gap-0.5 align-middle">
      {items.map((item) => (
        <TileChip key={item.key} suit={item.suit} num={item.num} size={size} />
      ))}
    </span>
  );
};

interface WaitChipsProps {
  waits: number[];
  suit: NumericSuit;
  completedLabel?: string;
}

export const WaitChips: React.FC<WaitChipsProps> = ({
  waits,
  suit,
  completedLabel = '完成',
}) => {
  if (waits.length === 0) {
    return (
      <span className="text-xs font-medium text-[var(--text-muted)]">
        {completedLabel}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 align-middle">
      {waits.map((n, idx) => (
        <React.Fragment key={n}>
          {idx > 0 && (
            <span className="text-xs text-[var(--text-muted)]">-</span>
          )}
          <TileChip suit={suit} num={n} size="sm" />
        </React.Fragment>
      ))}
    </span>
  );
};
