import React, { useState, useMemo } from 'react';
import { TileType, FilterCriteria, TedashiParams } from './types';
import { TILE_PRESETS } from './lib/tiles';
import { analyzeMahjongHand, filterAndRecalculate } from './lib/analyzer';
import { analyzeTedashi, createTedashiPreset } from './lib/tedashiAnalyzer';
import { Header, AppMode } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { SummaryCard } from './components/SummaryCard';
import { FilterPanel } from './components/FilterPanel';
import { ProbabilityChart } from './components/ProbabilityChart';
import { PatternTable } from './components/PatternTable';
import { TedashiInputPanel } from './components/tedashi/TedashiInputPanel';
import { TedashiWaitChart } from './components/tedashi/TedashiWaitChart';
import { TedashiRouteTable } from './components/tedashi/TedashiRouteTable';

export default function App() {
  const [mode, setMode] = useState<AppMode>('static');

  // 1. 牌姿網羅モード用パラメータ
  const [tiles, setTiles] = useState<TileType[]>(() => TILE_PRESETS[0].tiles());
  const [handSize, setHandSize] = useState<number>(4);

  // 2. フィルター条件
  const [filterCriteria, setFilterCriteria] = useState<FilterCriteria>({
    requiredTags: [],
    excludedTags: [],
    includeTileIds: [],
    excludeTileIds: [],
  });

  // 3. 手出し読みモード用パラメータ
  const [tedashiParams, setTedashiParams] = useState<TedashiParams>(() =>
    createTedashiPreset('interval_2p')
  );
  const [selectedWaitKey, setSelectedWaitKey] = useState<string | null>(null);

  // 4. 全パターンの完全網羅計算（メモ化）
  const analysisResult = useMemo(() => {
    return analyzeMahjongHand({ tiles, handSize });
  }, [tiles, handSize]);

  // 5. フィルター適用と生存パターンの再計算（メモ化）
  const { filteredShapes, filteredTotalCombinations, filteredGroups } = useMemo(() => {
    return filterAndRecalculate(analysisResult, filterCriteria);
  }, [analysisResult, filterCriteria]);

  // 6. 手出し読み計算（メモ化：tedashiモード時のみ計算）
  const tedashiResult = useMemo(() => {
    if (mode !== 'tedashi') return null;
    return analyzeTedashi(tedashiParams);
  }, [mode, tedashiParams]);

  // プリセットのリセット
  const handleResetPreset = (index: number) => {
    const preset = TILE_PRESETS[index];
    if (preset) {
      const newTiles = preset.tiles();
      setTiles(newTiles);
      setFilterCriteria({
        requiredTags: [],
        excludedTags: [],
        includeTileIds: [],
        excludeTileIds: [],
      });
    }
  };

  const handleTedashiParamsChange = (next: TedashiParams) => {
    if (
      next.suit !== tedashiParams.suit ||
      next.discards.join(',') !== tedashiParams.discards.join(',')
    ) {
      setSelectedWaitKey(null);
    }
    setTedashiParams(next);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-white">
      {/* ヘッダー */}
      <Header mode={mode} onModeChange={setMode} />

      {/* メインコンテンツ */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {mode === 'static' ? (
          <>
            {/* 入力パラメータ設定パネル */}
            <InputPanel
              tiles={tiles}
              handSize={handSize}
              onTilesChange={setTiles}
              onHandSizeChange={setHandSize}
              onResetPreset={handleResetPreset}
            />

            {/* 概要カード（総数・生存数・生存率） */}
            <SummaryCard
              result={analysisResult}
              filteredTotalCombinations={filteredTotalCombinations}
              filteredShapesCount={filteredShapes.length}
              filterCriteria={filterCriteria}
            />

            {/* 消去法・絞り込みフィルターパネル */}
            <FilterPanel
              tiles={tiles}
              allTags={analysisResult.allTags}
              criteria={filterCriteria}
              onCriteriaChange={setFilterCriteria}
            />

            {/* 出現確率分布グラフ (Recharts) */}
            <ProbabilityChart
              groups={filteredGroups}
              shapes={filteredShapes}
            />

            {/* パターン一覧テーブル */}
            <PatternTable
              groups={filteredGroups}
              shapes={filteredShapes}
            />
          </>
        ) : (
          <>
            <TedashiInputPanel
              params={tedashiParams}
              onChange={handleTedashiParamsChange}
            />

            {tedashiResult && (
              <>
                <TedashiWaitChart
                  result={tedashiResult}
                  selectedWaitKey={selectedWaitKey}
                  onSelectWaitKey={setSelectedWaitKey}
                />

                <TedashiRouteTable
                  result={tedashiResult}
                  selectedWaitKey={selectedWaitKey}
                  onClearWaitKey={() => setSelectedWaitKey(null)}
                />
              </>
            )}
          </>
        )}
      </main>

      {/* フッター */}
      <footer className="border-t border-gray-800/80 py-6 text-center text-xs text-gray-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>麻雀形 - 牌姿組合せ確率 & 手出し読み分析 SPA</span>
          <span className="font-mono text-gray-400">Powered by Vite + React + Recharts</span>
        </div>
      </footer>
    </div>
  );
}
