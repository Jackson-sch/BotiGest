import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/shared';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Toaster } from '@/components/ui/sonner';
import { PwaManager } from '@/components/pwa/pwa-manager';
import { SITE_URL } from '@/lib/site-url';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0c' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'BotiGest · Software Farmacéutico para Boticas — POS, FEFO, DIGEMID y SUNAT',
    template: '%s · BotiGest',
  },
  description:
    'Software en la nube para boticas y farmacias en Perú: punto de venta offline PWA, control FEFO de lotes, Libro de Controlados DIGEMID y facturación electrónica SUNAT.',
  keywords: [
    'software para boticas Perú',
    'sistema para farmacias SUNAT',
    'POS farmacia offline',
    'control FEFO lotes',
    'libro de controlados DIGEMID',
    'facturación electrónica boticas',
    'reporte OPPF DIGEMID',
    'SIRE SUNAT farmacia',
    'BotiGest',
  ],
  authors: [{ name: 'BotiGest' }],
  creator: 'BotiGest',
  publisher: 'BotiGest',
  category: 'business',
  applicationName: 'BotiGest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BotiGest',
  },
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    url: SITE_URL,
    siteName: 'BotiGest',
    title: 'BotiGest · Software Farmacéutico para Boticas — POS, FEFO, DIGEMID y SUNAT',
    description:
      'POS offline, algoritmo FEFO, controlados DIGEMID, cadena de frío BPA y facturación electrónica SUNAT en un solo sistema para tu botica.',
    images: [
      {
        url: '/og-cover.png?v=1',
        width: 1200,
        height: 630,
        alt: 'BotiGest — Software Farmacéutico para Boticas: POS Offline, FEFO, DIGEMID y SUNAT',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BotiGest · Software Farmacéutico para Boticas — POS, FEFO, DIGEMID y SUNAT',
    description:
      'POS offline, algoritmo FEFO, controlados DIGEMID y facturación electrónica SUNAT en un solo sistema.',
    images: ['/og-cover.png?v=1'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [
      { url: '/icons/favicon-16x16.png?v=3', sizes: '16x16', type: 'image/png' },
      { url: '/icons/favicon-32x32.png?v=3', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon.svg?v=3', type: 'image/svg+xml' },
      { url: '/icons/icon-192x192.png?v=3', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png?v=3', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/icons/favicon-32x32.png?v=3',
    apple: [
      { url: '/icons/apple-touch-icon.png?v=3', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es-PE"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`} suppressHydrationWarning
    >
      <body className="min-h-full max-w-full overflow-x-clip flex flex-col bg-sidebar text-foreground" suppressHydrationWarning>
        <NuqsAdapter>
          <AppShell>{children}</AppShell>
          <Toaster />
          <PwaManager />
        </NuqsAdapter>
      </body>
    </html>
  );
}
