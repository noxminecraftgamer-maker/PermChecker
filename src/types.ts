export type RiskLevel = 'high' | 'medium' | 'low';

export type DrainImpact = 'heavy' | 'moderate' | 'light';

export type OverallVerdict = 'safe' | 'caution' | 'high_risk';

export type InputMode = 'paste' | 'file' | 'battery';

export type AppSection = 'analyze' | 'lookup' | 'battery' | 'history';

export interface LocalFileFlag {
  id: string;
  indicator: string;
  severity: RiskLevel;
  plainExplanation: string;
  whatToCheck: string;
}

export interface FileInspectionMeta {
  name: string;
  sizeBytes: number;
  mimeType: string;
  extension: string;
  sha256: string;
  magicHex: string;
  detectedFormat: string;
  isDoubleExtension: boolean;
  isExtensionMismatch: boolean;
  zipEntries: string[];
  totalZipEntries: number;
  textPreview: string;
  localFlags: LocalFileFlag[];
}

export interface PermissionFinding {
  rawName: string;
  plainName: string;
  category: string;
  riskLevel: RiskLevel;
  whatItActuallyDoes: string;
  whyAppsWantIt: string;
  realWorldRisk: string;
  recommendedAction: string;
}

export interface FileRedFlag {
  indicator: string;
  severity: RiskLevel;
  plainExplanation: string;
  whatToCheck: string;
}

export interface BatteryWarningFinding {
  warning: string;
  drainImpact: DrainImpact;
  plainExplanation: string;
  fixSteps: string[];
}

export interface ActionStep {
  step: string;
  detail: string;
  priority: 'now' | 'soon' | 'optional';
}

export interface AnalysisReport {
  title: string;
  overallVerdict: OverallVerdict;
  verdictLabel: string;
  plainSummary: string;
  appContextMismatch: string;
  permissions: PermissionFinding[];
  fileRedFlags: FileRedFlag[];
  batteryWarnings: BatteryWarningFinding[];
  actionChecklist: ActionStep[];
}

export interface SavedReportRecord {
  id: string;
  createdAt: string;
  mode: InputMode;
  appContext: string;
  sourceLabel: string;
  rawInputPreview: string;
  fileMeta?: Pick<
    FileInspectionMeta,
    'name' | 'sizeBytes' | 'extension' | 'detectedFormat' | 'sha256' | 'isExtensionMismatch' | 'isDoubleExtension' | 'totalZipEntries'
  >;
  report: AnalysisReport;
  completedStepIndices: number[];
}

export interface AnalyzeRequestPayload {
  mode: InputMode;
  text: string;
  appContext?: string;
  batterySymptoms?: string[];
  platform?: string;
  fileMeta?: {
    name: string;
    sizeBytes: number;
    mimeType: string;
    extension: string;
    sha256: string;
    magicHex: string;
    detectedFormat: string;
    isDoubleExtension: boolean;
    isExtensionMismatch: boolean;
    zipEntries: string[];
    totalZipEntries: number;
    localFlags: LocalFileFlag[];
  };
}
