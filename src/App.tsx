import {h} from "preact"
import {useState} from "preact/hooks"
import {RegionPicker} from "./RegionPicker"
import {WeatherPanel} from "./WeatherPanel"
import {regions} from "./weather"
import "./app.css"

export function App() {
  const [region, setRegion] = useState(regions[0])
  return <main>
    <header><div class="brand"><span class="brand-mark">∿</span><span>strad<span class="brand-dot">.</span></span></div><span class="header-note">A WEATHER ATLAS</span></header>
    <section class="chart-heading"><div><div class="eyebrow">THE SHAPE OF WEATHER <span> / </span> 2015—2024</div><h1>Every day has a story.</h1><p>Ten years of daily temperatures, illustrated by month.</p></div><RegionPicker region={region} onChange={setRegion} /></section>
    <WeatherPanel key={`${region.latitude},${region.longitude}`} region={region} />
    <footer><span><span class="legend-dot" /> Wider shapes mean more days at that temperature</span><span>DAILY MEAN · °C &nbsp; / &nbsp; DATA: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">OPEN-METEO ↗</a></span></footer>
  </main>
}
