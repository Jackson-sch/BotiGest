'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  BarChart3,
  ArrowLeft,
  CreditCard,
  TrendingUp,
  Activity,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  Search,
  Building2,
  Clock,
  Receipt,
  ArrowLeftRight,
  Package,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { MetricasSaasResumen, BoticaMetricaSaas } from '../types';

interface MetricasSaasDashboardProps {
  data: MetricasSaasResumen;
}

type FiltroSalud = 'todas' | 'muy_activa' | 'upgrade' | 'en_riesgo';

function QuotaBar({
  label,
  used,
  max,
}: {
  label: string;
  used: number;
  max: number | null;
}) {
  const pct = max && max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  const barColor =
    max === null
      ? 'bg-[#0071e3]'
      : pct >= 90
      ? 'bg-rose-500'
      : pct >= 80
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div className="space-y-1 min-w-0 sm:min-w-[92px]">
      <div className="flex items-center justify-between text-[10px] font-mono">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground font-semibold">
          {used}
          {max !== null ? `/${max}` : ' / ∞'}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${max === null ? 24 : Math.max(6, pct)}%` }}
        />
      </div>
    </div>
  );
}

export function MetricasSaasDashboard({ data }: MetricasSaasDashboardProps) {
  const [filtro, setFiltro] = React.useState<FiltroSalud>('todas');
  const [busqueda, setBusqueda] = React.useState('');

  const maxDiario = React.useMemo(
    () => Math.max(1, ...data.actividad_diaria.map((d) => d.comprobantes)),
    [data.actividad_diaria]
  );

  const boticasFiltradas = React.useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return data.boticas.filter((b: BoticaMetricaSaas) => {
      if (filtro === 'muy_activa' && b.salud !== 'muy_activa' && b.comprobantes_30d === 0) {
        return false;
      }
      if (filtro === 'upgrade' && b.max_uso_cuota_pct < 80) return false;
      if (filtro === 'en_riesgo' && b.salud !== 'en_riesgo') return false;

      if (!q) return true;
      return (
        b.nombre_comercial.toLowerCase().includes(q) ||
        b.ruc.includes(q) ||
        b.plan_nombre.toLowerCase().includes(q)
      );
    });
  }, [data.boticas, filtro, busqueda]);

  const totalMrrRef = Math.max(1, data.mrr_estimado);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="icon"
            asChild
            className="h-9 w-9 rounded-xl border border-border/60 hover:bg-muted mt-0.5 shrink-0"
          >
            <Link href="/superadmin" title="Volver al Panel de Boticas">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-apple-display text-foreground flex items-center gap-2.5">
              <BarChart3 className="h-6 w-6 text-[#2997ff]" />
              <span>Métricas & Salud SaaS</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Ingresos por suscripción, volumen de uso de la plataforma, detección de abandono y oportunidades de upgrade.
            </p>
          </div>
        </div>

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

      {/* Aviso de Privacidad Sanitaria y Secreto Comercial */}
      <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-emerald-500/8 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-300">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
        <span>
          <strong>Telemetría agregada de uso:</strong> no muestra montos de venta en soles, márgenes, compras ni datos clínicos o recetas de las boticas.
        </span>
      </div>

      {/* KPIs SaaS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="p-4 apple-glass border-[#0071e3]/25 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>MRR Estimado (SaaS)</span>
            <TrendingUp className="h-4 w-4 text-[#2997ff]" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#2997ff]">
            S/ {data.mrr_estimado.toFixed(2)}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {data.boticas_activas} botica(s) activas · {data.boticas_pendientes} pendiente(s)
          </span>
        </Card>

        <Card className="p-4 apple-glass border-emerald-500/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Operaciones (30 días)</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {data.comprobantes_30d_total + data.movimientos_30d_total}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {data.comprobantes_30d_total} comprobantes · {data.movimientos_30d_total} mov. stock
          </span>
        </Card>

        <Card className="p-4 apple-glass border-amber-500/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Oportunidades Upgrade</span>
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400">
            {data.oportunidades_upgrade}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Boticas al ≥ 80% de su cuota
          </span>
        </Card>

        <Card className="p-4 apple-glass border-rose-500/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Alertas de Inactividad</span>
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-rose-400">
            {data.boticas_en_riesgo}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Más de 14 días sin movimiento
          </span>
        </Card>
      </div>

      {/* Gráfica de Actividad Diaria + Distribución por Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 p-5 apple-glass border-border/60 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Actividad Diaria de Plataforma (14 días)
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Conteo diario de comprobantes emitidos en toda la red (sin montos)
              </p>
            </div>
            <Badge variant="outline" className="font-mono text-[10px]">
              Últimos 14d
            </Badge>
          </div>

          <div className="w-full overflow-x-auto">
            <div className="h-44 flex items-end justify-between gap-1.5 pt-4 min-w-[420px]">
            {data.actividad_diaria.map((dia, idx) => {
              const heightPct = Math.round((dia.comprobantes / maxDiario) * 100);
              return (
                <div
                  key={dia.fecha}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group"
                  title={`${dia.etiqueta}: ${dia.comprobantes} comprobante(s)`}
                >
                  <span className="text-[10px] font-mono text-muted-foreground group-hover:text-foreground transition-colors">
                    {dia.comprobantes > 0 ? dia.comprobantes : ''}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(6, heightPct)}%` }}
                      transition={{ duration: 0.35, delay: idx * 0.02 }}
                      className={`w-full rounded-t-lg transition-colors ${
                        dia.comprobantes > 0
                          ? 'bg-gradient-to-t from-[#0071e3] to-[#2997ff] group-hover:brightness-110'
                          : 'bg-black/10 dark:bg-white/10'
                      }`}
                    />
                  </div>
                  <span className="text-[9px] font-mono text-muted-foreground">
                    {dia.etiqueta}
                  </span>
                </div>
              );
            })}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 apple-glass border-border/60 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Distribución e Ingreso por Plan
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Aporte mensual estimado de suscripciones activas
            </p>
          </div>

          <div className="space-y-3.5">
            {data.distribucion_planes.map((plan) => {
              const sharePct = Math.round((plan.mrr_aporte / totalMrrRef) * 100);
              return (
                <div key={plan.codigo} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{plan.nombre}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {plan.boticas_activas} botica(s)
                      </Badge>
                    </div>
                    <span className="font-mono font-semibold text-[#2997ff]">
                      S/ {plan.mrr_aporte.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0071e3] to-[#30d158]"
                      style={{ width: `${Math.max(4, sharePct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Ranking de Actividad & Salud por Botica */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-border/60 w-full sm:w-fit max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { id: 'todas' as const, label: `Todas (${data.boticas.length})` },
              { id: 'muy_activa' as const, label: 'Mayor Actividad' },
              { id: 'upgrade' as const, label: `Upgrade (${data.oportunidades_upgrade})` },
              { id: 'en_riesgo' as const, label: `En Riesgo (${data.boticas_en_riesgo})` },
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
              placeholder="Buscar botica, RUC o plan..."
              className="pl-9 h-9 rounded-xl text-xs"
            />
          </div>
        </div>

        {boticasFiltradas.length === 0 ? (
          <Card className="p-10 apple-glass text-center space-y-2 border-dashed border-2">
            <Building2 className="h-8 w-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">
              Sin boticas para los filtros seleccionados
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {boticasFiltradas.map((b, index) => (
              <Card
                key={b.id}
                className="p-4 sm:p-5 apple-glass border-border/60 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-[#0071e3]/12 text-[#2997ff] font-mono text-[11px] font-bold flex items-center justify-center">
                      #{index + 1}
                    </span>
                    <h3 className="text-sm sm:text-base font-semibold text-foreground">
                      {b.nombre_comercial}
                    </h3>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      RUC {b.ruc}
                    </Badge>
                    <Badge className="bg-[#0071e3]/12 text-[#2997ff] border-[#0071e3]/25 text-[10px]">
                      {b.plan_nombre}
                    </Badge>

                    {b.salud === 'muy_activa' && (
                      <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px]">
                        Muy Activa
                      </Badge>
                    )}
                    {b.salud === 'activa' && (
                      <Badge className="bg-sky-500/15 text-sky-400 border-sky-500/30 text-[10px]">
                        Activa
                      </Badge>
                    )}
                    {b.salud === 'en_riesgo' && (
                      <Badge variant="destructive" className="text-[10px]">
                        En Riesgo (Inactiva)
                      </Badge>
                    )}
                    {b.salud === 'nueva' && (
                      <Badge className="bg-purple-500/15 text-purple-400 border-purple-500/30 text-[10px]">
                        Nueva
                      </Badge>
                    )}

                    {b.cuota_critica_label && (
                      <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px]">
                        Upgrade sugerido ({b.cuota_critica_label})
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1 font-mono text-foreground/90">
                      <Receipt className="h-3.5 w-3.5 text-[#2997ff]" />
                      {b.comprobantes_30d} comp. (30d) · {b.comprobantes_7d} (7d)
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <ArrowLeftRight className="h-3.5 w-3.5 text-emerald-400" />
                      {b.movimientos_30d} mov. kardex (30d)
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Package className="h-3.5 w-3.5 text-muted-foreground" />
                      {b.total_productos} productos
                    </span>
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      Última act.:{' '}
                      {b.ultima_actividad
                        ? b.dias_sin_actividad === 0
                          ? `Hoy (${b.ultima_actividad})`
                          : `Hace ${b.dias_sin_actividad}d (${b.ultima_actividad})`
                        : 'Sin movimientos'}
                    </span>
                  </div>
                </div>

                {/* Consumo de Cuotas del Plan */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full xl:w-auto xl:shrink-0">
                  <QuotaBar label="Usuarios" used={b.total_usuarios} max={b.max_usuarios} />
                  <QuotaBar label="Cajas" used={b.total_cajas} max={b.max_cajas} />
                  <QuotaBar label="Sedes" used={b.total_sucursales} max={b.max_sucursales} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
