import { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { REFERENCE_LIBRARY, type ReferenceCategory, type ReferenceEntry } from '../data/referenceLibrary';
import { RiskInlineLabel } from './RiskLabel';

interface QuickLookupViewProps {
  onSendToAnalyzer: (entry: ReferenceEntry) => void;
}

const CATEGORIES: { id: ReferenceCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iOS' },
  { id: 'browser', label: 'Browser' },
  { id: 'battery_files', label: 'Battery & files' },
];

export function QuickLookupView({ onSendToAnalyzer }: QuickLookupViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ReferenceCategory>('all');
  const [expandedId, setExpandedId] = useState<string | null>(REFERENCE_LIBRARY[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REFERENCE_LIBRARY.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.plainName.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.redFlagWhen.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance]">
          Quick permission & warning lookup
        </h1>
        <p className="mt-2 text-base text-[#4B5563] max-w-2xl leading-relaxed">
          Search common Android, iOS, browser extension, file, and battery-drain terms instantly. Everything in this guide works right in your browser.
        </p>
      </div>

      {/* Search and Category Filter */}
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
            placeholder="Search SMS, wakelock, cookies, .exe, GPS..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EAECEF] rounded-lg overflow-x-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      <div className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
        <div className="px-6 py-3 border-b border-[#E2E6EC] bg-[#F9FAFB] flex items-center justify-between text-xs text-[#6B7280] tabular-nums">
          <span>
            Showing {filtered.length} of {REFERENCE_LIBRARY.length} terms
          </span>
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[#1D4ED8] font-medium hover:underline cursor-pointer"
            >
              Clear search
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-[#111827]">No matching terms found.</p>
            <p className="mt-1 text-sm text-[#6B7280]">
              Try a broader word, or paste the exact technical warning into the Analyze tab.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EEF1F5]">
            {filtered.map((entry) => {
              const isOpen = expandedId === entry.id;
              return (
                <div key={entry.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : entry.id)}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span className="text-sm font-semibold text-[#111827]">
                          {entry.plainName}
                        </span>
                        <span aria-hidden="true" className="text-[#D1D5DB]">
                          ·
                        </span>
                        <span className="text-xs text-[#6B7280]">{entry.categoryLabel}</span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-[#6B7280] truncate">{entry.term}</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <RiskInlineLabel level={entry.riskLevel} />
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-5 pt-2 bg-[#F9FAFB] space-y-4">
                      <p className="text-sm text-[#1F2937] leading-relaxed max-w-3xl">
                        {entry.summary}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">Legitimate reason</p>
                          <p className="mt-1 text-[#374151] leading-relaxed">{entry.legitReasons}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">When it is a red flag</p>
                          <p className="mt-1 text-[#374151] leading-relaxed">{entry.redFlagWhen}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">What to choose</p>
                          <p className="mt-1 font-medium text-[#111827] leading-relaxed">
                            {entry.settingTip}
                          </p>
                        </div>
                      </div>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => onSendToAnalyzer(entry)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                        >
                          Check this permission with app context
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
