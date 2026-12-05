'use client';

import * as React from 'react';
import { useActionState } from 'react';
import Link from 'next/link';
import {
  Pill,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Building2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { loginAction } from './actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const MOTIVO_MESSAGES: Record<string, string> = {
  suspendida: 'Esta botica se encuentra suspendida temporalmente. Contacte al soporte de BotiGest.',
  rechazada: 'Tu solicitud de registro fue rechazada. Contacte al soporte de BotiGest.',
  pendiente: 'Tu solicitud de botica está pendiente de aprobación por el Superadministrador.',
  usuario_inactivo: 'Tu cuenta de usuario fue desactivada. Contacte al Administrador de tu botica.',
};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const [dni, setDni] = React.useState('');
  const [pin, setPin] = React.useState('');
  const [showPin, setShowPin] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const motivo = new URLSearchParams(window.location.search).get('motivo');
    if (motivo && MOTIVO_MESSAGES[motivo]) {
      setNotice(MOTIVO_MESSAGES[motivo]);
    }
  }, []);

  return (
    <div className="w-full max-w-[460px] mx-auto">
      {/* ── Tarjeta de Material Translúcido Estilo Apple (Translucent Depth) ── */}
      <div className="relative rounded-3xl border border-white/10 border-t-white/20 bg-[rgba(20,20,22,0.85)] backdrop-blur-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.85)] overflow-hidden transition-all duration-300">
        {/* Cabecera de la Marca */}
        <div className="p-5 sm:p-7 pb-5 text-center relative border-b border-white/[0.06]">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-16 bg-[#0071e3]/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative mx-auto mb-3.5 h-13 w-13 rounded-2xl bg-gradient-to-b from-[#0071e3] to-[#0051a8] text-white flex items-center justify-center shadow-[0_4px_16px_rgba(0,113,227,0.35)] border border-white/20">
            <Pill className="h-6 w-6" />
          </div>

          <h1 className="text-xl font-semibold tracking-[-0.02em] text-[#f5f5f7] flex items-center justify-center gap-2">
            <span>BotiGest</span>
            <span className="text-[10px] font-medium tracking-wide px-2 py-0.5 rounded-full bg-white/[0.08] text-[#a1a1a6] border border-white/[0.08]">
              Farmacia
            </span>
          </h1>
          <p className="text-xs text-[#86868b] mt-1 font-normal">
            Sistema de Gestión Farmacéutica & Control Sanitario
          </p>

          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-[11px] text-[#a1a1a6] backdrop-blur-md">
            <Building2 className="h-3.5 w-3.5 text-[#2997ff]" />
            <span className="font-medium text-[#f5f5f7]">Acceso Seguro</span>
            <span className="text-white/10">·</span>
            <span className="font-mono text-[10px] text-[#86868b]">Plataforma Multi-Botica</span>
          </div>
        </div>

        {/* Formulario Único de Acceso por DNI + PIN */}
        <form action={formAction} className="p-5 sm:p-7 space-y-4">
          {(state?.error || notice) && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#ff453a]/10 border border-[#ff453a]/25 text-[#ff453a] text-xs animate-in fade-in duration-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{state?.error || notice}</span>
            </div>
          )}

          {/* Campo DNI */}
          <div className="space-y-1.5">
            <label
              htmlFor="dni"
              className="text-xs font-medium text-[#f5f5f7] flex items-center justify-between"
            >
              <span>DNI de Usuario (8 dígitos)</span>
              <span className="text-[10px] text-[#86868b] font-normal">Identidad</span>
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#86868b] pointer-events-none" />
              <Input
                id="dni"
                name="dni"
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
                placeholder="Ingrese su DNI (8 dígitos)"
                required
                autoFocus
                className="h-11 pl-10 pr-3 rounded-xl border-white/10 bg-white/[0.03] text-[#f5f5f7] text-sm font-mono placeholder:text-[#6e6e73] focus-visible:ring-[#2997ff]/40 focus-visible:border-[#2997ff]"
              />
            </div>
          </div>

          {/* Campo PIN / Clave */}
          <div className="space-y-1.5">
            <label
              htmlFor="pin"
              className="text-xs font-medium text-[#f5f5f7] flex items-center justify-between"
            >
              <span>PIN o Clave de Turno</span>
              <span className="text-[10px] text-[#86868b] font-normal">Seguridad</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#86868b] pointer-events-none" />
              <Input
                id="pin"
                name="pin"
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                required
                className="h-11 pl-10 pr-11 rounded-xl border-white/10 bg-white/[0.03] text-[#f5f5f7] text-sm font-mono placeholder:text-[#6e6e73] focus-visible:ring-[#2997ff]/40 focus-visible:border-[#2997ff] tracking-widest"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-[#86868b] hover:text-[#f5f5f7] hover:bg-white/5"
                tabIndex={-1}
                aria-label="Mostrar u ocultar PIN"
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          {/* Botón de Envío */}
          <Button
            type="submit"
            variant="default"
            disabled={isPending}
            className="w-full h-11 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] active:bg-[#0064c8] text-white font-medium text-xs tracking-tight shadow-[0_1px_2px_rgba(0,113,227,0.2)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2"
          >
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Validando credenciales...</span>
              </>
            ) : (
              <>
                <span>Iniciar Turno Farmacéutico</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>

          {/* Registro de Nueva Botica */}
          <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#86868b]">¿Eres dueño de una botica?</span>
            <Link
              href="/registro"
              className="text-[#2997ff] hover:text-[#40a9ff] font-medium inline-flex items-center gap-1 transition-colors"
            >
              <span>Registrar mi botica</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </form>

        {/* Footer Regulatorio */}
        <div className="px-7 py-3.5 bg-black/30 border-t border-white/[0.06] text-center">
          <div className="flex items-center justify-center gap-2 text-[10px] text-[#86868b]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#30d158] shrink-0" />
            <span>Acceso normado bajo Ley 29459 & D.S. 014-2011-SA (DIGEMID)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
