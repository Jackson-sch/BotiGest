'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crown,
  Building2,
  Clock,
  CheckCircle2,
  Ban,
  Search,
  Phone,
  Mail,
  Users,
  MapPin,
  X,
  AlertTriangle,
  ShieldAlert,
  Loader2,
  RotateCcw,
  CreditCard,
  CalendarClock,
  Save,
  BarChart3,
} from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { appleSprings } from '@/lib/utils';
import {
  aprobarBoticaAction,
  rechazarBoticaAction,
  suspenderBoticaAction,
  cambiarPlanBoticaAction,
  actualizarVencimientoPlanAction,
} from '../actions';
import type { BoticaTenantSummary, PlanBotica, PlanSaasItem } from '../types';

interface SuperadminDashboardProps {
  initialBoticas: BoticaTenantSummary[];
  planes: PlanSaasItem[];
}

type FiltroEstado = 'todas' | 'pendiente' | 'aprobado' | 'inactivas';

export function SuperadminDashboard({
  initialBoticas,
  planes,
}: SuperadminDashboardProps) {
  const router = useRouter();
  const [filtro, setFiltro] = React.useState<FiltroEstado>('pendiente');
  const [busqueda, setBusqueda] = React.useState('');
  const [loadingId, setLoadingId] = React.useState<string | null>(null);
  const [venceDrafts, setVenceDrafts] = React.useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const b of initialBoticas) {
      map[b.id] = b.plan_vence_at || '';
    }
    return map;
  });

  React.useEffect(() => {
    setVenceDrafts((prev) => {
      const next = { ...prev };
      for (const b of initialBoticas) {
        if (next[b.id] === undefined) {
          next[b.id] = b.plan_vence_at || '';
        }
      }
      return next;
    });
  }, [initialBoticas]);

  const planByCodigo = React.useMemo(() => {
    const map = new Map<string, PlanSaasItem>();
    for (const p of planes) {
      map.set(p.codigo, p);
    }
    return map;
  }, [planes]);

  // Modal de rechazo
  const [rejectTarget, setRejectTarget] = React.useState<BoticaTenantSummary | null>(null);
  const [rejectMotivo, setRejectMotivo] = React.useState('');
  const [isRejecting, setIsRejecting] = React.useState(false);

  const counts = React.useMemo(() => {
    const pendientes = initialBoticas.filter((b) => b.estado_aprobacion === 'pendiente').length;
    const aprobadas = initialBoticas.filter(
      (b) => b.estado_aprobacion === 'aprobado' && b.activo
    ).length;
    const inactivas = initialBoticas.filter(
      (b) => b.estado_aprobacion === 'rechazado' || b.estado_aprobacion === 'suspendido' || !b.activo
    ).length - pendientes;
    return {
      pendientes,
      aprobadas,
      inactivas: Math.max(0, inactivas),
      total: initialBoticas.length,
    };
  }, [initialBoticas]);

  React.useEffect(() => {
    if (counts.pendientes === 0 && filtro === 'pendiente') {
      setFiltro('todas');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const boticasFiltradas = React.useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return initialBoticas.filter((b) => {
      if (filtro === 'pendiente' && b.estado_aprobacion !== 'pendiente') return false;
      if (filtro === 'aprobado' && (b.estado_aprobacion !== 'aprobado' || !b.activo)) return false;
      if (
        filtro === 'inactivas' &&
        b.estado_aprobacion !== 'rechazado' &&
        b.estado_aprobacion !== 'suspendido'
      ) {
        return false;
      }

      if (!q) return true;
      return (
        b.ruc.includes(q) ||
        b.razon_social.toLowerCase().includes(q) ||
        b.nombre_comercial.toLowerCase().includes(q) ||
        (b.propietario_nombre?.toLowerCase().includes(q) ?? false) ||
        (b.propietario_dni?.includes(q) ?? false)
      );
    });
  }, [initialBoticas, filtro, busqueda]);

  const handleAprobar = async (botica: BoticaTenantSummary) => {
    setLoadingId(botica.id);
    try {
      const res = await aprobarBoticaAction(botica.id);
      if (res.success) {
        toast.success(`${botica.nombre_comercial}: ${res.message}`);
      } else {
        toast.error(res.error || 'No se pudo aprobar.');
      }
    } finally {
      setLoadingId(null);
    }
  };

  const handleSuspender = async (botica: BoticaTenantSummary) => {
    setLoadingId(botica.id);
    try {
      const res = await suspenderBoticaAction(botica.id);
      if (res.success) {
        toast.warning(`${botica.nombre_comercial} suspendida.`);
      } else {
        toast.error(res.error || 'No se pudo suspender.');
      }
    } finally {
      setLoadingId(null);
    }
  };

  const handleCambiarPlan = async (botica: BoticaTenantSummary, plan: PlanBotica) => {
    setLoadingId(botica.id);
    try {
      const res = await cambiarPlanBoticaAction(botica.id, plan);
      if (res.success) {
        toast.success(`${botica.nombre_comercial}: ${res.message}`);
        router.refresh();
      } else {
        toast.error(res.error || 'No se pudo cambiar el plan.');
      }
    } finally {
      setLoadingId(null);
    }
  };

  const handleGuardarVigencia = async (botica: BoticaTenantSummary) => {
    setLoadingId(botica.id);
    try {
      const fecha = venceDrafts[botica.id]?.trim() || null;
      const res = await actualizarVencimientoPlanAction(botica.id, fecha);
      if (res.success) {
        toast.success(`${botica.nombre_comercial}: ${res.message}`);
        router.refresh();
      } else {
        toast.error(res.error || 'No se pudo actualizar la vigencia.');
      }
    } finally {
      setLoadingId(null);
    }
  };

  const handleConfirmRechazo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setIsRejecting(true);
    try {
      const res = await rechazarBoticaAction(rejectTarget.id, rejectMotivo);
      if (res.success) {
        toast.success(res.message || 'Solicitud rechazada.');
        setRejectTarget(null);
        setRejectMotivo('');
      } else {
        toast.error(res.error || 'No se pudo rechazar.');
      }
    } finally {
      setIsRejecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-apple-display text-foreground flex items-center gap-2.5">
            <Crown className="h-6 w-6 text-amber-400" />
            <span>Panel Superadmin SaaS</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Aprueba solicitudes de nuevas boticas, asigna planes y controla el acceso a la plataforma.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            asChild
            variant="outline"
            className="h-9 rounded-xl border-border/60 bg-white/[0.03] hover:bg-white/[0.08] gap-1.5 text-xs shrink-0"
          >
            <Link href="/superadmin/metricas">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              <span>Métricas SaaS</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-9 rounded-xl border-[#0071e3]/30 bg-[#0071e3]/10 text-[#2997ff] hover:bg-[#0071e3]/15 gap-1.5 text-xs shrink-0"
          >
            <Link href="/superadmin/planes">
              <CreditCard className="h-4 w-4" />
              <span>Configurar Planes</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 apple-glass border-amber-500/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Pendientes de Aprobación</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400">{counts.pendientes}</div>
          <span className="text-[11px] text-muted-foreground">Solicitudes en espera</span>
        </Card>

        <Card className="p-4 apple-glass border-emerald-500/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Boticas Activas</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">{counts.aprobadas}</div>
          <span className="text-[11px] text-muted-foreground">Operando en la nube</span>
        </Card>

        <Card className="p-4 apple-glass border-rose-500/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Suspendidas / Rechazadas</span>
            <Ban className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-400">{counts.inactivas}</div>
          <span className="text-[11px] text-muted-foreground">Acceso bloqueado</span>
        </Card>

        <Card className="p-4 apple-glass space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total Registradas</span>
            <Building2 className="h-4 w-4 text-[#2997ff]" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">{counts.total}</div>
          <span className="text-[11px] text-muted-foreground">Tenants en plataforma</span>
        </Card>
      </div>

      {/* Filtros y Buscador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-border/60 w-full sm:w-fit max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { id: 'pendiente' as const, label: `Pendientes (${counts.pendientes})` },
            { id: 'aprobado' as const, label: `Activas (${counts.aprobadas})` },
            { id: 'inactivas' as const, label: `Suspendidas (${counts.inactivas})` },
            { id: 'todas' as const, label: `Todas (${counts.total})` },
          ].map((tab) => (
            <Button
              key={tab.id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setFiltro(tab.id)}
              className={`h-8 px-3 rounded-xl text-xs whitespace-nowrap shrink-0 ${
                filtro === tab.id
                  ? 'bg-white dark:bg-white/10 text-[#0071e3] dark:text-[#2997ff] font-semibold shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar RUC, botica o propietario..."
            className="pl-9 h-9 rounded-xl text-xs"
          />
        </div>
      </div>

      {/* Listado de Boticas */}
      {boticasFiltradas.length === 0 ? (
        <Card className="p-10 apple-glass text-center space-y-2 border-dashed border-2">
          <Building2 className="h-8 w-8 mx-auto text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">
            No hay boticas en esta vista
          </p>
          <p className="text-xs text-muted-foreground">
            Cuando un dueño envíe una solicitud desde /registro aparecerá aquí para aprobación.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {boticasFiltradas.map((botica) => {
            const isBusy = loadingId === botica.id;
            const planInfo = planByCodigo.get(botica.plan);
            const hoyIso = new Date().toISOString().slice(0, 10);
            const venceStatus = (() => {
              if (!botica.plan_vence_at) return null;
              if (botica.plan_vence_at < hoyIso) return 'vencido';
              const diffDays = Math.ceil(
                (new Date(botica.plan_vence_at).getTime() - new Date(hoyIso).getTime()) /
                  (1000 * 60 * 60 * 24)
              );
              if (diffDays <= 7) return 'por_vencer';
              return 'vigente';
            })();

            return (
              <Card
                key={botica.id}
                className="p-5 apple-glass flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-border/60"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground">
                      {botica.nombre_comercial}
                    </h3>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      RUC {botica.ruc}
                    </Badge>

                    {botica.estado_aprobacion === 'pendiente' && (
                      <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px]">
                        Pendiente de Aprobación
                      </Badge>
                    )}
                    {botica.estado_aprobacion === 'aprobado' && botica.activo && (
                      <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px]">
                        Activa
                      </Badge>
                    )}
                    {botica.estado_aprobacion === 'suspendido' && (
                      <Badge variant="destructive" className="text-[10px]">
                        Suspendida
                      </Badge>
                    )}
                    {botica.estado_aprobacion === 'rechazado' && (
                      <Badge variant="destructive" className="text-[10px]">
                        Rechazada
                      </Badge>
                    )}
                    {venceStatus === 'vencido' && (
                      <Badge variant="destructive" className="text-[10px] gap-1">
                        <CalendarClock className="h-3 w-3" /> Suscripción Vencida
                      </Badge>
                    )}
                    {venceStatus === 'por_vencer' && (
                      <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px] gap-1">
                        <CalendarClock className="h-3 w-3" /> Por vencer
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground">{botica.razon_social}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    {botica.propietario_nombre && (
                      <span className="flex items-center gap-1 text-foreground/90">
                        <Users className="h-3.5 w-3.5 text-[#2997ff]" />
                        Propietario: <strong>{botica.propietario_nombre}</strong>{' '}
                        <span className="font-mono text-muted-foreground">
                          (DNI {botica.propietario_dni})
                        </span>
                      </span>
                    )}
                    {botica.contacto_telefono && (
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="h-3 w-3" /> {botica.contacto_telefono}
                      </span>
                    )}
                    {botica.contacto_email && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" /> {botica.contacto_email}
                      </span>
                    )}
                    <span className="flex items-center gap-1 font-mono">
                      <MapPin className="h-3 w-3" />
                      {botica.total_sucursales}
                      {planInfo?.max_sucursales ? `/${planInfo.max_sucursales}` : ''} sede(s) ·{' '}
                      {botica.total_usuarios}
                      {planInfo?.max_usuarios ? `/${planInfo.max_usuarios}` : ''} usuario(s) ·{' '}
                      {botica.total_cajas}
                      {planInfo?.max_cajas ? `/${planInfo.max_cajas}` : ''} caja(s)
                    </span>
                    <span className="font-mono">Registro: {botica.created_at}</span>
                  </div>

                  {botica.motivo_rechazo && (
                    <p className="text-[11px] text-rose-400 flex items-center gap-1.5 pt-1">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Motivo rechazo: {botica.motivo_rechazo}</span>
                    </p>
                  )}
                </div>

                {/* Controles y Acciones */}
                <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:shrink-0">
                  <div className="flex items-center gap-1 w-full sm:w-auto">
                    <Input
                      type="date"
                      title="Fecha de vencimiento del plan"
                      value={venceDrafts[botica.id] ?? ''}
                      onChange={(e) =>
                        setVenceDrafts((prev) => ({ ...prev, [botica.id]: e.target.value }))
                      }
                      disabled={isBusy}
                      className="h-9 flex-1 sm:flex-none sm:w-36 rounded-xl text-xs font-mono"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      disabled={isBusy}
                      onClick={() => handleGuardarVigencia(botica)}
                      title="Guardar fecha de vencimiento"
                      className="h-9 w-9 rounded-xl shrink-0"
                    >
                      <Save className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <Select
                    value={botica.plan}
                    onValueChange={(val: PlanBotica) => handleCambiarPlan(botica, val)}
                    disabled={isBusy}
                  >
                    <SelectTrigger className="w-full sm:w-40 h-9 rounded-xl text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {planes.length > 0 ? (
                        planes
                          .filter((p) => p.activo || p.codigo === botica.plan)
                          .map((p) => (
                            <SelectItem key={p.codigo} value={p.codigo}>
                              {p.nombre} · S/{p.precio_mensual}
                            </SelectItem>
                          ))
                      ) : (
                        <>
                          <SelectItem value="basico">Plan Básico</SelectItem>
                          <SelectItem value="pro">Plan Pro</SelectItem>
                          <SelectItem value="cadena">Plan Cadena</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>

                  {(botica.estado_aprobacion === 'pendiente' ||
                    botica.estado_aprobacion === 'suspendido' ||
                    botica.estado_aprobacion === 'rechazado' ||
                    !botica.activo) && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleAprobar(botica)}
                      className="h-9 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 text-xs"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : botica.estado_aprobacion === 'pendiente' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {botica.estado_aprobacion === 'pendiente' ? 'Aprobar' : 'Reactivar'}
                      </span>
                    </Button>
                  )}

                  {botica.estado_aprobacion === 'pendiente' && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => {
                        setRejectTarget(botica);
                        setRejectMotivo('');
                      }}
                      className="h-9 rounded-xl border-rose-500/30 text-rose-400 hover:bg-rose-500/10 gap-1.5 text-xs"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>Rechazar</span>
                    </Button>
                  )}

                  {botica.estado_aprobacion === 'aprobado' && botica.activo && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => handleSuspender(botica)}
                      className="h-9 rounded-xl border-amber-500/30 text-amber-400 hover:bg-amber-500/10 gap-1.5 text-xs"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Suspender</span>
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal de Motivo de Rechazo */}
      <AnimatePresence>
        {rejectTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-md"
              onClick={() => !isRejecting && setRejectTarget(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={appleSprings.sheet}
              className="relative w-full max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-[#161618] rounded-3xl p-4 sm:p-6 border border-border shadow-2xl z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center">
                    <Ban className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Rechazar Solicitud
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      {rejectTarget.nombre_comercial} · RUC {rejectTarget.ruc}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setRejectTarget(null)}
                  className="h-8 w-8 rounded-full"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleConfirmRechazo} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Motivo del rechazo *
                  </label>
                  <Input
                    value={rejectMotivo}
                    onChange={(e) => setRejectMotivo(e.target.value)}
                    placeholder="Ej. RUC no habido o datos de contacto inválidos"
                    required
                    autoFocus
                    className="rounded-xl"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setRejectTarget(null)}
                    disabled={isRejecting}
                    className="rounded-xl text-xs"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    disabled={isRejecting}
                    className="rounded-xl text-xs gap-1.5"
                  >
                    {isRejecting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Confirmar Rechazo</span>
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
