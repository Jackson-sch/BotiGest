import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { obtenerPlanesSuperadmin, PlanesManager } from '@/features/superadmin';

async function PlanesSuperadminContent() {
  await connection();
  const user = await getSessionUser();
  if (!user?.isSuperAdmin) {
    redirect('/sin-acceso?ruta=/superadmin/planes');
  }

  const planes = await obtenerPlanesSuperadmin();

  return <PlanesManager initialPlanes={planes} />;
}

export default function SuperadminPlanesPage() {
  return (
    <main className="flex-1 w-full p-4 sm:p-6 space-y-6">
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-20 w-full bg-muted/20 animate-pulse rounded-2xl" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="h-96 bg-muted/10 animate-pulse rounded-2xl" />
              <div className="h-96 bg-muted/10 animate-pulse rounded-2xl" />
              <div className="h-96 bg-muted/10 animate-pulse rounded-2xl" />
            </div>
          </div>
        }
      >
        <PlanesSuperadminContent />
      </Suspense>
    </main>
  );
}
