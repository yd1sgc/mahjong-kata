import { useState, useMemo } from 'react';
import {
  TileType,
  FilterCriteria,
  TedashiParams,
  NumericSuit,
  TamenmatiHandSize,
  TamenmatiFilter,
  TamenmatiSortKey,
} from './types';
import { TILE_PRESETS } from './lib/tiles';
import { analyzeMahjongHand, filterAndRecalculate } from './lib/analyzer';
import { analyzeTedashi, createTedashiPreset } from './lib/tedashiAnalyzer';
import {
  DEFAULT_TAMENMATI_FILTER,
  computeWaitCountDistribution,
  evaluateNanikiru,
  filterAndSortTamenmati,
  getTamenmatiDataset,
  parseHandInput,
  searchTamenmatiHand,
} from './lib/tamenmatiAnalyzer';
import { Header, AppMode } from './components/Header';
import { InputPanel } from './components/InputPanel';
import { SummaryCard } from './components/SummaryCard';
import { FilterPanel } from './components/FilterPanel';
import { ProbabilityChart } from './components/ProbabilityChart';
import { PatternTable } from './components/PatternTable';
import { TedashiInputPanel } from './components/tedashi/TedashiInputPanel';
import { TedashiWaitChart } from './components/tedashi/TedashiWaitChart';
import { TedashiRouteTable } from './components/tedashi/TedashiRouteTable';
import { TamenmatiInputPanel } from './components/tamenmati/TamenmatiInputPanel';
import { TamenmatiSearchCard } from './components/tamenmati/TamenmatiSearchCard';
import { TamenmatiRankingChart } from './components/tamenmati/TamenmatiRankingChart';
import { TamenmatiRankingTable } from './components/tamenmati/TamenmatiRankingTable';

export default function App() {
  const [mode, setMode] = useState<AppMode>('static');

  // 1. 牌姿網羅モード用パラメータ
  const [tiles, setTiles] = useState<TileType[]>(() => TILE_PRESETS[0].tiles());
  const [handSize, setHandSize] = useState<number>(4);
  const [staticView, setStaticView] = useState<'shapes' | 'groups'>('shapes');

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

  // 4. 多面待ちモード用パラメータ
  const [tamenmatiSuit, setTamenmatiSuit] = useState<NumericSuit>('pin');
  const [tamenmatiHandSize, setTamenmatiHandSize] = useState<TamenmatiHandSize>(7);
  const [tamenmatiIncludeChiitoitsu, setTamenmatiIncludeChiitoitsu] = useState(false);
  const [tamenmatiSearchText, setTamenmatiSearchText] = useState('');
  const [tamenmatiFilter, setTamenmatiFilter] = useState<TamenmatiFilter>(
    DEFAULT_TAMENMATI_FILTER
  );
  const [tamenmatiSortKey, setTamenmatiSortKey] = useState<TamenmatiSortKey>('tiles_desc');
  const [tamenmatiPage, setTamenmatiPage] = useState(1);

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

  // 7. 多面待ち計算（メモ化：tamenmatiモード時のみ計算）
  const tamenmatiDataset = useMemo(() => {
    if (mode !== 'tamenmati') return null;
    return getTamenmatiDataset(tamenmatiHandSize, tamenmatiIncludeChiitoitsu);
  }, [mode, tamenmatiHandSize, tamenmatiIncludeChiitoitsu]);

  const tamenmatiParsedInput = useMemo(() => {
    if (mode !== 'tamenmati') return { kind: 'empty' } as const;
    return parseHandInput(tamenmatiSearchText);
  }, [mode, tamenmatiSearchText]);

  const tamenmatiSearchResult = useMemo(() => {
    if (mode !== 'tamenmati' || tamenmatiParsedInput.kind !== 'tenpai') return null;
    return searchTamenmatiHand(tamenmatiParsedInput.counts, tamenmatiIncludeChiitoitsu);
  }, [mode, tamenmatiParsedInput, tamenmatiIncludeChiitoitsu]);

  const tamenmatiNanikiruResult = useMemo(() => {
    if (mode !== 'tamenmati' || tamenmatiParsedInput.kind !== 'nanikiru') return null;
    return evaluateNanikiru(tamenmatiParsedInput.counts, tamenmatiIncludeChiitoitsu);
  }, [mode, tamenmatiParsedInput, tamenmatiIncludeChiitoitsu]);

  const tamenmatiFilteredEntries = useMemo(() => {
    if (!tamenmatiDataset) return [];
    return filterAndSortTamenmati(
      tamenmatiDataset.entries,
      tamenmatiFilter,
      tamenmatiSortKey
    );
  }, [tamenmatiDataset, tamenmatiFilter, tamenmatiSortKey]);

  const tamenmatiWaitDistribution = useMemo(() => {
    if (!tamenmatiDataset) return [];
    const baseEntries = filterAndSortTamenmati(
      tamenmatiDataset.entries,
      { ...tamenmatiFilter, minWaitCount: 1 },
      'tiles_desc'
    );
    return computeWaitCountDistribution(baseEntries);
  }, [tamenmatiDataset, tamenmatiFilter]);

  // プリセットのリセット
  const handleResetPreset = (index: number) => {
    const preset = TILE_PRESETS[index];
    if (preset) {
      const newTiles = preset.tiles();
      const newTotal = newTiles.reduce((acc, t) => acc + t.count, 0);
      setTiles(newTiles);
      if (newTotal > 0 && handSize > newTotal) {
        setHandSize(newTotal);
      }
      setFilterCriteria({
        requiredTags: [],
        excludedTags: [],
        includeTileIds: [],
        excludeTileIds: [],
      });
    }
  };

  const handleTilesChange = (nextTiles: TileType[]) => {
    setTiles(nextTiles);
    const nextTotal = nextTiles.reduce((acc, t) => acc + t.count, 0);
    if (nextTotal > 0 && handSize > nextTotal) {
      setHandSize(nextTotal);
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
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] flex flex-col font-sans selection:bg-[var(--accent)] selection:text-[var(--accent-text)]">
      <Header mode={mode} onModeChange={setMode} />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-5">
        {mode === 'static' ? (
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            <aside className="w-full lg:w-[332px] shrink-0 space-y-4">
              <InputPanel
                tiles={tiles}
                handSize={handSize}
                onTilesChange={handleTilesChange}
                onHandSizeChange={setHandSize}
                onResetPreset={handleResetPreset}
              />

              <FilterPanel
                tiles={tiles}
                allTags={analysisResult.allTags}
                criteria={filterCriteria}
                onCriteriaChange={setFilterCriteria}
              />
            </aside>

            <section className="flex-1 min-w-0 w-full space-y-4">
              <SummaryCard
                result={analysisResult}
                filteredTotalCombinations={filteredTotalCombinations}
                filteredShapesCount={filteredShapes.length}
                filterCriteria={filterCriteria}
              />

              <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-4 space-y-4">
                <ProbabilityChart
                  tiles={analysisResult.params.tiles}
                  groups={filteredGroups}
                  shapes={filteredShapes}
                  viewMode={staticView}
                  onViewModeChange={setStaticView}
                />

                <PatternTable
                  tiles={analysisResult.params.tiles}
                  groups={filteredGroups}
                  shapes={filteredShapes}
                  viewMode={staticView}
                />
              </div>
            </section>
          </div>
        ) : mode === 'tedashi' ? (
          <div className="flex flex-col lg:flex-row gap-5 items-start">
            <aside className="w-full lg:w-[332px] shrink-0">
              <TedashiInputPanel
                params={tedashiParams}
                onChange={handleTedashiParamsChange}
              />
            </aside>

            {tedashiResult && (
              <section className="flex-1 min-w-0 w-full space-y-4">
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
              </section>
            )}
          </div>
        ) : (
          tamenmatiDataset && (
            <div className="flex flex-col lg:flex-row gap-5 items-start">
              <aside className="w-full lg:w-[332px] shrink-0">
                <TamenmatiInputPanel
                  suit={tamenmatiSuit}
                  handSize={tamenmatiHandSize}
                  includeChiitoitsu={tamenmatiIncludeChiitoitsu}
                  searchText={tamenmatiSearchText}
                  parsedInput={tamenmatiParsedInput}
                  filter={tamenmatiFilter}
                  maxWaitCount={tamenmatiDataset.maxWaitCount}
                  onSuitChange={setTamenmatiSuit}
                  onHandSizeChange={(size) => {
                    setTamenmatiHandSize(size);
                    setTamenmatiPage(1);
                  }}
                  onIncludeChiitoitsuChange={(val) => {
                    setTamenmatiIncludeChiitoitsu(val);
                    setTamenmatiPage(1);
                  }}
                  onSearchTextChange={setTamenmatiSearchText}
                  onFilterChange={(next) => {
                    setTamenmatiFilter(next);
                    setTamenmatiPage(1);
                  }}
                />
              </aside>

              <section className="flex-1 min-w-0 w-full space-y-4">
                <TamenmatiSearchCard
                  suit={tamenmatiSuit}
                  activeHandSize={tamenmatiHandSize}
                  searchResult={tamenmatiSearchResult}
                  nanikiruResult={tamenmatiNanikiruResult}
                  onSelectDigits={(digits, targetSize) => {
                    setTamenmatiSearchText(digits);
                    if (targetSize && targetSize !== tamenmatiHandSize) {
                      setTamenmatiHandSize(targetSize);
                      setTamenmatiPage(1);
                    }
                  }}
                />

                <TamenmatiRankingChart
                  suit={tamenmatiSuit}
                  dataset={tamenmatiDataset}
                  filteredEntries={tamenmatiFilteredEntries}
                  waitDistribution={tamenmatiWaitDistribution}
                  minWaitCount={tamenmatiFilter.minWaitCount}
                  onSelectEntry={(digits) => setTamenmatiSearchText(digits)}
                  onSelectMinWaitCount={(minWait) => {
                    setTamenmatiFilter((prev) => ({
                      ...prev,
                      minWaitCount: minWait,
                    }));
                    setTamenmatiPage(1);
                  }}
                />

                <TamenmatiRankingTable
                  suit={tamenmatiSuit}
                  entries={tamenmatiFilteredEntries}
                  sortKey={tamenmatiSortKey}
                  page={tamenmatiPage}
                  onSortKeyChange={(key) => {
                    setTamenmatiSortKey(key);
                    setTamenmatiPage(1);
                  }}
                  onPageChange={setTamenmatiPage}
                  onSelectEntry={(digits) => setTamenmatiSearchText(digits)}
                />
              </section>
            </div>
          )
        )}
      </main>
    </div>
  );
}
