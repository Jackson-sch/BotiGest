import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { obtenerBoticasSuperadmin, SuperadminDashboard } from '@/features/superadmin';

async function SuperadminContent() {
  await connection();
  const user = await getSessionUser();
  if (!user?.isSuperAdmin) {
    redirect('/sin-acceso?ruta=/superadmin');
  }

  const boticas = await obtenerBoticasSuperadmin();

  return (
    <SuperadminDashboard
      initialBoticas={boticas}
      currentTenantId={user.tenantId}
    />
  );
}

export default function SuperadminPage() {
  return (
    <main className="flex-1 w-full p-4 sm:p-6 space-y-6">
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-20 w-full bg-muted/20 animate-pulse rounded-2xl" />
            <div className="h-80 w-full bg-muted/10 animate-pulse rounded-2xl" />
          </div>
        }
      >
        <SuperadminContent />
      </Suspense>
    </main>
  );
}
