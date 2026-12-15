import { getMetadataSnapshot } from '@/lib/data';
import { ambilSemuaKeputusanServer } from '@/lib/data/keputusanServer';
import { RaporKeputusanClient } from '@/components/keputusan/RaporKeputusanClient';
import { TropicalAmbientBg } from '@/components/ui/TropicalAmbientBg';

export const dynamic = 'force-dynamic';

export default async function KeputusanPage() {
  const [{ catatan, supabaseTerkonfigurasi, peringatanDb }, meta] = await Promise.all([
    ambilSemuaKeputusanServer(),
    Promise.resolve(getMetadataSnapshot()),
  ]);

  return (
    <>
      <TropicalAmbientBg variant="rapor" />
      <RaporKeputusanClient
        initialCatatan={catatan}
        initialSupabaseTerkonfigurasi={supabaseTerkonfigurasi}
        initialPeringatanDb={peringatanDb}
        tanggalDataTerakhir={meta.tanggalDataTerakhir ?? '2026-12-11'}
      />
    </>
  );
}
