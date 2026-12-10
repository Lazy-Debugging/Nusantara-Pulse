import type { StatusData } from '@/lib/types';

const STYLE_STATUS: Record<StatusData, string> = {
  AKTUAL: 'border-[#8ED081] bg-[#DDF2D7] text-[#285943]',
  PREDIKSI: 'border-[#A798F7] bg-[#EDE9FE] text-[#3F2E85]',
  SIMULASI: 'border-[#65B9E8] bg-[#E1F3FF] text-[#145882]',
  ASUMSI: 'border-[#F2BD39] bg-[#FFF2C7] text-[#7A5600]',
  CONTOH: 'border-[#CFE6C2] bg-[#F7FBEA] text-[#527C63]',
};

interface StatusBadgeProps {
  status: StatusData;
  className?: string;
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase ${STYLE_STATUS[status]} ${className}`}
    >
      {status}
    </span>
  );
}
