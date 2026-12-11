import type { Metadata, Viewport } from 'next';
import { Nunito_Sans, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/ui/Navbar';
import { Footer } from '@/components/ui/Footer';
import { SceneMain, SharedSceneHost } from '@/components/scene/SharedSceneHost';

const nunitoSans = Nunito_Sans({
  subsets: ['latin'],
  weight: ['400', '600', '700', '800'],
  variable: '--font-nunito-sans',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F7FBEA',
};

export const metadata: Metadata = {
  title: 'NUSANTARA PULSE — Playful Geospatial Food Intelligence',
  description:
    'Platform eksplorasi 3D kepulauan Indonesia untuk memantau gejolak harga pangan, menguji skenario kebijakan, dan menjaga akuntabilitas keputusan publik (SDG 16).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${nunitoSans.variable} ${plusJakarta.variable}`}>
      <body className="flex min-h-screen flex-col bg-[#F7FBEA] text-[#285943] antialiased">
        <SharedSceneHost>
          <Navbar />
          <SceneMain>{children}</SceneMain>
          <Footer />
        </SharedSceneHost>
      </body>
    </html>
  );
}
