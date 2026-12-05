import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { obtenerMetricasSaas, MetricasSaasDashboard } from '@/features/superadmin';

async function MetricasSaasContent() {
  await connection();
  const user = await getSessionUser();
  if (!user?.isSuperAdmin) {
    redirect('/sin-acceso?ruta=/superadmin/metricas');
  }

  const data = await obtenerMetricasSaas();

  return <MetricasSaasDashboard data={data} />;
}

export default function SuperadminMetricasPage() {
  return (
    <main className="flex-1 w-full p-4 sm:p-6 space-y-6">
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-20 w-full bg-muted/20 animate-pulse rounded-2xl" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="h-24 bg-muted/15 animate-pulse rounded-2xl" />
              <div className="h-24 bg-muted/15 animate-pulse rounded-2xl" />
              <div className="h-24 bg-muted/15 animate-pulse rounded-2xl" />
              <div className="h-24 bg-muted/15 animate-pulse rounded-2xl" />
            </div>
            <div className="h-72 w-full bg-muted/10 animate-pulse rounded-2xl" />
          </div>
        }
      >
        <MetricasSaasContent />
      </Suspense>
    </main>
  );
}
