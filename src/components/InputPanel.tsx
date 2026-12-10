import React, { useState } from 'react';
import { TileType, TileSuit } from '../types';
import { TILE_PRESETS, createTile } from '../lib/tiles';
import { X, Plus, Minus } from 'lucide-react';
import { TileChip } from './TileChip';

interface InputPanelProps {
  tiles: TileType[];
  handSize: number;
  onTilesChange: (tiles: TileType[]) => void;
  onHandSizeChange: (size: number) => void;
  onResetPreset: (presetIndex: number) => void;
}

const SUIT_ADD_ROWS: { suit: TileSuit; suffix: string }[] = [
  { suit: 'pin', suffix: 'p' },
  { suit: 'man', suffix: 'm' },
  { suit: 'sou', suffix: 's' },
];

export const InputPanel: React.FC<InputPanelProps> = ({
  tiles,
  handSize,
  onTilesChange,
  onHandSizeChange,
  onResetPreset,
}) => {
  const [showAddTiles, setShowAddTiles] = useState(false);
  const totalTilesInWall = tiles.reduce((acc, t) => acc + t.count, 0);

  const handleCountChange = (index: number, delta: number) => {
    const updated = [...tiles];
    const newCount = Math.max(0, Math.min(4, updated[index].count + delta));
    updated[index] = { ...updated[index], count: newCount };
    onTilesChange(updated);
  };

  const handleRemoveTile = (index: number) => {
    const updated = tiles.filter((_, i) => i !== index);
    onTilesChange(updated);
  };

  const handleAddTile = (suit: TileSuit, num: number) => {
    const id = suit === 'honor' ? `${num}z` : `${num}${suit[0]}`;
    if (tiles.some((t) => t.id === id)) return;
    const newTile = createTile(suit, num, 4);
    onTilesChange([...tiles, newTile]);
  };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-4">
      {/* プリセット */}
      <div>
        <label
          htmlFor="static-preset-select"
          className="block text-xs font-medium text-[var(--text-muted)] mb-1.5"
        >
          プリセット
        </label>
        <select
          id="static-preset-select"
          className="w-full text-xs bg-[var(--bg-control)] border border-[var(--border-strong)] text-[var(--text-primary)] rounded px-2.5 py-1.5 focus:outline-none focus:border-[var(--accent)]"
          onChange={(e) => onResetPreset(Number(e.target.value))}
          defaultValue={0}
        >
          {TILE_PRESETS.map((p, i) => (
            <option key={i} value={i}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {/* 手牌枚数 N */}
      <div className="pt-3.5 border-t border-[var(--border)] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">
            手牌枚数 <strong className="font-mono font-bold text-[var(--text-primary)] tabular-nums">N = {handSize}</strong>
          </span>
          <span className="font-mono text-[var(--text-muted)] tabular-nums">
            山 {totalTilesInWall}枚
          </span>
        </div>

        <input
          type="range"
          min={1}
          max={Math.max(1, Math.min(14, totalTilesInWall))}
          value={Math.min(handSize, Math.max(1, totalTilesInWall))}
          onChange={(e) => onHandSizeChange(Number(e.target.value))}
          disabled={totalTilesInWall === 0}
          className="w-full accent-[var(--accent)] cursor-pointer h-1.5 bg-[var(--bg-subtle)] rounded"
        />

        <div className="flex flex-wrap gap-1">
          {[3, 4, 5, 7, 10, 13, 14].map((size) => {
            const active = handSize === size;
            const disabled = size > totalTilesInWall;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onHandSizeChange(size)}
                disabled={disabled}
                className={`px-2.5 py-1 text-xs font-mono font-semibold tabular-nums rounded border transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)]'
                    : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* 対象牌と残枚数 */}
      <div className="pt-3.5 border-t border-[var(--border)] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[var(--text-muted)]">
            対象牌と残枚数
          </span>
          <span className="font-mono text-[var(--text-muted)] tabular-nums">
            {tiles.length}種
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {tiles.map((tile, idx) => (
            <div
              key={tile.id}
              className={`px-2 py-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-subtle)] flex items-center justify-between gap-1 ${
                tile.count === 0 ? 'opacity-50' : ''
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <TileChip suit={tile.suit} num={tile.number} size="sm" />
                <button
                  type="button"
                  onClick={() => handleRemoveTile(idx)}
                  aria-label={`${tile.label}を削除`}
                  className="text-[var(--text-muted)] hover:text-[var(--danger)] p-0.5 transition cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleCountChange(idx, -1)}
                  disabled={tile.count <= 0}
                  aria-label={`${tile.label}を減らす`}
                  className="w-5 h-5 rounded-[3px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-30 flex items-center justify-center text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                >
                  -
                </button>
                <span className="font-mono text-xs font-bold tabular-nums w-3 text-center text-[var(--text-primary)]">
                  {tile.count}
                </span>
                <button
                  type="button"
                  onClick={() => handleCountChange(idx, 1)}
                  disabled={tile.count >= 4}
                  aria-label={`${tile.label}を増やす`}
                  className="w-5 h-5 rounded-[3px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent)] disabled:opacity-30 flex items-center justify-center text-xs font-bold cursor-pointer disabled:cursor-not-allowed"
                >
                  +
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 牌を追加（折りたたみ） */}
      <div className="pt-3 border-t border-[var(--border)]">
        <button
          type="button"
          onClick={() => setShowAddTiles((prev) => !prev)}
          className="w-full flex items-center justify-between text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1">
            {showAddTiles ? <Minus className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            牌を追加
          </span>
          <span className="font-mono">{showAddTiles ? '閉じる' : '開く'}</span>
        </button>

        {showAddTiles && (
          <div className="mt-2.5 space-y-1.5">
            {SUIT_ADD_ROWS.map(({ suit, suffix }) => (
              <div key={suit} className="grid grid-cols-9 gap-1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
                  const id = `${n}${suffix}`;
                  const exists = tiles.some((t) => t.id === id);
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={exists}
                      onClick={() => handleAddTile(suit, n)}
                      className={`py-1 text-xs font-mono rounded-[3px] border transition ${
                        exists
                          ? 'bg-[var(--bg-subtle)] border-[var(--border)] text-[var(--text-muted)] opacity-35 cursor-default'
                          : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:border-[var(--accent-soft-border)] cursor-pointer'
                      }`}
                    >
                      {n}{suffix}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
