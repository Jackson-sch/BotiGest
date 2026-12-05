import * as React from 'react';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { PerfilQfView } from '@/features/usuarios/components';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';

export const metadata = {
  title: 'Perfil & Matrícula Q.F. | BotiGest',
  description: 'Acreditación profesional CQFP, Dirección Técnica y credenciales farmacéuticas.',
};

function PerfilSkeleton() {
  return (
    <div className="w-full space-y-6 pb-12 animate-pulse">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="space-y-2 w-full min-w-0">
          <Skeleton className="h-7 w-48 sm:w-60 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-full max-w-96 rounded-lg" />
        </div>
        <Skeleton className="h-9 w-32 rounded-xl shrink-0" />
      </div>
      <Card className="p-4 sm:p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 apple-glass">
        <div className="flex items-center gap-4 w-full min-w-0 flex-1">
          <Skeleton className="h-16 w-16 rounded-2xl shrink-0" />
          <div className="space-y-2 flex-1 min-w-0">
            <Skeleton className="h-5 w-40 sm:w-48 max-w-full rounded-lg" />
            <Skeleton className="h-4 w-full max-w-64 rounded-lg" />
          </div>
        </div>
        <Skeleton className="h-8 w-32 rounded-xl shrink-0" />
      </Card>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
        <div className="lg:col-span-5 space-y-6">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

async function PerfilContent() {
  await connection();
  const user = await getSessionUser();

  if (!user) {
    redirect('/login');
  }

  return <PerfilQfView initialUser={user} />;
}

export default function PerfilPage() {
  return (
    <main className="flex-1 w-full p-4 sm:p-6 space-y-6">
      <Suspense fallback={<PerfilSkeleton />}>
        <PerfilContent />
      </Suspense>
    </main>
  );
}
