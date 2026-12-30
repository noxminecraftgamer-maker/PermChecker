import { useRef, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  Check,
  FileSearch,
  Loader2,
  Menu,
  Upload,
  X,
} from 'lucide-react';
import {
  BATTERY_SYMPTOM_OPTIONS,
  SAMPLE_PRESETS,
  type ReferenceEntry,
  type SamplePreset,
} from './data/referenceLibrary';
import { BatteryGuideView } from './components/BatteryGuideView';
import { HistoryView } from './components/HistoryView';
import { QuickLookupView } from './components/QuickLookupView';
import { ReportView } from './components/ReportView';
import { RiskInlineLabel } from './components/RiskLabel';
import type {
  AnalysisReport,
  AnalyzeRequestPayload,
  AppSection,
  FileInspectionMeta,
  InputMode,
  SavedReportRecord,
} from './types';
import { inspectFileLocally } from './utils/fileInspector';
import { formatBytes, loadHistory, saveHistory } from './utils/storage';

const PLATFORM_OPTIONS = ['Auto-detect', 'Android', 'iPhone / iPad', 'Chrome / Edge', 'Windows', 'macOS'];

function AnalysisSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-live="polite" aria-busy="true">
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-8 space-y-4">
        <div className="h-4 w-44 bg-[#E5E7EB] rounded" />
        <div className="h-8 w-3/4 bg-[#E5E7EB] rounded" />
        <div className="h-4 w-full bg-[#EEF1F5] rounded" />
        <div className="h-4 w-5/6 bg-[#EEF1F5] rounded" />
        <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-[#EEF1F5]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-20 bg-[#EEF1F5] rounded" />
              <div className="h-7 w-10 bg-[#E5E7EB] rounded" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-[#E2E6EC] bg-white p-6 space-y-4">
        <div className="h-5 w-48 bg-[#E5E7EB] rounded" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 w-full bg-[#F3F4F6] rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [section, setSection] = useState<AppSection>('analyze');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Input workspace state
  const [mode, setMode] = useState<InputMode>('paste');
  const [rawText, setRawText] = useState('');
  const [appContext, setAppContext] = useState('');
  const [platform, setPlatform] = useState('Auto-detect');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);

  // File inspection state
  const [fileMeta, setFileMeta] = useState<FileInspectionMeta | null>(null);
  const [isInspectingFile, setIsInspectingFile] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Analysis lifecycle state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<SavedReportRecord | null>(null);

  // Persisted history
  const [history, setHistory] = useState<SavedReportRecord[]>(() => loadHistory());

  function updateHistory(next: SavedReportRecord[]) {
    setHistory(next);
    saveHistory(next);
  }

  function resetToNewCheck() {
    setSection('analyze');
    setActiveReport(null);
    setErrorMessage(null);
    setMobileMenuOpen(false);
  }

  function handleApplyPreset(preset: SamplePreset) {
    setMode(preset.mode);
    setRawText(preset.content);
    setAppContext(preset.appContext);
    setPlatform(preset.platform);
    setErrorMessage(null);
  }

  async function processSelectedFile(file: File) {
    setErrorMessage(null);
    setIsInspectingFile(true);
    try {
      const result = await inspectFileLocally(file);
      setFileMeta(result);
      if (result.textPreview && !rawText.trim()) {
        setRawText(result.textPreview);
      }
    } catch {
      setErrorMessage('Could not read that file in your browser. Try a smaller file or paste its text directly.');
    } finally {
      setIsInspectingFile(false);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      void processSelectedFile(droppedFile);
    }
  }

  function toggleSymptom(label: string) {
    setSelectedSymptoms((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  }

  async function handleRunAnalysis() {
    setErrorMessage(null);

    const trimmedText = rawText.trim();
    const hasFile = Boolean(fileMeta);
    const hasSymptoms = selectedSymptoms.length > 0;

    if (mode === 'paste' && !trimmedText) {
      setErrorMessage('Paste permissions, a manifest snippet, or a warning message first — or pick a sample below.');
      return;
    }
    if (mode === 'file' && !hasFile && !trimmedText) {
      setErrorMessage('Drop a downloaded file to inspect its header, hash, and archive contents.');
      return;
    }
    if (mode === 'battery' && !hasSymptoms && !trimmedText) {
      setErrorMessage('Select at least one battery symptom or paste the warning text you saw.');
      return;
    }

    const payload: AnalyzeRequestPayload = {
      mode,
      text: mode === 'file' && fileMeta?.textPreview ? `${trimmedText || fileMeta.textPreview}` : trimmedText,
      appContext: appContext.trim() || undefined,
      platform: platform === 'Auto-detect' ? undefined : platform,
      batterySymptoms: mode === 'battery' ? selectedSymptoms : undefined,
      fileMeta:
        mode === 'file' && fileMeta
          ? {
              name: fileMeta.name,
              sizeBytes: fileMeta.sizeBytes,
              mimeType: fileMeta.mimeType,
              extension: fileMeta.extension,
              sha256: fileMeta.sha256,
              magicHex: fileMeta.magicHex,
              detectedFormat: fileMeta.detectedFormat,
              isDoubleExtension: fileMeta.isDoubleExtension,
              isExtensionMismatch: fileMeta.isExtensionMismatch,
              zipEntries: fileMeta.zipEntries,
              totalZipEntries: fileMeta.totalZipEntries,
              localFlags: fileMeta.localFlags,
            }
          : undefined,
    };

    setIsAnalyzing(true);
    setActiveReport(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => null)) as
        | { report?: AnalysisReport; error?: string }
        | null;

      if (!response.ok || !data?.report) {
        throw new Error(data?.error || 'Could not complete analysis. Please try again.');
      }

      const sourceLabel =
        mode === 'file' && fileMeta
          ? `File check · ${fileMeta.name}`
          : mode === 'battery'
            ? 'Battery warning check'
            : 'Pasted permissions';

      const newRecord: SavedReportRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        mode,
        appContext: appContext.trim(),
        sourceLabel,
        rawInputPreview: trimmedText.slice(0, 180),
        fileMeta:
          mode === 'file' && fileMeta
            ? {
                name: fileMeta.name,
                sizeBytes: fileMeta.sizeBytes,
                extension: fileMeta.extension,
                detectedFormat: fileMeta.detectedFormat,
                sha256: fileMeta.sha256,
                isExtensionMismatch: fileMeta.isExtensionMismatch,
                isDoubleExtension: fileMeta.isDoubleExtension,
                totalZipEntries: fileMeta.totalZipEntries,
              }
            : undefined,
        report: data.report,
        completedStepIndices: [],
      };

      setActiveReport(newRecord);
      updateHistory([newRecord, ...history]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong while analyzing.';
      setErrorMessage(message);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleToggleChecklistStep(stepIndex: number) {
    if (!activeReport) return;
    const exists = activeReport.completedStepIndices.includes(stepIndex);
    const completedStepIndices = exists
      ? activeReport.completedStepIndices.filter((i) => i !== stepIndex)
      : [...activeReport.completedStepIndices, stepIndex];

    const updated: SavedReportRecord = { ...activeReport, completedStepIndices };
    setActiveReport(updated);
    updateHistory(history.map((item) => (item.id === updated.id ? updated : item)));
  }

  function handleSendReferenceToAnalyzer(entry: ReferenceEntry) {
    setSection('analyze');
    setActiveReport(null);
    setMode('paste');
    setRawText(`${entry.term} (${entry.plainName})`);
    setPlatform(
      entry.category === 'android'
        ? 'Android'
        : entry.category === 'ios'
          ? 'iPhone / iPad'
          : entry.category === 'browser'
            ? 'Chrome / Edge'
            : 'Auto-detect'
    );
    setAppContext('');
    setErrorMessage(null);
  }

  function handleStartBatteryCheck(symptomText: string, platformLabel: string) {
    setSection('analyze');
    setActiveReport(null);
    setMode('battery');
    setPlatform(platformLabel);
    setRawText(symptomText);
    setErrorMessage(null);
  }

  const navItems: { id: AppSection; label: string }[] = [
    { id: 'analyze', label: 'Analyze' },
    { id: 'lookup', label: 'Quick Lookup' },
    { id: 'battery', label: 'Battery Guide' },
    { id: 'history', label: 'History' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111827]">
      {/* Top Bar Contract: exactly 3 zones (Brand — 4 single-line links — 1 primary action) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E6EC]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={resetToNewCheck}
            className="text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
          >
            permchecker
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  if (item.id !== 'analyze') setMobileMenuOpen(false);
                }}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  section === item.id
                    ? 'text-[#111827] border-[#1D4ED8]'
                    : 'border-transparent hover:text-[#111827] hover:border-[#D1D5DB]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={resetToNewCheck}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Check
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] cursor-pointer"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#E2E6EC] bg-white px-4 py-2 flex flex-col">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`py-2.5 text-left text-sm font-medium cursor-pointer ${
                  section === item.id ? 'text-[#1D4ED8]' : 'text-[#374151]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {section === 'lookup' && (
          <QuickLookupView onSendToAnalyzer={handleSendReferenceToAnalyzer} />
        )}

        {section === 'battery' && (
          <BatteryGuideView onStartBatteryCheck={handleStartBatteryCheck} />
        )}

        {section === 'history' && (
          <HistoryView
            records={history}
            onOpenRecord={(record) => {
              setActiveReport(record);
              setSection('analyze');
            }}
            onDeleteRecord={(id) => {
              const next = history.filter((item) => item.id !== id);
              updateHistory(next);
              if (activeReport?.id === id) setActiveReport(null);
            }}
            onClearAll={() => {
              updateHistory([]);
              setActiveReport(null);
            }}
            onRunFirstCheck={resetToNewCheck}
          />
        )}

        {section === 'analyze' && (
          <>
            {isAnalyzing ? (
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-sm font-medium text-[#4B5563]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                  <span>Translating technical details into a plain-English summary…</span>
                </div>
                <AnalysisSkeleton />
              </div>
            ) : activeReport ? (
              <ReportView
                record={activeReport}
                onToggleStep={handleToggleChecklistStep}
                onBack={() => setActiveReport(null)}
              />
            ) : (
              <div className="space-y-12">
                {/* Focused Hero */}
                <div className="max-w-3xl">
                  <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111827] leading-[1.1] [text-wrap:balance]">
                    Know what an app or file is really asking for
                  </h1>
                  <p className="mt-4 text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-2xl">
                    Paste technical permissions, drop a downloaded file, or enter a battery-drain warning to get a plain, actionable summary before you install or tap allow.
                  </p>
                </div>

                {/* Single-Elevation Workspace Card */}
                <section className="rounded-xl border border-[#E2E6EC] bg-white overflow-hidden">
                  {/* Mode Segmented Toolbar */}
                  <div className="px-5 sm:px-6 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-1 p-1 bg-[#F3F4F6] rounded-lg overflow-x-auto">
                      {(
                        [
                          { id: 'paste', label: 'Paste warnings' },
                          { id: 'file', label: 'Check a file' },
                          { id: 'battery', label: 'Battery notice' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setMode(tab.id);
                            setErrorMessage(null);
                          }}
                          className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            mode === tab.id
                              ? 'bg-white text-[#111827] shadow-xs'
                              : 'text-[#4B5563] hover:text-[#111827]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {mode === 'paste' && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className="text-[#6B7280]">Try a sample:</span>
                        {SAMPLE_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleApplyPreset(preset)}
                            className="font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="p-5 sm:p-6 space-y-6">
                    {/* Optional Context Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2">
                        <label
                          htmlFor="app-context"
                          className="block text-xs font-medium text-[#4B5563] mb-1.5"
                        >
                          What does this app or file claim to be? (optional)
                        </label>
                        <input
                          id="app-context"
                          type="text"
                          value={appContext}
                          onChange={(e) => setAppContext(e.target.value)}
                          placeholder="e.g. Flashlight app, tax invoice PDF, shopping coupon extension"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="platform-select"
                          className="block text-xs font-medium text-[#4B5563] mb-1.5"
                        >
                          Platform
                        </label>
                        <select
                          id="platform-select"
                          value={platform}
                          onChange={(e) => setPlatform(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-lg text-[#111827] focus:border-[#1D4ED8]"
                        >
                          {PLATFORM_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Mode: Paste Warnings */}
                    {mode === 'paste' && (
                      <div>
                        <label
                          htmlFor="paste-input"
                          className="block text-xs font-medium text-[#4B5563] mb-1.5"
                        >
                          Permissions, manifest snippet, or warning text
                        </label>
                        <textarea
                          id="paste-input"
                          rows={9}
                          value={rawText}
                          onChange={(e) => setRawText(e.target.value)}
                          placeholder={`Paste AndroidManifest.xml, iOS Info.plist, browser extension manifest.json, a list of permission names, or a battery-drain alert…`}
                          className="w-full px-4 py-3 font-mono text-xs sm:text-sm leading-relaxed bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:bg-white focus:border-[#1D4ED8]"
                        />
                      </div>
                    )}

                    {/* Mode: Check a File */}
                    {mode === 'file' && (
                      <div className="space-y-5">
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragOver(true);
                          }}
                          onDragLeave={() => setIsDragOver(false)}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              fileInputRef.current?.click();
                            }
                          }}
                          className={`rounded-lg border border-dashed px-6 py-10 text-center transition-colors cursor-pointer ${
                            isDragOver
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                              : 'border-[#CBD5E1] bg-[#F9FAFB] hover:bg-[#F3F4F6]'
                          }`}
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                              const picked = e.target.files?.[0];
                              if (picked) void processSelectedFile(picked);
                            }}
                          />
                          {isInspectingFile ? (
                            <div className="flex flex-col items-center gap-2 text-sm text-[#4B5563]">
                              <Loader2 className="h-6 w-6 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                              <span>Inspecting file header, archive entries, and SHA-256 hash locally…</span>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2">
                              <Upload className="h-6 w-6 text-[#4B5563]" aria-hidden="true" />
                              <p className="text-sm font-semibold text-[#111827]">
                                Drop a downloaded file or click to choose
                              </p>
                              <p className="text-xs text-[#6B7280] max-w-md">
                                Works with .apk, .exe, .dmg, .zip, .pdf, .docm, .crx, .xml, .json, .plist, and scripts. The raw file never leaves your browser.
                              </p>
                            </div>
                          )}
                        </div>

                        {fileMeta && (
                          <div className="rounded-lg border border-[#E2E6EC] bg-[#F9FAFB] divide-y divide-[#E2E6EC]">
                            <div className="px-4 py-3 flex items-center justify-between gap-4">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#111827] truncate">
                                  {fileMeta.name}
                                </p>
                                <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums">
                                  {formatBytes(fileMeta.sizeBytes)} · {fileMeta.detectedFormat}
                                  {fileMeta.totalZipEntries > 0
                                    ? ` · ${fileMeta.totalZipEntries} archive entries`
                                    : ''}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setFileMeta(null)}
                                className="p-1.5 text-[#6B7280] hover:text-[#111827] rounded cursor-pointer"
                                aria-label="Remove file"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            {fileMeta.sha256 && (
                              <div className="px-4 py-2.5 text-xs">
                                <span className="text-[#6B7280]">SHA-256: </span>
                                <span className="font-mono text-[#111827] break-all">
                                  {fileMeta.sha256}
                                </span>
                              </div>
                            )}

                            <div className="px-4 py-3 space-y-2.5">
                              <p className="text-xs font-medium text-[#6B7280]">
                                Instant local header checks
                              </p>
                              {fileMeta.localFlags.map((flag) => (
                                <div key={flag.id} className="space-y-0.5">
                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                                    <span className="text-sm font-medium text-[#111827]">
                                      {flag.indicator}
                                    </span>
                                    <RiskInlineLabel level={flag.severity} />
                                  </div>
                                  <p className="text-xs text-[#4B5563] leading-relaxed">
                                    {flag.plainExplanation}
                                  </p>
                                </div>
                              ))}
                            </div>

                            {fileMeta.zipEntries.length > 0 && (
                              <div className="px-4 py-3">
                                <p className="text-xs font-medium text-[#6B7280] mb-1.5">
                                  Archive contents preview ({Math.min(fileMeta.zipEntries.length, 10)} of {fileMeta.totalZipEntries})
                                </p>
                                <ul className="font-mono text-xs text-[#374151] space-y-0.5 max-h-36 overflow-y-auto">
                                  {fileMeta.zipEntries.slice(0, 10).map((entry, idx) => (
                                    <li key={`${idx}-${entry}`} className="truncate">
                                      {entry}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Mode: Battery Notice */}
                    {mode === 'battery' && (
                      <div className="space-y-5">
                        <div>
                          <p className="text-xs font-medium text-[#4B5563] mb-2.5">
                            Select what you noticed
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {BATTERY_SYMPTOM_OPTIONS.map((symptom) => {
                              const active = selectedSymptoms.includes(symptom.label);
                              return (
                                <button
                                  key={symptom.id}
                                  type="button"
                                  onClick={() => toggleSymptom(symptom.label)}
                                  className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                                    active
                                      ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                                      : 'border-[#E2E6EC] bg-white hover:bg-[#F9FAFB]'
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
                                      active
                                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                        : 'border-[#9CA3AF] bg-white'
                                    }`}
                                    aria-hidden="true"
                                  >
                                    {active && <Check className="h-3 w-3" />}
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block text-sm font-medium text-[#111827]">
                                      {symptom.label}
                                    </span>
                                    <span className="block mt-0.5 text-xs text-[#6B7280]">
                                      {symptom.detail}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="battery-extra"
                            className="block text-xs font-medium text-[#4B5563] mb-1.5"
                          >
                            Exact warning message or extra detail (optional)
                          </label>
                          <textarea
                            id="battery-extra"
                            rows={4}
                            value={rawText}
                            onChange={(e) => setRawText(e.target.value)}
                            placeholder="e.g. Background CPU 2h 15m, Partial WakeLock held 300 times, GPS stays on..."
                            className="w-full px-4 py-3 font-mono text-xs sm:text-sm bg-[#F9FAFB] border border-[#D1D5DB] rounded-lg text-[#111827] placeholder:text-[#9CA3AF] focus:bg-white focus:border-[#1D4ED8]"
                          />
                        </div>
                      </div>
                    )}

                    {/* Inline Error Banner */}
                    {errorMessage && (
                      <div
                        role="alert"
                        className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 flex items-start justify-between gap-3 text-sm text-[#991B1B]"
                      >
                        <div className="flex items-start gap-2.5">
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{errorMessage}</span>
                        </div>
                        <button
                          type="button"
                          onClick={handleRunAnalysis}
                          className="text-xs font-semibold underline shrink-0 cursor-pointer"
                        >
                          Retry
                        </button>
                      </div>
                    )}

                    {/* Primary Submit Row */}
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#EEF1F5]">
                      <p className="text-xs text-[#6B7280] max-w-md leading-relaxed">
                        {mode === 'file'
                          ? 'File hashing and archive parsing run locally in your browser. Only the metadata and text summary are sent for translation.'
                          : 'Checks run without storing your input on the server. Reports are saved only in your browser history.'}
                      </p>

                      <button
                        type="button"
                        onClick={handleRunAnalysis}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Explain risks
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Quiet 3-column capability explanation separated by hairline top border */}
                <section className="pt-8 border-t border-[#E2E6EC] grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                      <FileSearch className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                      <span>Permissions in plain words</span>
                    </div>
                    <p className="text-sm text-[#4B5563] leading-relaxed">
                      Turns Android XML, iOS privacy strings, and browser extension manifests into clear risks, purpose mismatches, and exact settings recommendations.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                      <Upload className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                      <span>Downloaded file red flags</span>
                    </div>
                    <p className="text-sm text-[#4B5563] leading-relaxed">
                      Reads real file header bytes right in your browser to spot disguised extensions, executable binaries, macro documents, and risky archive entries.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                      <BatteryCharging className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                      <span>Battery & background drain</span>
                    </div>
                    <p className="text-sm text-[#4B5563] leading-relaxed">
                      Decodes wakelocks, constant GPS polling, and stuck background services into calm step-by-step instructions for Android, iOS, Windows, and Mac.
                    </p>
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E2E6EC] bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7280]">
          <span>permchecker — plain-English permission, file, and battery risk translator</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setSection('lookup')}
              className="hover:text-[#111827] cursor-pointer"
            >
              Quick Lookup
            </button>
            <button
              type="button"
              onClick={() => setSection('battery')}
              className="hover:text-[#111827] cursor-pointer"
            >
              Battery Guide
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
