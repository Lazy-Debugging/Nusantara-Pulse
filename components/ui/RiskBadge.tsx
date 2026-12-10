import { AlertTriangle, CheckCircle2, Info, MinusCircle } from 'lucide-react';
import type { Risiko } from '@/lib/types';
import { LABEL_RISIKO } from '@/lib/format';

const STYLE_RISIKO: Record<Risiko, string> = {
  siaga: 'border-[#FF8A65] bg-[#FFE5DC] text-[#9F3518]',
  waspada: 'border-[#FFCF56] bg-[#FFF2C7] text-[#7A5600]',
  normal: 'border-[#8ED081] bg-[#DDF2D7] text-[#285943]',
  tanpa_data: 'border-slate-300 bg-slate-100 text-slate-600',
};

function RiskIcon({ risiko }: { risiko: Risiko }) {
  if (risiko === 'siaga') return <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (risiko === 'waspada') return <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  if (risiko === 'normal') return <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  return <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
}

interface RiskBadgeProps {
  risiko: Risiko;
  className?: string;
}

export function RiskBadge({ risiko, className = '' }: RiskBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${STYLE_RISIKO[risiko]} ${className}`}
    >
      <RiskIcon risiko={risiko} />
      <span>{LABEL_RISIKO[risiko]}</span>
    </span>
  );
}
