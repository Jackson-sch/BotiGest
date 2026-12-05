'use client';

import * as React from 'react';
import { Share, WifiOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { BotiGestIcon } from '@/components/ui/botigest-logo';
import { sincronizarVentasPendientes } from '@/features/pos/services/offline-sync';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaManager() {
  const [deferredPrompt, setDeferredPrompt] = React.useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = React.useState(false);
  const [showIosHint, setShowIosHint] = React.useState(false);
  const [isOffline, setIsOffline] = React.useState(false);

  // 1. Registro del Service Worker y detección de plataforma
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          reg.onupdatefound = () => {
            const installingWorker = reg.installing;
            if (installingWorker) {
              installingWorker.onstatechange = () => {
                if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  toast.info('Nueva versión de BotiGest disponible. Actualizando en segundo plano...');
                }
              };
            }
          };
        })
        .catch((err) => {
          console.warn('[PWA] Error al registrar Service Worker:', err);
        });
    }

    // 2. Control de estado Online / Offline
    const handleOnline = () => {
      setIsOffline(false);
      toast.success('Conexión a internet restablecida.');
      sincronizarVentasPendientes();
    };

    const handleOffline = () => {
      setIsOffline(true);
      toast.warning('Sin conexión. Trabajando en modo local (PWA Offline).');
    };

    setIsOffline(!navigator.onLine);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // 3. Captura del evento de instalación PWA (Chrome/Edge/Android) o guía iOS Safari
    const dismissed = sessionStorage.getItem('pwa_install_dismissed');
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

    if (isIos && !isStandalone && !dismissed) {
      setShowIosHint(true);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      if (isStandalone) return;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!sessionStorage.getItem('pwa_install_dismissed')) {
        setShowInstallBanner(true);
      }
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowInstallBanner(false);
      setShowIosHint(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setShowInstallBanner(false);
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      toast.success('¡BotiGest se ha instalado correctamente!');
    }
    setDeferredPrompt(null);
  };

  const handleDismissInstall = () => {
    setShowInstallBanner(false);
    setShowIosHint(false);
    sessionStorage.setItem('pwa_install_dismissed', 'true');
  };

  return (
    <>
      {/* Banner de Estado Offline */}
      {isOffline && (
        <aside
          role="status"
          aria-live="polite"
          className="fixed top-2 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-500/90 text-black shadow-lg backdrop-blur-md text-xs font-semibold animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Modo Offline: Consulta y caja operando con datos locales</span>
        </aside>
      )}

      {/* Banner flotante elegante para instalar PWA (Android / Chrome / Desktop) */}
      {showInstallBanner && (
        <aside
          role="region"
          aria-label="Instalación de aplicación BotiGest"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-4 sm:bottom-4 z-50 sm:max-w-sm p-4 rounded-3xl apple-glass border border-white/[0.12] shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300 flex items-center gap-3.5"
        >
          <BotiGestIcon size={42} className="drop-shadow-md" />
          <div className="flex-1 min-w-0">
            <h2 className="text-xs font-semibold text-foreground tracking-tight">
              Instalar BotiGest
            </h2>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Acceso rápido como app nativa en tu móvil o tablet, con soporte sin conexión.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              onClick={handleInstallClick}
              className="h-8 px-3 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-medium cursor-pointer"
            >
              Instalar
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDismissInstall}
              className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
              aria-label="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </aside>
      )}

      {/* Guía rápida de instalación en iOS Safari */}
      {showIosHint && !showInstallBanner && (
        <aside
          role="region"
          aria-label="Instalar BotiGest en iPhone o iPad"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-4 sm:bottom-4 z-50 sm:max-w-sm p-4 rounded-3xl apple-glass border border-white/[0.12] shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300 flex items-center gap-3.5"
        >
          <BotiGestIcon size={42} className="drop-shadow-md" />
          <div className="flex-1 min-w-0">
            <h2 className="text-xs font-semibold text-foreground tracking-tight">
              Instalar BotiGest en iOS
            </h2>
            <p className="text-[11px] text-muted-foreground leading-snug">
              Toca <Share className="inline h-3.5 w-3.5 mx-0.5 text-[#0071e3]" /> <strong>Compartir</strong> y elige <strong>Agregar a inicio</strong>.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDismissInstall}
            className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X className="h-4 w-4" />
          </Button>
        </aside>
      )}
    </>
  );
}
