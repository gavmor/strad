import {h} from "preact"
import {useCallback, useEffect, useRef, useState} from "preact/hooks"
import {useQuery} from "@tanstack/react-query"
import {WeatherChart} from "./WeatherChart"
import {fetchWeather, Observation, regions} from "./weather"
import "./app.css"

const noData: Observation[] = []

export function App() {
  const [region, setRegion] = useState(regions[0])
  const [customRegion, setCustomRegion] = useState<typeof regions[number] | null>(null)
  const [chartFailed, setChartFailed] = useState(false)
  const [locationMessage, setLocationMessage] = useState("")
  const [locating, setLocating] = useState(false)
  const locationRequest = useRef(0)
  const chartError = useCallback(() => setChartFailed(true), [])
  const weather = useQuery({
    queryKey: ["weather", region.latitude, region.longitude],
    queryFn: ({signal}) => fetchWeather(region, signal),
    staleTime: Infinity,
    retry: false,
  })

  useEffect(() => () => {locationRequest.current++}, [])

  function selectRegion(index: number) {
    locationRequest.current++
    setLocating(false)
    setLocationMessage("")
    const selected = index === -1 ? customRegion : regions[index]
    if (selected) {
      setChartFailed(false)
      setRegion(selected)
    }
  }

  function useLocation() {
    const request = ++locationRequest.current
    setLocationMessage("")
    if (!navigator.geolocation) {
      setLocationMessage("Location is not available in this browser.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(position => {
      if (request !== locationRequest.current) return
      const selected = {name: "Your location", latitude: position.coords.latitude, longitude: position.coords.longitude}
      setCustomRegion(selected)
      setChartFailed(false)
      setRegion(selected)
      setLocating(false)
    }, error => {
      if (request !== locationRequest.current) return
      setLocating(false)
      setLocationMessage(error.code === error.PERMISSION_DENIED ? "Location permission was denied." : "Could not determine your location.")
    }, {timeout: 15000, maximumAge: 300000})
  }

  const loading = weather.isPending
  const errorMessage = chartFailed ? "Could not render the chart" : weather.error?.message || "Could not load weather data"
  const selectedIndex = region === customRegion ? -1 : regions.indexOf(region)
  return <main>
    <header><div class="brand"><span class="brand-mark">∿</span><span>strad<span class="brand-dot">.</span></span></div><span class="header-note">A WEATHER ATLAS</span></header>
    <section class="chart-heading"><div><div class="eyebrow">THE SHAPE OF WEATHER <span> / </span> 2015—2024</div><h1>Every day has a story.</h1><p>Ten years of daily temperatures, illustrated by month.</p></div><div class="region-controls"><label>EXPLORE A REGION<select value={selectedIndex} onChange={event => selectRegion(Number(event.currentTarget.value))}>{regions.map((item, index) => <option value={index}>{item.name}</option>)}{customRegion && <option value={-1}>Your location</option>}</select></label><button type="button" onClick={useLocation} disabled={locating}>{locating ? "Finding location…" : "Use my location"}</button>{locationMessage && <span class="location-message" role="alert">{locationMessage}</span>}</div></section>
    <section class="visualization" aria-label="Monthly temperature distributions" aria-busy={loading}>{loading && <div class="status" role="status">Gathering the weather history…<small>Animated illustration · not weather data</small></div>}{chartFailed || weather.isError ? <div class="status error" role="alert">{errorMessage}. Please try again later.</div> : <WeatherChart data={weather.data ?? noData} loading={loading} onError={chartError} />}</section>
    <footer><span><span class="legend-dot" /> Wider shapes mean more days at that temperature</span><span>DAILY MEAN · °C &nbsp; / &nbsp; DATA: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">OPEN-METEO ↗</a></span></footer>
  </main>
}
