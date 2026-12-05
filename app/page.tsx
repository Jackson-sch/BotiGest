import * as React from 'react';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSessionUser, getDefaultRouteForRole } from '@/lib/auth';
import { obtenerPlanesPublicosRegistro } from '@/lib/plan-limits';
import { LandingPage, LandingPlansGrid } from '@/components/landing/landing-sections';

export const metadata: Metadata = {
  title: 'BotiGest · Software Farmacéutico para Boticas — POS, FEFO, DIGEMID y SUNAT',
  description:
    'Plataforma integral en la nube para farmacias y boticas en Perú: punto de venta offline PWA, control de lotes FEFO, libro de controlados DIGEMID y facturación electrónica SUNAT.',
  openGraph: {
    title: 'BotiGest · Sistema Farmacéutico Inteligente',
    description:
      'POS offline, algoritmo FEFO, controlados DIGEMID y facturación SUNAT en un solo sistema para tu botica.',
    type: 'website',
    locale: 'es_PE',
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

export default function HomePage() {
  return (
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
  );
}
