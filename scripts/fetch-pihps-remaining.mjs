import fs from 'node:fs';
import path from 'node:path';

const RAW_DIR = path.join(process.cwd(), 'data', 'raw');
const START_DATE = '2026-06-12';
const END_DATE = '2026-12-12';

const SISA_KOMODITAS = [
  { catId: 'cat_2', slug: 'daging-ayam', nama: 'Daging Ayam (kg)' },
  { catId: 'cat_3', slug: 'daging-sapi', nama: 'Daging Sapi (kg)' },
  { catId: 'cat_4', slug: 'telur-ayam', nama: 'Telur Ayam (kg)' },
  { catId: 'cat_6', slug: 'bawang-putih', nama: 'Bawang Putih (kg)' },
  { catId: 'cat_8', slug: 'cabai-rawit', nama: 'Cabai Rawit (kg)' },
  { catId: 'cat_9', slug: 'minyak-goreng', nama: 'Minyak Goreng (kg)' },
  { catId: 'cat_10', slug: 'gula-pasir', nama: 'Gula Pasir (kg)' },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  fs.mkdirSync(RAW_DIR, { recursive: true });

  for (let i = 0; i < SISA_KOMODITAS.length; i++) {
    const item = SISA_KOMODITAS[i];
    const outPath = path.join(RAW_DIR, `pihps-${item.slug}-2026-06-12_2026-12-11.json`);

    if (fs.existsSync(outPath)) {
      console.log(`[skip] sudah ada: ${path.basename(outPath)}`);
      continue;
    }

    const url =
      `https://www.bi.go.id/hargapangan/WebSite/TabelHarga/GetGridDataKomoditas` +
      `?price_type_id=1&comcat_id=${item.catId}&province_id=&regency_id=&showKota=false&showPasar=false&tipe_laporan=1` +
      `&start_date=${START_DATE}&end_date=${END_DATE}`;

    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'NUSANTARA-PULSE-TECHCOMFEST-Student-Project/1.0',
      },
    });
    if (!res.ok) {
      throw new Error(`Gagal mengambil ${item.nama} (${item.catId}): HTTP ${res.status}`);
    }

    const rawText = await res.text();
    const parsed = JSON.parse(rawText);
    const rows = Array.isArray(parsed.data) ? parsed.data : [];
    if (rows.length < 30) {
      throw new Error(`Baris data terlalu sedikit (${rows.length}) untuk ${item.nama}`);
    }

    fs.writeFileSync(outPath, rawText, 'utf8');
    console.log(`[ok] ${item.nama} (${item.catId}) -> ${path.basename(outPath)} (${rows.length} baris, ${rawText.length} bytes)`);

    // Jeda sopan 2 detik antar permintaan sesuai PRD bagian 4
    if (i < SISA_KOMODITAS.length - 1) {
      await sleep(2000);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
