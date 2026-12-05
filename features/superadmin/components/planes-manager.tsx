'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import {
  CreditCard,
  Plus,
  Save,
  Building2,
  Users,
  MonitorSmartphone,
  ShieldCheck,
  Eye,
  CheckCircle2,
  Loader2,
  X,
  Layers,
  ArrowLeft,
} from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { appleSprings } from '@/lib/utils';
import { crearPlanSaasAction, guardarPlanSaasAction } from '../actions';
import type { PlanSaasItem } from '../types';

interface PlanesManagerProps {
  initialPlanes: PlanSaasItem[];
}

interface PlanDraft {
  codigo: string;
  nombre: string;
  descripcion: string;
  precio_mensual: string;
  max_sucursales: string;
  max_usuarios: string;
  max_cajas: string;
  incluye_sunat: boolean;
  incluye_digemid: boolean;
  incluye_reportes: boolean;
  incluye_multisede: boolean;
  visible_registro: boolean;
  activo: boolean;
  orden: string;
  total_boticas: number;
}

function toDraft(p: PlanSaasItem): PlanDraft {
  return {
    codigo: p.codigo,
    nombre: p.nombre,
    descripcion: p.descripcion || '',
    precio_mensual: String(p.precio_mensual ?? 0),
    max_sucursales: p.max_sucursales !== null ? String(p.max_sucursales) : '',
    max_usuarios: p.max_usuarios !== null ? String(p.max_usuarios) : '',
    max_cajas: p.max_cajas !== null ? String(p.max_cajas) : '',
    incluye_sunat: p.incluye_sunat,
    incluye_digemid: p.incluye_digemid,
    incluye_reportes: p.incluye_reportes,
    incluye_multisede: p.incluye_multisede,
    visible_registro: p.visible_registro,
    activo: p.activo,
    orden: String(p.orden ?? 1),
    total_boticas: p.total_boticas ?? 0,
  };
}

function parseOptionalLimit(val: string): number | null {
  const clean = val.trim();
  if (!clean) return null;
  const num = Number(clean);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.floor(num);
}

const EMPTY_NEW_PLAN: PlanDraft = {
  codigo: '',
  nombre: '',
  descripcion: '',
  precio_mensual: '99',
  max_sucursales: '2',
  max_usuarios: '6',
  max_cajas: '2',
  incluye_sunat: true,
  incluye_digemid: true,
  incluye_reportes: true,
  incluye_multisede: false,
  visible_registro: true,
  activo: true,
  orden: '4',
  total_boticas: 0,
};

export function PlanesManager({ initialPlanes }: PlanesManagerProps) {
  const router = useRouter();
  const [drafts, setDrafts] = React.useState<PlanDraft[]>(() => initialPlanes.map(toDraft));
  const [savingCode, setSavingCode] = React.useState<string | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [newPlan, setNewPlan] = React.useState<PlanDraft>(EMPTY_NEW_PLAN);
  const [isCreating, setIsCreating] = React.useState(false);

  React.useEffect(() => {
    setDrafts(initialPlanes.map(toDraft));
  }, [initialPlanes]);

  const kpis = React.useMemo(() => {
    const activos = drafts.filter((d) => d.activo).length;
    const visibles = drafts.filter((d) => d.activo && d.visible_registro).length;
    const boticasAsignadas = drafts.reduce((acc, d) => acc + d.total_boticas, 0);
    return { activos, visibles, boticasAsignadas, total: drafts.length };
  }, [drafts]);

  const updateDraft = <K extends keyof PlanDraft>(
    codigo: string,
    field: K,
    value: PlanDraft[K]
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.codigo === codigo ? { ...d, [field]: value } : d))
    );
  };

  const handleGuardarPlan = async (draft: PlanDraft) => {
    setSavingCode(draft.codigo);
    try {
      const res = await guardarPlanSaasAction({
        codigo: draft.codigo,
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        precio_mensual: Number(draft.precio_mensual) || 0,
        max_sucursales: parseOptionalLimit(draft.max_sucursales),
        max_usuarios: parseOptionalLimit(draft.max_usuarios),
        max_cajas: parseOptionalLimit(draft.max_cajas),
        incluye_sunat: draft.incluye_sunat,
        incluye_digemid: draft.incluye_digemid,
        incluye_reportes: draft.incluye_reportes,
        incluye_multisede: draft.incluye_multisede,
        visible_registro: draft.visible_registro,
        activo: draft.activo,
        orden: Number(draft.orden) || 1,
      });

      if (res.success) {
        toast.success(res.message || 'Plan actualizado.');
        router.refresh();
      } else {
        toast.error(res.error || 'No se pudo guardar el plan.');
      }
    } finally {
      setSavingCode(null);
    }
  };

  const handleCrearPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const res = await crearPlanSaasAction({
        codigo: newPlan.codigo.trim().toLowerCase(),
        nombre: newPlan.nombre.trim(),
        descripcion: newPlan.descripcion.trim(),
        precio_mensual: Number(newPlan.precio_mensual) || 0,
        max_sucursales: parseOptionalLimit(newPlan.max_sucursales),
        max_usuarios: parseOptionalLimit(newPlan.max_usuarios),
        max_cajas: parseOptionalLimit(newPlan.max_cajas),
        incluye_sunat: newPlan.incluye_sunat,
        incluye_digemid: newPlan.incluye_digemid,
        incluye_reportes: newPlan.incluye_reportes,
        incluye_multisede: newPlan.incluye_multisede,
        visible_registro: newPlan.visible_registro,
        activo: newPlan.activo,
        orden: Number(newPlan.orden) || drafts.length + 1,
      });

      if (res.success) {
        toast.success(res.message || 'Plan creado correctamente.');
        setCreateOpen(false);
        setNewPlan({
          ...EMPTY_NEW_PLAN,
          orden: String(drafts.length + 2),
        });
        router.refresh();
      } else {
        toast.error(res.error || 'No se pudo crear el plan.');
      }
    } finally {
      setIsCreating(false);
    }
  };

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
              <CreditCard className="h-6 w-6 text-[#2997ff]" />
              <span>Planes & Límites SaaS</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Configura precios mensuales, cuotas máximas de usuarios/cajas/sedes y visibilidad en /registro.
            </p>
          </div>
        </div>

        <Button
          type="button"
          onClick={() => {
            setNewPlan({ ...EMPTY_NEW_PLAN, orden: String(drafts.length + 1) });
            setCreateOpen(true);
          }}
          className="rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white gap-1.5 text-xs h-9 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo Plan</span>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Card className="p-4 apple-glass border-emerald-500/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Planes Activos</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {kpis.activos} <span className="text-xs font-normal text-muted-foreground">/ {kpis.total}</span>
          </div>
          <span className="text-[11px] text-muted-foreground">Disponibles para asignación</span>
        </Card>

        <Card className="p-4 apple-glass border-[#0071e3]/20 space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Visibles en Registro</span>
            <Eye className="h-4 w-4 text-[#2997ff]" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#2997ff]">{kpis.visibles}</div>
          <span className="text-[11px] text-muted-foreground">Mostrados en /registro público</span>
        </Card>

        <Card className="p-4 apple-glass space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Boticas Asignadas</span>
            <Building2 className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-foreground">{kpis.boticasAsignadas}</div>
          <span className="text-[11px] text-muted-foreground">Suscripciones configuradas</span>
        </Card>
      </div>

      {/* Tarjetas Editables de Planes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {drafts.map((plan) => {
          const isSaving = savingCode === plan.codigo;

          return (
            <Card
              key={plan.codigo}
              className={`p-5 apple-glass flex flex-col justify-between gap-4 border-border/60 ${
                !plan.activo ? 'opacity-75' : ''
              }`}
            >
              <div className="space-y-4">
                {/* Encabezado de tarjeta */}
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[10px] uppercase">
                      {plan.codigo}
                    </Badge>
                    {plan.activo ? (
                      <Badge className="bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px]">
                        Activo
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-[10px]">
                        Inactivo
                      </Badge>
                    )}
                  </div>
                  <Badge className="bg-[#0071e3]/12 text-[#2997ff] border-[#0071e3]/25 text-[10px] font-mono">
                    {plan.total_boticas} botica(s)
                  </Badge>
                </div>

                {/* Datos Comerciales */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="col-span-2 space-y-1">
                      <label className="text-[11px] font-medium text-muted-foreground">
                        Nombre comercial
                      </label>
                      <Input
                        value={plan.nombre}
                        onChange={(e) => updateDraft(plan.codigo, 'nombre', e.target.value)}
                        className="h-9 rounded-xl text-xs font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-muted-foreground">
                        Orden
                      </label>
                      <Input
                        type="number"
                        min={1}
                        value={plan.orden}
                        onChange={(e) => updateDraft(plan.codigo, 'orden', e.target.value)}
                        className="h-9 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Descripción corta
                    </label>
                    <Input
                      value={plan.descripcion}
                      onChange={(e) => updateDraft(plan.codigo, 'descripcion', e.target.value)}
                      placeholder="Resumen visible para boticas..."
                      className="h-9 rounded-xl text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-muted-foreground">
                      Precio Mensual (S/)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      step="0.50"
                      value={plan.precio_mensual}
                      onChange={(e) => updateDraft(plan.codigo, 'precio_mensual', e.target.value)}
                      className="h-9 rounded-xl text-xs font-mono font-bold text-[#2997ff]"
                    />
                  </div>
                </div>

                {/* Cuotas y Límites */}
                <div className="space-y-2 pt-2 border-t border-border/50">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-[#2997ff]" />
                      Cuotas Máximas
                    </span>
                    <span className="text-[10px] text-muted-foreground">Vacío = Ilimitado</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Building2 className="h-3 w-3" /> Sedes
                      </label>
                      <Input
                        type="number"
                        min={1}
                        placeholder="∞"
                        value={plan.max_sucursales}
                        onChange={(e) => updateDraft(plan.codigo, 'max_sucursales', e.target.value)}
                        className="h-8 rounded-xl text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Users className="h-3 w-3" /> Usuarios
                      </label>
                      <Input
                        type="number"
                        min={1}
                        placeholder="∞"
                        value={plan.max_usuarios}
                        onChange={(e) => updateDraft(plan.codigo, 'max_usuarios', e.target.value)}
                        className="h-8 rounded-xl text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <MonitorSmartphone className="h-3 w-3" /> Cajas
                      </label>
                      <Input
                        type="number"
                        min={1}
                        placeholder="∞"
                        value={plan.max_cajas}
                        onChange={(e) => updateDraft(plan.codigo, 'max_cajas', e.target.value)}
                        className="h-8 rounded-xl text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Módulos y Visibilidad */}
                <div className="space-y-2 pt-2 border-t border-border/50">
                  <span className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    Módulos y Visibilidad
                  </span>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={plan.incluye_sunat}
                        onCheckedChange={(v) => updateDraft(plan.codigo, 'incluye_sunat', v === true)}
                      />
                      <span>Facturación SUNAT</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={plan.incluye_digemid}
                        onCheckedChange={(v) => updateDraft(plan.codigo, 'incluye_digemid', v === true)}
                      />
                      <span>Controlados DIGEMID</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={plan.incluye_reportes}
                        onCheckedChange={(v) => updateDraft(plan.codigo, 'incluye_reportes', v === true)}
                      />
                      <span>Reportes Oficiales</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={plan.incluye_multisede}
                        onCheckedChange={(v) => updateDraft(plan.codigo, 'incluye_multisede', v === true)}
                      />
                      <span>Multi-Sede</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={plan.visible_registro}
                        onCheckedChange={(v) => updateDraft(plan.codigo, 'visible_registro', v === true)}
                      />
                      <span>Visible /registro</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={plan.activo}
                        onCheckedChange={(v) => updateDraft(plan.codigo, 'activo', v === true)}
                      />
                      <span>Plan Activo</span>
                    </label>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                disabled={isSaving}
                onClick={() => handleGuardarPlan(plan)}
                className="w-full h-9 rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs gap-1.5"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Guardando...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>Guardar Plan</span>
                  </>
                )}
              </Button>
            </Card>
          );
        })}
      </div>

      {/* Modal Nuevo Plan */}
      <AnimatePresence>
        {createOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isCreating && setCreateOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={appleSprings.snappy}
              className="relative z-10 w-full max-w-[calc(100vw-2rem)] sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl apple-glass border border-white/10 p-4 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Crear Nuevo Plan SaaS</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Define el identificador interno, precio y cuotas máximas del nuevo plan.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={isCreating}
                  onClick={() => setCreateOpen(false)}
                  className="h-8 w-8 rounded-xl"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <form onSubmit={handleCrearPlan} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Código interno *</label>
                    <Input
                      required
                      value={newPlan.codigo}
                      onChange={(e) =>
                        setNewPlan((prev) => ({
                          ...prev,
                          codigo: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
                        }))
                      }
                      placeholder="ej. empresarial"
                      className="h-9 rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">Nombre comercial *</label>
                    <Input
                      required
                      value={newPlan.nombre}
                      onChange={(e) => setNewPlan((prev) => ({ ...prev, nombre: e.target.value }))}
                      placeholder="ej. Plan Empresarial"
                      className="h-9 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium">Descripción</label>
                  <Input
                    value={newPlan.descripcion}
                    onChange={(e) =>
                      setNewPlan((prev) => ({ ...prev, descripcion: e.target.value }))
                    }
                    placeholder="Descripción visible en el selector de registro..."
                    className="h-9 rounded-xl text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="space-y-1">
                    <label className="text-[11px] text-muted-foreground">Precio (S/)</label>
                    <Input
                      type="number"
                      min={0}
                      step="0.50"
                      value={newPlan.precio_mensual}
                      onChange={(e) =>
                        setNewPlan((prev) => ({ ...prev, precio_mensual: e.target.value }))
                      }
                      className="h-9 rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-muted-foreground">Máx. Sedes</label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="∞"
                      value={newPlan.max_sucursales}
                      onChange={(e) =>
                        setNewPlan((prev) => ({ ...prev, max_sucursales: e.target.value }))
                      }
                      className="h-9 rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-muted-foreground">Máx. Usuarios</label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="∞"
                      value={newPlan.max_usuarios}
                      onChange={(e) =>
                        setNewPlan((prev) => ({ ...prev, max_usuarios: e.target.value }))
                      }
                      className="h-9 rounded-xl text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-muted-foreground">Máx. Cajas</label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="∞"
                      value={newPlan.max_cajas}
                      onChange={(e) =>
                        setNewPlan((prev) => ({ ...prev, max_cajas: e.target.value }))
                      }
                      className="h-9 rounded-xl text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={newPlan.incluye_sunat}
                      onCheckedChange={(v) =>
                        setNewPlan((prev) => ({ ...prev, incluye_sunat: v === true }))
                      }
                    />
                    <span>SUNAT</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={newPlan.incluye_digemid}
                      onCheckedChange={(v) =>
                        setNewPlan((prev) => ({ ...prev, incluye_digemid: v === true }))
                      }
                    />
                    <span>DIGEMID</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={newPlan.incluye_reportes}
                      onCheckedChange={(v) =>
                        setNewPlan((prev) => ({ ...prev, incluye_reportes: v === true }))
                      }
                    />
                    <span>Reportes</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={newPlan.incluye_multisede}
                      onCheckedChange={(v) =>
                        setNewPlan((prev) => ({ ...prev, incluye_multisede: v === true }))
                      }
                    />
                    <span>Multi-Sede</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={newPlan.visible_registro}
                      onCheckedChange={(v) =>
                        setNewPlan((prev) => ({ ...prev, visible_registro: v === true }))
                      }
                    />
                    <span>Visible /registro</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isCreating}
                    onClick={() => setCreateOpen(false)}
                    className="rounded-xl text-xs"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={isCreating}
                    className="rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs gap-1.5"
                  >
                    {isCreating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Creando...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Crear Plan</span>
                      </>
                    )}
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
