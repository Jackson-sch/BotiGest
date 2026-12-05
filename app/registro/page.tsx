import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { BotiGestLogo } from '@/components/ui/botigest-logo';
import { RegistroForm } from './registro-form';
import { ShieldCheck } from 'lucide-react';
import { obtenerPlanesPublicosRegistro } from '@/lib/plan-limits';

export const metadata: Metadata = {
  title: 'Registrar Botica',
  description:
    'Solicita el alta de tu botica o farmacia en BotiGest y empieza a operar con POS offline, FEFO, DIGEMID y facturación SUNAT.',
  alternates: {
    canonical: '/registro',
  },
  openGraph: {
    title: 'Registrar Botica · BotiGest',
    description:
      'Alta verificada para boticas y farmacias: POS offline, semáforo FEFO, DIGEMID y facturación electrónica SUNAT.',
    url: '/registro',
    type: 'website',
    locale: 'es_PE',
    images: [
      {
        url: '/og-cover.png?v=1',
        width: 1200,
        height: 630,
        alt: 'BotiGest — Software Farmacéutico para Boticas',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Registrar Botica · BotiGest',
    description:
      'Alta verificada para boticas y farmacias en BotiGest.',
    images: ['/og-cover.png?v=1'],
  },
};

async function RegistroContent({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  await connection();
  const [{ plan }, planes] = await Promise.all([
    searchParams,
    obtenerPlanesPublicosRegistro(),
  ]);
  return <RegistroForm planes={planes} initialPlan={plan} />;
}

export default function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  return (
    <div className="relative min-h-screen w-full bg-[#000000] text-[#f5f5f7] flex flex-col justify-between overflow-x-hidden selection:bg-[#0071e3]/30 selection:text-white">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(0,113,227,0.12),transparent_75%)] pointer-events-none" />

      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-wrap items-center justify-between gap-2">
        <Link href="/" className="hover:opacity-90 transition-opacity">
          <BotiGestLogo size="md" showTagline={true} />
        </Link>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] text-[#a1a1a6] backdrop-blur-xl">
          <ShieldCheck className="h-3.5 w-3.5 text-[#30d158]" />
          <span>Alta Verificada SaaS</span>
        </div>
      </header>

      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex-1 flex items-center">
        <Suspense
          fallback={
            <div className="w-full h-96 rounded-3xl bg-white/[0.03] border border-white/[0.06] animate-pulse" />
          }
        >
          <RegistroContent searchParams={searchParams} />
        </Suspense>
      </main>

      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 py-5 text-center text-[11px] text-[#86868b] border-t border-white/[0.06]">
        © 2026 BotiGest · Plataforma Farmacéutica Integral DIGEMID & SUNAT
      </footer>
    </div>
  );
}
