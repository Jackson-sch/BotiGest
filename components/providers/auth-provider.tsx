'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { type UserSession, isRouteAllowed } from '@/lib/permissions';

interface AuthContextType {
  user: UserSession | null;
  isLoading: boolean;
  canAccess: (route: string) => boolean;
  refresh: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType>({
  user: null,
  isLoading: true,
  canAccess: () => false,
  refresh: async () => {},
});

function PathnameWatcher({ onChange }: { onChange: () => void }) {
  const pathname = usePathname();
  React.useEffect(() => {
    onChange();
  }, [pathname, onChange]);
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchUser = React.useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json().catch(() => null);

      if (res.status === 401 || data?.revoked) {
        setUser(null);
        if (typeof window !== 'undefined') {
          const currentPath = window.location.pathname;
          const isPublic =
            currentPath === '/' ||
            currentPath === '/login' ||
            currentPath === '/registro' ||
            currentPath === '/offline';
          if (!isPublic) {
            const motivo = encodeURIComponent(data?.reasonCode || 'suspendida');
            window.location.replace(`/login?motivo=${motivo}`);
          }
        }
        return;
      }

      if (res.ok) {
        setUser(data?.user || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchUser();

    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchUser();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchUser]);

  const canAccess = React.useCallback(
    (route: string) => {
      if (!user) return false;
      return isRouteAllowed(route, user.rol, user.isSuperAdmin);
    },
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, isLoading, canAccess, refresh: fetchUser }}>
      <React.Suspense fallback={null}>
        <PathnameWatcher onChange={fetchUser} />
      </React.Suspense>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return React.useContext(AuthContext);
}
