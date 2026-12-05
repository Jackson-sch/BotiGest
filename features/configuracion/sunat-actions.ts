'use server';

import { pool } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import {
  checkSunatApiHealth,
  getEmpresaSunatStatus,
  actualizarCredencialesSunatApi,
  subirCertificadoDigitalSunatApi,
  eliminarCertificadoDigitalSunatApi,
} from '@/lib/sunat/client';

export interface SunatActionResponse {
  success: boolean;
  message?: string;
  error?: string;
  syncedCloud?: boolean;
}

export async function guardarCredencialesSunatAction(input: {
  tenant_id: string;
  sunat_ambiente: 'beta' | 'produccion';
  sunat_usuario_sol: string;
  sunat_clave_sol: string;
  sunat_transmision_inmediata: boolean;
  sunat_api_key: string;
}): Promise<SunatActionResponse> {
  const user = await getSessionUser();
  if (!user) {
    return { success: false, error: 'Debe iniciar sesión para modificar credenciales SUNAT.' };
  }
  if (!['administrador', 'propietario'].includes(user.rol)) {
    return {
      success: false,
      error: 'Solo el Administrador o Propietario puede modificar las credenciales de facturación electrónica.',
    };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const tenantRes = await client.query('SELECT configuracion FROM public.tenants WHERE id = $1', [
      input.tenant_id,
    ]);
    const prevConfig = tenantRes.rows[0]?.configuracion || {};

    const updatedConfig = {
      ...prevConfig,
      sunat_ambiente: input.sunat_ambiente,
      sunat_usuario_sol: input.sunat_usuario_sol.trim(),
      sunat_clave_sol: input.sunat_clave_sol,
      sunat_transmision_inmediata: input.sunat_transmision_inmediata,
      sunat_api_key: input.sunat_api_key.trim(),
    };

    await client.query(
      `UPDATE public.tenants SET configuracion = $1, updated_at = NOW() WHERE id = $2`,
      [JSON.stringify(updatedConfig), input.tenant_id]
    );

    await client.query('COMMIT');
    revalidatePath('/configuracion');
    revalidatePath('/pos');

    // Sincronizar con SUNAT Billing API en la nube si hay API Key válida
    let syncedCloud = false;
    let cloudNote = '';
    const apiKeyToUse = input.sunat_api_key.trim() || process.env.SUNAT_API_KEY;
    if (apiKeyToUse && apiKeyToUse !== 'dev_token_botigest_2026') {
      const syncRes = await actualizarCredencialesSunatApi(
        {
          usuarioSol: input.sunat_usuario_sol.trim(),
          claveSol: input.sunat_clave_sol,
          ambiente: input.sunat_ambiente,
        },
        apiKeyToUse
      );
      if (syncRes.success) {
        syncedCloud = true;
      } else {
        cloudNote = ` (Nota: Guardado localmente, pero fallo al sincronizar con la nube: ${syncRes.error})`;
      }
    }

    return {
      success: true,
      syncedCloud,
      message: syncedCloud
        ? 'Credenciales guardadas y sincronizadas con SUNAT Billing API.'
        : `Credenciales guardadas en la botica.${cloudNote}`,
    };
  } catch (err: any) {
    await client.query('ROLLBACK');
    return { success: false, error: err.message || 'Error al guardar credenciales SUNAT.' };
  } finally {
    client.release();
  }
}

export async function probarConexionSunatAction(customApiKey?: string): Promise<{
  ok: boolean;
  status: string;
  service?: string;
  version?: string;
  environment?: string;
  endpoint?: string;
  latencyMs?: number;
  mode?: string;
  error?: string;
  empresa?: {
    success: boolean;
    ruc?: string;
    razonSocial?: string;
    ambiente?: 'beta' | 'produccion';
    tieneCertificado?: boolean;
    error?: string;
  };
}> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      status: 'no_autorizado',
      error: 'Sesión expirada.',
    };
  }

  const [health, empresa] = await Promise.all([
    checkSunatApiHealth(),
    getEmpresaSunatStatus(customApiKey),
  ]);

  return {
    ...health,
    empresa,
  };
}

export async function subirCertificadoSunatAction(input: {
  tenant_id: string;
  pfxBase64: string;
  fileName: string;
  password: string;
  apiKey?: string;
}): Promise<SunatActionResponse> {
  const user = await getSessionUser();
  if (!user) {
    return { success: false, error: 'Debe iniciar sesión.' };
  }
  if (!['administrador', 'propietario'].includes(user.rol)) {
    return {
      success: false,
      error: 'Solo el Administrador o Propietario puede subir el Certificado Digital Tributario.',
    };
  }

  if (!input.pfxBase64 || !input.password) {
    return { success: false, error: 'Debe seleccionar un archivo .pfx/.p12 e ingresar su contraseña.' };
  }

  const res = await subirCertificadoDigitalSunatApi(
    {
      pfxBase64: input.pfxBase64,
      password: input.password,
    },
    input.apiKey
  );

  if (!res.success) {
    return { success: false, error: res.error || 'No se pudo validar o subir el certificado.' };
  }

  // Persistir estado de CDT cargado en la configuración local
  try {
    const tenantRes = await pool.query('SELECT configuracion FROM public.tenants WHERE id = $1', [
      input.tenant_id,
    ]);
    const prevConfig = tenantRes.rows[0]?.configuracion || {};
    const updatedConfig = {
      ...prevConfig,
      sunat_cdt_configurado: true,
      sunat_cdt_nombre: input.fileName,
    };
    await pool.query('UPDATE public.tenants SET configuracion = $1, updated_at = NOW() WHERE id = $2', [
      JSON.stringify(updatedConfig),
      input.tenant_id,
    ]);
    revalidatePath('/configuracion');
  } catch (err) {
    console.warn('[subirCertificadoSunatAction] Certificado subido en la nube pero no se actualizó marca local:', err);
  }

  return {
    success: true,
    message: res.message || 'Certificado Digital Tributario (.pfx/.p12) cargado y validado.',
  };
}

export async function eliminarCertificadoSunatAction(input: {
  tenant_id: string;
  apiKey?: string;
}): Promise<SunatActionResponse> {
  const user = await getSessionUser();
  if (!user) {
    return { success: false, error: 'Debe iniciar sesión.' };
  }
  if (!['administrador', 'propietario'].includes(user.rol)) {
    return { success: false, error: 'Permisos insuficientes.' };
  }

  const res = await eliminarCertificadoDigitalSunatApi(input.apiKey);
  if (!res.success) {
    return { success: false, error: res.error || 'No se pudo eliminar el certificado del servidor.' };
  }

  try {
    const tenantRes = await pool.query('SELECT configuracion FROM public.tenants WHERE id = $1', [
      input.tenant_id,
    ]);
    const prevConfig = tenantRes.rows[0]?.configuracion || {};
    const updatedConfig = {
      ...prevConfig,
      sunat_cdt_configurado: false,
      sunat_cdt_nombre: '',
    };
    await pool.query('UPDATE public.tenants SET configuracion = $1, updated_at = NOW() WHERE id = $2', [
      JSON.stringify(updatedConfig),
      input.tenant_id,
    ]);
    revalidatePath('/configuracion');
  } catch {}

  return {
    success: true,
    message: res.message || 'Certificado Digital eliminado.',
  };
}
