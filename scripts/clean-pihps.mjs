import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT_DIR = process.cwd();
const RAW_DIR = path.join(ROOT_DIR, 'data', 'raw');
const SNAPSHOT_DIR = path.join(ROOT_DIR, 'data', 'snapshot');

/**
 * Tabel pemetaan resmi 38 provinsi Indonesia (kode BPS) ke nama provinsi di PIHPS Bank Indonesia.
 * 4 provinsi pemekaran Papua (93..96) belum dipisahkan dalam survei PIHPS sehingga pihpsNama = null.
 */
const PROVINSI_BPS_38 = [
  { provinsiId: '11', nama: 'Aceh', pihpsNama: 'Aceh' },
  { provinsiId: '12', nama: 'Sumatera Utara', pihpsNama: 'Sumatera Utara' },
  { provinsiId: '13', nama: 'Sumatera Barat', pihpsNama: 'Sumatera Barat' },
  { provinsiId: '14', nama: 'Riau', pihpsNama: 'Riau' },
  { provinsiId: '15', nama: 'Jambi', pihpsNama: 'Jambi' },
  { provinsiId: '16', nama: 'Sumatera Selatan', pihpsNama: 'Sumatera Selatan' },
  { provinsiId: '17', nama: 'Bengkulu', pihpsNama: 'Bengkulu' },
  { provinsiId: '18', nama: 'Lampung', pihpsNama: 'Lampung' },
  { provinsiId: '19', nama: 'Kepulauan Bangka Belitung', pihpsNama: 'Kepulauan Bangka Belitung' },
  { provinsiId: '21', nama: 'Kepulauan Riau', pihpsNama: 'Kepulauan Riau' },
  { provinsiId: '31', nama: 'DKI Jakarta', pihpsNama: 'DKI Jakarta' },
  { provinsiId: '32', nama: 'Jawa Barat', pihpsNama: 'Jawa Barat' },
  { provinsiId: '33', nama: 'Jawa Tengah', pihpsNama: 'Jawa Tengah' },
  { provinsiId: '34', nama: 'Daerah Istimewa Yogyakarta', pihpsNama: 'DI Yogyakarta' },
  { provinsiId: '35', nama: 'Jawa Timur', pihpsNama: 'Jawa Timur' },
  { provinsiId: '36', nama: 'Banten', pihpsNama: 'Banten' },
  { provinsiId: '51', nama: 'Bali', pihpsNama: 'Bali' },
  { provinsiId: '52', nama: 'Nusa Tenggara Barat', pihpsNama: 'Nusa Tenggara Barat' },
  { provinsiId: '53', nama: 'Nusa Tenggara Timur', pihpsNama: 'Nusa Tenggara Timur' },
  { provinsiId: '61', nama: 'Kalimantan Barat', pihpsNama: 'Kalimantan Barat' },
  { provinsiId: '62', nama: 'Kalimantan Tengah', pihpsNama: 'Kalimantan Tengah' },
  { provinsiId: '63', nama: 'Kalimantan Selatan', pihpsNama: 'Kalimantan Selatan' },
  { provinsiId: '64', nama: 'Kalimantan Timur', pihpsNama: 'Kalimantan Timur' },
  { provinsiId: '65', nama: 'Kalimantan Utara', pihpsNama: 'Kalimantan Utara' },
  { provinsiId: '71', nama: 'Sulawesi Utara', pihpsNama: 'Sulawesi Utara' },
  { provinsiId: '72', nama: 'Sulawesi Tengah', pihpsNama: 'Sulawesi Tengah' },
  { provinsiId: '73', nama: 'Sulawesi Selatan', pihpsNama: 'Sulawesi Selatan' },
  { provinsiId: '74', nama: 'Sulawesi Tenggara', pihpsNama: 'Sulawesi Tenggara' },
  { provinsiId: '75', nama: 'Gorontalo', pihpsNama: 'Gorontalo' },
  { provinsiId: '76', nama: 'Sulawesi Barat', pihpsNama: 'Sulawesi Barat' },
  { provinsiId: '81', nama: 'Maluku', pihpsNama: 'Maluku' },
  { provinsiId: '82', nama: 'Maluku Utara', pihpsNama: 'Maluku Utara' },
  { provinsiId: '91', nama: 'Papua', pihpsNama: 'Papua' },
  { provinsiId: '92', nama: 'Papua Barat', pihpsNama: 'Papua Barat' },
  { provinsiId: '93', nama: 'Papua Selatan', pihpsNama: null },
  { provinsiId: '94', nama: 'Papua Tengah', pihpsNama: null },
  { provinsiId: '95', nama: 'Papua Pegunungan', pihpsNama: null },
  { provinsiId: '96', nama: 'Papua Barat Daya', pihpsNama: null },
];

const SUMBER_KOMODITAS = [
  {
    komoditas: 'beras',
    varianPihps: 'Beras (kg)',
    catId: 'cat_1',
    format: 'xlsx',
    rawFile: 'pihps-beras-2026-06-12_2026-12-11.xlsx',
    outFile: 'harga-beras.json',
  },
  {
    komoditas: 'daging_ayam',
    varianPihps: 'Daging Ayam (kg)',
    catId: 'cat_2',
    format: 'json',
    rawFile: 'pihps-daging-ayam-2026-06-12_2026-12-11.json',
    outFile: 'harga-daging-ayam.json',
  },
  {
    komoditas: 'daging_sapi',
    varianPihps: 'Daging Sapi (kg)',
    catId: 'cat_3',
    format: 'json',
    rawFile: 'pihps-daging-sapi-2026-06-12_2026-12-11.json',
    outFile: 'harga-daging-sapi.json',
  },
  {
    komoditas: 'telur_ayam',
    varianPihps: 'Telur Ayam (kg)',
    catId: 'cat_4',
    format: 'json',
    rawFile: 'pihps-telur-ayam-2026-06-12_2026-12-11.json',
    outFile: 'harga-telur-ayam.json',
  },
  {
    komoditas: 'bawang_merah',
    varianPihps: 'Bawang Merah (kg)',
    catId: 'cat_5',
    format: 'xlsx',
    rawFile: 'pihps-bawang-merah-2026-06-12_2026-12-11.xlsx',
    outFile: 'harga-bawang-merah.json',
  },
  {
    komoditas: 'bawang_putih',
    varianPihps: 'Bawang Putih (kg)',
    catId: 'cat_6',
    format: 'json',
    rawFile: 'pihps-bawang-putih-2026-06-12_2026-12-11.json',
    outFile: 'harga-bawang-putih.json',
  },
  {
    komoditas: 'cabai_merah',
    varianPihps: 'Cabai Merah (kg)',
    catId: 'cat_7',
    format: 'xlsx',
    rawFile: 'pihps-cabai-merah-2026-06-12_2026-12-11.xlsx',
    outFile: 'harga-cabai-merah.json',
  },
  {
    komoditas: 'cabai_rawit',
    varianPihps: 'Cabai Rawit (kg)',
    catId: 'cat_8',
    format: 'json',
    rawFile: 'pihps-cabai-rawit-2026-06-12_2026-12-11.json',
    outFile: 'harga-cabai-rawit.json',
  },
  {
    komoditas: 'minyak_goreng',
    varianPihps: 'Minyak Goreng (kg)',
    catId: 'cat_9',
    format: 'json',
    rawFile: 'pihps-minyak-goreng-2026-06-12_2026-12-11.json',
    outFile: 'harga-minyak-goreng.json',
  },
  {
    komoditas: 'gula_pasir',
    varianPihps: 'Gula Pasir (kg)',
    catId: 'cat_10',
    format: 'json',
    rawFile: 'pihps-gula-pasir-2026-06-12_2026-12-11.json',
    outFile: 'harga-gula-pasir.json',
  },
];

function readZipEntries(filePath) {
  const buf = fs.readFileSync(filePath);
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error(`Arsip XLSX tidak valid (EOCD tidak ditemukan): ${filePath}`);
  }

  const cdEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const files = new Map();

  for (let i = 0; i < cdEntries; i++) {
    if (buf.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error(`Central directory ZIP rusak pada ${filePath}`);
    }
    const compressionMethod = buf.readUInt16LE(cdOffset + 10);
    const compressedSize = buf.readUInt32LE(cdOffset + 20);
    const nameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
    const name = buf.subarray(cdOffset + 46, cdOffset + 46 + nameLen).toString('utf8');

    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawData = buf.subarray(dataStart, dataStart + compressedSize);

    let contentBuf;
    if (compressionMethod === 0) {
      contentBuf = rawData;
    } else if (compressionMethod === 8) {
      contentBuf = zlib.inflateRawSync(rawData);
    } else {
      throw new Error(`Metode kompresi ZIP ${compressionMethod} tidak didukung pada ${name}`);
    }
    files.set(name, contentBuf.toString('utf8'));
    cdOffset += 46 + nameLen + extraLen + commentLen;
  }

  return files;
}

function decodeXmlEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const strings = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let siMatch;
  while ((siMatch = siRegex.exec(xml)) !== null) {
    const inner = siMatch[1] ?? '';
    const parts = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tMatch;
    while ((tMatch = tRegex.exec(inner)) !== null) {
      parts.push(decodeXmlEntities(tMatch[1] ?? ''));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function colRefToIndex(colLetters) {
  let idx = 0;
  for (let i = 0; i < colLetters.length; i++) {
    idx = idx * 26 + (colLetters.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function parseSheetRows(sheetXml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;
  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowInner = rowMatch[1] ?? '';
    const cells = [];
    const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cellMatch;
    while ((cellMatch = cellRegex.exec(rowInner)) !== null) {
      const attrs = cellMatch[1] ?? '';
      const body = cellMatch[2] ?? '';
      const refMatch = /r="([A-Z]+)\d+"/.exec(attrs);
      const typeMatch = /t="([^"]+)"/.exec(attrs);
      const colIdx = refMatch ? colRefToIndex(refMatch[1]) : cells.length;
      const cellType = typeMatch ? typeMatch[1] : '';

      let value = '';
      if (cellType === 'inlineStr') {
        const tMatch = /<t\b[^>]*>([\s\S]*?)<\/t>/.exec(body);
        value = tMatch ? decodeXmlEntities(tMatch[1] ?? '') : '';
      } else {
        const vMatch = /<v>([\s\S]*?)<\/v>/.exec(body);
        const rawVal = vMatch ? decodeXmlEntities(vMatch[1] ?? '') : '';
        if (cellType === 's' && rawVal !== '') {
          value = sharedStrings[Number(rawVal)] ?? '';
        } else {
          value = rawVal;
        }
      }
      cells[colIdx] = value.trim();
    }
    rows.push(cells);
  }
  return rows;
}

function parsePihpsDateToIso(label) {
  const m = /^(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})$/.exec(label.trim());
  if (!m) return null;
  const dd = m[1].padStart(2, '0');
  const mm = m[2].padStart(2, '0');
  const yyyy = m[3];
  return `${yyyy}-${mm}-${dd}`;
}

function parsePihpsPrice(raw) {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str || str === '-' || str === '0') return null;
  const normalized = str.replace(/,/g, '').replace(/\s+/g, '');
  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Math.round(Number(normalized));
  return Number.isFinite(num) && num > 0 ? num : null;
}

/**
 * Mengubah isi berkas mentah (.xlsx atau .json PIHPS) menjadi format seragam:
 * { tanggalList: string[], baris: { nama: string, nilaiByTanggal: Map<string, number | null> }[] }
 */
function bacaTabelMentah(spec, rawPath) {
  if (spec.format === 'xlsx') {
    const entries = readZipEntries(rawPath);
    const sharedStrings = parseSharedStrings(entries.get('xl/sharedStrings.xml'));
    const sheetXml = entries.get('xl/worksheets/sheet1.xml');
    if (!sheetXml) {
      throw new Error(`sheet1.xml tidak ditemukan di ${spec.rawFile}`);
    }
    const rows = parseSheetRows(sheetXml, sharedStrings);
    const headerRow = rows[0];
    if (!headerRow || headerRow.length < 3) {
      throw new Error(`Header tidak valid di ${spec.rawFile}`);
    }

    const dateColumns = [];
    for (let c = 2; c < headerRow.length; c++) {
      const iso = parsePihpsDateToIso(headerRow[c] ?? '');
      if (iso) dateColumns.push({ colIdx: c, tanggal: iso });
    }
    dateColumns.sort((a, b) => a.tanggal.localeCompare(b.tanggal));

    const baris = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || !row[1]) continue;
      const nilaiByTanggal = new Map();
      for (const col of dateColumns) {
        nilaiByTanggal.set(col.tanggal, parsePihpsPrice(row[col.colIdx] ?? ''));
      }
      baris.push({ nama: row[1].trim(), nilaiByTanggal });
    }
    return { tanggalList: dateColumns.map((c) => c.tanggal), baris };
  }

  // Format JSON mentah dari GetGridDataKomoditas PIHPS
  const parsed = JSON.parse(fs.readFileSync(rawPath, 'utf8'));
  const dataRows = Array.isArray(parsed.data) ? parsed.data : [];
  if (dataRows.length === 0) {
    throw new Error(`Data JSON kosong pada ${spec.rawFile}`);
  }

  const tanggalKeys = [];
  const firstRow = dataRows[0];
  for (const key of Object.keys(firstRow)) {
    const iso = parsePihpsDateToIso(key);
    if (iso) tanggalKeys.push({ rawKey: key, tanggal: iso });
  }
  tanggalKeys.sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const baris = [];
  for (const row of dataRows) {
    const nama = String(row.name ?? '').trim();
    if (!nama) continue;
    const nilaiByTanggal = new Map();
    for (const col of tanggalKeys) {
      nilaiByTanggal.set(col.tanggal, parsePihpsPrice(row[col.rawKey]));
    }
    baris.push({ nama, nilaiByTanggal });
  }
  return { tanggalList: tanggalKeys.map((c) => c.tanggal), baris };
}

function main() {
  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });

  const pihpsToBps = new Map();
  for (const item of PROVINSI_BPS_38) {
    if (item.pihpsNama) {
      pihpsToBps.set(item.pihpsNama.toLowerCase(), item);
    }
  }

  const ringkasanMetadataKomoditas = [];

  for (const spec of SUMBER_KOMODITAS) {
    const rawPath = path.join(RAW_DIR, spec.rawFile);
    if (!fs.existsSync(rawPath)) {
      throw new Error(`Berkas unduhan PIHPS tidak ditemukan: ${rawPath}`);
    }

    const { tanggalList, baris } = bacaTabelMentah(spec, rawPath);
    const nasional = [];
    const provinsiSeries = {};
    for (const item of PROVINSI_BPS_38) {
      provinsiSeries[item.provinsiId] = [];
    }

    let totalSelProvinsi = 0;
    let totalSelKosong = 0;
    let jumlahProvinsiTerpetakan = 0;

    for (const row of baris) {
      if (row.nama.toLowerCase() === 'semua provinsi') {
        for (const tanggal of tanggalList) {
          const harga = row.nilaiByTanggal.get(tanggal) ?? null;
          if (harga !== null) {
            nasional.push({ tanggal, harga });
          }
        }
        continue;
      }

      const mapped = pihpsToBps.get(row.nama.toLowerCase());
      if (!mapped) {
        throw new Error(`Nama provinsi PIHPS belum dipetakan: "${row.nama}" di ${spec.rawFile}`);
      }

      jumlahProvinsiTerpetakan += 1;
      const deret = [];
      for (const tanggal of tanggalList) {
        totalSelProvinsi += 1;
        const harga = row.nilaiByTanggal.get(tanggal) ?? null;
        if (harga === null) {
          totalSelKosong += 1;
        } else {
          deret.push({ tanggal, harga });
        }
      }
      provinsiSeries[mapped.provinsiId] = deret;
    }

    const tanggalMulai = tanggalList[0] ?? null;
    const tanggalAkhir = tanggalList[tanggalList.length - 1] ?? null;

    const snapshotPayload = {
      komoditas: spec.komoditas,
      varianPihps: spec.varianPihps,
      sumber: 'PIHPS Nasional, Bank Indonesia (Pasar Tradisional, Laporan Harian)',
      urlSumber: 'https://www.bi.go.id/hargapangan/TabelHarga/PasarTradisionalKomoditas',
      tanggalUnduh: '2026-12-12',
      tanggalMulai,
      tanggalAkhir,
      jumlahHariKerja: tanggalList.length,
      nasional,
      provinsi: provinsiSeries,
    };

    fs.writeFileSync(
      path.join(SNAPSHOT_DIR, spec.outFile),
      JSON.stringify(snapshotPayload, null, 2) + '\n',
      'utf8',
    );

    ringkasanMetadataKomoditas.push({
      komoditas: spec.komoditas,
      varianPihps: spec.varianPihps,
      catId: spec.catId,
      berkasMentah: `data/raw/${spec.rawFile}`,
      berkasSnapshot: `data/snapshot/${spec.outFile}`,
      tanggalMulai,
      tanggalAkhir,
      jumlahHariKerja: tanggalList.length,
      provinsiTersedia: jumlahProvinsiTerpetakan,
      provinsiTanpaData: PROVINSI_BPS_38.length - jumlahProvinsiTerpetakan,
      selKosong: totalSelKosong,
      totalSelProvinsi,
      persenKosong: Number(((totalSelKosong / totalSelProvinsi) * 100).toFixed(2)),
    });
  }

  fs.writeFileSync(
    path.join(SNAPSHOT_DIR, 'provinsi-map.json'),
    JSON.stringify(PROVINSI_BPS_38, null, 2) + '\n',
    'utf8',
  );

  const acuanPayload = {
    sumber: null,
    tanggalDiperbarui: null,
    catatan:
      'Acuan resmi HET/HAP dan konsumsi pangan per provinsi belum dimasukkan dari dokumen resmi. Aturan HET/HAP dinonaktifkan secara jujur hingga sumber resmi ditambahkan.',
    hetHap: {},
    konsumsiTon14Hari: {},
  };
  fs.writeFileSync(
    path.join(SNAPSHOT_DIR, 'acuan.json'),
    JSON.stringify(acuanPayload, null, 2) + '\n',
    'utf8',
  );

  const metadataPayload = {
    sumber: 'Pusat Informasi Harga Pangan Strategis (PIHPS) Nasional, Bank Indonesia',
    urlSumber: 'https://www.bi.go.id/hargapangan',
    jenisPasar: 'Pasar Tradisional',
    tipeLaporan: 'Laporan Harian (Hari Kerja Senin–Jumat)',
    tanggalUnduh: '2026-12-12',
    tanggalDataTerakhir: ringkasanMetadataKomoditas[0]?.tanggalAkhir ?? null,
    totalProvinsiGeoJson: PROVINSI_BPS_38.length,
    provinsiPihpsTersedia: PROVINSI_BPS_38.filter((p) => p.pihpsNama !== null).length,
    provinsiTanpaDataPihps: PROVINSI_BPS_38.filter((p) => p.pihpsNama === null).map((p) => ({
      provinsiId: p.provinsiId,
      nama: p.nama,
      alasan: 'Provinsi pemekaran belum dipisahkan dalam survei PIHPS Nasional',
    })),
    komoditas: ringkasanMetadataKomoditas,
  };
  fs.writeFileSync(
    path.join(SNAPSHOT_DIR, 'metadata.json'),
    JSON.stringify(metadataPayload, null, 2) + '\n',
    'utf8',
  );

  console.log(`Pembersihan PIHPS selesai (${ringkasanMetadataKomoditas.length} komoditas):`);
  for (const item of ringkasanMetadataKomoditas) {
    console.log(
      `- ${item.komoditas} (${item.varianPihps}): ${item.tanggalMulai} s.d. ${item.tanggalAkhir} (${item.jumlahHariKerja} hari), ${item.provinsiTersedia}/38 provinsi, kosong ${item.selKosong}/${item.totalSelProvinsi} (${item.persenKosong}%)`,
    );
  }
}

main();
