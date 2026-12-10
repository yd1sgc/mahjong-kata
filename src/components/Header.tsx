import React from 'react';
import { Layers, GitBranch } from 'lucide-react';

export type AppMode = 'static' | 'tedashi';

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const Header: React.FC<HeaderProps> = ({ mode, onModeChange }) => {
  return (
    <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur sticky top-0 z-20 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-xl shadow-lg shadow-emerald-950/50">
            🀄
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">麻雀形</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                Kata Analyzer
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              牌姿パターン・組合せ確率・手出し読み分析ツール
            </p>
          </div>
        </div>

        <nav className="flex bg-gray-800/80 p-1 rounded-xl border border-gray-700/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onModeChange('static')}
            className={`flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-lg font-medium transition ${
              mode === 'static'
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>牌姿網羅モード</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('tedashi')}
            className={`flex items-center gap-1.5 text-xs px-3.5 py-2 rounded-lg font-medium transition ${
              mode === 'tedashi'
                ? 'bg-blue-500 text-white shadow-sm'
                : 'text-gray-300 hover:text-white'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>手出し読みモード</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
