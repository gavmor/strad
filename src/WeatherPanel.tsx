import {h} from "preact"
import {useCallback, useState} from "preact/hooks"
import {keepPreviousData, useQuery} from "@tanstack/react-query"
import {WeatherChart} from "./WeatherChart"
import {fetchWeather, Observation, Region} from "./weather"

const noData: Observation[] = []

export function WeatherPanel({region}: {region: Region}) {
  const regionKey = `${region.latitude},${region.longitude}`
  const [failedRegion, setFailedRegion] = useState<string | null>(null)
  const chartError = useCallback(() => setFailedRegion(regionKey), [regionKey])
  const weather = useQuery({
    queryKey: ["weather", region.latitude, region.longitude],
    queryFn: ({signal}) => fetchWeather(region, signal),
    staleTime: Infinity,
    retry: false,
    placeholderData: keepPreviousData,
  })
  const chartFailed = failedRegion === regionKey
  const loading = weather.isPending || weather.isPlaceholderData
  const errorMessage = chartFailed ? "Could not render the chart" : weather.error?.message || "Could not load weather data"

  return <section class="visualization" aria-label="Monthly temperature distributions" aria-busy={loading}>
    {loading && <div class="status" role="status">Gathering the weather history…<small>{weather.data ? "Showing the previous location" : "Animated illustration · not weather data"}</small></div>}
    {chartFailed || weather.isError
      ? <div class="status error" role="alert">{errorMessage}. Please try again later.</div>
      : <WeatherChart data={weather.data ?? noData} loading={!weather.data && loading} onError={chartError} />}
  </section>
}
