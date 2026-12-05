import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { query, queryOne } from '@/lib/db';
import { getSunatApiConfig } from '@/lib/sunat/client';

/**
 * Sanitiza texto para compatibilidad estricta con fuentes estándar WinAnsi de pdf-lib.
 */
function sanitizePdfText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    .replace(/[\u2022\u25CF]/g, '-')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .trim();
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // 1. Obtener datos completos de la venta, emisor, cliente y comprobante SUNAT
    const venta = await queryOne<any>(
      `SELECT 
        v.id,
        v.tipo_comprobante,
        v.serie,
        v.numero,
        to_char(v.fecha_emision, 'DD/MM/YYYY HH24:MI') as fecha_display,
        to_char(v.fecha_emision, 'YYYY-MM-DD') as fecha_iso,
        v.moneda,
        v.subtotal_gravado::numeric as subtotal_gravado,
        v.subtotal_exonerado::numeric as subtotal_exonerado,
        v.igv::numeric as igv,
        v.total::numeric as total,
        v.metodo_pago,
        v.estado,
        c.tipo_documento as cliente_tipo_doc,
        c.numero_documento as cliente_num_doc,
        c.nombres as cliente_nombre,
        c.direccion as cliente_direccion,
        t.ruc as emisor_ruc,
        t.razon_social as emisor_razon,
        t.nombre_comercial as emisor_nombre,
        t.configuracion as tenant_config,
        s.direccion as sucursal_direccion,
        s.telefono as sucursal_telefono,
        ce.hash,
        ce.codigo_sunat,
        ce.mensaje_sunat,
        ce.estado as estado_sunat
      FROM public.ventas v
      JOIN public.tenants t ON t.id = v.tenant_id
      LEFT JOIN public.sucursales s ON s.id = v.sucursal_id
      LEFT JOIN public.clientes c ON c.id = v.cliente_id
      LEFT JOIN public.comprobantes_electronicos ce ON ce.venta_id = v.id
      WHERE v.id = $1`,
      [id]
    );

    if (!venta) {
      return new NextResponse('Comprobante no encontrado', { status: 404 });
    }

    const items = await query<any>(
      `SELECT 
        vi.descripcion,
        vi.cantidad::numeric as cantidad,
        vi.precio_unitario::numeric as precio_unitario,
        vi.total::numeric as total,
        vi.tipo_afectacion_igv,
        pp.nombre as presentacion_nombre
      FROM public.venta_items vi
      LEFT JOIN public.producto_presentaciones pp ON pp.id = vi.presentacion_id
      WHERE vi.venta_id = $1
      ORDER BY vi.id ASC`,
      [id]
    );

    const correlativo = `${venta.serie}-${String(venta.numero).padStart(8, '0')}`;
    const tipoCodigo =
      venta.tipo_comprobante === 'factura'
        ? '01'
        : venta.tipo_comprobante === 'boleta'
        ? '03'
        : 'NV';
    const filename = `${venta.emisor_ruc}-${tipoCodigo}-${correlativo}.pdf`;

    // 2. Intentar obtener PDF oficial desde SUNAT Billing API si está configurado
    const sunatConfig = getSunatApiConfig();
    const tenantCfg = venta.tenant_config || {};
    const apiKey =
      (typeof tenantCfg.sunat_api_key === 'string' && tenantCfg.sunat_api_key.trim()) ||
      sunatConfig.apiKey;

    if (
      venta.tipo_comprobante !== 'nota_venta' &&
      apiKey &&
      apiKey !== 'dev_token_botigest_2026'
    ) {
      try {
        const pdfApiRes = await fetch(`${sunatConfig.baseUrl}/api/v1/cpe/pdf`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
          },
          body: JSON.stringify({
            tipoComprobante: tipoCodigo,
            serie: venta.serie,
            numero: venta.numero,
            fechaEmision: venta.fecha_iso,
            moneda: venta.moneda || 'PEN',
            emisor: {
              ruc: venta.emisor_ruc,
              razonSocial: venta.emisor_razon,
              nombreComercial: venta.emisor_nombre,
              direccion: venta.sucursal_direccion,
            },
            cliente: {
              tipoDoc: venta.cliente_tipo_doc === 'ruc' ? '6' : '1',
              numDoc: venta.cliente_num_doc || '00000000',
              nombre: venta.cliente_nombre || 'CLIENTES VARIOS',
              direccion: venta.cliente_direccion || '',
            },
            items: items.map((it) => ({
              descripcion: `${it.descripcion}${it.presentacion_nombre ? ` (${it.presentacion_nombre})` : ''}`,
              cantidad: Number(it.cantidad),
              precioUnitario: Number(it.precio_unitario),
              total: Number(it.total),
              tipoIgv: it.tipo_afectacion_igv === 'gravado' ? '10' : '20',
            })),
            totales: {
              gravado: Number(venta.subtotal_gravado || 0),
              exonerado: Number(venta.subtotal_exonerado || 0),
              igv: Number(venta.igv || 0),
              total: Number(venta.total || 0),
            },
            hash: venta.hash || undefined,
          }),
        });

        if (pdfApiRes.ok) {
          const contentType = pdfApiRes.headers.get('content-type') || '';
          if (contentType.includes('application/pdf')) {
            const pdfBuffer = await pdfApiRes.arrayBuffer();
            return new NextResponse(pdfBuffer, {
              headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="${filename}"`,
              },
            });
          }

          const jsonData = await pdfApiRes.json().catch(() => null);
          if (jsonData?.pdfBase64) {
            const buf = Buffer.from(jsonData.pdfBase64, 'base64');
            return new NextResponse(buf, {
              headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `attachment; filename="${filename}"`,
              },
            });
          }
          if (jsonData?.pdfUrl) {
            const fileRes = await fetch(jsonData.pdfUrl);
            if (fileRes.ok) {
              const pdfBuffer = await fileRes.arrayBuffer();
              return new NextResponse(pdfBuffer, {
                headers: {
                  'Content-Type': 'application/pdf',
                  'Content-Disposition': `attachment; filename="${filename}"`,
                },
              });
            }
          }
        }
      } catch (cloudErr) {
        console.warn('[PDF Comprobante] API externa no disponible, generando PDF local A4:', cloudErr);
      }
    }

    // 3. Generación A4 Oficial Local (Representación Impresa SUNAT con pdf-lib)
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4 Portrait
    const { width, height } = page.getSize();

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

    const black = rgb(0.08, 0.08, 0.1);
    const gray = rgb(0.42, 0.45, 0.5);
    const lightGray = rgb(0.95, 0.96, 0.97);
    const borderGray = rgb(0.82, 0.84, 0.88);
    const brandBlue = rgb(0, 0.44, 0.89);

    const margin = 40;
    let y = height - 45;

    // Encabezado Emisor (Izquierda)
    const razon = sanitizePdfText(venta.emisor_razon || 'BOTICA SAN MARTÍN S.A.C.');
    const comercial = sanitizePdfText(venta.emisor_nombre || razon);
    const dir = sanitizePdfText(venta.sucursal_direccion || 'Av. Principal 123, Lima - Perú');
    const tel = sanitizePdfText(venta.sucursal_telefono || '');

    page.drawText(comercial.toUpperCase(), {
      x: margin,
      y,
      size: 14,
      font: fontBold,
      color: brandBlue,
    });
    y -= 16;
    page.drawText(razon, {
      x: margin,
      y,
      size: 9.5,
      font: fontBold,
      color: black,
    });
    y -= 13;
    page.drawText(dir, {
      x: margin,
      y,
      size: 8.5,
      font: fontRegular,
      color: gray,
    });
    if (tel) {
      y -= 12;
      page.drawText(`Tel: ${tel}`, {
        x: margin,
        y,
        size: 8.5,
        font: fontRegular,
        color: gray,
      });
    }

    // Recuadro Oficial SUNAT (Derecha)
    const boxWidth = 195;
    const boxHeight = 72;
    const boxX = width - margin - boxWidth;
    const boxY = height - 40 - boxHeight + 10;

    page.drawRectangle({
      x: boxX,
      y: boxY,
      width: boxWidth,
      height: boxHeight,
      borderColor: black,
      borderWidth: 1.2,
      color: rgb(1, 1, 1),
    });

    const tipoDocLabel =
      venta.tipo_comprobante === 'factura'
        ? 'FACTURA ELECTRÓNICA'
        : venta.tipo_comprobante === 'boleta'
        ? 'BOLETA DE VENTA ELECTRÓNICA'
        : 'NOTA DE VENTA';

    const rucText = `R.U.C. ${venta.emisor_ruc || '20123456789'}`;
    page.drawText(rucText, {
      x: boxX + (boxWidth - fontBold.widthOfTextAtSize(rucText, 10)) / 2,
      y: boxY + boxHeight - 20,
      size: 10,
      font: fontBold,
      color: black,
    });

    page.drawRectangle({
      x: boxX + 1,
      y: boxY + boxHeight - 43,
      width: boxWidth - 2,
      height: 17,
      color: lightGray,
    });

    page.drawText(tipoDocLabel, {
      x: boxX + (boxWidth - fontBold.widthOfTextAtSize(tipoDocLabel, 8.5)) / 2,
      y: boxY + boxHeight - 38,
      size: 8.5,
      font: fontBold,
      color: black,
    });

    page.drawText(correlativo, {
      x: boxX + (boxWidth - fontBold.widthOfTextAtSize(correlativo, 11)) / 2,
      y: boxY + 11,
      size: 11,
      font: fontBold,
      color: brandBlue,
    });

    // Datos del Cliente
    y = Math.min(y, boxY) - 24;
    page.drawRectangle({
      x: margin,
      y: y - 54,
      width: width - margin * 2,
      height: 58,
      borderColor: borderGray,
      borderWidth: 0.8,
      color: lightGray,
    });

    const cliNombre = sanitizePdfText(venta.cliente_nombre || 'CLIENTES VARIOS');
    const cliDoc = sanitizePdfText(venta.cliente_num_doc || '00000000');
    const cliDocLabel = venta.cliente_tipo_doc === 'ruc' ? 'RUC' : 'DNI';
    const cliDir = sanitizePdfText(venta.cliente_direccion || '-');

    page.drawText(`Señor(es):`, { x: margin + 10, y: y - 14, size: 8.5, font: fontBold, color: gray });
    page.drawText(cliNombre.slice(0, 58), { x: margin + 70, y: y - 14, size: 8.5, font: fontBold, color: black });

    page.drawText(`${cliDocLabel}:`, { x: margin + 10, y: y - 29, size: 8.5, font: fontBold, color: gray });
    page.drawText(cliDoc, { x: margin + 70, y: y - 29, size: 8.5, font: fontMono, color: black });

    page.drawText(`Dirección:`, { x: margin + 10, y: y - 44, size: 8.5, font: fontBold, color: gray });
    page.drawText(cliDir.slice(0, 55), { x: margin + 70, y: y - 44, size: 8.5, font: fontRegular, color: black });

    page.drawText(`Fecha Emisión:`, { x: width - margin - 185, y: y - 14, size: 8.5, font: fontBold, color: gray });
    page.drawText(sanitizePdfText(venta.fecha_display), {
      x: width - margin - 105,
      y: y - 14,
      size: 8.5,
      font: fontMono,
      color: black,
    });

    page.drawText(`Moneda:`, { x: width - margin - 185, y: y - 29, size: 8.5, font: fontBold, color: gray });
    page.drawText('SOLES (PEN)', { x: width - margin - 105, y: y - 29, size: 8.5, font: fontRegular, color: black });

    page.drawText(`Forma Pago:`, { x: width - margin - 185, y: y - 44, size: 8.5, font: fontBold, color: gray });
    page.drawText(sanitizePdfText(String(venta.metodo_pago || 'EFECTIVO').toUpperCase()), {
      x: width - margin - 105,
      y: y - 44,
      size: 8.5,
      font: fontRegular,
      color: black,
    });

    // Tabla de Ítems
    y -= 74;
    const tableW = width - margin * 2;
    page.drawRectangle({
      x: margin,
      y: y - 20,
      width: tableW,
      height: 22,
      color: black,
    });

    page.drawText('CANT.', { x: margin + 10, y: y - 13, size: 8, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText('DESCRIPCIÓN DEL PRODUCTO / FÁRMACO', {
      x: margin + 65,
      y: y - 13,
      size: 8,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText('P. UNIT', { x: width - margin - 125, y: y - 13, size: 8, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText('IMPORTE', { x: width - margin - 60, y: y - 13, size: 8, font: fontBold, color: rgb(1, 1, 1) });

    y -= 24;

    for (let idx = 0; idx < items.length; idx++) {
      const it = items[idx];
      if (y < 140) break; // Seguridad de margen inferior en una página

      if (idx % 2 === 1) {
        page.drawRectangle({
          x: margin,
          y: y - 18,
          width: tableW,
          height: 20,
          color: lightGray,
        });
      }

      const desc = sanitizePdfText(
        `${it.descripcion}${it.presentacion_nombre ? ` (${it.presentacion_nombre})` : ''}`
      ).slice(0, 62);
      const cantStr = String(Number(it.cantidad));
      const pUnitStr = `S/ ${Number(it.precio_unitario).toFixed(2)}`;
      const totStr = `S/ ${Number(it.total).toFixed(2)}`;

      page.drawText(cantStr, { x: margin + 14, y: y - 11, size: 8.5, font: fontMono, color: black });
      page.drawText(desc, { x: margin + 65, y: y - 11, size: 8.5, font: fontRegular, color: black });
      page.drawText(pUnitStr, { x: width - margin - 125, y: y - 11, size: 8.5, font: fontMono, color: black });
      page.drawText(totStr, { x: width - margin - 62, y: y - 11, size: 8.5, font: fontMono, color: black });

      page.drawLine({
        start: { x: margin, y: y - 18 },
        end: { x: width - margin, y: y - 18 },
        thickness: 0.4,
        color: borderGray,
      });

      y -= 20;
    }

    // Bloque de Totales
    y -= 16;
    const totBoxW = 200;
    const totBoxX = width - margin - totBoxW;

    const drawTotalRow = (label: string, val: number, bold = false) => {
      page.drawText(label, {
        x: totBoxX,
        y,
        size: bold ? 10 : 8.5,
        font: bold ? fontBold : fontRegular,
        color: bold ? black : gray,
      });
      const valStr = `S/ ${val.toFixed(2)}`;
      page.drawText(valStr, {
        x: width - margin - (bold ? fontBold : fontMono).widthOfTextAtSize(valStr, bold ? 10 : 8.5) - 6,
        y,
        size: bold ? 10 : 8.5,
        font: bold ? fontBold : fontMono,
        color: bold ? brandBlue : black,
      });
      y -= bold ? 18 : 14;
    };

    drawTotalRow('OP. GRAVADA:', Number(venta.subtotal_gravado || 0));
    drawTotalRow('OP. EXONERADA:', Number(venta.subtotal_exonerado || 0));
    drawTotalRow('I.G.V. (18%):', Number(venta.igv || 0));

    page.drawLine({
      start: { x: totBoxX, y: y + 7 },
      end: { x: width - margin, y: y + 7 },
      thickness: 1,
      color: black,
    });
    y -= 4;
    drawTotalRow('IMPORTE TOTAL:', Number(venta.total || 0), true);

    // Pie de página normativo SUNAT
    const footerY = 70;
    page.drawLine({
      start: { x: margin, y: footerY + 26 },
      end: { x: width - margin, y: footerY + 26 },
      thickness: 0.8,
      color: borderGray,
    });

    const hashText = `Resumen Hash CPE: ${sanitizePdfText(venta.hash || 'PENDIENTE-SINCRONIZACION')}`;
    page.drawText(hashText, {
      x: margin,
      y: footerY + 12,
      size: 7.5,
      font: fontMono,
      color: gray,
    });

    const estadoTxt =
      venta.estado === 'anulada'
        ? 'DOCUMENTO ANULADO'
        : sanitizePdfText(venta.mensaje_sunat || 'Representación impresa del Comprobante de Pago Electrónico.');

    page.drawText(estadoTxt, {
      x: margin,
      y: footerY,
      size: 7.5,
      font: fontRegular,
      color: gray,
    });

    page.drawText('Emitido mediante Sistema BotiGest · Conforme a UBL 2.1 SUNAT Perú', {
      x: margin,
      y: footerY - 12,
      size: 7,
      font: fontRegular,
      color: gray,
    });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err: any) {
    console.error('Error generando PDF del comprobante:', err);
    return new NextResponse('Error al generar el PDF del comprobante', { status: 500 });
  }
}
