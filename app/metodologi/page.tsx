import { DAFTAR_KOMODITAS } from '@/lib/format';
import { getMetadataSnapshot, getSemuaEvaluasiPrakiraan } from '@/lib/data';
import {
  ASUMSI_KONSUMSI_14H_TON,
  ELASTISITAS_ASUMSI_DEFAULT,
  TARIF_ANGKUT_ASUMSI_DEFAULT,
} from '@/lib/model/simulasi';
import { TropicalAmbientBg } from '@/components/ui/TropicalAmbientBg';
import {
  MetodologiClient,
  type BarisEvaluasiMetodologi,
  type MetadataMetodologiProps,
} from '@/components/ui/MetodologiClient';
import acuanJson from '@/data/snapshot/acuan.json';

export default function MetodologiPage() {
  const metaRaw = getMetadataSnapshot();
  const semuaEval = getSemuaEvaluasiPrakiraan();

  const barisEvaluasi: BarisEvaluasiMetodologi[] = DAFTAR_KOMODITAS.flatMap((kom) => {
    const h7 = semuaEval[kom].horizon7;
    const h14 = semuaEval[kom].horizon14;
    return [h7, h14].map((ev) => ({
      komoditas: kom,
      horizon: ev.horizon,
      jumlahEvaluasi: ev.jumlahEvaluasi,
      metodeTerpilih: ev.metodeTerpilih,
      mapeNaif: ev.perbandingan.find((m) => m.kode === 'naif')?.mape ?? 0,
      mapeMa: ev.perbandingan.find((m) => m.kode === 'moving_average')?.mape ?? 0,
      mapeHolt: ev.perbandingan.find((m) => m.kode === 'damped_holt')?.mape ?? 0,
      p10Relatif: ev.p10Relatif,
      p90Relatif: ev.p90Relatif,
    }));
  });

  const meta: MetadataMetodologiProps = {
    sumber: metaRaw.sumber,
    urlSumber: metaRaw.urlSumber,
    jenisPasar: metaRaw.jenisPasar,
    tipeLaporan: metaRaw.tipeLaporan,
    tanggalUnduh: metaRaw.tanggalUnduh,
    tanggalMulai: metaRaw.komoditas[0]?.tanggalMulai ?? null,
    tanggalDataTerakhir: metaRaw.tanggalDataTerakhir,
    jumlahHariKerja: metaRaw.komoditas[0]?.jumlahHariKerja ?? 0,
    jumlahKomoditas: metaRaw.komoditas.length,
    provinsiPihpsTersedia: metaRaw.provinsiPihpsTersedia,
    totalProvinsiGeoJson: metaRaw.totalProvinsiGeoJson,
    persenKosong: metaRaw.komoditas[0]?.persenKosong ?? 0,
    provinsiTanpaDataPihps: metaRaw.provinsiTanpaDataPihps,
    acuanSumber: acuanJson.sumber,
    acuanCatatan: acuanJson.catatan,
  };

  return (
    <>
      <TropicalAmbientBg variant="metodologi" />
      <MetodologiClient
        meta={meta}
        barisEvaluasi={barisEvaluasi}
        elastisitasDefault={ELASTISITAS_ASUMSI_DEFAULT}
        tarifAngkutDefault={TARIF_ANGKUT_ASUMSI_DEFAULT}
        konsumsiDefault={ASUMSI_KONSUMSI_14H_TON}
      />
    </>
  );
}
