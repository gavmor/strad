import {h} from "preact"
import {useEffect, useRef, useState} from "preact/hooks"
import embed from "vega-embed"
import {chartSpec} from "./chart-spec"
import {Observation} from "./weather"

type Layer = {target: HTMLDivElement; dispose: () => void}

export function WeatherChart({data, loading, onError}: {data: Observation[]; loading: boolean; onError: () => void}) {
  const chart = useRef<HTMLDivElement>(null)
  const current = useRef<Layer | null>(null)
  const outgoing = useRef<Layer | null>(null)
  const errorHandler = useRef(onError)
  errorHandler.current = onError
  const [size, setSize] = useState({width: window.innerWidth, height: window.innerHeight})

  useEffect(() => {
    const resize = () => setSize({width: window.innerWidth, height: window.innerHeight})
    window.addEventListener("resize", resize)
    return () => window.removeEventListener("resize", resize)
  }, [])

  useEffect(() => () => {
    outgoing.current?.dispose()
    current.current?.dispose()
  }, [])

  useEffect(() => {
    if (!chart.current || (!loading && !data.length)) return
    let cancelled = false
    let installed = false
    let frame = 0
    const target = document.createElement("div")
    target.style.opacity = "0"
    chart.current.appendChild(target)
    embed(target, chartSpec(data, loading, size), {actions: false, renderer: "svg"}).then(result => {
      if (cancelled) {
        result.finalize()
        return
      }
      const layer: Layer = {target, dispose: () => {
        cancelAnimationFrame(frame)
        target.getAnimations().forEach(animation => animation.cancel())
        result.finalize()
        target.remove()
      }}
      installed = true
      outgoing.current?.dispose()
      outgoing.current = null
      const previous = current.current
      current.current = layer
      if (previous && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        previous.target.getAnimations().forEach(animation => animation.cancel())
        previous.target.style.opacity = "1"
        outgoing.current = previous
        target.style.opacity = "1"
        target.animate([{opacity: 0}, {opacity: 1}], {duration: 500, easing: "ease-in-out"})
        const fadeOut = previous.target.animate([{opacity: 1}, {opacity: 0}], {duration: 500, easing: "ease-in-out", fill: "forwards"})
        fadeOut.onfinish = () => {
          previous.dispose()
          if (outgoing.current === previous) outgoing.current = null
        }
      } else {
        previous?.dispose()
        target.style.opacity = "1"
      }
      if (loading && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        let last = 0
        const animate = (time: number) => {
          if (time - last >= 100) {
            last = time
            result.view.signal("phase", time / 1800).runAsync()
          }
          frame = requestAnimationFrame(animate)
        }
        frame = requestAnimationFrame(animate)
      }
    }).catch(() => {
      if (!cancelled) {
        target.remove()
        errorHandler.current()
      }
    })
    return () => {
      cancelled = true
      if (!installed) target.remove()
    }
  }, [data, size, loading])

  return <div ref={chart} class="chart" aria-hidden={loading} />
}
