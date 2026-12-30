import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { DrainImpact, OverallVerdict, RiskLevel } from '../types';

export function RiskInlineLabel({ level }: { level: RiskLevel }) {
  if (level === 'high') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        High risk
      </span>
    );
  }
  if (level === 'medium') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Worth checking
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Routine
    </span>
  );
}

export function DrainInlineLabel({ impact }: { impact: DrainImpact }) {
  if (impact === 'heavy') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap shrink-0">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Heavy drain
      </span>
    );
  }
  if (impact === 'moderate') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap shrink-0">
        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Moderate drain
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] whitespace-nowrap shrink-0">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Light impact
    </span>
  );
}

export function getVerdictStyle(verdict: OverallVerdict) {
  if (verdict === 'high_risk') {
    return {
      container: 'bg-[#FEF2F2] border-[#FECACA]',
      text: 'text-[#991B1B]',
      icon: ShieldAlert,
      shortText: 'High risk',
    };
  }
  if (verdict === 'caution') {
    return {
      container: 'bg-[#FFFBEB] border-[#FDE68A]',
      text: 'text-[#92400E]',
      icon: AlertTriangle,
      shortText: 'Review first',
    };
  }
  return {
    container: 'bg-[#ECFDF5] border-[#A7F3D0]',
    text: 'text-[#065F46]',
    icon: CheckCircle2,
    shortText: 'Looks routine',
  };
}
