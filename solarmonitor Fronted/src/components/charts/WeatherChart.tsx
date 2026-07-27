import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartGranularity, WeatherPoint } from "@/types";

export type WeatherChartMetric = "temperatureC" | "humidityPct" | "irradianceWm2" | "windSpeedMs";

const metricConfig: Record<WeatherChartMetric, { label: string; unit: string; color: string; gradient: string }> = {
  temperatureC: { label: "Temperatura", unit: "°C", color: "#f59e0b", gradient: "weather-temperature" },
  humidityPct: { label: "Humedad", unit: "%", color: "#0ea5e9", gradient: "weather-humidity" },
  irradianceWm2: { label: "Irradiancia", unit: "W/m²", color: "#10b981", gradient: "weather-irradiance" },
  windSpeedMs: { label: "Viento", unit: "m/s", color: "#6366f1", gradient: "weather-wind" },
};

export function WeatherChart({
  data,
  metric,
  granularity,
  chartType,
}: {
  data: WeatherPoint[];
  metric: WeatherChartMetric;
  granularity: ChartGranularity;
  chartType: "area" | "bar";
}) {
  const config = metricConfig[metric];
  return (
    <div className="h-[360px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 12, right: 12, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id={config.gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={config.color} stopOpacity={0.38} />
              <stop offset="95%" stopColor={config.color} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(value) => formatAxisDate(value, granularity)}
            stroke="#64748b"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            minTickGap={28}
            tickMargin={10}
          />
          <YAxis
            stroke="#64748b"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `${Number(value).toFixed(metric === "humidityPct" ? 0 : 1)} ${config.unit}`}
            width={72}
            domain={["auto", "auto"]}
          />
          <Tooltip
            labelFormatter={(value) => new Date(String(value)).toLocaleString("es-EC")}
            formatter={(value) => [`${Number(value).toFixed(2)} ${config.unit}`, config.label]}
            contentStyle={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14 }}
          />
          {chartType === "area" ? (
            <Area
              type="monotone"
              name={config.label}
              dataKey={metric}
              stroke={config.color}
              strokeWidth={3}
              fill={`url(#${config.gradient})`}
              connectNulls={false}
            />
          ) : (
            <Bar name={config.label} dataKey={metric} fill={config.color} radius={[5, 5, 0, 0]} maxBarSize={42} />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function formatAxisDate(value: string, granularity: ChartGranularity) {
  const date = new Date(value);
  if (granularity === "minute" || granularity === "hour") {
    return date.toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
  }
  if (granularity === "day") {
    return date.toLocaleDateString("es-EC", { day: "2-digit", month: "short" });
  }
  return date.toLocaleDateString("es-EC", { month: "short", year: "2-digit" });
}
