'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Building2,
  Search,
  User,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  consultarRucRegistroAction,
  registrarBoticaAction,
} from './actions';
import type { PlanSaasItem } from '@/features/superadmin/types';

interface RegistroFormProps {
  planes?: PlanSaasItem[];
  initialPlan?: string;
}

export function RegistroForm({ planes = [], initialPlan }: RegistroFormProps) {
  const defaultPlan = React.useMemo(() => {
    if (initialPlan) {
      const requested = planes.find((p) => p.codigo === initialPlan);
      if (requested) return requested.codigo;
    }
    const hasPro = planes.find((p) => p.codigo === 'pro');
    return hasPro ? hasPro.codigo : planes[0]?.codigo || 'pro';
  }, [planes, initialPlan]);

  const [ruc, setRuc] = React.useState('');
  const [razonSocial, setRazonSocial] = React.useState('');
  const [nombreComercial, setNombreComercial] = React.useState('');
  const [direccion, setDireccion] = React.useState('');
  const [telefono, setTelefono] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [autorizacionDigemid, setAutorizacionDigemid] = React.useState('');
  const [plan, setPlan] = React.useState<string>(defaultPlan);

  const selectedPlanInfo = React.useMemo(
    () => planes.find((p) => p.codigo === plan),
    [planes, plan]
  );

  const [nombres, setNombres] = React.useState('');
  const [apellidos, setApellidos] = React.useState('');
  const [dni, setDni] = React.useState('');
  const [pin, setPin] = React.useState('');
  const [confirmPin, setConfirmPin] = React.useState('');
  const [showPin, setShowPin] = React.useState(false);

  const [isSearchingRuc, setIsSearchingRuc] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [submittedInfo, setSubmittedInfo] = React.useState<{
    boticaNombre: string;
    ruc: string;
  } | null>(null);

  const handleBuscarRuc = async () => {
    const clean = ruc.trim();
    if (clean.length !== 11) {
      toast.warning('Ingresa un RUC válido de 11 dígitos.');
      return;
    }
    setIsSearchingRuc(true);
    try {
      const res = await consultarRucRegistroAction(clean);
      if (res.success && res.razonSocial) {
        setRazonSocial(res.razonSocial);
        if (!nombreComercial) setNombreComercial(res.razonSocial);
        if (res.direccion) setDireccion(res.direccion);
        toast.success(`RUC verificado: ${res.razonSocial}`);
      } else {
        toast.info(res.error || 'No se encontraron datos automáticos. Complétalos manualmente.');
      }
    } catch {
      toast.error('Error al consultar RUC en SUNAT.');
    } finally {
      setIsSearchingRuc(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (pin !== confirmPin) {
      toast.error('Los PINs ingresados no coinciden.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registrarBoticaAction({
        ruc,
        razon_social: razonSocial,
        nombre_comercial: nombreComercial,
        direccion,
        telefono,
        email,
        autorizacion_digemid: autorizacionDigemid,
        plan,
        propietario_nombres: nombres,
        propietario_apellidos: apellidos,
        propietario_dni: dni,
        pin,
      });

      if (res.success) {
        toast.success('Solicitud registrada correctamente.');
        setSubmittedInfo({
          boticaNombre: res.boticaNombre || nombreComercial,
          ruc: res.ruc || ruc,
        });
      } else {
        toast.error(res.error || 'No se pudo completar el registro.');
      }
    } catch {
      toast.error('Error de conexión al enviar solicitud.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedInfo) {
    return (
      <div className="w-full max-w-lg mx-auto rounded-3xl border border-white/10 bg-[rgba(20,20,22,0.88)] backdrop-blur-3xl p-8 text-center space-y-5 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.85)]">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center">
          <Clock className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Solicitud Recibida · En Revisión
          </span>
          <h2 className="text-xl font-semibold text-[#f5f5f7]">
            ¡Registro enviado con éxito!
          </h2>
          <p className="text-xs text-[#a1a1a6] leading-relaxed">
            La solicitud para <strong className="text-[#f5f5f7]">{submittedInfo.boticaNombre}</strong>{' '}
            (RUC <span className="font-mono text-[#f5f5f7]">{submittedInfo.ruc}</span>) está{' '}
            <strong className="text-amber-300">pendiente de aprobación</strong> por nuestro equipo
            Superadministrador.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-left text-xs text-[#a1a1a6] space-y-1.5">
          <p className="flex items-center gap-2 text-[#f5f5f7] font-medium">
            <CheckCircle2 className="h-4 w-4 text-[#30d158] shrink-0" />
            <span>¿Qué sucede ahora?</span>
          </p>
          <p>
            Una vez verificados tus datos tributarios y sanitarios, aprobaremos tu botica y podrás iniciar sesión inmediatamente con tu{' '}
            <strong className="text-[#f5f5f7]">DNI</strong> y tu <strong className="text-[#f5f5f7]">PIN</strong>.
          </p>
        </div>

        <Button
          asChild
          className="w-full h-11 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white font-medium text-xs"
        >
          <Link href="/login">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver al Inicio de Sesión
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-2xl mx-auto rounded-3xl border border-white/10 border-t-white/20 bg-[rgba(20,20,22,0.88)] backdrop-blur-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.85)] overflow-hidden"
    >
      {/* Cabecera */}
      <div className="p-6 sm:p-7 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-b from-[#0071e3] to-[#0051a8] text-white flex items-center justify-center shadow-sm shrink-0">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#f5f5f7]">
              Registrar Nueva Botica
            </h1>
            <p className="text-xs text-[#86868b]">
              Completa la solicitud. El Superadministrador activará tu acceso tras verificar el RUC.
            </p>
          </div>
        </div>

        <Link
          href="/login"
          className="text-xs text-[#2997ff] hover:text-[#40a9ff] font-medium inline-flex items-center gap-1 shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Ya tengo cuenta
        </Link>
      </div>

      <div className="p-6 sm:p-7 space-y-6">
        {/* Sección 1: Datos de la Botica */}
        <div className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#2997ff] flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5" />
            1. Datos Fiscales y de la Botica
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">RUC (11 dígitos) *</label>
              <div className="flex gap-2">
                <Input
                  value={ruc}
                  onChange={(e) => setRuc(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  placeholder="20601234567"
                  maxLength={11}
                  required
                  className="font-mono bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBuscarRuc}
                  disabled={isSearchingRuc || ruc.length !== 11}
                  className="rounded-xl border-white/10 bg-white/[0.04] text-[#f5f5f7] hover:bg-white/[0.08] shrink-0 gap-1.5"
                >
                  {isSearchingRuc ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5 text-[#2997ff]" />
                  )}
                  <span>SUNAT</span>
                </Button>
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-[#f5f5f7]">Plan Solicitado *</label>
              <Select value={plan} onValueChange={(v) => setPlan(v)}>
                <SelectTrigger className="w-full max-w-full [&>span]:truncate rounded-xl border-white/10 bg-white/[0.03] text-[#f5f5f7]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {planes.length > 0 ? (
                    planes.map((p) => (
                      <SelectItem key={p.codigo} value={p.codigo}>
                        {p.nombre} · S/ {p.precio_mensual}/mes (
                        {p.max_sucursales ? `${p.max_sucursales} sede(s)` : 'Sedes ilimitadas'})
                      </SelectItem>
                    ))
                  ) : (
                    <>
                      <SelectItem value="basico">Plan Básico (1 Sede · 1 Caja)</SelectItem>
                      <SelectItem value="pro">Plan Pro (DIGEMID + SUNAT Completo)</SelectItem>
                      <SelectItem value="cadena">Plan Cadena (Multi-Sucursal)</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
              {selectedPlanInfo && (
                <p className="text-[11px] text-[#a1a1a6] leading-snug">
                  {selectedPlanInfo.descripcion} ·{' '}
                  {selectedPlanInfo.max_usuarios
                    ? `Hasta ${selectedPlanInfo.max_usuarios} usuarios`
                    : 'Usuarios ilimitados'}{' '}
                  ·{' '}
                  {selectedPlanInfo.max_cajas
                    ? `${selectedPlanInfo.max_cajas} caja(s)`
                    : 'Cajas ilimitadas'}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">Razón Social *</label>
              <Input
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
                placeholder="BOTICA SALUD PERU S.A.C."
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">Nombre Comercial *</label>
              <Input
                value={nombreComercial}
                onChange={(e) => setNombreComercial(e.target.value)}
                placeholder="Botica Salud Perú"
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">Dirección del Establecimiento *</label>
              <Input
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Av. Grau 450, Lima"
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">Correo Electrónico *</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contacto@mibotica.pe"
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">Teléfono / WhatsApp *</label>
              <Input
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="987654321"
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl font-mono"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">
                N° Autorización Sanitaria DIGEMID / DIRIS <span className="text-[#86868b]">(Opcional)</span>
              </label>
              <Input
                value={autorizacionDigemid}
                onChange={(e) => setAutorizacionDigemid(e.target.value)}
                placeholder="Ej. AUT-DIRIS-LS-2026-0041"
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl font-mono"
              />
            </div>
          </div>
        </div>

        {/* Sección 2: Datos del Propietario / Administrador */}
        <div className="space-y-4 pt-4 border-t border-white/[0.06]">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#30d158] flex items-center gap-1.5">
            <User className="h-3.5 w-3.5" />
            2. Cuenta del Propietario / Administrador Principal
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">Nombres *</label>
              <Input
                value={nombres}
                onChange={(e) => setNombres(e.target.value)}
                placeholder="Juan Carlos"
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">Apellidos *</label>
              <Input
                value={apellidos}
                onChange={(e) => setApellidos(e.target.value)}
                placeholder="Pérez Mendoza"
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#f5f5f7]">DNI de Acceso (8 dígitos) *</label>
              <Input
                value={dni}
                onChange={(e) => setDni(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="41234567"
                maxLength={8}
                required
                className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#f5f5f7]">PIN Acceso *</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#86868b]" />
                  <Input
                    type={showPin ? 'text' : 'password'}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••"
                    minLength={4}
                    maxLength={8}
                    required
                    className="pl-8 pr-8 bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl font-mono"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 h-7 w-7 text-[#86868b]"
                    tabIndex={-1}
                  >
                    {showPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#f5f5f7]">Confirmar *</label>
                <Input
                  type={showPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="••••"
                  minLength={4}
                  maxLength={8}
                  required
                  className="bg-white/[0.03] border-white/10 text-[#f5f5f7] rounded-xl font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white font-medium text-xs gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Enviando solicitud...</span>
            </>
          ) : (
            <>
              <span>Enviar Solicitud de Registro</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>

      <div className="px-4 sm:px-7 py-3.5 bg-black/30 border-t border-white/[0.06] flex items-center justify-center gap-2 text-[10px] text-[#86868b] text-center">
        <ShieldCheck className="h-3.5 w-3.5 text-[#30d158] shrink-0" />
        <span>Verificación manual por Superadministrador para proteger la plataforma</span>
      </div>
    </form>
  );
}
