import useSWR from "swr";
import { api } from "@/services/api";
import { ChartGranularity, DashboardRangeFilter } from "@/types";

export function useWeatherDashboard(
  range: DashboardRangeFilter = "24h",
  granularity: ChartGranularity = "hour",
) {
  return useSWR(
    ["weather-dashboard", range, granularity],
    ([, selectedRange, selectedGranularity]: readonly [string, DashboardRangeFilter, ChartGranularity]) =>
      api.getWeatherDashboard({ range: selectedRange, granularity: selectedGranularity }),
    {
      refreshInterval: 30_000,
      revalidateOnFocus: true,
      keepPreviousData: true,
    },
  );
}
