import {z} from "zod"

const weatherResponse = z.object({
  daily: z.object({
    time: z.array(z.iso.date()),
    temperature_2m_mean: z.array(z.number().nullable()),
  }).refine(daily => daily.time.length === daily.temperature_2m_mean.length),
})

export const regions = [
  {name: "London, UK", latitude: 51.5072, longitude: -0.1276},
  {name: "New York, USA", latitude: 40.7128, longitude: -74.006},
  {name: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503},
  {name: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093},
  {name: "Cape Town, South Africa", latitude: -33.9249, longitude: 18.4241},
]
export const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
// Global air-temperature range; the fixed bandwidth bounds a Gaussian density below 0.2.
export const temperatureDomain: [number, number] = [-90, 60]
export const densityBandwidth = 2
export const densityLimit = 0.2
export type Region = typeof regions[number]
export type Observation = {month: string; temperature: number}

export async function fetchWeather(region: typeof regions[number], signal: AbortSignal): Promise<Observation[]> {
  const params = new URLSearchParams({latitude: String(region.latitude), longitude: String(region.longitude), start_date: "2015-01-01", end_date: "2024-12-31", daily: "temperature_2m_mean", timezone: "auto"})
  const response = await fetch(`https://archive-api.open-meteo.com/v1/archive?${params}`, {signal})
  if (!response.ok) throw new Error(`Weather service returned ${response.status}`)
  return parseWeather(await response.json())
}

export function parseWeather(payload: unknown): Observation[] {
  const result = weatherResponse.safeParse(payload)
  if (!result.success) throw new Error("Weather data is unavailable")
  const daily = result.data.daily
  const observations: Observation[] = daily.time.flatMap((date, i) => {
    const temperature = daily.temperature_2m_mean[i]
    return temperature !== null ? [{month: months[Number(date.slice(5, 7)) - 1], temperature}] : []
  })
  if (!observations.length) throw new Error("No temperature observations were returned")
  return observations
}
