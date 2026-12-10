import React, { useState, useMemo } from 'react';
import { TedashiAnalysisResult } from '../../types';
import { X } from 'lucide-react';
import { TileSequenceFromCounts, WaitChips } from '../TileChip';

interface TedashiRouteTableProps {
  result: TedashiAnalysisResult;
  selectedWaitKey: string | null;
  onClearWaitKey: () => void;
}

export const TedashiRouteTable: React.FC<TedashiRouteTableProps> = ({
  result,
  selectedWaitKey,
  onClearWaitKey,
}) => {
  const [searchText, setSearchText] = useState('');
  const [limit, setLimit] = useState(50);

  const { params, routes } = result;
  const suffix = params.suit[0];
  const isTwoDiscards = params.discards.length === 2;

  const filteredRoutes = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return routes.filter((r) => {
      if (selectedWaitKey !== null && r.waitKey !== selectedWaitKey) {
        return false;
      }
      if (!q) return true;
      return (
        r.initialString.toLowerCase().includes(q) ||
        r.midString.toLowerCase().includes(q) ||
        r.finalString.toLowerCase().includes(q) ||
        r.waitLabel.toLowerCase().includes(q)
      );
    });
  }, [routes, selectedWaitKey, searchText]);

  const visibleRoutes = filteredRoutes.slice(0, limit);

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            遷移ルート一覧
          </h2>
          <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
            ({filteredRoutes.length.toLocaleString()}件)
          </span>
          {selectedWaitKey !== null && (
            <button
              type="button"
              onClick={onClearWaitKey}
              className="text-xs inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-soft-border)] text-[var(--accent-soft-text)] cursor-pointer"
            >
              <span>
                {selectedWaitKey === 'completed'
                  ? '完成'
                  : `${selectedWaitKey}${suffix}待ち`}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <input
          type="text"
          value={searchText}
          onChange={(e) => {
            setSearchText(e.target.value);
            setLimit(50);
          }}
          placeholder="牌姿・待ちで検索"
          className="w-full sm:w-52 bg-[var(--bg-subtle)] border border-[var(--border)] rounded px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
        />
      </div>

      {visibleRoutes.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--text-muted)]">
          該当する遷移ルートがありません
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                <th className="py-2 px-2 font-medium">#</th>
                <th className="py-2 px-2 font-medium">遷移</th>
                <th className="py-2 px-2 font-medium">雀頭</th>
                <th className="py-2 px-2 font-medium">待ち</th>
                {isTwoDiscards && (
                  <th className="py-2 px-2 font-medium">競争</th>
                )}
                <th className="py-2 px-2 font-medium text-right">待ち内比</th>
                <th className="py-2 px-2 font-medium text-right">全体</th>
                <th className="py-2 px-2 font-medium text-right">頻度</th>
              </tr>
            </thead>
            <tbody>
              {visibleRoutes.map((r, idx) => {
                const wholePct = (r.probability * 100).toFixed(2);
                const condPct =
                  r.waitCategory === 'completed'
                    ? '-'
                    : `${(r.conditionalWaitProbability * 100).toFixed(2)}%`;

                return (
                  <tr
                    key={r.id}
                    className="border-b border-[var(--border)] hover:bg-[var(--bg-hover)] transition"
                  >
                    <td className="py-2.5 px-2 font-mono tabular-nums text-[var(--text-muted)]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      {isTwoDiscards ? (
                        <div className="inline-flex items-center gap-1.5">
                          <TileSequenceFromCounts
                            counts={r.initialCounts}
                            suit={params.suit}
                            size="sm"
                          />
                          <span className="text-[var(--text-muted)]">→</span>
                          <span className="font-mono text-[var(--danger)]">
                            打{params.discards[0]}{suffix}
                          </span>
                          <span className="text-[var(--text-muted)]">→</span>
                          <TileSequenceFromCounts
                            counts={r.midCounts}
                            suit={params.suit}
                            size="sm"
                          />
                          <span className="text-[var(--text-muted)]">→</span>
                          {r.drawnTile !== null ? (
                            <span className="font-mono text-[var(--accent)]">
                              ツモ{r.drawnTile}{suffix}
                            </span>
                          ) : (
                            <span className="font-mono text-[var(--text-muted)]">
                              相方埋
                            </span>
                          )}
                          <span className="text-[var(--text-muted)]">→</span>
                          <span className="font-mono text-[var(--danger)]">
                            打{params.discards[1]}{suffix}
                          </span>
                          <span className="text-[var(--text-muted)]">→</span>
                          <TileSequenceFromCounts
                            counts={r.finalCounts}
                            suit={params.suit}
                            size="sm"
                          />
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <TileSequenceFromCounts
                            counts={r.midCounts}
                            suit={params.suit}
                            size="sm"
                          />
                          <span className="text-[var(--text-muted)]">→</span>
                          <span className="font-mono text-[var(--danger)]">
                            打{params.discards[0]}{suffix}
                          </span>
                          <span className="text-[var(--text-muted)]">→</span>
                          <TileSequenceFromCounts
                            counts={r.finalCounts}
                            suit={params.suit}
                            size="sm"
                          />
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap text-[var(--text-muted)]">
                      {r.headLocation === 'other' ? '他色頭' : '同色頭'} ({r.targetMentsu}M{r.targetHead}P)
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <WaitChips waits={r.waits} suit={params.suit} />
                    </td>
                    {isTwoDiscards && (
                      <td className="py-2.5 px-2 font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                        {r.uOther === 0
                          ? `同色進行 (${(r.raceProbability * 100).toFixed(0)}%)`
                          : `${r.uPin}:${r.uOther} (${(r.raceProbability * 100).toFixed(0)}%)`}
                      </td>
                    )}
                    <td className="py-2.5 px-2 text-right font-mono font-bold tabular-nums text-[var(--accent)]">
                      {condPct}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {wholePct}%
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                      {r.frequency}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filteredRoutes.length > visibleRoutes.length && (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => setLimit((prev) => prev + 50)}
            className="text-xs px-4 py-2 rounded bg-[var(--bg-control)] hover:bg-[var(--accent-soft)] border border-[var(--border-strong)] hover:border-[var(--accent-soft-border)] text-[var(--text-primary)] transition cursor-pointer"
          >
            さらに表示 (残り {filteredRoutes.length - visibleRoutes.length} 件)
          </button>
        </div>
      )}
    </div>
  );
};
