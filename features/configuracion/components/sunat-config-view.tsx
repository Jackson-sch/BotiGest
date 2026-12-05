'use client';

import * as React from 'react';
import {
  Cloud,
  KeyRound,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  Save,
  FileKey2,
  Server,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  guardarCredencialesSunatAction,
  probarConexionSunatAction,
  subirCertificadoSunatAction,
  eliminarCertificadoSunatAction,
} from '../sunat-actions';
import type { BoticaConfiguracion } from '../types';

interface SunatConfigViewProps {
  config: BoticaConfiguracion;
}

interface HealthState {
  checked: boolean;
  loading: boolean;
  ok?: boolean;
  status?: string;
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
    ambiente?: string;
    tieneCertificado?: boolean;
    error?: string;
  };
}

export function SunatConfigView({ config }: SunatConfigViewProps) {
  const [ambiente, setAmbiente] = React.useState<'beta' | 'produccion'>(config.sunat_ambiente || 'beta');
  const [usuarioSol, setUsuarioSol] = React.useState(config.sunat_usuario_sol || 'MODDATOS');
  const [claveSol, setClaveSol] = React.useState(config.sunat_clave_sol || '');
  const [showClaveSol, setShowClaveSol] = React.useState(false);
  const [transmisionInmediata, setTransmisionInmediata] = React.useState(
    config.sunat_transmision_inmediata ?? true
  );
  const [apiKey, setApiKey] = React.useState(config.sunat_api_key || '');
  const [showApiKey, setShowApiKey] = React.useState(false);
  const [isSavingCreds, setIsSavingCreds] = React.useState(false);

  // Estado CDT (.pfx / .p12)
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [cdtFile, setCdtFile] = React.useState<File | null>(null);
  const [cdtPassword, setCdtPassword] = React.useState('');
  const [showCdtPass, setShowCdtPass] = React.useState(false);
  const [cdtConfigured, setCdtConfigured] = React.useState(config.sunat_cdt_configurado);
  const [cdtName, setCdtName] = React.useState(config.sunat_cdt_nombre || '');
  const [isUploadingCdt, setIsUploadingCdt] = React.useState(false);
  const [isDeletingCdt, setIsDeletingCdt] = React.useState(false);

  // Estado de Diagnóstico
  const [health, setHealth] = React.useState<HealthState>({
    checked: false,
    loading: false,
  });

  const handleProbarConexion = React.useCallback(async (silent = false) => {
    setHealth((prev) => ({ ...prev, loading: true }));
    try {
      const res = await probarConexionSunatAction(apiKey);
      setHealth({
        checked: true,
        loading: false,
        ...res,
      });
      if (res.empresa?.success && typeof res.empresa.tieneCertificado === 'boolean') {
        setCdtConfigured(res.empresa.tieneCertificado);
      }
      if (!silent) {
        if (res.ok) {
          toast.success(`Conectado a ${res.service || 'SUNAT Billing API'} (${res.latencyMs ?? 0} ms)`);
        } else {
          toast.error(res.error || 'No se pudo conectar con el servidor SUNAT.');
        }
      }
    } catch (err: any) {
      setHealth({
        checked: true,
        loading: false,
        ok: false,
        status: 'error',
        error: err.message || 'Error al probar conexión',
      });
      if (!silent) toast.error('Error de red al probar conexión SUNAT.');
    }
  }, [apiKey]);

  React.useEffect(() => {
    handleProbarConexion(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGuardarCredenciales = async () => {
    setIsSavingCreds(true);
    try {
      const res = await guardarCredencialesSunatAction({
        tenant_id: config.tenant_id,
        sunat_ambiente: ambiente,
        sunat_usuario_sol: usuarioSol,
        sunat_clave_sol: claveSol,
        sunat_transmision_inmediata: transmisionInmediata,
        sunat_api_key: apiKey,
      });

      if (res.success) {
        toast.success(res.message || 'Credenciales SUNAT guardadas correctamente.');
        handleProbarConexion(true);
      } else {
        toast.error(res.error || 'Error al guardar credenciales.');
      }
    } catch {
      toast.error('Error inesperado al guardar credenciales SUNAT.');
    } finally {
      setIsSavingCreds(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.pfx') && !ext.endsWith('.p12')) {
      toast.error('Formato inválido. Seleccione un archivo .pfx o .p12 oficial.');
      return;
    }
    setCdtFile(file);
  };

  const handleSubirCdt = async () => {
    if (!cdtFile) {
      toast.warning('Seleccione primero el archivo .pfx o .p12 de su Certificado Digital.');
      return;
    }
    if (!cdtPassword) {
      toast.warning('Ingrese la contraseña del Certificado Digital.');
      return;
    }

    setIsUploadingCdt(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const clean = result.includes(',') ? result.split(',')[1] : result;
          resolve(clean);
        };
        reader.onerror = () => reject(new Error('No se pudo leer el archivo .pfx'));
        reader.readAsDataURL(cdtFile);
      });

      const res = await subirCertificadoSunatAction({
        tenant_id: config.tenant_id,
        pfxBase64: base64,
        fileName: cdtFile.name,
        password: cdtPassword,
        apiKey,
      });

      if (res.success) {
        setCdtConfigured(true);
        setCdtName(cdtFile.name);
        setCdtFile(null);
        setCdtPassword('');
        toast.success(res.message || 'Certificado Digital Tributario cargado y validado.');
        handleProbarConexion(true);
      } else {
        toast.error(res.error || 'Error al subir certificado.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Error procesando archivo de certificado.');
    } finally {
      setIsUploadingCdt(false);
    }
  };

  const handleEliminarCdt = async () => {
    setIsDeletingCdt(true);
    try {
      const res = await eliminarCertificadoSunatAction({
        tenant_id: config.tenant_id,
        apiKey,
      });
      if (res.success) {
        setCdtConfigured(false);
        setCdtName('');
        toast.success(res.message || 'Certificado Digital eliminado.');
        handleProbarConexion(true);
      } else {
        toast.error(res.error || 'No se pudo eliminar el certificado.');
      }
    } catch {
      toast.error('Error de red al eliminar certificado.');
    } finally {
      setIsDeletingCdt(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Facturación Electrónica SUNAT (SEE / OSE) */}
      <Card className="p-6 apple-glass space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#0071e3]/10 text-[#0071e3] flex items-center justify-center shrink-0">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Facturación Electrónica SUNAT (SEE / OSE)
              </h2>
              <p className="text-xs text-muted-foreground">
                Conectividad y credenciales del Sistema de Emisión Electrónica conectado a SUNAT Billing API.
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={handleGuardarCredenciales}
            disabled={isSavingCreds}
            className="rounded-xl bg-[#0071e3] hover:bg-[#0077ed] text-white gap-2 shadow-sm shrink-0 apple-press-feedback"
          >
            {isSavingCreds ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Guardar Credenciales</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Entorno de Operación SUNAT */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Entorno de Operación SUNAT *
            </label>
            <Select
              value={ambiente}
              onValueChange={(val: 'beta' | 'produccion') => setAmbiente(val)}
            >
              <SelectTrigger className="w-full rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beta">Modo BETA / Homologación (Pruebas)</SelectItem>
                <SelectItem value="produccion">Modo PRODUCCIÓN (SUNAT Real)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              {ambiente === 'beta'
                ? 'En modo Beta los comprobantes no tienen validez tributaria real ante SUNAT.'
                : 'En modo Producción cada Boleta y Factura se envía con validez legal tributaria.'}
            </p>
          </div>

          {/* Usuario Secundario SOL */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#0071e3]" />
              Usuario Secundario SOL (SUNAT)
            </label>
            <Input
              value={usuarioSol}
              onChange={(e) => setUsuarioSol(e.target.value)}
              placeholder="MODDATOS"
              className="font-mono rounded-xl"
            />
            <p className="text-[11px] text-muted-foreground">
              Usuario habilitado en el Portal SUNAT para Facturador Electrónico.
            </p>
          </div>

          {/* Clave SOL */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Clave SOL</label>
            <div className="relative">
              <Input
                type={showClaveSol ? 'text' : 'password'}
                value={claveSol}
                onChange={(e) => setClaveSol(e.target.value)}
                placeholder="••••••••"
                className="font-mono pr-10 rounded-xl"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowClaveSol((v) => !v)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
              >
                {showClaveSol ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Contraseña del usuario secundario SOL (no usar clave principal).
            </p>
          </div>

          {/* Transmisión Inmediata */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Transmisión Inmediata</label>
            <div className="flex items-center gap-3 h-10 px-3.5 rounded-xl border border-border bg-black/[0.02] dark:bg-white/[0.03]">
              <Checkbox
                id="sunat-transmision-inmediata"
                checked={transmisionInmediata}
                onCheckedChange={(checked) => setTransmisionInmediata(Boolean(checked))}
              />
              <label
                htmlFor="sunat-transmision-inmediata"
                className="text-xs text-foreground cursor-pointer select-none"
              >
                Transmitir comprobante a SUNAT en el mismo instante de la venta
              </label>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Si ocurre caída de internet, el sistema emite en contingencia UBL 2.1 local.
            </p>
          </div>

          {/* API Key de SUNAT Billing API */}
          <div className="md:col-span-2 space-y-1.5 pt-2 border-t border-border/40">
            <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Server className="h-3.5 w-3.5 text-purple-400" />
              API Key del Microservicio SUNAT Billing (`sk_live_...`)
            </label>
            <div className="relative">
              <Input
                type={showApiKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk_live_... (Opcional si ya está configurada en .env SUNAT_API_KEY)"
                className="font-mono pr-10 rounded-xl"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowApiKey((v) => !v)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
              >
                {showApiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Clave de autenticación <code className="text-foreground">x-api-key</code> para sincronizar credenciales y certificado CDT con{' '}
              <span className="font-mono text-foreground">sunat-billing-api.vercel.app</span>.
            </p>
          </div>
        </div>
      </Card>

      {/* 2. Certificado Digital Tributario (CDT - .pfx / .p12) */}
      <Card className="p-6 apple-glass space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/60">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-purple-500/10 text-purple-400 flex items-center justify-center shrink-0">
              <FileKey2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground flex flex-wrap items-center gap-2">
                Certificado Digital Tributario (CDT)
                {cdtConfigured ? (
                  <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 text-[10px]">
                    CDT Activo en la Nube
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] text-amber-500 border-amber-500/30 bg-amber-500/10">
                    {ambiente === 'beta' ? 'Usando Certificado Beta' : 'Pendiente de Carga'}
                  </Badge>
                )}
              </h3>
              <p className="text-xs text-muted-foreground">
                Sube tu certificado criptográfico oficial (<code className="text-foreground">.pfx</code> o{' '}
                <code className="text-foreground">.p12</code>) para firmar XMLDSig mediante{' '}
                <span className="font-mono">PUT /api/v1/empresa/certificado</span>.
              </p>
            </div>
          </div>

          {cdtConfigured && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleEliminarCdt}
              disabled={isDeletingCdt}
              className="rounded-xl text-rose-500 border-rose-500/30 hover:bg-rose-500/10 gap-1.5 shrink-0"
            >
              {isDeletingCdt ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>Eliminar CDT</span>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Archivo de Certificado (.pfx / .p12)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pfx,.p12"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="w-full justify-start gap-2 rounded-xl h-10 font-normal text-xs border-dashed"
              >
                <Upload className="h-4 w-4 text-[#0071e3] shrink-0" />
                <span className="truncate">
                  {cdtFile
                    ? `${cdtFile.name} (${(cdtFile.size / 1024).toFixed(1)} KB)`
                    : cdtName
                    ? `Cargado: ${cdtName} (Clic para reemplazar)`
                    : 'Seleccionar archivo .pfx o .p12...'}
                </span>
              </Button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Contraseña del Certificado Digital
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Input
                  type={showCdtPass ? 'text' : 'password'}
                  value={cdtPassword}
                  onChange={(e) => setCdtPassword(e.target.value)}
                  placeholder="Contraseña del .pfx"
                  className="font-mono pr-10 rounded-xl"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowCdtPass((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
                >
                  {showCdtPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
              </div>
              <Button
                type="button"
                onClick={handleSubirCdt}
                disabled={isUploadingCdt || !cdtFile || !cdtPassword}
                className="rounded-xl bg-purple-600 hover:bg-purple-500 text-white gap-1.5 shrink-0 apple-press-feedback"
              >
                {isUploadingCdt ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                <span>Subir y Validar CDT</span>
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* 3. Diagnóstico de Conectividad con el Servidor SUNAT */}
      <Card className="p-6 apple-glass space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              Diagnóstico de Conectividad con el Servidor SUNAT
            </h3>
            <p className="text-xs text-muted-foreground">
              Valida la comunicación con el WebService SOAP de SUNAT y la latencia de respuesta en tiempo real.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleProbarConexion(false)}
            disabled={health.loading}
            className="rounded-xl gap-2 shrink-0 apple-press-feedback border-amber-500/30 text-amber-500 hover:bg-amber-500/10"
          >
            {health.loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            <span>Probar Conexión SUNAT</span>
          </Button>
        </div>

        {health.checked && (
          <div
            className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
              health.ok
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
            }`}
          >
            <div className="flex items-center gap-2 font-bold">
              {health.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>
                {health.ok
                  ? `ACTIVO Y OPERATIVO (${health.service || 'sunat-billing-api'} v${health.version || '1.0.0'} - ${health.environment || 'production'})`
                  : `ERROR DE CONEXIÓN (${health.status || 'desconectado'})`}
              </span>
            </div>

            <div className="pl-4 sm:pl-6 space-y-0.5 font-mono text-[11px] opacity-90 break-all">
              <p>Endpoint: {health.endpoint || 'https://sunat-billing-api.vercel.app/api/v1/health'}</p>
              {typeof health.latencyMs === 'number' && (
                <p>Latencia de respuesta: {health.latencyMs} ms · Modo API: {health.mode || 'BETA'}</p>
              )}
              {health.error && <p className="text-rose-400">Detalle: {health.error}</p>}
              {health.empresa?.success && (
                <p className="pt-1 text-foreground">
                  Empresa Autenticada: <strong>{health.empresa.ruc}</strong> — {health.empresa.razonSocial} · CDT:{' '}
                  <strong>{health.empresa.tieneCertificado ? 'Configurado (.pfx)' : 'No cargado'}</strong>
                </p>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
