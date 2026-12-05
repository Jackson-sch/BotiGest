'use client';

import * as React from 'react';
import {
  Receipt,
  FileSpreadsheet,
  ShoppingBag,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  exportSireSunatToExcel,
  exportSireComprasToExcel,
} from '@/lib/excel-export';
import type { SireVentaItem, SireCompraItem } from '../types';
import {
  DataTable,
  DataTableColumnHeader,
} from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';

interface SireSunatCardProps {
  ventas: SireVentaItem[];
  compras: SireCompraItem[];
}

export function SireSunatCard({ ventas, compras }: SireSunatCardProps) {
  const [subTab, setSubTab] = React.useState<'rvie' | 'rce'>('rvie');

  const handleDescargarSireExcel = async () => {
    if (ventas.length === 0) {
      toast.error('No hay ventas registradas en el período');
      return;
    }
    try {
      await exportSireSunatToExcel(ventas);
      toast.success('Registro SIRE RVIE exportado a Excel (.xlsx) exitosamente.');
    } catch (err: any) {
      toast.error('Error al exportar SIRE a Excel: ' + (err.message || ''));
    }
  };

  const handleDescargarSireCsv = () => {
    if (ventas.length === 0) {
      toast.error('No hay ventas registradas en el período');
      return;
    }

    const headers = [
      'Fecha Emision',
      'Tipo Comprobante',
      'Serie',
      'Numero',
      'Documento Cliente',
      'Razon Social / Nombre',
      'Subtotal Gravado',
      'IGV',
      'Total',
      'Estado SUNAT',
    ];

    const rows = ventas.map((v) => [
      v.fecha_emision,
      v.tipo_comprobante.toUpperCase(),
      v.serie,
      v.numero,
      v.cliente_documento || 'S/D',
      `"${v.cliente_nombre || 'CLIENTES VARIOS'}"`,
      v.subtotal.toFixed(2),
      v.igv.toFixed(2),
      v.total.toFixed(2),
      v.estado_sunat.toUpperCase(),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SUNAT_SIRE_RVIE_${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('Registro de Ventas e Ingresos (RVIE) descargado con éxito.');
  };

  const handleDescargarComprasExcel = async () => {
    if (compras.length === 0) {
      toast.error('No hay compras recibidas registradas en el período');
      return;
    }
    try {
      await exportSireComprasToExcel(compras);
      toast.success('Registro SIRE RCE 8.1 exportado a Excel (.xlsx) exitosamente.');
    } catch (err: any) {
      toast.error('Error al exportar SIRE Compras a Excel: ' + (err.message || ''));
    }
  };

  const handleDescargarComprasCsv = () => {
    if (compras.length === 0) {
      toast.error('No hay compras recibidas registradas en el período');
      return;
    }

    const headers = [
      'Periodo',
      'Fecha Emision',
      'Tipo Documento',
      'Serie Numero',
      'RUC Proveedor',
      'Razon Social Proveedor',
      'Moneda',
      'Base Imponible',
      'IGV',
      'Total',
      'Estado',
    ];

    const rows = compras.map((c) => [
      c.fecha_emision_iso.slice(0, 7).replace('-', ''),
      c.fecha_emision,
      (c.tipo_documento || 'FACTURA').toUpperCase(),
      c.serie_numero,
      c.proveedor_ruc,
      `"${c.proveedor_nombre}"`,
      c.moneda || 'PEN',
      c.subtotal.toFixed(2),
      c.igv.toFixed(2),
      c.total.toFixed(2),
      c.estado.toUpperCase(),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SUNAT_SIRE_RCE_8_1_${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('Registro de Compras Electrónicas (RCE 8.1) descargado con éxito.');
  };

  const ventasColumns = React.useMemo<ColumnDef<SireVentaItem>[]>(
    () => [
      {
        accessorKey: 'fecha_emision',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Fecha" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-muted-foreground text-xs">
            {row.original.fecha_emision}
          </span>
        ),
      },
      {
        accessorKey: 'serie',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Comprobante" />
        ),
        cell: ({ row }) => (
          <div>
            <span className="font-mono font-bold text-foreground">
              {row.original.serie}-{String(row.original.numero).padStart(6, '0')}
            </span>
            <span className="text-[10px] text-muted-foreground uppercase block font-medium">
              {row.original.tipo_comprobante}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'cliente_nombre',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Cliente / Documento" />
        ),
        cell: ({ row }) => (
          <div>
            <span className="font-medium text-foreground block">
              {row.original.cliente_nombre || 'CLIENTES VARIOS'}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">
              {row.original.cliente_documento || 'Sin Documento'}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'subtotal',
        header: ({ column }) => (
          <div className="text-right">
            <DataTableColumnHeader column={column} title="Subtotal (S/.)" className="justify-end" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-foreground">
            S/ {row.original.subtotal.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'igv',
        header: ({ column }) => (
          <div className="text-right">
            <DataTableColumnHeader column={column} title="IGV 18% (S/.)" className="justify-end" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-muted-foreground">
            S/ {row.original.igv.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'total',
        header: ({ column }) => (
          <div className="text-right">
            <DataTableColumnHeader column={column} title="Total (S/.)" className="justify-end" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono font-bold text-foreground text-sm">
            S/ {row.original.total.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'estado_sunat',
        header: ({ column }) => (
          <div className="text-center">
            <DataTableColumnHeader column={column} title="Estado SUNAT" className="justify-center" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex justify-center">
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase">
              {row.original.estado_sunat}
            </span>
          </div>
        ),
      },
    ],
    []
  );

  const comprasColumns = React.useMemo<ColumnDef<SireCompraItem>[]>(
    () => [
      {
        accessorKey: 'fecha_emision',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Fecha" />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-muted-foreground text-xs">
            {row.original.fecha_emision}
          </span>
        ),
      },
      {
        accessorKey: 'serie_numero',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Comprobante" />
        ),
        cell: ({ row }) => (
          <div>
            <span className="font-mono font-bold text-foreground">
              {row.original.serie_numero}
            </span>
            <span className="text-[10px] text-muted-foreground uppercase block font-medium">
              {row.original.tipo_documento}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'proveedor_nombre',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Proveedor / RUC" />
        ),
        cell: ({ row }) => (
          <div>
            <span className="font-medium text-foreground block">
              {row.original.proveedor_nombre}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">
              RUC {row.original.proveedor_ruc}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'subtotal',
        header: ({ column }) => (
          <div className="text-right">
            <DataTableColumnHeader column={column} title="Base Imp. (S/.)" className="justify-end" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-foreground">
            S/ {row.original.subtotal.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'igv',
        header: ({ column }) => (
          <div className="text-right">
            <DataTableColumnHeader column={column} title="IGV 18% (S/.)" className="justify-end" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono text-muted-foreground">
            S/ {row.original.igv.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'total',
        header: ({ column }) => (
          <div className="text-right">
            <DataTableColumnHeader column={column} title="Total (S/.)" className="justify-end" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono font-bold text-foreground text-sm">
            S/ {row.original.total.toFixed(2)}
          </div>
        ),
      },
      {
        accessorKey: 'estado',
        header: ({ column }) => (
          <div className="text-center">
            <DataTableColumnHeader column={column} title="Estado" className="justify-center" />
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex justify-center">
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 uppercase">
              {row.original.estado}
            </span>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-4">
      {/* Selector RVIE (Ventas) vs RCE (Compras) */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/[0.06] w-full sm:w-fit max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setSubTab('rvie')}
          className={`h-8 px-3.5 rounded-xl text-xs gap-2 whitespace-nowrap shrink-0 ${
            subTab === 'rvie'
              ? 'bg-white dark:bg-white/10 text-[#0071e3] dark:text-[#2997ff] font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>RVIE 14.1 · Ventas ({ventas.length})</span>
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setSubTab('rce')}
          className={`h-8 px-3.5 rounded-xl text-xs gap-2 whitespace-nowrap shrink-0 ${
            subTab === 'rce'
              ? 'bg-white dark:bg-white/10 text-emerald-500 font-semibold shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          <span>RCE 8.1 · Compras ({compras.length})</span>
        </Button>
      </div>

      {/* Banner SUNAT SIRE */}
      {subTab === 'rvie' ? (
        <div className="p-4 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-300">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground flex flex-wrap items-center gap-2">
                SUNAT · Registro de Ventas e Ingresos Electrónicos (SIRE)
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  R.S. 112-2021 / RVIE 14.1
                </span>
              </h4>
              <p className="text-xs text-muted-foreground">
                Registro de Ventas e Ingresos Electrónicos para declaración mensual de IGV - Renta (Formulario 621).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <Button
              variant="outline"
              onClick={handleDescargarSireCsv}
              className="h-9 px-3 text-xs rounded-xl border-border/60 text-muted-foreground hover:text-foreground"
            >
              Descargar CSV
            </Button>
            <Button
              onClick={handleDescargarSireExcel}
              className="h-9 px-3.5 text-xs font-semibold rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white shadow-sm gap-1.5"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Descargar SIRE RVIE (.xlsx)
            </Button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground flex flex-wrap items-center gap-2">
                SUNAT · Registro de Compras Electrónicas (SIRE)
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  R.S. 112-2021 / RCE 8.1
                </span>
              </h4>
              <p className="text-xs text-muted-foreground">
                Facturas y boletas de droguerías autorizadas para sustento de crédito fiscal IGV (SIRE RCE 8.1).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <Button
              variant="outline"
              onClick={handleDescargarComprasCsv}
              className="h-9 px-3 text-xs rounded-xl border-border/60 text-muted-foreground hover:text-foreground"
            >
              Descargar CSV
            </Button>
            <Button
              onClick={handleDescargarComprasExcel}
              className="h-9 px-3.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm gap-1.5"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Descargar SIRE RCE (.xlsx)
            </Button>
          </div>
        </div>
      )}

      {/* TanStack DataTable con paginación y búsqueda */}
      {subTab === 'rvie' ? (
        <DataTable
          columns={ventasColumns}
          data={ventas}
          searchPlaceholder="Buscar por comprobante o cliente..."
          initialPageSize={10}
          pageSizeOptions={[10, 20, 50, 100]}
          emptyMessage="No se encontraron comprobantes para el período en el registro SIRE RVIE."
        />
      ) : (
        <DataTable
          columns={comprasColumns}
          data={compras}
          searchPlaceholder="Buscar por factura o proveedor..."
          initialPageSize={10}
          pageSizeOptions={[10, 20, 50, 100]}
          emptyMessage="No se encontraron compras recibidas en el registro SIRE RCE 8.1."
        />
      )}
    </div>
  );
}
