import React from 'react';

export type AppMode = 'static' | 'tedashi' | 'tamenmati';

interface HeaderProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const Header: React.FC<HeaderProps> = ({ mode, onModeChange }) => {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--bg-surface)] sticky top-0 z-20">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <h1 className="text-base font-bold tracking-tight text-[var(--text-primary)]">
          麻雀形
        </h1>

        <nav className="inline-flex bg-[var(--bg-subtle)] p-0.5 rounded border border-[var(--border)]">
          <button
            type="button"
            onClick={() => onModeChange('static')}
            className={`text-xs px-3 py-1 rounded-[3px] font-medium transition cursor-pointer ${
              mode === 'static'
                ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            牌姿網羅
          </button>
          <button
            type="button"
            onClick={() => onModeChange('tedashi')}
            className={`text-xs px-3 py-1 rounded-[3px] font-medium transition cursor-pointer ${
              mode === 'tedashi'
                ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            手出し読み
          </button>
          <button
            type="button"
            onClick={() => onModeChange('tamenmati')}
            className={`text-xs px-3 py-1 rounded-[3px] font-medium transition cursor-pointer ${
              mode === 'tamenmati'
                ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            多面待ち
          </button>
        </nav>
      </div>
    </header>
  );
};
