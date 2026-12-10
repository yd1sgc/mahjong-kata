import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { TedashiAnalysisResult } from '../../types';
import { getSuitLabel } from '../../lib/tedashiAnalyzer';
import { BarChart3, Target, Layers, Split } from 'lucide-react';

interface TedashiWaitChartProps {
  result: TedashiAnalysisResult;
  selectedWaitKey: string | null;
  onSelectWaitKey: (key: string | null) => void;
}

const COLORS = [
  '#10b981',
  '#3b82f6',
  '#8b5cf6',
  '#f59e0b',
  '#06b6d4',
  '#ec4899',
  '#6366f1',
  '#14b8a6',
];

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

  const chartData = waitGroups.slice(0, 12).map((g) => {
    const pctVal = (useWholeScale ? g.probability : g.conditionalProbability) * 100;
    return {
      waitKey: g.waitKey,
      name: g.waitLabel,
      probability: Number(pctVal.toFixed(2)),
      wholePct: (g.probability * 100).toFixed(2),
      condPct: (g.conditionalProbability * 100).toFixed(2),
      routeCount: g.routeCount,
      frequency: g.frequency,
    };
  });

  const handleBarClick = (waitKey: string) => {
    onSelectWaitKey(selectedWaitKey === waitKey ? null : waitKey);
  };

  return (
    <div className="space-y-6">
      {/* サマリーカード */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>{suitLabel}が最終待ちになる確率</span>
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {(suitWaitProbability * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            先に埋まる（相方待ち）: {(completedProbability * 100).toFixed(1)}%
          </div>
        </div>

        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>最有力待ち（待ちあり内比）</span>
            <BarChart3 className="w-4 h-4 text-blue-400" />
          </div>
          {topWait ? (
            <>
              <div className="text-2xl font-bold font-mono text-white">
                {topWait.waitLabel}
              </div>
              <div className="text-[11px] text-gray-400 mt-1">
                待ち内 {(topWait.conditionalProbability * 100).toFixed(1)}% / 全体{' '}
                {(topWait.probability * 100).toFixed(1)}%
              </div>
            </>
          ) : (
            <div className="text-lg font-mono text-gray-500">該当なし</div>
          )}
        </div>

        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>雀頭配置の内訳</span>
            <Split className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-lg font-bold font-mono text-white">
            他色 {(otherHeadShare * 100).toFixed(1)}% / 同色 {(sameHeadShare * 100).toFixed(1)}%
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            超幾何重み（14枚配分）による自然比率
          </div>
        </div>

        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
            <span>成立遷移ルート数</span>
            <Layers className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {routes.length.toLocaleString()} 件
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            待ちバリエーション: {waitGroups.length} 種類
          </div>
        </div>
      </div>

      {/* 待ち別確率ランキンググラフ */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6 shadow-xl backdrop-blur">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-gray-800/80 mb-5">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-semibold text-white">
              最終待ち別 出現確率ランキング（上位12種）
            </h3>
          </div>
          <span className="text-xs text-gray-400">
            {useWholeScale
              ? '全体に対する確率（同色先埋まり含む）'
              : '同色待ちが残った前提での条件付き確率'}
          </span>
        </div>

        {chartData.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-gray-500 text-sm">
            条件に一致する最終待ちルートがありません（手出し枚数・残り枚数・フィルタを見直してください）
          </div>
        ) : (
          <div className="space-y-4">
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
                  <XAxis type="number" stroke="#6b7280" fontSize={11} unit="%" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="#9ca3af"
                    fontSize={12}
                    width={95}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-gray-950 border border-gray-800 rounded-xl p-3 shadow-xl text-xs space-y-1">
                            <div className="font-bold text-white">{d.name}</div>
                            <div className="text-emerald-400 font-mono">
                              同色待ち内比: {d.condPct}%
                            </div>
                            <div className="text-blue-400 font-mono">
                              全体確率: {d.wholePct}%
                            </div>
                            <div className="text-gray-400">
                              該当ルート: {d.routeCount} 件 ({d.frequency})
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="probability"
                    radius={[0, 6, 6, 0]}
                    cursor="pointer"
                    onClick={(_data, index) => {
                      const item = chartData[index];
                      if (item) {
                        handleBarClick(item.waitKey);
                      }
                    }}
                  >
                    {chartData.map((entry, idx) => {
                      const isSelected = selectedWaitKey === entry.waitKey;
                      const isDimmed = selectedWaitKey !== null && !isSelected;
                      return (
                        <Cell
                          key={entry.waitKey}
                          fill={COLORS[idx % COLORS.length]}
                          fillOpacity={isDimmed ? 0.25 : 0.9}
                          stroke={isSelected ? '#ffffff' : 'none'}
                          strokeWidth={isSelected ? 1.5 : 0}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* 待ちバッジクリックフィルタ */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-800/80">
              <span className="text-xs text-gray-400 mr-1">待ちで絞り込み:</span>
              <button
                type="button"
                onClick={() => onSelectWaitKey(null)}
                className={`text-xs px-2.5 py-1 rounded-md border transition ${
                  selectedWaitKey === null
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-medium'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200'
                }`}
              >
                すべて表示
              </button>
              {params.includeCompleted && (
                <button
                  type="button"
                  onClick={() => handleBarClick('completed')}
                  className={`text-xs px-2.5 py-1 rounded-md border transition ${
                    selectedWaitKey === 'completed'
                      ? 'bg-amber-500/20 border-amber-500 text-amber-300 font-medium'
                      : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  完成（相方待ち） {(completedProbability * 100).toFixed(1)}%
                </button>
              )}
              {waitGroups.slice(0, 12).map((g) => (
                <button
                  key={g.waitKey}
                  type="button"
                  onClick={() => handleBarClick(g.waitKey)}
                  className={`text-xs px-2.5 py-1 rounded-md border font-mono transition ${
                    selectedWaitKey === g.waitKey
                      ? 'bg-blue-500/20 border-blue-400 text-blue-200 font-bold'
                      : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {g.waitLabel} ({(g.conditionalProbability * 100).toFixed(1)}%)
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
