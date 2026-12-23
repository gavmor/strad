import {h} from "preact"
import {useEffect, useRef, useState} from "preact/hooks"
import embed from "vega-embed"
import {chartSpec} from "./chart-spec"
import {Observation} from "./weather"

export function WeatherChart({data, loading, onError}: {data: Observation[]; loading: boolean; onError: () => void}) {
  const chart = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({width: window.innerWidth, height: window.innerHeight})

  useEffect(() => {
    const resize = () => setSize({width: window.innerWidth, height: window.innerHeight})
    window.addEventListener("resize", resize)
    return () => window.removeEventListener("resize", resize)
  }, [])

  useEffect(() => {
    if (!chart.current || (!loading && !data.length)) return
    let cancelled = false
    let frame = 0
    let view: {finalize: () => void} | undefined
    const target = document.createElement("div")
    chart.current.appendChild(target)
    embed(target, chartSpec(data, loading, size), {actions: false, renderer: "svg"}).then(result => {
      if (cancelled) {
        result.finalize()
        return
      }
      view = result
      if (loading && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        let last = 0
        const animate = (time: number) => {
          if (cancelled) return
          if (time - last >= 100) {
            last = time
            result.view.signal("phase", time / 1800).runAsync()
          }
          frame = requestAnimationFrame(animate)
        }
        frame = requestAnimationFrame(animate)
      }
    }).catch(() => {if (!cancelled) onError()})
    return () => {cancelled = true; cancelAnimationFrame(frame); if (view) view.finalize(); target.remove()}
  }, [data, size, loading, onError])

  return <div ref={chart} class="chart" aria-hidden={loading} />
}
