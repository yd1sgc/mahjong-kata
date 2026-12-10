import React, { useState } from 'react';
import { DistributionGroup, HandShape, TileType } from '../types';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { TileSequenceFromHand } from './TileChip';

interface PatternTableProps {
  tiles: TileType[];
  groups: DistributionGroup[];
  shapes: HandShape[];
  viewMode: 'shapes' | 'groups';
}

export const PatternTable: React.FC<PatternTableProps> = ({
  tiles,
  groups,
  shapes,
  viewMode,
}) => {
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);

  const toggleGroupExpand = (key: string) => {
    setExpandedGroupId(expandedGroupId === key ? null : key);
  };

  return (
    <div className="pt-3 border-t border-[var(--border)] overflow-x-auto">
      {viewMode === 'shapes' ? (
        shapes.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            該当する牌姿がありません
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                <th className="py-2 px-2 font-medium">#</th>
                <th className="py-2 px-2 font-medium">牌姿</th>
                <th className="py-2 px-2 font-medium">構成</th>
                <th className="py-2 px-2 font-medium">特徴</th>
                <th className="py-2 px-2 font-medium text-right">組合せ数</th>
                <th className="py-2 px-2 font-medium text-right min-w-32">確率</th>
                <th className="py-2 px-2 font-medium text-right">頻度</th>
              </tr>
            </thead>
            <tbody>
              {shapes.map((shape, idx) => {
                const pct = (shape.probability * 100).toFixed(2);
                return (
                  <tr
                    key={shape.id}
                    className="border-b border-[var(--border)] hover:bg-[var(--bg-hover)] transition"
                  >
                    <td className="py-2.5 px-2 font-mono tabular-nums text-[var(--text-muted)]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <TileSequenceFromHand
                        tiles={tiles}
                        drawCounts={shape.drawCounts}
                        size="sm"
                      />
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[var(--text-primary)]">
                      {shape.componentsSummary}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {shape.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-1.5 py-0.5 text-xs rounded-[3px] bg-[var(--bg-subtle)] border border-[var(--border)] text-[var(--text-muted)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {shape.combinations.toLocaleString()}通り
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-14 bg-[var(--bg-subtle)] rounded-xs h-1.5 overflow-hidden">
                          <div
                            className="bg-[var(--accent)] h-full"
                            style={{
                              width: `${Math.min(100, shape.probability * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono font-bold tabular-nums text-[var(--accent)] min-w-12 text-right">
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                      {shape.frequency}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )
      ) : groups.length === 0 ? (
        <div className="py-8 text-center text-xs text-[var(--text-muted)]">
          該当するグループがありません
        </div>
      ) : (
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
              <th className="py-2 px-2 font-medium">#</th>
              <th className="py-2 px-2 font-medium">内訳</th>
              <th className="py-2 px-2 font-medium">系統</th>
              <th className="py-2 px-2 font-medium text-right">牌姿数</th>
              <th className="py-2 px-2 font-medium text-right">組合せ数</th>
              <th className="py-2 px-2 font-medium text-right min-w-32">確率</th>
              <th className="py-2 px-2 font-medium text-right">頻度</th>
              <th className="py-2 px-2 font-medium text-center">展開</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group, idx) => {
              const groupKey = group.distribution.join('-');
              const isExpanded = expandedGroupId === groupKey;
              const pct = (group.probability * 100).toFixed(2);

              return (
                <React.Fragment key={groupKey}>
                  <tr
                    className="border-b border-[var(--border)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                    onClick={() => toggleGroupExpand(groupKey)}
                  >
                    <td className="py-2.5 px-2 font-mono tabular-nums text-[var(--text-muted)]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-2 font-mono font-semibold text-[var(--text-primary)]">
                      [{group.distribution.join(', ')}]
                    </td>
                    <td className="py-2.5 px-2 text-[var(--text-primary)]">
                      {group.patternName}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {group.shapes.length}種
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-primary)]">
                      {group.combinations.toLocaleString()}通り
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-14 bg-[var(--bg-subtle)] rounded-xs h-1.5 overflow-hidden">
                          <div
                            className="bg-[var(--accent)] h-full"
                            style={{
                              width: `${Math.min(100, group.probability * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="font-mono font-bold tabular-nums text-[var(--accent)] min-w-12 text-right">
                          {pct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                      {group.frequency}
                    </td>
                    <td className="py-2.5 px-2 text-center text-[var(--text-muted)]">
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 mx-auto text-[var(--accent)]" />
                      ) : (
                        <ChevronDown className="w-4 h-4 mx-auto" />
                      )}
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
                      <td colSpan={8} className="p-3">
                        <div className="pl-3 border-l-2 border-[var(--accent)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                          {group.shapes.map((s) => (
                            <div
                              key={s.id}
                              className="bg-[var(--bg-surface)] border border-[var(--border)] rounded p-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0 space-y-1">
                                <TileSequenceFromHand
                                  tiles={tiles}
                                  drawCounts={s.drawCounts}
                                  size="sm"
                                />
                                <div className="text-xs text-[var(--text-muted)] truncate">
                                  {s.componentsSummary}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-mono font-bold tabular-nums text-[var(--accent)] text-xs">
                                  {(s.probability * 100).toFixed(2)}%
                                </div>
                                <div className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                                  {s.combinations.toLocaleString()}通り
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
};
