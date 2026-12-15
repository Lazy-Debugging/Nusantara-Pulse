'use client';

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Prakiraan, TitikHarga } from '@/lib/types';
import { formatRupiah } from '@/lib/format';

interface ChartPoint {
  tanggalIso: string;
  labelTanggal: string;
  aktual: number | null;
  aktualSetelahT: number | null;
  prediksi: number | null;
  rentang: [number, number] | null;
}

interface ProvinceForecastChartProps {
  deret: TitikHarga[];
  prakiraan: Prakiraan;
  aktualSetelahT?: TitikHarga[];
  tampilkanAktualSetelahT?: boolean;
}

function pendekTanggal(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}`;
}

export function ProvinceForecastChart({
  deret,
  prakiraan,
  aktualSetelahT = [],
  tampilkanAktualSetelahT = false,
}: ProvinceForecastChartProps) {
  if (deret.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-2xl border border-[#D5EAC9] bg-[#F7FBEA] p-3 text-xs text-[#527C63]">
        Data historis belum tersedia untuk grafik prakiraan.
      </div>
    );
  }

  const titikTerakhir = deret[deret.length - 1];
  const mapAktualSetelah = new Map(aktualSetelahT.map((item) => [item.tanggal, item.harga]));

  const chartData: ChartPoint[] = [
    ...deret.map((d) => ({
      tanggalIso: d.tanggal,
      labelTanggal: pendekTanggal(d.tanggal),
      aktual: d.harga,
      aktualSetelahT:
        tampilkanAktualSetelahT && d.tanggal === titikTerakhir?.tanggal ? d.harga : null,
      prediksi: d.tanggal === titikTerakhir?.tanggal ? d.harga : null,
      rentang: null,
    })),
    ...prakiraan.titik.map((p) => ({
      tanggalIso: p.tanggal,
      labelTanggal: pendekTanggal(p.tanggal),
      aktual: null,
      aktualSetelahT: tampilkanAktualSetelahT
        ? (mapAktualSetelah.get(p.tanggal) ?? null)
        : null,
      prediksi: p.harga,
      rentang: [p.bawah, p.atas] as [number, number],
    })),
  ];

  return (
    <div className="h-40 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 300, height: 160 }}>
        <ComposedChart data={chartData} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#E7F3DF" strokeDasharray="3 3" />
          <XAxis
            dataKey="labelTanggal"
            tick={{ fontSize: 10, fill: '#527C63' }}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#527C63' }}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}rb`}
            domain={['auto', 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              border: '2px solid #CFE6C2',
              borderRadius: '14px',
              fontSize: '11px',
              color: '#285943',
            }}
            formatter={(value, name) => {
              if (Array.isArray(value)) {
                return [
                  `${formatRupiah(Number(value[0]))} – ${formatRupiah(Number(value[1]))}`,
                  'Rentang',
                ];
              }
              const num = typeof value === 'number' ? value : Number(value);
              const label =
                name === 'aktual'
                  ? 'Riwayat ≤ T (AKTUAL · PIHPS)'
                  : name === 'aktualSetelahT'
                    ? 'Kejadian Sebenarnya (AKTUAL · PIHPS)'
                    : 'Prakiraan (PREDIKSI)';
              return [Number.isFinite(num) ? formatRupiah(num) : '-', label];
            }}
          />
          <Area
            type="monotone"
            dataKey="rentang"
            fill="#C9BEFF"
            fillOpacity={0.45}
            stroke="none"
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="aktual"
            stroke="#42B883"
            strokeWidth={2.5}
            dot={{ r: 2.5, fill: '#42B883' }}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="prediksi"
            stroke="#6D5BD0"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          {tampilkanAktualSetelahT && (
            <Line
              type="monotone"
              dataKey="aktualSetelahT"
              stroke="#FF8A65"
              strokeWidth={2.5}
              dot={{ r: 3, fill: '#FF8A65' }}
              connectNulls
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
