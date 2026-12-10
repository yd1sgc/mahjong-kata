import React from 'react';
import { TedashiParams, NumericSuit, HeadFilter } from '../../types';
import { createTedashiPreset } from '../../lib/tedashiAnalyzer';
import { Sliders, RotateCcw } from 'lucide-react';

interface TedashiInputPanelProps {
  params: TedashiParams;
  onChange: (next: TedashiParams) => void;
}

const SUIT_OPTIONS: { value: NumericSuit; label: string; suffix: string }[] = [
  { value: 'man', label: '萬子', suffix: 'm' },
  { value: 'pin', label: '筒子', suffix: 'p' },
  { value: 'sou', label: '索子', suffix: 's' },
];

export const TedashiInputPanel: React.FC<TedashiInputPanelProps> = ({
  params,
  onChange,
}) => {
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
    // 1回/2回切替時は手出し牌の最大残り枚数に合わせて自動調整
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

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6 shadow-xl backdrop-blur space-y-6">
      {/* ヘッダーとプリセット */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-800/80">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">手出し読み・条件設定</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-400">プリセット:</span>
          <button
            type="button"
            onClick={() => onChange(createTedashiPreset('interval_2p'))}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/60 transition"
          >
            2p 間隔トイツ落とし
          </button>
          <button
            type="button"
            onClick={() => onChange(createTedashiPreset('interval_2p_4p2'))}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-blue-950/50 border border-blue-700/60 text-blue-300 hover:bg-blue-900/60 transition"
          >
            2p 間隔 (4p 2枚見え)
          </button>
          <button
            type="button"
            onClick={() => onChange(createTedashiPreset('interval_1p'))}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-purple-950/50 border border-purple-700/60 text-purple-300 hover:bg-purple-900/60 transition"
          >
            1p 間隔トイツ落とし
          </button>
          <button
            type="button"
            onClick={() => onChange(createTedashiPreset('single_4p'))}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-gray-300 hover:bg-gray-700 transition"
          >
            4p 単発手出し
          </button>
        </div>
      </div>

      {/* 対象色・手出し履歴 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 対象色 */}
        <div>
          <label className="block text-xs font-medium text-gray-300 mb-2">
            対象の色
          </label>
          <div className="grid grid-cols-3 gap-2">
            {SUIT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSuitChange(opt.value)}
                className={`text-xs py-2 px-3 rounded-lg border font-medium transition ${
                  params.suit === opt.value
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-gray-800/70 border-gray-700 text-gray-300 hover:bg-gray-800'
                }`}
              >
                {opt.label} ({opt.suffix})
              </button>
            ))}
          </div>
        </div>

        {/* 手出し回数 */}
        <div>
          <label className="block text-xs font-medium text-gray-300 mb-2">
            観測された手出し履歴
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleModeToggle(false)}
              className={`text-xs py-2 px-3 rounded-lg border font-medium transition ${
                !isTwoDiscards
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-gray-800/70 border-gray-700 text-gray-300 hover:bg-gray-800'
              }`}
            >
              1回手出し (リーチ宣言)
            </button>
            <button
              type="button"
              onClick={() => handleModeToggle(true)}
              className={`text-xs py-2 px-3 rounded-lg border font-medium transition ${
                isTwoDiscards
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-gray-800/70 border-gray-700 text-gray-300 hover:bg-gray-800'
              }`}
            >
              2回手出し (間隔落とし等)
            </button>
          </div>
        </div>

        {/* 手出し牌指定 */}
        <div>
          <label className="block text-xs font-medium text-gray-300 mb-2">
            手出しされた牌
          </label>
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-1.5 bg-gray-800/80 border border-gray-700 rounded-lg px-2.5 py-1.5">
              <span className="text-[11px] text-gray-400">
                {isTwoDiscards ? '1枚目:' : '宣言牌:'}
              </span>
              <select
                value={params.discards[0]}
                onChange={(e) => handleDiscardValueChange(0, Number(e.target.value))}
                className="flex-1 bg-transparent text-xs font-mono font-bold text-white focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                  <option key={n} value={n} className="bg-gray-900 text-gray-100">
                    {n}
                    {suffix}
                  </option>
                ))}
              </select>
            </div>

            {isTwoDiscards && (
              <>
                <span className="text-xs text-gray-500">-&gt;</span>
                <div className="flex-1 flex items-center gap-1.5 bg-gray-800/80 border border-gray-700 rounded-lg px-2.5 py-1.5">
                  <span className="text-[11px] text-gray-400">2枚目:</span>
                  <select
                    value={params.discards[1]}
                    onChange={(e) => handleDiscardValueChange(1, Number(e.target.value))}
                    className="flex-1 bg-transparent text-xs font-mono font-bold text-white focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                      <option key={n} value={n} className="bg-gray-900 text-gray-100">
                        {n}
                        {suffix}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 1〜9 未知残り枚数ステッパー */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-medium text-gray-300">
            現時点の未知残り枚数（自分の手牌・河の他見え牌を除いた 1〜9 の残り枚数）
          </label>
          <button
            type="button"
            onClick={handleResetAllCounts}
            className="text-xs flex items-center gap-1 text-gray-400 hover:text-gray-200 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            残り枚数を最大に戻す
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
          {params.remainingCounts.map((count, idx) => {
            const num = idx + 1;
            const dc = discardCounts[idx];
            const maxAllowed = 4 - dc;
            return (
              <div
                key={num}
                className={`rounded-xl border p-2.5 flex flex-col items-center gap-2 ${
                  dc > 0
                    ? 'bg-emerald-950/20 border-emerald-700/50'
                    : 'bg-gray-800/50 border-gray-700/70'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="font-mono text-sm font-bold text-white">
                    {num}
                    {suffix}
                  </span>
                  {dc > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      打x{dc}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between w-full gap-1">
                  <button
                    type="button"
                    onClick={() => handleCountDelta(idx, -1)}
                    disabled={count <= 0}
                    className="w-7 h-7 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-200 text-sm font-bold disabled:opacity-30 transition"
                  >
                    -
                  </button>
                  <span className="font-mono text-base font-bold text-emerald-400">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCountDelta(idx, 1)}
                    disabled={count >= maxAllowed}
                    className="w-7 h-7 rounded-md bg-gray-800 hover:bg-gray-700 text-gray-200 text-sm font-bold disabled:opacity-30 transition"
                  >
                    +
                  </button>
                </div>

                <span className="text-[10px] text-gray-400">
                  上限 {maxAllowed}枚
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 競争条件とフィルタ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-gray-800/80">
        {/* 相方ターツ有効牌枚数 */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-gray-300">
              相方ブロックの有効牌枚数 (U_other)
            </label>
            <span className="text-xs font-mono font-bold text-blue-400">
              {params.otherWaitCount} 枚
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1}
              max={12}
              value={params.otherWaitCount}
              onChange={(e) =>
                onChange({ ...params, otherWaitCount: Number(e.target.value) })
              }
              disabled={!isTwoDiscards}
              className="w-full accent-blue-500 cursor-pointer h-2 bg-gray-800 rounded-lg disabled:opacity-40"
            />
            <div className="flex gap-1 shrink-0">
              {[
                { label: '愚形 4', val: 4 },
                { label: '両面 8', val: 8 },
              ].map((q) => (
                <button
                  key={q.val}
                  type="button"
                  disabled={!isTwoDiscards}
                  onClick={() => onChange({ ...params, otherWaitCount: q.val })}
                  className={`text-xs px-2.5 py-1 rounded-md transition disabled:opacity-40 ${
                    params.otherWaitCount === q.val
                      ? 'bg-blue-500 text-white font-bold'
                      : 'bg-gray-800 hover:bg-gray-700 text-gray-300'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-gray-400 mt-1.5">
            2回手出し時、中間形が先に埋まる（同色完成）か相方が先に埋まる（同色待ち）かの競争率を決めます。
          </p>
        </div>

        {/* 各種条件切替 */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">雀頭配置:</span>
              <div className="flex bg-gray-800/80 p-0.5 rounded-lg border border-gray-700">
                {(
                  [
                    { val: 'all', label: 'すべて' },
                    { val: 'other', label: '他色頭 (P=0)' },
                    { val: 'same', label: '同色頭 (P=1)' },
                  ] as { val: HeadFilter; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => onChange({ ...params, headFilter: opt.val })}
                    className={`text-xs px-2.5 py-1 rounded-md transition ${
                      params.headFilter === opt.val
                        ? 'bg-emerald-500 text-white font-medium'
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">ロス許容:</span>
              <div className="flex bg-gray-800/80 p-0.5 rounded-lg border border-gray-700">
                {[
                  { val: 0, label: '厳密最大 (0枚)' },
                  { val: 2, label: '2枚以内' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() =>
                      onChange({ ...params, maxLossTolerance: opt.val })
                    }
                    className={`text-xs px-2.5 py-1 rounded-md transition ${
                      params.maxLossTolerance === opt.val
                        ? 'bg-emerald-500 text-white font-medium'
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={params.excludePureTanki}
                onChange={(e) =>
                  onChange({ ...params, excludePureTanki: e.target.checked })
                }
                className="accent-emerald-500 rounded"
              />
              純粋単騎を除外
            </label>
            <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={params.requireRelated}
                onChange={(e) =>
                  onChange({ ...params, requireRelated: e.target.checked })
                }
                className="accent-emerald-500 rounded"
              />
              関連連結ブロックのみ（孤立・分離ブロックを除外）
            </label>
            <label
              className={`flex items-center gap-1.5 cursor-pointer ${
                isTwoDiscards ? 'text-gray-300' : 'text-gray-500 cursor-not-allowed'
              }`}
            >
              <input
                type="checkbox"
                checked={params.requireKeepReason}
                disabled={!isTwoDiscards}
                onChange={(e) =>
                  onChange({ ...params, requireKeepReason: e.target.checked })
                }
                className="accent-emerald-500 rounded disabled:opacity-40"
              />
              2枚目を残す理由あり（間隔保持: 有効牌増分 &gt; 0）
            </label>
            <label className="flex items-center gap-1.5 text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={params.includeCompleted}
                onChange={(e) =>
                  onChange({ ...params, includeCompleted: e.target.checked })
                }
                className="accent-emerald-500 rounded"
              />
              同色先埋まり（完成ブロック）も分布に含める
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
