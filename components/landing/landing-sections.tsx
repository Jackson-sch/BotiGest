import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Boxes,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Lock,
  Pill,
  Receipt,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Store,
  ThermometerSnowflake,
  Users,
  WifiOff,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { BotiGestLogo } from '@/components/ui/botigest-logo';
import type { PlanSaasItem } from '@/features/superadmin/types';

interface LandingPageProps {
  authActions: React.ReactNode;
  plansSection: React.ReactNode;
}

const MODULOS_PRINCIPALES = [
  {
    title: 'Punto de Venta POS & Offline',
    description:
      'Despacho ágil con escáner de código de barras, venta por caja/blíster/unidad, múltiples medios de pago y sincronización offline PWA.',
    icon: ScanLine,
    iconBg: 'bg-[#0071e3]/15 text-[#2997ff] border-[#0071e3]/30',
    tag: 'Atajos F4 · PWA',
  },
  {
    title: 'Semáforo FEFO & Kardex por Lote',
    description:
      'Priorización automática First Expired, First Out en cada venta y alertas preventivas (<90d y <30d) para reducir mermas por vencimiento.',
    icon: Boxes,
    iconBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    tag: 'Trazabilidad total',
  },
  {
    title: 'Facturación SUNAT & SIRE',
    description:
      'Emisión instantánea de Boletas, Facturas y Notas electrónicas con XML UBL, tickets térmicos de 58/80mm y exportación SIRE mensual.',
    icon: Receipt,
    iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    tag: 'OSE en línea',
  },
  {
    title: 'Libro DIGEMID & Control BPA',
    description:
      'Libro oficial de psicotrópicos y estupefacientes con firma electrónica del Químico Farmacéutico, reportes OPPF y bitácora de temperatura.',
    icon: ShieldCheck,
    iconBg: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    tag: 'Ley N° 29459',
  },
  {
    title: 'Caja, Arqueo Ciego & Créditos',
    description:
      'Apertura y cierre de turnos por caja física, arqueo ciego sin sesgos, control de egresos e ingresos y cuentas corrientes de clientes.',
    icon: CreditCard,
    iconBg: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    tag: 'Control financiero',
  },
  {
    title: 'Multi-Sucursal & Compras ROP',
    description:
      'Stock y traslados entre sedes, sugerido inteligente de reposición por punto de reorden (ROP) y registro de facturas de droguerías.',
    icon: Building2,
    iconBg: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    tag: 'Escalable SaaS',
  },
];

const ROLES_SANITARIOS = [
  { role: 'Propietario / Administrador', detail: 'Visión global, sedes, cajas, personal y métricas' },
  { role: 'Director Técnico (Q.F.)', detail: 'Firma CQFP, controlados DIGEMID, OPPF y BPA' },
  { role: 'Cajero POS', detail: 'Punto de venta, apertura/arqueo de turno y cobranzas' },
  { role: 'Almacenero', detail: 'Lotes FEFO, inventario físico, traslados y compras' },
  { role: 'Contador', detail: 'Registro de ventas, SIRE SUNAT y reportes financieros' },
];

const PASOS_ALTA = [
  {
    step: '01',
    title: 'Registra tu botica',
    description:
      'Ingresa tu RUC (autocompletado comercial), autorización DIGEMID, plan elegido y los datos de tu usuario propietario.',
  },
  {
    step: '02',
    title: 'Validación de alta',
    description:
      'Nuestro equipo verifica tu solicitud para garantizar un entorno seguro y exclusivo para boticas reales.',
  },
  {
    step: '03',
    title: 'Empieza a operar',
    description:
      'Inicia sesión con tu DNI y PIN desde la web o instala BotiGest como app en tu PC, tablet o móvil.',
  },
];

function formatQuotaLabel(value: number | null, singular: string, plural: string): string {
  if (value === null || value === undefined) return `${plural} ilimitad${plural.endsWith('s') ? 'as' : 'os'}`;
  if (value === 1) return `Hasta 1 ${singular}`;
  return `Hasta ${value} ${plural}`;
}

export function LandingPlansGrid({ planes }: { planes: PlanSaasItem[] }) {
  const recommendedIndex =
    planes.findIndex((p) => p.codigo === 'pro') !== -1
      ? planes.findIndex((p) => p.codigo === 'pro')
      : planes.length >= 2
      ? 1
      : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
      {planes.map((plan, index) => {
        const isFeatured = index === recommendedIndex;
        const sedesLabel =
          plan.max_sucursales === null
            ? 'Sedes ilimitadas'
            : formatQuotaLabel(plan.max_sucursales, 'sede', 'sedes');
        const usuariosLabel =
          plan.max_usuarios === null
            ? 'Usuarios ilimitados'
            : formatQuotaLabel(plan.max_usuarios, 'usuario', 'usuarios');
        const cajasLabel =
          plan.max_cajas === null
            ? 'Cajas ilimitadas'
            : formatQuotaLabel(plan.max_cajas, 'caja física', 'cajas físicas');

        return (
          <Card
            key={plan.codigo}
            className={`relative p-6 rounded-3xl flex flex-col justify-between gap-6 transition-all duration-200 ${
              isFeatured
                ? 'bg-gradient-to-b from-[#0071e3]/[0.16] via-white/[0.04] to-white/[0.02] border-[#0071e3]/60 shadow-[0_24px_60px_-20px_rgba(0,113,227,0.45)]'
                : 'bg-white/[0.03] border-white/[0.08] hover:border-white/[0.16]'
            }`}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold text-[#f5f5f7] tracking-tight">
                    {plan.nombre}
                  </h3>
                  <p className="text-xs text-[#a1a1a6] mt-1 leading-relaxed">
                    {plan.descripcion || 'Plan operativo para farmacias y boticas.'}
                  </p>
                </div>
                {isFeatured && (
                  <Badge className="shrink-0 bg-[#0071e3] text-white border-transparent text-[10px] font-semibold px-2.5 py-0.5 rounded-full">
                    Recomendado
                  </Badge>
                )}
              </div>

              <div className="flex items-baseline gap-1.5 pt-1">
                <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7] font-mono">
                  S/ {Number(plan.precio_mensual).toFixed(0)}
                </span>
                <span className="text-xs text-[#86868b]">/ mes</span>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-white/[0.08] text-xs text-[#d1d1d6]">
                {[
                  sedesLabel,
                  usuariosLabel,
                  cajasLabel,
                  plan.incluye_sunat ? 'Facturación electrónica SUNAT & Tickets' : null,
                  plan.incluye_digemid ? 'Libro Controlados DIGEMID & Firma Q.F.' : null,
                  plan.incluye_reportes ? 'Reportes OPPF, SIRE y BPA Temperatura' : null,
                  plan.incluye_multisede ? 'Gestión multi-sede y traslados' : null,
                ]
                  .filter(Boolean)
                  .map((feature) => (
                    <div key={feature} className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 h-4 w-4 shrink-0 rounded-full flex items-center justify-center ${
                          isFeatured
                            ? 'bg-[#0071e3]/25 text-[#2997ff]'
                            : 'bg-emerald-500/15 text-[#30d158]'
                        }`}
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                      <span>{feature}</span>
                    </div>
                  ))}
              </div>
            </div>

            <Button
              asChild
              className={`w-full h-11 rounded-2xl text-xs font-semibold gap-2 transition-all ${
                isFeatured
                  ? 'bg-[#0071e3] hover:bg-[#0077ed] text-white shadow-[0_8px_24px_-6px_rgba(0,113,227,0.65)]'
                  : 'bg-white/[0.08] hover:bg-white/[0.14] text-[#f5f5f7] border border-white/[0.1]'
              }`}
            >
              <Link href={`/registro?plan=${encodeURIComponent(plan.codigo)}`}>
                <span>Elegir {plan.nombre}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </Card>
        );
      })}
    </div>
  );
}

export function LandingPage({ authActions, plansSection }: LandingPageProps) {
  return (
    <div className="relative min-h-screen w-full bg-[#000000] text-[#f5f5f7] overflow-x-clip selection:bg-[#0071e3]/30 selection:text-white">
      {/* Iluminación ambiental cenital sutil */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(0,113,227,0.18),transparent_72%)]" />

      {/* Navbar Translúcida Sticky */}
      <header className="sticky top-0 z-40 w-full bg-black/75 backdrop-blur-2xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="shrink-0 hover:opacity-90 transition-opacity">
            <BotiGestLogo size="sm" showBadge={false} />
          </Link>

          <nav
            aria-label="Secciones principales"
            className="hidden md:flex items-center gap-6 text-xs font-medium text-[#a1a1a6]"
          >
            <a href="#funciones" className="hover:text-[#f5f5f7] transition-colors">
              Funciones
            </a>
            <a href="#cumplimiento" className="hover:text-[#f5f5f7] transition-colors">
              DIGEMID & Roles
            </a>
            <a href="#planes" className="hover:text-[#f5f5f7] transition-colors">
              Planes
            </a>
            <a href="#proceso" className="hover:text-[#f5f5f7] transition-colors">
              Activación
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">{authActions}</div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-14 sm:pb-20 space-y-10 sm:space-y-12">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.1] text-[11px] sm:text-xs text-[#d1d1d6] backdrop-blur-xl">
              <span className="h-2 w-2 rounded-full bg-[#30d158] shadow-[0_0_8px_rgba(48,209,88,0.75)]" />
              <span>Plataforma SaaS Farmacéutica · DIGEMID & SUNAT</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-[-0.035em] leading-[1.08] text-[#f5f5f7]">
              La plataforma moderna para{' '}
              <span className="bg-gradient-to-r from-[#64d2ff] via-[#2997ff] to-[#0071e3] bg-clip-text text-transparent">
                operar tu botica.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#a1a1a6] max-w-2xl mx-auto leading-relaxed">
              Vende en segundos con POS offline, controla tus lotes por vencimiento FEFO, firma tu Libro de Controlados DIGEMID y emite boletas o facturas SUNAT desde un solo sistema.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto h-11 px-6 rounded-2xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs sm:text-sm font-semibold gap-2 shadow-[0_12px_32px_-8px_rgba(0,113,227,0.65)]"
              >
                <Link href="/registro">
                  <span>Registrar mi botica</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto h-11 px-6 rounded-2xl border-white/[0.14] bg-white/[0.03] hover:bg-white/[0.08] text-[#f5f5f7] text-xs sm:text-sm font-medium"
              >
                <a href="#planes">Ver planes y precios</a>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-3 text-[11px] text-[#86868b]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#30d158]" />
                Facturación SUNAT OSE
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2997ff]" />
                Normativa D.S. 014-2011-SA
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                PWA Instalable + Offline
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-purple-400" />
                Multi-Sucursal & Multi-Caja
              </span>
            </div>
          </div>

          {/* Vista Previa Visual del Sistema BotiGest */}
          <div className="relative rounded-3xl border border-white/[0.1] bg-[rgba(18,18,22,0.92)] p-3 sm:p-5 shadow-[0_32px_80px_-24px_rgba(0,113,227,0.35)] overflow-hidden">
            {/* Barra tipo ventana macOS */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 mb-4 border-b border-white/[0.07]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                <span className="ml-2 text-[11px] font-mono text-[#86868b] truncate">
                  BotiGest · Panel Operativo · Sede Principal
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#30d158] bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-[#30d158]" />
                <span>OSE SUNAT Activo</span>
              </div>
            </div>

            {/* KPIs Simulados */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3.5 space-y-1 min-w-0">
                <span className="text-[10px] text-[#86868b] uppercase tracking-wider">Ventas de Hoy</span>
                <p className="text-lg sm:text-xl font-semibold text-[#f5f5f7] font-mono">S/ 4,280.50</p>
                <span className="text-[10px] text-[#2997ff] block truncate">64 comprobantes · OSE OK</span>
              </div>
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3.5 space-y-1 min-w-0">
                <span className="text-[10px] text-[#86868b] uppercase tracking-wider">Semáforo FEFO</span>
                <p className="text-lg sm:text-xl font-semibold text-amber-400 font-mono">4 lotes</p>
                <span className="text-[10px] text-[#a1a1a6] block truncate">Despacho prioritario automático</span>
              </div>
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3.5 space-y-1 min-w-0">
                <span className="text-[10px] text-[#86868b] uppercase tracking-wider">Controlados Q.F.</span>
                <p className="text-lg sm:text-xl font-semibold text-purple-400 font-mono">100%</p>
                <span className="text-[10px] text-[#a1a1a6] block truncate">Libro oficial DIGEMID al día</span>
              </div>
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-3.5 space-y-1 min-w-0">
                <span className="text-[10px] text-[#86868b] uppercase tracking-wider">Cadena de Frío</span>
                <p className="text-lg sm:text-xl font-semibold text-[#30d158] font-mono">4.8 °C</p>
                <span className="text-[10px] text-[#a1a1a6] block truncate">Rango BPA 2°C – 8°C</span>
              </div>
            </div>

            {/* Bloque inferior de preview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-7 rounded-2xl bg-white/[0.02] border border-white/[0.06] p-4 space-y-2.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#f5f5f7] flex items-center gap-1.5">
                    <Pill className="h-3.5 w-3.5 text-[#2997ff]" />
                    Despacho Inteligente por Lotes (FEFO)
                  </span>
                  <span className="text-[10px] font-mono text-[#86868b]">Orden automático</span>
                </div>
                <div className="space-y-2 text-xs">
                  {[
                    { med: 'Amoxicilina 500mg + Ác. Clavulánico', lote: 'L-2604A · Vence en 28d', state: 'Prioritario', color: 'text-amber-400 bg-amber-500/10 border-amber-500/25' },
                    { med: 'Paracetamol 500mg DCI (Blíster x10)', lote: 'L-2611C · Vence en 194d', state: 'Óptimo', color: 'text-[#30d158] bg-emerald-500/10 border-emerald-500/25' },
                    { med: 'Alprazolam 0.5mg (Receta Retenida)', lote: 'L-2609Q · Firmado Q.F.', state: 'DIGEMID', color: 'text-purple-400 bg-purple-500/10 border-purple-500/25' },
                  ].map((row) => (
                    <div
                      key={row.med}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl bg-black/30 border border-white/[0.05] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#f5f5f7] truncate">{row.med}</p>
                        <p className="text-[10px] font-mono text-[#86868b] truncate">{row.lote}</p>
                      </div>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${row.color}`}>
                        {row.state}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#0071e3]/15 via-white/[0.02] to-transparent border border-[#0071e3]/25 p-4 flex flex-col justify-between gap-4 min-w-0">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2997ff]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Pensado para mostrador real</span>
                  </div>
                  <h2 className="text-base font-semibold text-[#f5f5f7]">
                    Cobra en 2 segundos, incluso si se cae el internet
                  </h2>
                  <p className="text-xs text-[#a1a1a6] leading-relaxed">
                    Guarda carritos en espera, imprime tickets térmicos al instante y sincroniza automáticamente cuando vuelve la conexión.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-[#d1d1d6]">
                  <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.08]">F4 · POS</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.08]">⌘K · Buscador</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/[0.08]">58mm / 80mm</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Grid de Módulos */}
        <section id="funciones" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t border-white/[0.06] space-y-10">
          <div className="max-w-2xl space-y-2.5">
            <Badge variant="outline" className="border-white/[0.12] text-[#2997ff] bg-[#0071e3]/10 text-[11px]">
              Ecosistema Completo
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7]">
              Todo lo que necesita tu farmacia en un solo lugar.
            </h2>
            <p className="text-sm text-[#a1a1a6]">
              Desde el mostrador hasta la auditoría sanitaria del Químico Farmacéutico, sin hojas de cálculo ni sistemas desconectados.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULOS_PRINCIPALES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card
                  key={mod.title}
                  className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] border border-white/[0.08] hover:border-white/[0.16] transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`h-10 w-10 rounded-2xl border flex items-center justify-center shrink-0 ${mod.iconBg}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-[10px] font-mono text-[#86868b] px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.07]">
                        {mod.tag}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#f5f5f7]">{mod.title}</h3>
                    <p className="text-xs text-[#a1a1a6] leading-relaxed">{mod.description}</p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Cumplimiento Sanitario DIGEMID & Roles */}
        <section id="cumplimiento" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t border-white/[0.06]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <Card className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-purple-500/[0.12] via-white/[0.03] to-white/[0.01] border border-purple-500/25 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-[11px]">
                  Cumplimiento Regulatorio Perú
                </Badge>
                <span className="text-[11px] font-mono text-[#a1a1a6]">Ley N° 29459 · D.S. 014-2011-SA</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#f5f5f7]">
                Diseñado para superar inspecciones de DIGEMID sin estrés.
              </h2>

              <p className="text-xs sm:text-sm text-[#a1a1a6] leading-relaxed">
                Cada movimiento de psicotrópicos, receta médica retenida y registro de cadena de frío queda respaldado con trazabilidad por lote, usuario y sello del Químico Farmacéutico colegiado.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {[
                  { icon: FileCheck2, title: 'Balances Trimestrales & OPPF', desc: 'Exportación oficial lista para presentar ante DIRIS / GERESA / DIREMID.' },
                  { icon: ThermometerSnowflake, title: 'Control BPA Diario', desc: 'Registro de temperatura y humedad con alertas ante desvíos.' },
                  { icon: Lock, title: 'Aislamiento Multi-Botica', desc: 'Tus inventarios, clientes y ventas completamente separados por botica.' },
                  { icon: Users, title: 'Auditoría por Colaborador', desc: 'Cada despacho y firma queda vinculada al DNI y rol del responsable.' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="p-3.5 rounded-2xl bg-black/35 border border-white/[0.07] space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#f5f5f7]">
                        <Icon className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                        <span>{item.title}</span>
                      </div>
                      <p className="text-[11px] text-[#86868b] leading-snug">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="lg:col-span-5 p-6 sm:p-8 rounded-3xl bg-white/[0.03] border border-white/[0.08] flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#2997ff]">
                  Control de Accesos RBAC
                </span>
                <h3 className="text-xl font-semibold text-[#f5f5f7]">
                  Permisos exactos para cada puesto de tu equipo
                </h3>
                <p className="text-xs text-[#a1a1a6]">
                  Protege tu información financiera y cumple la normativa farmacéutica separando funciones desde el primer día.
                </p>
              </div>

              <div className="space-y-2.5">
                {ROLES_SANITARIOS.map((item) => (
                  <div
                    key={item.role}
                    className="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.06] space-y-0.5"
                  >
                    <p className="text-xs font-semibold text-[#f5f5f7]">{item.role}</p>
                    <p className="text-[11px] text-[#86868b]">{item.detail}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </section>

        {/* Planes & Precios Dinámicos */}
        <section id="planes" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t border-white/[0.06] space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2.5">
            <Badge variant="outline" className="border-white/[0.12] text-[#30d158] bg-emerald-500/10 text-[11px]">
              Planes Transparentes
            </Badge>
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7]">
              Crece desde tu primera botica hasta tu cadena de sucursales.
            </h2>
            <p className="text-sm text-[#a1a1a6]">
              Elige el plan ideal para tu etapa actual. Tu registro pasa por validación de alta para proteger la plataforma.
            </p>
          </div>

          {plansSection}
        </section>

        {/* Proceso de Activación */}
        <section id="proceso" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t border-white/[0.06] space-y-10">
          <div className="max-w-xl space-y-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#2997ff]">
              Onboarding Rápido
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#f5f5f7]">
              Activa tu botica en 3 simples pasos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PASOS_ALTA.map((item) => (
              <Card
                key={item.step}
                className="p-6 rounded-3xl bg-white/[0.03] border border-white/[0.08] space-y-3"
              >
                <span className="inline-flex h-8 px-3 items-center justify-center rounded-full bg-[#0071e3]/15 border border-[#0071e3]/30 text-xs font-mono font-semibold text-[#2997ff]">
                  Paso {item.step}
                </span>
                <h3 className="text-base font-semibold text-[#f5f5f7]">{item.title}</h3>
                <p className="text-xs text-[#a1a1a6] leading-relaxed">{item.description}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* CTA Final */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
          <div className="relative rounded-3xl border border-[#0071e3]/35 bg-gradient-to-br from-[#0071e3]/20 via-[#0071e3]/5 to-transparent p-7 sm:p-12 text-center space-y-5 overflow-hidden">
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#f5f5f7] max-w-2xl mx-auto">
              Lleva el control sanitario y comercial de tu botica al siguiente nivel.
            </h2>
            <p className="text-xs sm:text-sm text-[#d1d1d6] max-w-xl mx-auto">
              Solicita el alta de tu botica hoy o accede directamente con tus credenciales si ya formas parte de la plataforma.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto h-11 px-6 rounded-2xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs sm:text-sm font-semibold gap-2"
              >
                <Link href="/registro">
                  <span>Solicitar registro</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto h-11 px-6 rounded-2xl border-white/[0.15] bg-white/[0.04] hover:bg-white/[0.09] text-[#f5f5f7] text-xs sm:text-sm font-medium"
              >
                <Link href="/login">Ya tengo cuenta</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Minimalista */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-black/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#86868b]">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-semibold text-[#f5f5f7]">BotiGest</span>
            <span>·</span>
            <span>Software SaaS para Boticas y Farmacias · © 2026</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/login" className="hover:text-[#f5f5f7] transition-colors">
              Iniciar sesión
            </Link>
            <Link href="/registro" className="hover:text-[#f5f5f7] transition-colors">
              Registrar botica
            </Link>
            <span className="font-mono text-[#a1a1a6]">Ley 29459 · SUNAT OSE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
