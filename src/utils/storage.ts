import type { SavedReportRecord } from '../types';

const STORAGE_KEY = 'permchecker_history_v1';
const MAX_HISTORY_ITEMS = 40;

export function loadHistory(): SavedReportRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedReportRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: SavedReportRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx++;
  }
  return `${value >= 10 || idx === 0 ? Math.round(value) : value.toFixed(1)} ${units[idx]}`;
}

export function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '';
  }
}

export function formatReportAsText(record: SavedReportRecord): string {
  const { report } = record;
  const lines: string[] = [
    `PERMCHECKER SUMMARY`,
    `Title: ${report.title}`,
    `Verdict: ${report.verdictLabel}`,
    `Checked: ${formatTimestamp(record.createdAt)}`,
  ];

  if (record.appContext) {
    lines.push(`App / File Purpose: ${record.appContext}`);
  }
  if (record.fileMeta) {
    lines.push(
      `File: ${record.fileMeta.name} (${formatBytes(record.fileMeta.sizeBytes)})`,
      `Detected Format: ${record.fileMeta.detectedFormat}`,
      ...(record.fileMeta.sha256 ? [`SHA-256: ${record.fileMeta.sha256}`] : [])
    );
  }

  lines.push('', 'PLAIN SUMMARY', report.plainSummary);

  if (report.appContextMismatch) {
    lines.push('', 'PURPOSE MISMATCH', report.appContextMismatch);
  }

  if (report.permissions.length > 0) {
    lines.push('', 'PERMISSIONS BREAKDOWN');
    for (const p of report.permissions) {
      lines.push(
        `- [${p.riskLevel.toUpperCase()}] ${p.plainName} (${p.rawName})`,
        `  What it does: ${p.whatItActuallyDoes}`,
        `  Real-world risk: ${p.realWorldRisk}`,
        `  Recommended: ${p.recommendedAction}`
      );
    }
  }

  if (report.fileRedFlags.length > 0) {
    lines.push('', 'FILE CHECK FINDINGS');
    for (const f of report.fileRedFlags) {
      lines.push(
        `- [${f.severity.toUpperCase()}] ${f.indicator}`,
        `  ${f.plainExplanation}`,
        `  What to check: ${f.whatToCheck}`
      );
    }
  }

  if (report.batteryWarnings.length > 0) {
    lines.push('', 'BATTERY & BACKGROUND IMPACT');
    for (const b of report.batteryWarnings) {
      lines.push(
        `- [${b.drainImpact.toUpperCase()} DRAIN] ${b.warning}`,
        `  ${b.plainExplanation}`,
        ...b.fixSteps.map((s, i) => `  ${i + 1}. ${s}`)
      );
    }
  }

  if (report.actionChecklist.length > 0) {
    lines.push('', 'ACTION CHECKLIST');
    report.actionChecklist.forEach((item, idx) => {
      const checked = record.completedStepIndices.includes(idx) ? 'x' : ' ';
      lines.push(`[${checked}] ${item.step} (${item.priority}) — ${item.detail}`);
    });
  }

  return lines.join('\n');
}
