import React, { useState, useMemo } from 'react';
import { TedashiAnalysisResult } from '../../types';
import { Table, Search, X } from 'lucide-react';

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
    <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6 shadow-xl backdrop-blur">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-800/80 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Table className="w-5 h-5 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">最終形・遷移ルート一覧</h3>
          <span className="text-xs text-gray-400">
            ({filteredRoutes.length.toLocaleString()}件)
          </span>
          {selectedWaitKey !== null && (
            <button
              type="button"
              onClick={onClearWaitKey}
              className="text-xs flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/50 text-blue-200 hover:bg-blue-500/30 transition"
            >
              <span>絞り込み: {selectedWaitKey === 'completed' ? '完成' : `${selectedWaitKey}${suffix}待ち`}</span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setLimit(50);
            }}
            placeholder="牌姿・待ちで検索 (例: 2233345, 3-6)"
            className="w-full bg-gray-800/80 border border-gray-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {visibleRoutes.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-500">
          該当する遷移ルートがありません
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400">
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">遷移ルート</th>
                <th className="py-3 px-3">系統</th>
                <th className="py-3 px-3">最終待ち</th>
                {isTwoDiscards && <th className="py-3 px-3">競争 (U_pin vs U_other)</th>}
                <th className="py-3 px-3 text-right">全体確率</th>
                <th className="py-3 px-3 text-right">同色待ち内比</th>
                <th className="py-3 px-3 text-right">出現頻度</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {visibleRoutes.map((r, idx) => {
                const wholePct = (r.probability * 100).toFixed(2);
                const condPct =
                  r.waitCategory === 'completed'
                    ? '-'
                    : `${(r.conditionalWaitProbability * 100).toFixed(2)}%`;

                return (
                  <tr key={r.id} className="hover:bg-gray-800/40 transition">
                    <td className="py-3 px-3 font-mono text-gray-400">{idx + 1}</td>
                    <td className="py-3 px-3 font-mono text-gray-200 whitespace-nowrap">
                      {isTwoDiscards ? (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-gray-300">{r.initialString}</span>
                          <span className="text-gray-500">-&gt;</span>
                          <span className="text-rose-300">打{params.discards[0]}{suffix}</span>
                          <span className="text-gray-500">-&gt;</span>
                          <span className="text-gray-200">{r.midString}</span>
                          <span className="text-gray-500">-&gt;</span>
                          {r.drawnTile !== null ? (
                            <span className="text-amber-300">ツモ{r.drawnTile}{suffix}</span>
                          ) : (
                            <span className="text-blue-300">相方埋</span>
                          )}
                          <span className="text-gray-500">-&gt;</span>
                          <span className="text-rose-300">打{params.discards[1]}{suffix}</span>
                          <span className="text-gray-500">-&gt;</span>
                          <span className="font-bold text-emerald-300">{r.finalString}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <span className="text-gray-300">{r.midString}</span>
                          <span className="text-gray-500">-&gt;</span>
                          <span className="text-rose-300">打{params.discards[0]}{suffix}</span>
                          <span className="text-gray-500">-&gt;</span>
                          <span className="font-bold text-emerald-300">{r.finalString}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded border ${
                          r.headLocation === 'other'
                            ? 'bg-blue-950/40 border-blue-700/60 text-blue-300'
                            : 'bg-purple-950/40 border-purple-700/60 text-purple-300'
                        }`}
                      >
                        {r.headLocation === 'other' ? '他色頭' : '同色頭'} ({r.targetMentsu}M{r.targetHead}P)
                      </span>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono font-bold ${
                          r.waitCategory === 'completed'
                            ? 'text-amber-300'
                            : 'text-emerald-300'
                        }`}
                      >
                        {r.waitLabel}
                      </span>
                    </td>
                    {isTwoDiscards && (
                      <td className="py-3 px-3 font-mono text-gray-300 whitespace-nowrap">
                        {r.uPin}枚 vs {r.uOther}枚 ({(r.raceProbability * 100).toFixed(1)}%)
                      </td>
                    )}
                    <td className="py-3 px-3 text-right font-mono font-bold text-white">
                      {wholePct}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-blue-300">
                      {condPct}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-gray-400 whitespace-nowrap">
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
            className="text-xs px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 transition"
          >
            さらに表示 (残り {filteredRoutes.length - visibleRoutes.length} 件)
          </button>
        </div>
      )}
    </div>
  );
};
