import { FormEvent, ReactNode, useMemo, useState } from "react";
import { ChevronDown, CloudSun, Copy, Cpu, Download, KeyRound, PlugZap, Plus, SunMedium, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { publicServerUrl, ServerAddressCard } from "@/components/common/ServerAddressCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDevices } from "@/hooks/useDevices";
import { api } from "@/services/api";
import { CreatedDevice, CreateDeviceInput, Device, DeviceType } from "@/types";

type ConnectionMode = "solar" | "weather";

const deviceModelOptions: Record<DeviceType, string[]> = {
  esp32: [
    "ESP32 DevKit V1",
    "ESP32-WROOM-32",
    "ESP32-WROVER",
    "ESP32-S3 DevKit",
    "ESP32-C3 DevKit",
    "ESP32-CAM",
    "NodeMCU-32S",
    "Otro modelo ESP32",
  ],
  raspberry: [
    "Raspberry Pi 5",
    "Raspberry Pi 4 Model B",
    "Raspberry Pi 3 Model B+",
    "Raspberry Pi Zero 2 W",
    "Raspberry Pi Pico W",
    "Otro modelo Raspberry Pi",
  ],
  other: [
    "Monitor IoT genérico",
    "Gateway IoT",
    "Otro dispositivo",
  ],
};

const initialForm: CreateDeviceInput = {
  name: "",
  type: "esp32",
  model: deviceModelOptions.esp32[0],
  sampleIntervalSeconds: 5,
};

export function SystemsPage() {
  const { data: devices = [], isLoading, mutate } = useDevices();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CreateDeviceInput>(initialForm);
  const [createdDevice, setCreatedDevice] = useState<CreatedDevice | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<Device | null>(null);
  const [deletingDeviceId, setDeletingDeviceId] = useState<string | null>(null);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>("solar");

  const deviceCredentials = useMemo(
    () => createdDevice ? buildDeviceCredentials(createdDevice, connectionMode) : "",
    [createdDevice, connectionMode],
  );
  const activeDevice = devices.length
    ? [...devices].sort((a, b) => {
        if (!a.lastSeen) return 1;
        if (!b.lastSeen) return -1;
        return new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime();
      })[0]
    : null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Escribe un nombre para el dispositivo");
      return;
    }

    setIsSaving(true);
    try {
      const device = await api.createDevice({
        ...form,
        model: form.model?.trim() || form.type.toUpperCase(),
        sampleIntervalSeconds: Number(form.sampleIntervalSeconds || 5),
      });
      setCreatedDevice(device);
      setForm(initialForm);
      setShowForm(false);
      await mutate();
      toast.success("Dispositivo registrado. Guarda la clave de conexión.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo registrar el dispositivo");
    } finally {
      setIsSaving(false);
    }
  };

  const copyGuide = async () => {
    if (!deviceCredentials) return;
    try {
      await navigator.clipboard.writeText(deviceCredentials);
      toast.success("Credenciales copiadas");
    } catch {
      toast.error("No se pudieron copiar las credenciales. Intenta copiarlas manualmente.");
    }
  };

  const confirmDeleteDevice = async () => {
    if (!deleteCandidate) return;

    const device = deleteCandidate;
    setDeletingDeviceId(device.id);
    try {
      await api.deleteDevice(device.id);
      await mutate();
      setDeleteCandidate(null);
      toast.success("Dispositivo eliminado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo eliminar el dispositivo");
    } finally {
      setDeletingDeviceId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="Fuentes de datos"
        title="Dispositivos"
        description="Registra el cerebro IoT. Luego elige si vas a conectar el panel solar o la estación meteorológica."
        action={
          <Button onClick={() => setShowForm((current) => !current)}>
            <Plus className="h-4 w-4" />
            Nuevo dispositivo
          </Button>
        }
      />

      <div className="surface-panel rounded-[1.75rem] border border-emerald-200/80 bg-emerald-50/85 p-4 text-sm text-emerald-900 shadow-[0_18px_35px_rgba(16,185,129,0.08)]">
        Flujo recomendado: registra el ESP32 o Raspberry Pi, copia el DEVICE_ID y DEVICE_KEY, selecciona el tipo de conexión y usa el endpoint que se muestra abajo.
      </div>

      <ServerAddressCard />

      <ConnectionModeSelector value={connectionMode} onChange={setConnectionMode} />

      {showForm && (
        <form className="surface-card rounded-[1.75rem] p-6" onSubmit={handleSubmit}>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700 shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Registrar fuente IoT</h2>
              <p className="text-sm text-slate-500">
                El mismo dispositivo puede funcionar como monitor solar, estación meteorológica o ambos.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="device-name">Nombre</Label>
              <Input
                id="device-name"
                value={form.name}
                placeholder="Ej. ESP32 panel principal"
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="device-type">Tipo</Label>
              <select
                id="device-type"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                value={form.type}
                onChange={(event) => {
                  const type = event.target.value as DeviceType;
                  setForm({ ...form, type, model: deviceModelOptions[type][0] });
                }}
              >
                <option value="esp32">ESP32</option>
                <option value="raspberry">Raspberry Pi</option>
                <option value="other">Otro</option>
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="device-model">Modelo</Label>
              <select
                id="device-model"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                value={form.model ?? deviceModelOptions[form.type][0]}
                onChange={(event) => setForm({ ...form, model: event.target.value })}
              >
                {deviceModelOptions[form.type].map((model) => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-900 shadow-sm">
              <p className="font-bold">Una sola clave</p>
              <p className="mt-1">DEVICE_ID y DEVICE_KEY sirven para el endpoint solar o meteorológico.</p>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="sample-interval">Intervalo de envío en segundos</Label>
              <Input
                id="sample-interval"
                type="number"
                min={1}
                max={3600}
                value={form.sampleIntervalSeconds}
                onChange={(event) => setForm({ ...form, sampleIntervalSeconds: Number(event.target.value) })}
              />
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <Button type="button" variant="outline" className="rounded-2xl" onClick={() => setShowForm(false)}>Cancelar</Button>
            <Button type="submit" className="rounded-2xl" disabled={isSaving}>{isSaving ? "Registrando..." : "Registrar dispositivo"}</Button>
          </div>
        </form>
      )}

      {createdDevice && (
        <section className="surface-card rounded-[1.75rem] border-emerald-200/70 p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700 shadow-sm">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Clave generada para {createdDevice.name}</h2>
                <p className="text-sm text-slate-500">
                  Copia estos valores en tu código. El DEVICE_KEY solo se muestra una vez por seguridad.
                </p>
              </div>
            </div>
            <Button variant="outline" className="rounded-2xl" onClick={copyGuide}>
              <Copy className="h-4 w-4" />
              Copiar credenciales de esta conexión
            </Button>
            <TemplateDownloadMenu device={createdDevice} deviceKey={createdDevice.ingestion.key} />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <CredentialCard label="BACKEND_URL" value={backendUrlForDevice(createdDevice)} description="Dirección pública del servidor backend." />
            <CredentialCard label="DEVICE_ID" value={createdDevice.id} description="Identifica este ESP32 o Raspberry Pi en la base de datos." />
            <CredentialCard label="DEVICE_KEY" value={createdDevice.ingestion.key} description="Clave privada para que el backend acepte lecturas de este dispositivo." />
            <CredentialCard label="ENDPOINT COMPLETO" value={createdEndpointForMode(createdDevice, connectionMode)} description="Ruta HTTPS final donde el ESP32 enviará los datos." />
          </div>

          <ConnectionGuide endpoint={createdEndpointForMode(createdDevice, connectionMode)} mode={connectionMode} />
        </section>
      )}

      {isLoading ? (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="surface-card h-48 animate-pulse rounded-[1.75rem]" />
          <div className="surface-card h-48 animate-pulse rounded-[1.75rem]" />
        </section>
      ) : (
        <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <article className="surface-card rounded-[1.75rem] p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Dispositivos registrados</p>
            <p className="mt-2 text-sm text-slate-600">
              Selecciona Panel solar o Estación meteorológica arriba para ver el endpoint correspondiente.
            </p>
            {devices.length ? (
              <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white/80">
                {devices.map((device) => (
                  <article key={device.id} className="px-4 py-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div>
                        <p className="font-black text-slate-950">{device.name}</p>
                        <p className="text-sm text-slate-500">
                          {device.type === "esp32" ? "ESP32" : device.type === "raspberry" ? "Raspberry Pi" : "Otro dispositivo"}
                          {" "}· Última lectura: {formatLastSeen(device.lastSeen)}
                        </p>
                      </div>
                      <span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${
                        device.status === "online"
                          ? "bg-emerald-50 text-emerald-700"
                          : device.status === "attention"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-rose-50 text-rose-700"
                      }`}>
                        {device.status === "online" ? "Conectado" : device.status === "attention" ? "Atención" : "Sin conexión"}
                      </span>
                    </div>
                    <div className="mt-4 grid gap-3 xl:grid-cols-3">
                      <CredentialCard compact label="BACKEND_URL" value={backendUrlForDevice(device)} description="Servidor público actual." />
                      <CredentialCard compact label="DEVICE_ID" value={device.id} description="Identificador del dispositivo." />
                      <CredentialCard compact label="ENDPOINT COMPLETO" value={endpointForMode(device, connectionMode)} description="URL final para enviar lecturas." />
                    </div>
                    <div className="mt-3 flex flex-col justify-end gap-2 sm:flex-row">
                      <Button
                        type="button"
                        variant="outline"
                        className="rounded-2xl border-rose-200 text-rose-700 hover:bg-rose-50"
                        disabled={deletingDeviceId === device.id}
                        onClick={() => setDeleteCandidate(device)}
                      >
                        <Trash2 className="h-4 w-4" />
                        {deletingDeviceId === device.id ? "Eliminando..." : "Eliminar"}
                      </Button>
                      <TemplateDownloadMenu device={device} />
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Aún no hay dispositivos registrados.</p>
            )}
          </article>

          <article className="surface-card rounded-[1.75rem] p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Clave de ingesta</p>
            <p className="mt-2 text-sm text-slate-600">
              BACKEND_URL es la dirección pública del servidor. DEVICE_ID identifica el dispositivo.
              DEVICE_KEY autoriza el envío de datos y solo aparece cuando registras un dispositivo nuevo.
            </p>
            <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/80 p-4 text-sm text-emerald-900">
              <div className="flex items-center gap-2 font-black">
                <PlugZap className="h-4 w-4" />
                {connectionMode === "solar" ? "Conectando panel solar" : "Conectando estación meteorológica"}
              </div>
              <p className="mt-2 leading-6">
                {connectionMode === "solar"
                  ? "Usa el endpoint solar para enviar generación y consumo."
                  : "Usa el endpoint meteorológico para enviar temperatura, humedad, irradiancia y viento."}
              </p>
            </div>
            {activeDevice ? (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 text-sm text-slate-600">
                <p className="font-bold text-slate-900">Último dispositivo creado o activo</p>
                <p className="mt-1">{activeDevice.name}</p>
                <p className="mt-3 break-all font-mono text-xs text-slate-700">{activeDevice.id}</p>
              </div>
            ) : null}
            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 text-sm leading-6 text-slate-600">
              <p>El ESP32 puede enviar datos desde cualquier red con Internet usando BACKEND_URL. Para HTTPS usa WiFiClientSecure.</p>
              <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3 font-mono text-[11px] leading-5 text-emerald-100">{`const char* BACKEND_URL = "${publicServerUrl()}";
const char* DEVICE_ID = "DEVICE_ID_GENERADO";
const char* DEVICE_KEY = "DEVICE_KEY_GENERADO";`}</pre>
            </div>
            {createdDevice ? (
              <div className="mt-4 flex flex-col gap-2">
                <Button variant="outline" className="rounded-2xl" onClick={copyGuide}>
                  <Copy className="h-4 w-4" />
                  Copiar credenciales de esta conexión
                </Button>
                <TemplateDownloadMenu device={createdDevice} deviceKey={createdDevice.ingestion.key} />
              </div>
            ) : (
              <Button className="mt-4 rounded-2xl" onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4" />
                Registrar dispositivo
              </Button>
            )}
          </article>
        </section>
      )}

      {deleteCandidate ? (
        <DeleteDeviceDialog
          device={deleteCandidate}
          isDeleting={deletingDeviceId === deleteCandidate.id}
          onCancel={() => setDeleteCandidate(null)}
          onConfirm={confirmDeleteDevice}
        />
      ) : null}
    </div>
  );
}

function DeleteDeviceDialog({
  device,
  isDeleting,
  onCancel,
  onConfirm,
}: {
  device: Device;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-device-title"
        className="w-full max-w-md rounded-[1.75rem] border border-rose-100 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-rose-50 p-3 text-rose-700">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-device-title" className="text-lg font-black text-slate-950">Eliminar dispositivo</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              "{device.name}" dejará de aparecer en tu cuenta. Las lecturas guardadas se conservan.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">DEVICE_ID</p>
          <p className="mt-2 break-all font-mono text-xs text-slate-800">{device.id}</p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" className="rounded-2xl" disabled={isDeleting} onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            type="button"
            className="rounded-2xl bg-rose-600 text-white hover:bg-rose-700"
            disabled={isDeleting}
            onClick={onConfirm}
          >
            <Trash2 className="h-4 w-4" />
            {isDeleting ? "Eliminando..." : "Sí, eliminar"}
          </Button>
        </div>
      </section>
    </div>
  );
}

function ConnectionModeSelector({
  value,
  onChange,
}: {
  value: ConnectionMode;
  onChange: (value: ConnectionMode) => void;
}) {
  return (
    <section className="surface-card rounded-[1.75rem] p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Tipo de conexión</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant={value === "solar" ? "default" : "outline"}
          className="rounded-2xl"
          onClick={() => onChange("solar")}
          aria-pressed={value === "solar"}
        >
          <SunMedium className="h-4 w-4" />
          Panel solar
        </Button>
        <Button
          type="button"
          variant={value === "weather" ? "default" : "outline"}
          className="rounded-2xl"
          onClick={() => onChange("weather")}
          aria-pressed={value === "weather"}
        >
          <CloudSun className="h-4 w-4" />
          Estación meteorológica
        </Button>
      </div>
    </section>
  );
}

function TemplateDownloadMenu({ device, deviceKey }: { device: Device | CreatedDevice; deviceKey?: string }) {
  return (
    <details className="group relative w-full sm:w-auto">
      <summary className="inline-flex h-9 w-full cursor-pointer list-none items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 sm:w-auto [&::-webkit-details-marker]:hidden">
        <Download className="h-4 w-4" />
        Descargar código
        <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
        <TemplateOption device={device} deviceKey={deviceKey} template="esp32-solar" label="ESP32 panel solar" />
        <TemplateOption device={device} deviceKey={deviceKey} template="esp32-weather" label="ESP32 meteorología" />
        <TemplateOption device={device} deviceKey={deviceKey} template="raspberry-solar" label="Raspberry Pi panel solar" />
        <TemplateOption device={device} deviceKey={deviceKey} template="raspberry-weather" label="Raspberry Pi meteorología" />
      </div>
    </details>
  );
}

function TemplateOption({
  device,
  deviceKey,
  template,
  label,
}: {
  device: Device | CreatedDevice;
  deviceKey?: string;
  template: DeviceTemplateType;
  label: string;
}) {
  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-800"
      onClick={() => downloadDeviceTemplate(device, template, deviceKey)}
    >
      <Download className="h-4 w-4" />
      {label}
    </button>
  );
}

function ConnectionGuide({ endpoint, mode, compact = false }: { endpoint: string; mode: ConnectionMode; compact?: boolean }) {
  const isSolar = mode === "solar";

  return (
    <div className={compact ? "mt-3" : "mt-5"}>
      <ConnectionEndpointCard
        icon={isSolar ? <SunMedium className="h-4 w-4" /> : <CloudSun className="h-4 w-4" />}
        title={isSolar ? "Conexión de panel solar" : "Conexión de estación meteorológica"}
        endpoint={endpoint}
        description={isSolar ? "Datos requeridos: generación y consumo." : "Datos requeridos: temperatura, humedad, irradiancia y viento."}
      />
    </div>
  );
}

function ConnectionEndpointCard({ icon, title, endpoint, description }: { icon: ReactNode; title: string; endpoint: string; description: string }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white/90 p-3 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-500">
        <span className="text-emerald-700">{icon}</span>
        {title}
      </div>
      <p className="mt-2 break-all rounded-xl bg-slate-950 px-3 py-2 font-mono text-[11px] leading-5 text-emerald-200">
        POST {endpoint}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-500">{description}</p>
    </article>
  );
}

function buildDeviceCredentials(device: CreatedDevice, mode: ConnectionMode) {
  const endpoint = createdEndpointForMode(device, mode);
  const backendUrl = backendUrlForDevice(device);

  return `BACKEND_URL=${backendUrl}
DEVICE_ID=${device.id}
DEVICE_KEY=${device.ingestion.key}
HEADER=${device.ingestion.header}
ENDPOINT_COMPLETO=${endpoint}`;
}

function formatLastSeen(value: string | null) {
  return value ? new Date(value).toLocaleString("es-EC") : "Sin lecturas";
}

function endpointForMode(device: Device, mode: ConnectionMode) {
  const backendUrl = backendUrlForDevice(device);
  const solarPath = `/api/ingestion/devices/${device.id}/readings`;
  const weatherPath = `/api/ingestion/devices/${device.id}/weather-readings`;
  const path = mode === "solar" ? solarPath : weatherPath;

  if (backendUrl) return `${backendUrl}${path}`;

  if (mode === "solar") {
    return device.endpoints?.solar || solarPath;
  }

  return device.endpoints?.weather || weatherPath;
}

function createdEndpointForMode(device: CreatedDevice, mode: ConnectionMode) {
  return endpointForMode(device, mode);
}

function backendUrlForDevice(device?: Device | CreatedDevice | null) {
  const configuredUrl = api.config.baseUrl.replace(/\/api\/?$/, "");
  if (configuredUrl) return configuredUrl;

  const explicitUrl = device && "ingestion" in device
    ? device.ingestion.backendUrl || device.backendUrl
    : device?.backendUrl;

  if (explicitUrl) return explicitUrl;
  return "";
}

type DeviceTemplateType = "esp32-solar" | "esp32-weather" | "raspberry-solar" | "raspberry-weather";

function downloadDeviceTemplate(device: Device | CreatedDevice, template: DeviceTemplateType, deviceKey?: string) {
  const backendUrl = backendUrlForDevice(device);
  const key = deviceKey || "PEGA_AQUI_TU_DEVICE_KEY";
  const file = buildDeviceTemplateFile(template, {
    backendUrl,
    deviceId: device.id,
    deviceKey: key,
  });

  const blob = new Blob([file.content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  if (!deviceKey) {
    toast.info("Plantilla descargada. Pega tu DEVICE_KEY antes de cargarla al equipo.");
  } else {
    toast.success("Código descargado con las credenciales generadas.");
  }
}

function buildDeviceTemplateFile(
  template: DeviceTemplateType,
  values: { backendUrl: string; deviceId: string; deviceKey: string },
) {
  const builders: Record<DeviceTemplateType, () => { name: string; content: string }> = {
    "esp32-solar": () => ({
      name: "solar_monitor_esp32_panel_solar.ino",
      content: buildEsp32SolarTemplate(values),
    }),
    "esp32-weather": () => ({
      name: "solar_monitor_esp32_meteorologia.ino",
      content: buildEsp32WeatherTemplate(values),
    }),
    "raspberry-solar": () => ({
      name: "solar_monitor_raspberry_panel_solar.py",
      content: buildRaspberrySolarTemplate(values),
    }),
    "raspberry-weather": () => ({
      name: "solar_monitor_raspberry_meteorologia.py",
      content: buildRaspberryWeatherTemplate(values),
    }),
  };

  return builders[template]();
}

function buildEsp32SolarTemplate({ backendUrl, deviceId, deviceKey }: { backendUrl: string; deviceId: string; deviceKey: string }) {
  return `#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

const char* WIFI_SSID = "TU_WIFI";
const char* WIFI_PASS = "TU_PASSWORD";

const char* API_BASE_URL = "${backendUrl}";
const char* DEVICE_ID = "${deviceId}";
const char* DEVICE_KEY = "${deviceKey}";

const unsigned long SEND_INTERVAL_MS = 5000;
unsigned long lastSend = 0;

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Conectando WiFi");
  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 20000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
}

float readGenerationVoltage() {
  // TODO: Reemplaza con la lectura real del sensor o inversor.
  return 0.0;
}

float readGenerationCurrent() {
  // TODO: Reemplaza con la lectura real del sensor o inversor.
  return 0.0;
}

float readGenerationPower() {
  return readGenerationVoltage() * readGenerationCurrent();
}

float readGenerationEnergy() {
  // TODO: Reemplaza con energía acumulada real si tu equipo la mide.
  return 0.0;
}

float readConsumptionVoltage() {
  // TODO: Reemplaza con la lectura real del sensor o medidor.
  return 0.0;
}

float readConsumptionCurrent() {
  // TODO: Reemplaza con la lectura real del sensor o medidor.
  return 0.0;
}

float readConsumptionPower() {
  return readConsumptionVoltage() * readConsumptionCurrent();
}

float readConsumptionEnergy() {
  // TODO: Reemplaza con energía acumulada real si tu equipo la mide.
  return 0.0;
}

bool sendSolarReading() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (WiFi.status() != WL_CONNECTED) return false;

  float generationVoltage = readGenerationVoltage();
  float generationCurrent = readGenerationCurrent();
  float generationPower = readGenerationPower();
  float generationEnergyWh = readGenerationEnergy();
  float consumptionVoltage = readConsumptionVoltage();
  float consumptionCurrent = readConsumptionCurrent();
  float consumptionPower = readConsumptionPower();
  float consumptionEnergyWh = readConsumptionEnergy();

  String url = String(API_BASE_URL) + "/api/ingestion/devices/" + DEVICE_ID + "/readings";
  String payload = "{";
  payload += "\\"generation\\":{";
  payload += "\\"voltage\\":" + String(generationVoltage, 2) + ",";
  payload += "\\"current\\":" + String(generationCurrent, 2) + ",";
  payload += "\\"power\\":" + String(generationPower, 2) + ",";
  payload += "\\"energy\\":" + String(generationEnergyWh, 3);
  payload += "},";
  payload += "\\"consumption\\":{";
  payload += "\\"voltage\\":" + String(consumptionVoltage, 2) + ",";
  payload += "\\"current\\":" + String(consumptionCurrent, 2) + ",";
  payload += "\\"power\\":" + String(consumptionPower, 2) + ",";
  payload += "\\"energy\\":" + String(consumptionEnergyWh, 3);
  payload += "}}";

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.setTimeout(15000);
  if (!http.begin(client, url)) return false;
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-key", DEVICE_KEY);
  int statusCode = http.POST(payload);
  Serial.print("POST solar -> ");
  Serial.println(statusCode);
  Serial.println(http.getString());
  http.end();
  return statusCode >= 200 && statusCode < 300;
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  connectWiFi();
}

void loop() {
  if (millis() - lastSend >= SEND_INTERVAL_MS) {
    lastSend = millis();
    sendSolarReading();
  }
}
`;
}

function buildEsp32WeatherTemplate({ backendUrl, deviceId, deviceKey }: { backendUrl: string; deviceId: string; deviceKey: string }) {
  return `#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>

const char* WIFI_SSID = "TU_WIFI";
const char* WIFI_PASS = "TU_PASSWORD";

const char* API_BASE_URL = "${backendUrl}";
const char* DEVICE_ID = "${deviceId}";
const char* DEVICE_KEY = "${deviceKey}";

const unsigned long SEND_INTERVAL_MS = 5000;
unsigned long lastSend = 0;

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Conectando WiFi");
  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 20000) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
}

float readTemperatureC() {
  // TODO: Reemplaza con la lectura real del sensor de temperatura.
  return 0.0;
}

float readHumidityPct() {
  // TODO: Reemplaza con la lectura real del sensor de humedad.
  return 0.0;
}

float readIrradianceWm2() {
  // TODO: Reemplaza con la lectura real del piranómetro o sensor solar.
  return 0.0;
}

float readWindSpeedMs() {
  // TODO: Reemplaza con la lectura real del anemómetro.
  return 0.0;
}

float readWindDirectionDeg() {
  // TODO: Reemplaza con la lectura real de dirección del viento.
  return 0.0;
}

float readPressureHpa() {
  // TODO: Reemplaza con la lectura real del barómetro si existe.
  return 0.0;
}

float readRainfallMm() {
  // TODO: Reemplaza con la lectura real del pluviómetro si existe.
  return 0.0;
}

bool sendWeatherReading() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (WiFi.status() != WL_CONNECTED) return false;

  float temperatureC = readTemperatureC();
  float humidityPct = readHumidityPct();
  float irradianceWm2 = readIrradianceWm2();
  float windSpeedMs = readWindSpeedMs();
  float windDirectionDeg = readWindDirectionDeg();
  float pressureHpa = readPressureHpa();
  float rainfallMm = readRainfallMm();

  String url = String(API_BASE_URL) + "/api/ingestion/devices/" + DEVICE_ID + "/weather-readings";
  String payload = "{";
  payload += "\\"temperatureC\\":" + String(temperatureC, 2) + ",";
  payload += "\\"humidityPct\\":" + String(humidityPct, 2) + ",";
  payload += "\\"irradianceWm2\\":" + String(irradianceWm2, 2) + ",";
  payload += "\\"windSpeedMs\\":" + String(windSpeedMs, 2) + ",";
  payload += "\\"windDirectionDeg\\":" + String(windDirectionDeg, 2) + ",";
  payload += "\\"pressureHpa\\":" + String(pressureHpa, 2) + ",";
  payload += "\\"rainfallMm\\":" + String(rainfallMm, 2);
  payload += "}";

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.setTimeout(15000);
  if (!http.begin(client, url)) return false;
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-key", DEVICE_KEY);
  int statusCode = http.POST(payload);
  Serial.print("POST meteo -> ");
  Serial.println(statusCode);
  Serial.println(http.getString());
  http.end();
  return statusCode >= 200 && statusCode < 300;
}

void setup() {
  Serial.begin(115200);
  delay(1000);
  connectWiFi();
}

void loop() {
  if (millis() - lastSend >= SEND_INTERVAL_MS) {
    lastSend = millis();
    sendWeatherReading();
  }
}
`;
}

function buildRaspberrySolarTemplate({ backendUrl, deviceId, deviceKey }: { backendUrl: string; deviceId: string; deviceKey: string }) {
  return `import time
import requests

API_BASE_URL = "${backendUrl}"
DEVICE_ID = "${deviceId}"
DEVICE_KEY = "${deviceKey}"
SEND_INTERVAL_SECONDS = 5

def read_generation_voltage():
    # TODO: Reemplaza con la lectura real del sensor o inversor.
    return 0.0

def read_generation_current():
    # TODO: Reemplaza con la lectura real del sensor o inversor.
    return 0.0

def read_generation_power():
    return read_generation_voltage() * read_generation_current()

def read_generation_energy():
    # TODO: Reemplaza con energía acumulada real si tu equipo la mide.
    return 0.0

def read_consumption_voltage():
    # TODO: Reemplaza con la lectura real del sensor o medidor.
    return 0.0

def read_consumption_current():
    # TODO: Reemplaza con la lectura real del sensor o medidor.
    return 0.0

def read_consumption_power():
    return read_consumption_voltage() * read_consumption_current()

def read_consumption_energy():
    # TODO: Reemplaza con energía acumulada real si tu equipo la mide.
    return 0.0

while True:
    generation_voltage = read_generation_voltage()
    generation_current = read_generation_current()
    generation_power = read_generation_power()
    generation_energy = read_generation_energy()
    consumption_voltage = read_consumption_voltage()
    consumption_current = read_consumption_current()
    consumption_power = read_consumption_power()
    consumption_energy = read_consumption_energy()

    payload = {
        "generation": {
            "voltage": generation_voltage,
            "current": generation_current,
            "power": generation_power,
            "energy": generation_energy,
        },
        "consumption": {
            "voltage": consumption_voltage,
            "current": consumption_current,
            "power": consumption_power,
            "energy": consumption_energy,
        },
    }

    url = API_BASE_URL + "/api/ingestion/devices/" + DEVICE_ID + "/readings"
    response = requests.post(url, json=payload, headers={"x-device-key": DEVICE_KEY}, timeout=15)
    print("POST solar ->", response.status_code, response.text)
    time.sleep(SEND_INTERVAL_SECONDS)
`;
}

function buildRaspberryWeatherTemplate({ backendUrl, deviceId, deviceKey }: { backendUrl: string; deviceId: string; deviceKey: string }) {
  return `import time
import requests

API_BASE_URL = "${backendUrl}"
DEVICE_ID = "${deviceId}"
DEVICE_KEY = "${deviceKey}"
SEND_INTERVAL_SECONDS = 5

def read_temperature_c():
    # TODO: Reemplaza con la lectura real del sensor de temperatura.
    return 0.0

def read_humidity_pct():
    # TODO: Reemplaza con la lectura real del sensor de humedad.
    return 0.0

def read_irradiance_wm2():
    # TODO: Reemplaza con la lectura real del piranómetro o sensor solar.
    return 0.0

def read_wind_speed_ms():
    # TODO: Reemplaza con la lectura real del anemómetro.
    return 0.0

def read_wind_direction_deg():
    # TODO: Reemplaza con la lectura real de dirección del viento.
    return 0.0

def read_pressure_hpa():
    # TODO: Reemplaza con la lectura real del barómetro si existe.
    return 0.0

def read_rainfall_mm():
    # TODO: Reemplaza con la lectura real del pluviómetro si existe.
    return 0.0

while True:
    payload = {
        "temperatureC": read_temperature_c(),
        "humidityPct": read_humidity_pct(),
        "irradianceWm2": read_irradiance_wm2(),
        "windSpeedMs": read_wind_speed_ms(),
        "windDirectionDeg": read_wind_direction_deg(),
        "pressureHpa": read_pressure_hpa(),
        "rainfallMm": read_rainfall_mm(),
    }

    url = API_BASE_URL + "/api/ingestion/devices/" + DEVICE_ID + "/weather-readings"
    response = requests.post(url, json=payload, headers={"x-device-key": DEVICE_KEY}, timeout=15)
    print("POST meteo ->", response.status_code, response.text)
    time.sleep(SEND_INTERVAL_SECONDS)
`;
}

async function copyValue(label: string, value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copiado`);
  } catch {
    toast.error(`No se pudo copiar ${label}. Intenta copiarlo manualmente.`);
  }
}

function CredentialCard({
  label,
  value,
  description,
  compact = false,
}: {
  label: string;
  value: string;
  description: string;
  compact?: boolean;
}) {
  const displayValue = value || "No configurado";

  return (
    <article className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${compact ? "p-3" : "p-4"}`}>
      <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-700">{label}</p>
      <p className={`mt-3 break-all rounded-xl bg-slate-950 px-3 py-2 font-mono text-emerald-100 ${compact ? "text-[11px] leading-5" : "text-sm"}`}>
        {displayValue}
      </p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-500">{description}</p>
        <Button type="button" variant="outline" size="sm" className="rounded-xl" onClick={() => copyValue(label, displayValue)}>
          <Copy className="h-3.5 w-3.5" />
          Copiar
        </Button>
      </div>
    </article>
  );
}
