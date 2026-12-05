import * as React from 'react';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSessionUser, getDefaultRouteForRole } from '@/lib/auth';
import { obtenerPlanesPublicosRegistro } from '@/lib/plan-limits';
import { SITE_URL } from '@/lib/site-url';
import { LandingPage, LandingPlansGrid } from '@/components/landing/landing-sections';

export const metadata: Metadata = {
  title: 'BotiGest · Software Farmacéutico para Boticas — POS, FEFO, DIGEMID y SUNAT',
  description:
    'Plataforma integral en la nube para farmacias y boticas en Perú: punto de venta offline PWA, control de lotes FEFO, libro de controlados DIGEMID y facturación electrónica SUNAT.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'BotiGest · Software Farmacéutico para Boticas — POS, FEFO, DIGEMID y SUNAT',
    description:
      'POS offline, algoritmo FEFO, controlados DIGEMID y facturación SUNAT en un solo sistema para tu botica.',
    url: '/',
    siteName: 'BotiGest',
    type: 'website',
    locale: 'es_PE',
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
      'POS offline, algoritmo FEFO, controlados DIGEMID y facturación SUNAT en un solo sistema para tu botica.',
    images: ['/og-cover.png?v=1'],
  },
};

async function LandingAuthActions() {
  await connection();
  const user = await getSessionUser();

  if (user) {
    const targetRoute = user.isSuperAdmin
      ? '/superadmin'
      : getDefaultRouteForRole(user.rol, user.isSuperAdmin);

    return (
      <Button
        asChild
        size="sm"
        className="h-9 px-4 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-semibold gap-1.5 shadow-sm"
      >
        <Link href={targetRoute}>
          <span>Ir a mi panel</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </Button>
    );
  }

  return (
    <>
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="h-9 px-3 sm:px-3.5 rounded-xl text-xs font-medium text-[#d1d1d6] hover:text-white hover:bg-white/[0.06]"
      >
        <Link href="/login">Iniciar sesión</Link>
      </Button>
      <Button
        asChild
        size="sm"
        className="h-9 px-3.5 sm:px-4 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-semibold shadow-sm"
      >
        <Link href="/registro">Registrar botica</Link>
      </Button>
    </>
  );
}

async function LandingPlansSection() {
  await connection();
  const planes = await obtenerPlanesPublicosRegistro();
  return <LandingPlansGrid planes={planes} />;
}

function LandingAuthFallback() {
  return (
    <div className="flex items-center gap-2">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="h-9 px-3 sm:px-3.5 rounded-xl text-xs font-medium text-[#d1d1d6] hover:text-white hover:bg-white/[0.06]"
      >
        <Link href="/login">Iniciar sesión</Link>
      </Button>
      <Button
        asChild
        size="sm"
        className="h-9 px-3.5 sm:px-4 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-semibold shadow-sm"
      >
        <Link href="/registro">Registrar botica</Link>
      </Button>
    </div>
  );
}

function LandingPlansFallback() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-[420px] rounded-3xl bg-white/[0.03] border border-white/[0.08] animate-pulse"
        />
      ))}
    </div>
  );
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'BotiGest',
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512x512.png`,
      description:
        'Plataforma SaaS peruana para gestión operativa, regulatoria DIGEMID y facturación electrónica SUNAT de farmacias y boticas.',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'BotiGest',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android, iOS, Windows, macOS',
      inLanguage: 'es-PE',
      url: SITE_URL,
      image: `${SITE_URL}/og-cover.png?v=1`,
      description:
        'Software farmacéutico para boticas con punto de venta offline PWA, control de lotes FEFO, libro de controlados DIGEMID, cadena de frío BPA y facturación electrónica SUNAT.',
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'PEN',
        lowPrice: '69',
        highPrice: '249',
        offerCount: '3',
      },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage
        authActions={
          <Suspense fallback={<LandingAuthFallback />}>
            <LandingAuthActions />
          </Suspense>
        }
        plansSection={
          <Suspense fallback={<LandingPlansFallback />}>
            <LandingPlansSection />
          </Suspense>
        }
      />
    </>
  );
}
