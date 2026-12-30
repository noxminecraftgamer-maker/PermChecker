import { useMemo, useState } from 'react';
import { ArrowRight, Search, Trash2 } from 'lucide-react';
import type { OverallVerdict, SavedReportRecord } from '../types';
import { formatTimestamp } from '../utils/storage';
import { getVerdictStyle } from './RiskLabel';

interface HistoryViewProps {
  records: SavedReportRecord[];
  onOpenRecord: (record: SavedReportRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onRunFirstCheck: () => void;
}

export function HistoryView({
  records,
  onOpenRecord,
  onDeleteRecord,
  onClearAll,
  onRunFirstCheck,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<'all' | OverallVerdict>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((rec) => {
      if (verdictFilter !== 'all' && rec.report.overallVerdict !== verdictFilter) return false;
      if (!q) return true;
      return (
        rec.report.title.toLowerCase().includes(q) ||
        rec.appContext.toLowerCase().includes(q) ||
        rec.sourceLabel.toLowerCase().includes(q) ||
        (rec.fileMeta?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [records, query, verdictFilter]);

  if (records.length === 0) {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#111827]">Saved checks</h1>
          <p className="mt-2 text-base text-[#4B5563]">
            Reports you run are saved privately in this browser so you can review your checklists later.
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white px-6 py-16 text-center">
          <p className="text-base font-semibold text-[#111827]">No checks saved yet</p>
          <p className="mt-1.5 text-sm text-[#6B7280] max-w-md mx-auto">
            Paste a list of app permissions, drop a downloaded file, or describe a battery-drain warning to create your first plain-English summary.
          </p>
          <button
            type="button"
            onClick={onRunFirstCheck}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
          >
            Run first check
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#111827]">Saved checks</h1>
          <p className="mt-2 text-base text-[#4B5563]">
            Stored only in this browser. Reopen any summary to review findings or finish its checklist.
          </p>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="text-sm font-medium text-[#B91C1C] hover:underline cursor-pointer whitespace-nowrap shrink-0"
        >
          Clear all history
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="h-4 w-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by app, filename, or title..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAECEF] rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'high_risk', label: 'High risk' },
              { id: 'caution', label: 'Review first' },
              { id: 'safe', label: 'Looks routine' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setVerdictFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                verdictFilter === tab.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#6B7280]">
            No saved checks match your current search or filter.
          </div>
        ) : (
          <ul className="divide-y divide-[#EEF1F5]">
            {filtered.map((rec) => {
              const vStyle = getVerdictStyle(rec.report.overallVerdict);
              const VIcon = vStyle.icon;
              const done = rec.completedStepIndices.length;
              const total = rec.report.actionChecklist.length;
              return (
                <li
                  key={rec.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F9FAFB] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenRecord(rec)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-sm font-semibold text-[#111827] truncate">
                        {rec.report.title}
                      </span>
                      <span aria-hidden="true" className="text-[#D1D5DB]">
                        ·
                      </span>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${vStyle.text}`}>
                        <VIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {vStyle.shortText}
                      </span>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280] tabular-nums">
                      <span>{formatTimestamp(rec.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.sourceLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {rec.report.permissions.length} perms, {rec.report.fileRedFlags.length} file flags
                      </span>
                      {total > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {done}/{total} checklist done
                          </span>
                        </>
                      )}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    className="p-2 text-[#6B7280] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer shrink-0"
                    aria-label={`Delete ${rec.report.title}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
