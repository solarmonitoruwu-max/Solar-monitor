import { useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChartArea,
  ChartNoAxesColumn,
  CheckCircle2,
  CloudSun,
  PlugZap,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";
import { WeatherChart, WeatherChartMetric } from "@/components/charts/WeatherChart";
import { Button } from "@/components/ui/button";
import { useWeatherDashboard } from "@/hooks/useWeatherDashboard";
import { ChartGranularity, DashboardRangeFilter } from "@/types";

const rangeOptions: Array<{ value: DashboardRangeFilter; label: string }> = [
  { value: "today", label: "Hoy" },
  { value: "24h", label: "24 horas" },
  { value: "7d", label: "7 días" },
  { value: "30d", label: "30 días" },
];

const granularityOptions: Array<{ value: ChartGranularity; label: string }> = [
  { value: "minute", label: "Minutos" },
  { value: "hour", label: "Horas" },
  { value: "day", label: "Días" },
  { value: "month", label: "Meses" },
];

const metricOptions: Array<{ value: WeatherChartMetric; label: string }> = [
  { value: "temperatureC", label: "Temperatura" },
  { value: "humidityPct", label: "Humedad" },
  { value: "irradianceWm2", label: "Irradiancia" },
  { value: "windSpeedMs", label: "Viento" },
];

export function WeatherStationPage() {
  const [range, setRange] = useState<DashboardRangeFilter>("24h");
  const [granularity, setGranularity] = useState<ChartGranularity>("hour");
  const [metric, setMetric] = useState<WeatherChartMetric>("temperatureC");
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const { data, error, isLoading, isValidating, mutate } = useWeatherDashboard(range, granularity);

  if (isLoading && !data) return <WeatherSkeleton />;

  if (error && !data) {
    return (
      <WeatherMessage
        title="No se pudo consultar meteorología"
        description="No pudimos cargar tus datos. Revisa tu conexión a Internet y vuelve a intentarlo en unos momentos."
        action={<Button onClick={() => mutate()}><RefreshCw />Reintentar</Button>}
      />
    );
  }

  const metrics = data?.metrics ?? {
    temperatureC: null,
    humidityPct: null,
    irradianceWm2: null,
    windSpeedMs: null,
  };
  const health = data?.health;
  const connection = getWeatherConnectionStatus(health);
  const lastSync = health?.lastSync ? new Date(health.lastSync).toLocaleString("es-EC") : "Sin lecturas";
  const hasSelectedMetric = Boolean(data?.chart.some((point) => point[metric] !== null));

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <WeatherMetricCard
          label="Temperatura"
          value={formatMetric(metrics.temperatureC, "°C")}
          tone="amber"
          description="Variable ambiental registrada por la estación."
        />
        <WeatherMetricCard
          label="Humedad"
          value={formatMetric(metrics.humidityPct, "%")}
          tone="blue"
          description="Humedad relativa del entorno monitoreado."
        />
        <WeatherMetricCard
          label="Irradiancia solar"
          value={formatMetric(metrics.irradianceWm2, "W/m²")}
          tone="emerald"
          description="Radiación disponible para comparar con generación."
        />
        <WeatherMetricCard
          label="Velocidad del viento"
          value={formatMetric(metrics.windSpeedMs, "m/s")}
          tone="slate"
          description="Condiciones externas del sistema fotovoltaico."
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <article className="surface-card rounded-[1.75rem] p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div>
              <h1 className="text-lg font-black text-slate-950">Monitoreo meteorológico</h1>
              <p className="mt-1 text-sm text-slate-500">Variables ambientales registradas por los dispositivos IoT.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex rounded-2xl border border-slate-200 bg-white p-1">
                <Button
                  size="sm"
                  variant={chartType === "area" ? "default" : "ghost"}
                  className="rounded-xl"
                  onClick={() => setChartType("area")}
                  aria-pressed={chartType === "area"}
                >
                  <ChartArea />
                  Area
                </Button>
                <Button
                  size="sm"
                  variant={chartType === "bar" ? "default" : "ghost"}
                  className="rounded-xl"
                  onClick={() => setChartType("bar")}
                  aria-pressed={chartType === "bar"}
                >
                  <ChartNoAxesColumn />
                  Barras
                </Button>
              </div>
              <Button variant="outline" className="rounded-2xl" onClick={() => mutate()} disabled={isValidating}>
                <RefreshCw className={isValidating ? "animate-spin" : ""} />
                Actualizar
              </Button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 border-y border-slate-200 py-4 lg:grid-cols-2">
            <Filter
              label="Granularidad"
              options={granularityOptions}
              value={granularity}
              onChange={(value) => setGranularity(value as ChartGranularity)}
            />
            <Filter
              label="Rango"
              options={rangeOptions}
              value={range}
              onChange={(value) => setRange(value as DashboardRangeFilter)}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {metricOptions.map((option) => (
              <Button
                key={option.value}
                size="sm"
                variant={metric === option.value ? "default" : "outline"}
                className="rounded-full"
                aria-pressed={metric === option.value}
                onClick={() => setMetric(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>

          <div className="mt-5">
            {data?.chart.length && hasSelectedMetric ? (
              <WeatherChart data={data.chart} metric={metric} granularity={granularity} chartType={chartType} />
            ) : (
              <div className="flex min-h-[360px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
                <CloudSun className="h-9 w-9 text-slate-400" />
                <h2 className="mt-4 text-lg font-black text-slate-950">Sin datos en el rango seleccionado</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Registra un dispositivo y envía mediciones meteorológicas para comenzar a visualizar el clima.
                </p>
              </div>
            )}
          </div>
        </article>

        <aside className="space-y-4">
          <article className="surface-card rounded-[1.75rem] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Conexión HTTP meteorológica</p>
            <div className="mt-3 flex items-center gap-3">
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${connection.iconTone}`}>
                {connection.status === "online" ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : connection.status === "offline" ? (
                  <TriangleAlert className="h-5 w-5" />
                ) : (
                  <PlugZap className="h-5 w-5" />
                )}
              </span>
              <div>
                <p className={`font-black ${connection.textTone}`}>{connection.title}</p>
                <p className="text-xs text-slate-500">{connection.subtitle}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">{connection.description}</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Dispositivo</dt>
                <dd className="font-bold text-slate-900">{health?.deviceName ?? "Sin dispositivo con lecturas"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Última lectura</dt>
                <dd className="font-bold text-slate-900">{lastSync}</dd>
              </div>
            </dl>
          </article>

          <article className="surface-card rounded-[1.75rem] p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Estado de la estación</p>
            <div className="mt-3 flex items-center gap-3">
              <span className={`h-3 w-3 rounded-full ${health?.status === "online" ? "bg-emerald-500" : health?.status === "offline" ? "bg-rose-500" : "bg-slate-300"}`} />
              <p className="font-black text-slate-950">
                {health?.status === "online" ? "En línea" : health?.status === "offline" ? "Sin conexión" : "Sin configurar"}
              </p>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Dispositivo</dt>
                <dd className="font-bold text-slate-900">{health?.deviceName ?? "Sin dispositivo con lecturas"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Última lectura</dt>
                <dd className="font-bold text-slate-900">{lastSync}</dd>
              </div>
            </dl>
          </article>

        </aside>
      </section>
    </div>
  );
}

function WeatherMetricCard({
  label,
  value,
  tone,
  description,
}: {
  label: string;
  value: string;
  tone: "amber" | "blue" | "emerald" | "slate";
  description: string;
}) {
  const tones = {
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    emerald: "bg-emerald-50 text-emerald-700",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <article className="surface-card rounded-[1.75rem] p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`mt-2 inline-flex max-w-full items-center rounded-xl px-3 py-1.5 text-2xl font-black ${tones[tone]}`}>
        {value}
      </p>
      <p className="mt-3 text-sm leading-6 text-slate-500">{description}</p>
    </article>
  );
}

function Filter({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
        <CalendarDays className="h-4 w-4" />
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Button
            key={option.value}
            size="sm"
            variant={option.value === value ? "default" : "outline"}
            className="rounded-full"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function formatMetric(value: number | null, unit: string) {
  return value === null ? "Sin datos" : `${Number(value).toFixed(2)} ${unit}`;
}

function getWeatherConnectionStatus(health: {
  status: "online" | "offline" | "empty";
  lastSync: string | null;
  deviceName: string | null;
} | undefined) {
  if (health?.status === "online") {
    return {
      status: "online",
      title: "Conectado",
      subtitle: "Recibiendo lecturas",
      description: "La estación meteorológica ya envió datos por HTTP y el backend los aceptó correctamente.",
      iconTone: "bg-emerald-50 text-emerald-700",
      textTone: "text-emerald-700",
    };
  }

  if (health?.status === "offline") {
    return {
      status: "offline",
      title: "Sin conexión",
      subtitle: "Lecturas detenidas",
      description: "Existe una estación registrada, pero no se reciben lecturas recientes desde el endpoint meteorológico.",
      iconTone: "bg-rose-50 text-rose-700",
      textTone: "text-rose-700",
    };
  }

  return {
    status: "empty",
    title: "Esperando conexión",
    subtitle: "Sin lecturas todavía",
    description: "Cuando el ESP32 o Raspberry Pi envíe una lectura meteorológica válida, esta tarjeta confirmará la conexión.",
    iconTone: "bg-slate-100 text-slate-600",
    textTone: "text-slate-950",
  };
}

function WeatherMessage({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl items-center">
      <div className="surface-card w-full rounded-[2rem] p-8 text-center">
        <CloudSun className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-4 text-xl font-black">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{description}</p>
        <div className="mt-5 flex justify-center">{action}</div>
      </div>
    </div>
  );
}

function WeatherSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="surface-card h-40 animate-pulse rounded-[1.75rem]" />
        ))}
      </section>
      <div className="surface-card h-[560px] animate-pulse rounded-[1.75rem]" />
    </div>
  );
}
