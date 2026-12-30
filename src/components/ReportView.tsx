import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileWarning,
  ShieldAlert,
} from 'lucide-react';
import type { RiskLevel, SavedReportRecord } from '../types';
import { formatBytes, formatReportAsText, formatTimestamp } from '../utils/storage';
import { DrainInlineLabel, getVerdictStyle, RiskInlineLabel } from './RiskLabel';

interface ReportViewProps {
  record: SavedReportRecord;
  onToggleStep: (stepIndex: number) => void;
  onBack: () => void;
}

export function ReportView({ record, onToggleStep, onBack }: ReportViewProps) {
  const { report, fileMeta } = record;
  const [permFilter, setPermFilter] = useState<'all' | RiskLevel>('all');
  const [expandedPermKey, setExpandedPermKey] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  const verdictStyle = getVerdictStyle(report.overallVerdict);
  const VerdictIcon = verdictStyle.icon;

  const permissionCounts = useMemo(() => {
    const counts = { all: report.permissions.length, high: 0, medium: 0, low: 0 };
    for (const p of report.permissions) {
      counts[p.riskLevel] += 1;
    }
    return counts;
  }, [report.permissions]);

  const filteredPermissions = useMemo(() => {
    const list =
      permFilter === 'all'
        ? report.permissions
        : report.permissions.filter((p) => p.riskLevel === permFilter);
    const rank: Record<RiskLevel, number> = { high: 0, medium: 1, low: 2 };
    return [...list].sort((a, b) => rank[a.riskLevel] - rank[b.riskLevel]);
  }, [report.permissions, permFilter]);

  const totalFlagCount =
    report.fileRedFlags.filter((f) => f.severity === 'high').length +
    report.permissions.filter((p) => p.riskLevel === 'high').length;

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(formatReportAsText(record));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  }

  async function handleCopyHash() {
    if (!fileMeta?.sha256) return;
    try {
      await navigator.clipboard.writeText(fileMeta.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleDownloadTxt() {
    const content = formatReportAsText(record);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug = report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'report';
    a.href = url;
    a.download = `permchecker-${safeSlug}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const completedCount = record.completedStepIndices.length;
  const totalSteps = report.actionChecklist.length;

  return (
    <div className="space-y-8">
      {/* Top action row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4B5563] hover:text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to check
        </button>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#111827] bg-white border border-[#D1D5DB] rounded-lg hover:bg-[#F3F4F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedSummary ? (
              <>
                <Check className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy summary
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Save report (.txt)
          </button>
        </div>
      </div>

      {/* Verdict Summary Header */}
      <section className={`rounded-xl border p-6 sm:p-8 ${verdictStyle.container}`}>
        <div className={`inline-flex items-center gap-2 text-sm font-semibold ${verdictStyle.text}`}>
          <VerdictIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{report.verdictLabel}</span>
        </div>

        <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance]">
          {report.title}
        </h1>

        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4B5563] tabular-nums">
          <span>{formatTimestamp(record.createdAt)}</span>
          <span aria-hidden="true">·</span>
          <span>{record.sourceLabel}</span>
          {record.appContext && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-md">{record.appContext}</span>
            </>
          )}
        </p>

        <p className="mt-5 text-base leading-relaxed text-[#1F2937] max-w-3xl">
          {report.plainSummary}
        </p>

        <div className="mt-6 pt-5 border-t border-black/10 grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium text-[#4B5563]">High-risk flags</p>
            <p className="mt-1 text-2xl font-bold text-[#111827] tabular-nums">{totalFlagCount}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#4B5563]">Permissions read</p>
            <p className="mt-1 text-2xl font-bold text-[#111827] tabular-nums">
              {report.permissions.length}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#4B5563]">File findings</p>
            <p className="mt-1 text-2xl font-bold text-[#111827] tabular-nums">
              {report.fileRedFlags.length}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-[#4B5563]">Battery notices</p>
            <p className="mt-1 text-2xl font-bold text-[#111827] tabular-nums">
              {report.batteryWarnings.length}
            </p>
          </div>
        </div>
      </section>

      {/* Purpose Mismatch Callout */}
      {report.appContextMismatch && (
        <section className="rounded-xl border border-[#FDE68A] bg-white p-6">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                Does not match what this app claims to do
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#374151] max-w-3xl">
                {report.appContextMismatch}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Action Checklist */}
      {report.actionChecklist.length > 0 && (
        <section className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#111827]">What to do next</h2>
              <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums">
                {completedCount} of {totalSteps} steps completed
              </p>
            </div>
          </div>
          <ul className="divide-y divide-[#EEF1F5]">
            {report.actionChecklist.map((item, idx) => {
              const checked = record.completedStepIndices.includes(idx);
              return (
                <li key={`${idx}-${item.step}`}>
                  <button
                    type="button"
                    onClick={() => onToggleStep(idx)}
                    className="w-full px-6 py-4 flex items-start gap-4 text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'bg-white border-[#9CA3AF]'
                      }`}
                      aria-hidden="true"
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span
                          className={`text-sm font-semibold ${
                            checked ? 'text-[#6B7280] line-through' : 'text-[#111827]'
                          }`}
                        >
                          {item.step}
                        </span>
                        <span aria-hidden="true" className="text-xs text-[#9CA3AF]">
                          ·
                        </span>
                        <span className="text-xs font-medium text-[#6B7280]">
                          {item.priority === 'now'
                            ? 'Do now'
                            : item.priority === 'soon'
                              ? 'Worth doing soon'
                              : 'Optional'}
                        </span>
                      </div>
                      <p className={`mt-1 text-sm leading-relaxed ${checked ? 'text-[#9CA3AF]' : 'text-[#4B5563]'}`}>
                        {item.detail}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Permissions Breakdown */}
      {report.permissions.length > 0 && (
        <section className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#111827]">Permissions explained</h2>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                Click any row to see why apps ask for it and what to choose in settings.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F3F4F6] rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'all', label: `All (${permissionCounts.all})` },
                  { id: 'high', label: `High (${permissionCounts.high})` },
                  { id: 'medium', label: `Review (${permissionCounts.medium})` },
                  { id: 'low', label: `Routine (${permissionCounts.low})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPermFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    permFilter === tab.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredPermissions.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[#6B7280]">
              No permissions match this filter.
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1F5]">
              {filteredPermissions.map((perm, idx) => {
                const key = `${perm.rawName}-${idx}`;
                const isExpanded = expandedPermKey === key || filteredPermissions.length <= 3;
                return (
                  <div key={key}>
                    <button
                      type="button"
                      onClick={() => setExpandedPermKey(expandedPermKey === key ? null : key)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                      aria-expanded={isExpanded}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="text-sm font-semibold text-[#111827]">
                            {perm.plainName}
                          </span>
                          <span aria-hidden="true" className="text-[#D1D5DB]">
                            ·
                          </span>
                          <span className="text-xs text-[#6B7280]">{perm.category}</span>
                        </div>
                        <p className="mt-1 font-mono text-xs text-[#6B7280] truncate">
                          {perm.rawName}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <RiskInlineLabel level={perm.riskLevel} />
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-6 pb-5 pt-1 bg-[#F9FAFB] grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">What it actually does</p>
                          <p className="mt-1 text-[#1F2937] leading-relaxed">
                            {perm.whatItActuallyDoes}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">Common legitimate reason</p>
                          <p className="mt-1 text-[#1F2937] leading-relaxed">{perm.whyAppsWantIt}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">Real-world risk</p>
                          <p className="mt-1 text-[#1F2937] leading-relaxed">{perm.realWorldRisk}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">Recommended choice</p>
                          <p className="mt-1 font-semibold text-[#111827] leading-relaxed">
                            {perm.recommendedAction}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* File Red Flags & Local File Fingerprint */}
      {(report.fileRedFlags.length > 0 || fileMeta) && (
        <section className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E2E6EC] flex items-center gap-2.5">
            <FileWarning className="h-5 w-5 text-[#4B5563]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#111827]">Downloaded file checks</h2>
          </div>

          {fileMeta && (
            <div className="px-6 py-4 bg-[#F9FAFB] border-b border-[#EEF1F5] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="min-w-0">
                <p className="text-[#6B7280]">File</p>
                <p className="mt-1 font-mono text-[#111827] truncate" title={fileMeta.name}>
                  {fileMeta.name}
                </p>
              </div>
              <div>
                <p className="text-[#6B7280]">Size</p>
                <p className="mt-1 font-mono text-[#111827] tabular-nums">
                  {formatBytes(fileMeta.sizeBytes)}
                </p>
              </div>
              <div>
                <p className="text-[#6B7280]">Detected header format</p>
                <p className="mt-1 text-[#111827] font-medium">{fileMeta.detectedFormat}</p>
              </div>
              <div className="min-w-0">
                <p className="text-[#6B7280]">SHA-256 fingerprint</p>
                {fileMeta.sha256 ? (
                  <button
                    type="button"
                    onClick={handleCopyHash}
                    className="mt-1 font-mono text-[#1D4ED8] hover:underline truncate max-w-full flex items-center gap-1 cursor-pointer"
                    title={fileMeta.sha256}
                  >
                    <span className="truncate">{fileMeta.sha256.slice(0, 18)}…</span>
                    {copiedHash ? (
                      <Check className="h-3 w-3 text-[#047857] shrink-0" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  <p className="mt-1 text-[#6B7280]">Not computed (file too large)</p>
                )}
              </div>
            </div>
          )}

          <ul className="divide-y divide-[#EEF1F5]">
            {report.fileRedFlags.map((flag, idx) => (
              <li key={`${idx}-${flag.indicator}`} className="px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#111827]">{flag.indicator}</h3>
                  <RiskInlineLabel level={flag.severity} />
                </div>
                <p className="mt-2 text-sm text-[#374151] leading-relaxed max-w-3xl">
                  {flag.plainExplanation}
                </p>
                <p className="mt-2 text-xs text-[#4B5563]">
                  <span className="font-semibold text-[#111827]">What to check:</span>{' '}
                  {flag.whatToCheck}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Battery & Background Warnings */}
      {report.batteryWarnings.length > 0 && (
        <section className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E2E6EC] flex items-center gap-2.5">
            <BatteryCharging className="h-5 w-5 text-[#4B5563]" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-[#111827]">Battery & background impact</h2>
          </div>
          <ul className="divide-y divide-[#EEF1F5]">
            {report.batteryWarnings.map((bw, idx) => (
              <li key={`${idx}-${bw.warning}`} className="px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#111827]">{bw.warning}</h3>
                  <DrainInlineLabel impact={bw.drainImpact} />
                </div>
                <p className="mt-2 text-sm text-[#374151] leading-relaxed max-w-3xl">
                  {bw.plainExplanation}
                </p>
                {bw.fixSteps.length > 0 && (
                  <ol className="mt-3 space-y-1.5 text-sm text-[#1F2937] list-decimal list-inside">
                    {bw.fixSteps.map((step, sIdx) => (
                      <li key={sIdx} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-[#6B7280] leading-relaxed">
        permchecker translates visible permission lists, battery notices, and file headers into plain language. It does not replace full antivirus scanning or verifying an app developer’s official signature.
      </p>
    </div>
  );
}
