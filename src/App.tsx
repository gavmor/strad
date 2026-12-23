import {h} from "preact"
import {useEffect, useRef, useState} from "preact/hooks"
import embed from "vega-embed"
import "./app.css"

const regions = [
  {name: "London, UK", latitude: 51.5072, longitude: -0.1276},
  {name: "New York, USA", latitude: 40.7128, longitude: -74.006},
  {name: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503},
  {name: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093},
  {name: "Cape Town, South Africa", latitude: -33.9249, longitude: 18.4241},
]
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
type Observation = {month: string; temperature: number}

export function App() {
  const [region, setRegion] = useState(0)
  const [data, setData] = useState<Observation[]>([])
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const chart = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({width: window.innerWidth, height: window.innerHeight})

  useEffect(() => {
    const controller = new AbortController()
    const selected = regions[region]
    setLoading(true)
    setError("")
    setData([])
    const params = new URLSearchParams({latitude: String(selected.latitude), longitude: String(selected.longitude), start_date: "2015-01-01", end_date: "2024-12-31", daily: "temperature_2m_mean", timezone: "auto"})
    fetch(`https://archive-api.open-meteo.com/v1/archive?${params}`, {signal: controller.signal})
      .then(response => {
        if (!response.ok) throw new Error(`Weather service returned ${response.status}`)
        return response.json()
      })
      .then(result => {
        const daily = result.daily
        if (!daily || !Array.isArray(daily.time) || !Array.isArray(daily.temperature_2m_mean)) throw new Error("Weather data is unavailable")
        const observations: Observation[] = daily.time.flatMap((date: string, i: number) => {
          const temperature = daily.temperature_2m_mean[i]
          return typeof temperature === "number" ? [{month: months[Number(date.slice(5, 7)) - 1], temperature}] : []
        })
        if (!observations.length) throw new Error("No temperature observations were returned")
        setData(observations)
        setLoading(false)
      })
      .catch(err => {
        if (controller.signal.aborted) return
        setError(err.message || "Could not load weather data")
        setLoading(false)
      })
    return () => controller.abort()
  }, [region])

  useEffect(() => {
    const resize = () => setSize({width: window.innerWidth, height: window.innerHeight})
    window.addEventListener("resize", resize)
    return () => window.removeEventListener("resize", resize)
  }, [])

  useEffect(() => {
    if (!chart.current || !data.length) return
    let cancelled = false
    let view: {finalize: () => void} | undefined
    const target = chart.current
    const temperatures = data.map(item => item.temperature)
    const extent: [number, number] = [Math.floor(Math.min(...temperatures) / 5) * 5, Math.ceil(Math.max(...temperatures) / 5) * 5]
    embed(target, {
      $schema: "https://vega.github.io/schema/vega-lite/v6.json",
      data: {values: data},
      transform: [{density: "temperature", groupby: ["month"], extent, steps: 100, as: ["temperature", "density"]}],
      spacing: 0,
      facet: {column: {field: "month", type: "ordinal", sort: months, header: {title: null, labelOrient: "bottom", labelPadding: 14, labelColor: "#b2bdb8", labelFontSize: 12}}},
      spec: {
        width: Math.max(28, Math.floor((size.width * 0.92 - 105) / 12)),
        height: Math.max(200, size.height - (size.width <= 650 ? 390 : 320)),
        mark: {type: "area", orient: "horizontal", color: "#a8d5bd", opacity: 0.88},
        encoding: {
          x: {field: "density", type: "quantitative", stack: "center", axis: null},
          y: {field: "temperature", type: "quantitative", title: "DAILY MEAN TEMPERATURE (°C)", scale: {domain: extent}, axis: {grid: true, gridColor: "#293c36", domain: false, ticks: false, labelColor: "#91a49a", titleColor: "#91a49a", titlePadding: 20, labelPadding: 8}},
        },
      },
      config: {background: "transparent", view: {stroke: null}, font: "Arial"},
    }, {actions: false, renderer: "svg"}).then(result => {
      if (cancelled) result.finalize()
      else view = result
    }).catch(() => {if (!cancelled) setError("Could not render the chart")})
    return () => {cancelled = true; if (view) view.finalize(); target.replaceChildren()}
  }, [data, size])

  return <main>
    <header><div class="brand"><span class="brand-mark">∿</span><span>strad<span class="brand-dot">.</span></span></div><span class="header-note">A WEATHER ATLAS</span></header>
    <section class="chart-heading"><div><div class="eyebrow">THE SHAPE OF WEATHER <span> / </span> 2015—2024</div><h1>Every day has a story.</h1><p>Ten years of daily temperatures, illustrated by month.</p></div><label>EXPLORE A REGION<select value={region} onChange={event => setRegion(Number(event.currentTarget.value))}>{regions.map((item, index) => <option value={index}>{item.name}</option>)}</select></label></section>
    <section class="visualization" aria-label="Monthly temperature distributions">{loading && <div class="status">Gathering the weather history…</div>}{error && <div class="status error" role="alert">{error}. Please try again later.</div>}<div ref={chart} class="chart" /></section>
    <footer><span><span class="legend-dot" /> Wider shapes mean more days at that temperature</span><span>DAILY MEAN · °C &nbsp; / &nbsp; DATA: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">OPEN-METEO ↗</a></span></footer>
  </main>
}
