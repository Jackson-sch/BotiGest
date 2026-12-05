'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  ShoppingCart,
  Receipt,
  Boxes,
  LayoutGrid,
  Crown,
  UserCheck,
  CreditCard,
  BarChart3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';
import { useAuth } from '@/components/providers/auth-provider';

interface MobileNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
}

const MOBILE_NAV_ITEMS: MobileNavItem[] = [
  { label: 'Inicio', href: '/dashboard', icon: Home },
  { label: 'POS', href: '/pos', icon: ShoppingCart, highlight: true },
  { label: 'Ventas', href: '/ventas', icon: Receipt },
  { label: 'Lotes', href: '/inventario', icon: Boxes },
];

const SUPERADMIN_MOBILE_NAV_ITEMS: MobileNavItem[] = [
  { label: 'Boticas', href: '/superadmin', icon: Crown, highlight: true },
  { label: 'Métricas', href: '/superadmin/metricas', icon: BarChart3 },
  { label: 'Planes', href: '/superadmin/planes', icon: CreditCard },
  { label: 'Perfil', href: '/perfil', icon: UserCheck },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, canAccess } = useAuth();
  const { toggleSidebar } = useSidebar();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (
    pathname === '/' ||
    pathname === '/pos' ||
    pathname === '/login' ||
    pathname === '/registro' ||
    pathname === '/offline'
  ) {
    return null;
  }

  const visibleItems =
    mounted && user?.isSuperAdmin
      ? SUPERADMIN_MOBILE_NAV_ITEMS
      : mounted
      ? MOBILE_NAV_ITEMS.filter((item) => canAccess(item.href))
      : MOBILE_NAV_ITEMS;

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden print:hidden bg-background/85 dark:bg-[#11141d]/92 backdrop-blur-xl border-t border-black/[0.08] dark:border-white/[0.09] shadow-[0_-4px_24px_rgba(0,0,0,0.12)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="h-16 px-2 flex items-center justify-around gap-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex-1 min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-transform duration-100 active:scale-95 select-none ${
                isActive
                  ? 'text-[#0071e3] dark:text-[#2997ff] font-semibold'
                  : 'text-muted-foreground hover:text-foreground font-medium'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 w-6 h-0.5 rounded-full bg-[#0071e3] dark:bg-[#2997ff]"
                />
              )}

              <span
                className={`h-7 w-11 rounded-full flex items-center justify-center transition-colors ${
                  isActive
                    ? 'bg-[#0071e3]/12 text-[#0071e3] dark:text-[#2997ff]'
                    : item.highlight
                    ? 'bg-[#0071e3]/10 text-[#0071e3] dark:text-[#2997ff]'
                    : 'bg-transparent'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>

              <span className="text-[10px] leading-tight tracking-tight">
                {item.label}
              </span>
            </Link>
          );
        })}

        <Button
          type="button"
          variant="ghost"
          onClick={toggleSidebar}
          className="relative flex-1 h-auto min-h-[48px] py-1 px-0 flex-col items-center justify-center gap-0.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-transparent transition-transform duration-100 active:scale-95 select-none font-medium"
          aria-label="Abrir menú completo"
        >
          <span className="h-7 w-11 rounded-full flex items-center justify-center">
            <LayoutGrid className="h-[18px] w-[18px]" />
          </span>
          <span className="text-[10px] leading-tight tracking-tight">Más</span>
        </Button>
      </div>
    </nav>
  );
}
