import React, { useState } from 'react';
import { TedashiParams, NumericSuit, HeadFilter } from '../../types';
import { createTedashiPreset } from '../../lib/tedashiAnalyzer';

interface TedashiInputPanelProps {
  params: TedashiParams;
  onChange: (next: TedashiParams) => void;
}

const SUIT_OPTIONS: { value: NumericSuit; short: string; suffix: string }[] = [
  { value: 'man', short: '萬', suffix: 'm' },
  { value: 'pin', short: '筒', suffix: 'p' },
  { value: 'sou', short: '索', suffix: 's' },
];

type PresetId = 'interval_2p' | 'interval_2p_4p2' | 'interval_1p' | 'single_4p';

const PRESET_OPTIONS: { id: PresetId; label: string }[] = [
  { id: 'interval_2p', label: '2p間隔' },
  { id: 'interval_2p_4p2', label: '2p間隔・4p2枚見え' },
  { id: 'interval_1p', label: '1p間隔' },
  { id: 'single_4p', label: '4p単発' },
];

export const TedashiInputPanel: React.FC<TedashiInputPanelProps> = ({
  params,
  onChange,
}) => {
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const suffix = params.suit[0];
  const isTwoDiscards = params.discards.length === 2;

  const discardCounts = new Array<number>(9).fill(0);
  for (const d of params.discards) {
    if (d >= 1 && d <= 9) discardCounts[d - 1] += 1;
  }

  const clampRemaining = (counts: number[], nextDiscards: [number] | [number, number]) => {
    const dc = new Array<number>(9).fill(0);
    for (const d of nextDiscards) {
      if (d >= 1 && d <= 9) dc[d - 1] += 1;
    }
    return counts.map((c, idx) => Math.max(0, Math.min(4 - dc[idx], c)));
  };

  const handleSuitChange = (suit: NumericSuit) => {
    onChange({ ...params, suit });
  };

  const handleModeToggle = (twoDiscards: boolean) => {
    if (twoDiscards === isTwoDiscards) return;
    const d1 = params.discards[0];
    const nextDiscards: [number] | [number, number] = twoDiscards ? [d1, d1] : [d1];
    const adjusted = params.remainingCounts.map((c, idx) => {
      const prevDc = discardCounts[idx];
      const nextDc = nextDiscards.filter((d) => d === idx + 1).length;
      const pool0 = Math.min(4, c + prevDc);
      return Math.max(0, Math.min(4 - nextDc, pool0 - nextDc));
    });
    setActiveSlot(0);
    onChange({
      ...params,
      discards: nextDiscards,
      remainingCounts: adjusted,
    });
  };

  const handleDiscardValueChange = (pos: 0 | 1, val: number) => {
    const nextDiscards: [number] | [number, number] =
      params.discards.length === 2
        ? pos === 0
          ? [val, params.discards[1]]
          : [params.discards[0], val]
        : [val];

    const adjusted = params.remainingCounts.map((c, idx) => {
      const prevDc = discardCounts[idx];
      const nextDc = nextDiscards.filter((d) => d === idx + 1).length;
      const pool0 = Math.min(4, c + prevDc);
      return Math.max(0, Math.min(4 - nextDc, pool0 - nextDc));
    });

    onChange({
      ...params,
      discards: nextDiscards,
      remainingCounts: adjusted,
    });
  };

  const handleCountDelta = (index: number, delta: number) => {
    const maxAllowed = 4 - discardCounts[index];
    const next = [...params.remainingCounts];
    next[index] = Math.max(0, Math.min(maxAllowed, next[index] + delta));
    onChange({ ...params, remainingCounts: next });
  };

  const handleResetAllCounts = () => {
    const next = new Array<number>(9).fill(4);
    onChange({
      ...params,
      remainingCounts: clampRemaining(next, params.discards),
    });
  };

  const isPresetMatch = (id: PresetId): boolean => {
    const p = createTedashiPreset(id);
    return (
      p.suit === params.suit &&
      p.discards.join(',') === params.discards.join(',') &&
      p.remainingCounts.join(',') === params.remainingCounts.join(',')
    );
  };

  const currentSlot: 0 | 1 = isTwoDiscards ? activeSlot : 0;

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-4">
      {/* プリセット */}
      <div>
        <div className="text-xs font-medium text-[var(--text-muted)] mb-2">
          プリセット
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_OPTIONS.map((preset) => {
            const active = isPresetMatch(preset.id);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setActiveSlot(0);
                  onChange(createTedashiPreset(preset.id));
                }}
                className={`text-xs px-2.5 py-1.5 rounded border font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent-soft-text)]'
                    : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)] hover:border-[var(--accent-soft-border)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 対象色・手出し回数 */}
      <div className="pt-3.5 border-t border-[var(--border)] grid grid-cols-2 gap-3">
        <div>
          <div className="text-xs font-medium text-[var(--text-muted)] mb-1.5">
            対象色
          </div>
          <div className="grid grid-cols-3 p-0.5 rounded bg-[var(--bg-control)] border border-[var(--border-strong)]">
            {SUIT_OPTIONS.map((opt) => {
              const active = params.suit === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSuitChange(opt.value)}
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
            手出し回数
          </div>
          <div className="grid grid-cols-2 p-0.5 rounded bg-[var(--bg-control)] border border-[var(--border-strong)]">
            {[
              { two: false, label: '1回' },
              { two: true, label: '2回' },
            ].map((opt) => {
              const active = isTwoDiscards === opt.two;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => handleModeToggle(opt.two)}
                  className={`text-xs py-1 rounded-[3px] font-medium transition cursor-pointer ${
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
      </div>

      {/* 手出し牌 1〜9 ワンクリック選択 */}
      <div className="pt-3.5 border-t border-[var(--border)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            手出し牌
          </span>
          {isTwoDiscards ? (
            <div className="inline-flex gap-1">
              <button
                type="button"
                onClick={() => setActiveSlot(0)}
                className={`text-xs px-2 py-0.5 rounded border font-mono tabular-nums cursor-pointer transition ${
                  currentSlot === 0
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent-soft-text)] font-semibold'
                    : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-muted)]'
                }`}
              >
                1打目: {params.discards[0]}{suffix}
              </button>
              <button
                type="button"
                onClick={() => setActiveSlot(1)}
                className={`text-xs px-2 py-0.5 rounded border font-mono tabular-nums cursor-pointer transition ${
                  currentSlot === 1
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)] text-[var(--accent-soft-text)] font-semibold'
                    : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-muted)]'
                }`}
              >
                2打目: {params.discards[1]}{suffix}
              </button>
            </div>
          ) : (
            <span className="text-xs font-mono font-semibold tabular-nums text-[var(--text-primary)]">
              宣言牌: {params.discards[0]}{suffix}
            </span>
          )}
        </div>

        <div className="grid grid-cols-9 gap-1">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const isCurrent = params.discards[currentSlot] === n;
            const isOtherSlot = isTwoDiscards && params.discards[1 - currentSlot] === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => handleDiscardValueChange(currentSlot, n)}
                className={`py-1.5 text-xs font-mono font-semibold tabular-nums rounded border transition cursor-pointer ${
                  isCurrent
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)]'
                    : isOtherSlot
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

      {/* 1〜9 未知残り枚数 */}
      <div className="pt-3.5 border-t border-[var(--border)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            未知残り枚数
          </span>
          <button
            type="button"
            onClick={handleResetAllCounts}
            className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
          >
            最大に戻す
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {params.remainingCounts.map((count, idx) => {
            const num = idx + 1;
            const dc = discardCounts[idx];
            const maxAllowed = 4 - dc;
            return (
              <div
                key={num}
                className={`px-2 py-1.5 rounded border flex items-center justify-between gap-1 ${
                  dc > 0
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-soft-border)]'
                    : 'bg-[var(--bg-subtle)] border-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`text-xs font-mono font-bold tabular-nums ${
                    dc > 0 ? 'text-[var(--accent-soft-text)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {num}{suffix}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleCountDelta(idx, -1)}
                    disabled={count <= 0}
                    aria-label={`${num}${suffix}を減らす`}
                    className="w-5 h-5 rounded-[3px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-bold leading-none flex items-center justify-center disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    -
                  </button>
                  <span className="text-xs font-mono font-bold tabular-nums w-3 text-center text-[var(--text-primary)]">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCountDelta(idx, 1)}
                    disabled={count >= maxAllowed}
                    aria-label={`${num}${suffix}を増やす`}
                    className="w-5 h-5 rounded-[3px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-primary)] text-xs font-bold leading-none flex items-center justify-center disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 詳細条件（折りたたみ） */}
      <div className="pt-3 border-t border-[var(--border)]">
        <button
          type="button"
          onClick={() => setDetailsOpen((prev) => !prev)}
          className="w-full flex items-center justify-between text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <span>詳細条件（雀頭・ロス・競争率）</span>
          <span className="font-mono">{detailsOpen ? '- 閉じる' : '+ 開く'}</span>
        </button>

        {detailsOpen && (
          <div className="mt-3 space-y-3 text-xs">
            <div>
              <div className="text-[var(--text-muted)] mb-1">雀頭配置</div>
              <div className="grid grid-cols-3 p-0.5 rounded bg-[var(--bg-control)] border border-[var(--border-strong)]">
                {(
                  [
                    { val: 'all', label: 'すべて' },
                    { val: 'other', label: '他色頭' },
                    { val: 'same', label: '同色頭' },
                  ] as { val: HeadFilter; label: string }[]
                ).map((opt) => {
                  const active = params.headFilter === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => onChange({ ...params, headFilter: opt.val })}
                      className={`py-1 rounded-[3px] font-medium transition cursor-pointer ${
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

            <div>
              <div className="text-[var(--text-muted)] mb-1">ロス許容</div>
              <div className="grid grid-cols-2 p-0.5 rounded bg-[var(--bg-control)] border border-[var(--border-strong)]">
                {[
                  { val: 0, label: '0枚' },
                  { val: 2, label: '2枚以内' },
                ].map((opt) => {
                  const active = params.maxLossTolerance === opt.val;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() =>
                        onChange({ ...params, maxLossTolerance: opt.val })
                      }
                      className={`py-1 rounded-[3px] font-medium transition cursor-pointer ${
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

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[var(--text-muted)]">相方ブロック有効牌</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">
                  {params.otherWaitCount}枚
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={params.otherWaitCount}
                  disabled={!isTwoDiscards}
                  onChange={(e) =>
                    onChange({ ...params, otherWaitCount: Number(e.target.value) })
                  }
                  className="flex-1 accent-[var(--accent)] cursor-pointer disabled:opacity-40"
                />
                {[4, 8].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={!isTwoDiscards}
                    onClick={() => onChange({ ...params, otherWaitCount: val })}
                    className={`px-2 py-0.5 rounded-[3px] border font-mono tabular-nums transition cursor-pointer disabled:opacity-40 ${
                      params.otherWaitCount === val
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)]'
                        : 'bg-[var(--bg-control)] border-[var(--border-strong)] text-[var(--text-primary)]'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1 text-[var(--text-primary)]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.excludePureTanki}
                  onChange={(e) =>
                    onChange({ ...params, excludePureTanki: e.target.checked })
                  }
                  className="accent-[var(--accent)]"
                />
                <span>純粋単騎を除外</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.requireRelated}
                  onChange={(e) =>
                    onChange({ ...params, requireRelated: e.target.checked })
                  }
                  className="accent-[var(--accent)]"
                />
                <span>連結ブロック限定</span>
              </label>

              <label
                className={`flex items-center gap-2 ${
                  isTwoDiscards ? 'cursor-pointer' : 'text-[var(--text-muted)] cursor-not-allowed'
                }`}
              >
                <input
                  type="checkbox"
                  checked={params.requireKeepReason}
                  disabled={!isTwoDiscards}
                  onChange={(e) =>
                    onChange({ ...params, requireKeepReason: e.target.checked })
                  }
                  className="accent-[var(--accent)] disabled:opacity-40"
                />
                <span>間隔保持理由あり</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={params.includeCompleted}
                  onChange={(e) =>
                    onChange({ ...params, includeCompleted: e.target.checked })
                  }
                  className="accent-[var(--accent)]"
                />
                <span>同色先埋まりを含む</span>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
