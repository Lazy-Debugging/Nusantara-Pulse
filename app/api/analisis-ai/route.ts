import { NextResponse } from 'next/server';
import { z } from 'zod';

const RequestSchema = z.object({
  namaProvinsi: z.string().min(1).max(100),
  komoditasLabel: z.string().min(1).max(50),
  komoditasKode: z.enum([
    'beras',
    'daging_ayam',
    'daging_sapi',
    'telur_ayam',
    'bawang_merah',
    'bawang_putih',
    'cabai_merah',
    'cabai_rawit',
    'minyak_goreng',
    'gula_pasir',
  ]),
  harga: z.number().nullable(),
  tanggal: z.string().nullable(),
  perubahan7h: z.number().nullable(),
  selisihMedian30h: z.number().nullable(),
  risiko: z.enum(['normal', 'waspada', 'siaga', 'tanpa_data']),
  alasan: z.array(z.string()).max(10),
  statusData: z.enum(['AKTUAL', 'CONTOH']),
  prakiraan: z.object({
    horizon: z.union([z.literal(7), z.literal(14)]),
    metode: z.string(),
    mape: z.number(),
    mapeNaif: z.number(),
    titikAwal: z.number().nullable(),
    titikAkhir: z.number().nullable(),
    rentangBawahAkhir: z.number().nullable(),
    rentangAtasAkhir: z.number().nullable(),
  }),
});

type Payload = z.infer<typeof RequestSchema>;

function bangunPrompt(data: Payload): string {
  const opsiTindakan =
    data.komoditasKode === 'beras'
      ? 'GPM, FDP, atau SPHP (khusus beras)'
      : 'GPM atau FDP (SPHP hanya untuk beras)';

  return [
    'Anda adalah asisten analis ketahanan pangan untuk prototipe NUSANTARA PULSE.',
    'Tugas: berikan ringkasan singkat (maksimal 3 poin kalimat Bahasa Indonesia sederhana) berdasarkan data di bawah.',
    'Aturan ketat:',
    '- JANGAN mengarang angka baru, stok, atau regulasi yang tidak ada di input.',
    `- Status data saat ini adalah ${data.statusData}. Jika CONTOH, sebutkan bahwa ini masih data contoh.`,
    `- Sebutkan metode prakiraan statistik (${data.prakiraan.metode}) apa adanya, jangan klaim AI menebak harga.`,
    `- Jika risiko waspada/siaga, sarankan instrumen yang relevan untuk diuji (${opsiTindakan}).`,
    '- Jangan gunakan format Markdown seperti **tebal**, *miring*, judul #, atau backtick; tulis teks biasa yang bersih dan mudah dibaca.',
    '',
    `Provinsi: ${data.namaProvinsi}`,
    `Komoditas: ${data.komoditasLabel}`,
    `Harga terakhir: ${data.harga !== null ? `Rp ${data.harga}` : 'Data tidak tersedia'} (tanggal: ${data.tanggal ?? '-'})`,
    `Perubahan 7 hari: ${data.perubahan7h ?? 'tidak tersedia'}%`,
    `Selisih median 30 hari: ${data.selisihMedian30h ?? 'tidak tersedia'}%`,
    `Status risiko: ${data.risiko}`,
    `Aturan terpicu: ${data.alasan.join('; ') || '-'}`,
    `Prakiraan ${data.prakiraan.horizon} hari (${data.prakiraan.metode}): dari ${data.prakiraan.titikAwal ?? '-'} ke ${data.prakiraan.titikAkhir ?? '-'} (rentang ${data.prakiraan.rentangBawahAkhir ?? '-'} s.d. ${data.prakiraan.rentangAtasAkhir ?? '-'})`,
  ].join('\n');
}

function bersihkanMarkdown(teks: string): string {
  return teks
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/^\s*\*\s+/gm, '• ')
    .trim();
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format JSON tidak valid.' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Input analisis tidak valid.', detail: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  if (data.risiko === 'tanpa_data' || data.harga === null) {
    return NextResponse.json({
      tersedia: false,
      penyedia: null,
      ringkasan:
        'Data harga belum tersedia untuk provinsi ini, sehingga ringkasan analisis tidak dapat dibuat.',
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const prompt = bangunPrompt(data);

  if (geminiKey) {
    const configuredModel = process.env.GEMINI_MODEL?.trim();
    const kandidatModel = Array.from(
      new Set([
        ...(configuredModel ? [configuredModel] : []),
        'gemini-3.1-flash-lite',
        'gemini-flash-lite-latest',
      ]),
    );

    let lastStatus: number | null = null;
    for (const model of kandidatModel) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(12_000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.2, maxOutputTokens: 450 },
            }),
          },
        );
        lastStatus = res.status;
        if (res.status === 404) {
          // Model lama/retired (mis. gemini-2.5-flash untuk key baru) -> coba model fallback berikutnya
          continue;
        }
        if (!res.ok) {
          return NextResponse.json({
            tersedia: false,
            penyedia: 'Gemini',
            ringkasan: `Permintaan ke layanan Gemini gagal (HTTP ${res.status}). Prakiraan statistik tetap dapat dilihat pada grafik di atas.`,
          });
        }
        const json = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (!text) {
          continue;
        }
        return NextResponse.json({
          tersedia: true,
          penyedia: `Gemini (${model})`,
          ringkasan: bersihkanMarkdown(text),
        });
      } catch {
        continue;
      }
    }

    return NextResponse.json({
      tersedia: false,
      penyedia: 'Gemini',
      ringkasan: lastStatus
        ? `Permintaan ke layanan Gemini gagal (HTTP ${lastStatus}). Prakiraan statistik tetap dapat dilihat pada grafik di atas.`
        : 'Gagal menghubungi layanan Gemini dari server (timeout). Prakiraan statistik tetap tersedia pada grafik di atas.',
    });
  }

  if (openaiKey) {
    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          max_tokens: 280,
        }),
      });
      if (!res.ok) {
        return NextResponse.json({
          tersedia: false,
          penyedia: 'OpenAI',
          ringkasan: `Permintaan ke layanan OpenAI gagal (HTTP ${res.status}). Prakiraan statistik tetap dapat dilihat pada grafik di atas.`,
        });
      }
      const json = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (!text) {
        return NextResponse.json({
          tersedia: false,
          penyedia: 'OpenAI',
          ringkasan: 'Layanan OpenAI tidak mengembalikan teks ringkasan.',
        });
      }
      return NextResponse.json({
        tersedia: true,
        penyedia: `OpenAI (${model})`,
        ringkasan: bersihkanMarkdown(text),
      });
    } catch {
      return NextResponse.json({
        tersedia: false,
        penyedia: 'OpenAI',
        ringkasan: 'Gagal menghubungi layanan OpenAI dari server.',
      });
    }
  }

  return NextResponse.json({
    tersedia: false,
    penyedia: null,
    ringkasan:
      'Ringkasan AI (LLM) belum aktif karena GEMINI_API_KEY atau OPENAI_API_KEY belum diisi di .env.local server. Grafik prakiraan statistik di atas tetap tersedia dan jujur tanpa klaim AI palsu.',
  });
}
