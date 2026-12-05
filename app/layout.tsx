import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/shared';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { Toaster } from '@/components/ui/sonner';
import { PwaManager } from '@/components/pwa/pwa-manager';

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
  title: 'BotiGest · Sistema Farmacéutico Integral',
  description: 'Gestión de boticas, control FEFO de lotes, recetas y facturación electrónica SUNAT',
  applicationName: 'BotiGest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BotiGest',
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
      lang="es"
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
