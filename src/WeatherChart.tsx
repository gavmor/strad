import {h} from "preact"
import {useEffect, useRef, useState} from "preact/hooks"
import embed, {Result} from "vega-embed"
import {changeset} from "vega"
import {chartSpec, densityChartSpec} from "./chart-spec"
import {CurvePoint, densityCurves, interpolateCurves, pairCurves} from "./weather-density"
import {Observation, temperatureDomain} from "./weather"

type Size = {width: number; height: number}
type ChartState = {
  result: Result
  points: CurvePoint[]
  progress: number
  frame: number
  generation: number
  pending: Promise<unknown>
}

function LoadingChart({size, onError}: {size: Size; onError: () => void}) {
  const chart = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let cancelled = false, frame = 0
    let result: Result | undefined
    embed(chart.current!, chartSpec([], true, size), {actions: false, renderer: "svg"}).then(value => {
      if (cancelled) { value.finalize(); return }
      result = value
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
      let last = 0
      const animate = async (time: number) => {
        if (cancelled) return
        if (time - last >= 100) {
          last = time
          await value.view.signal("phase", time / 1800).runAsync()
        }
        if (!cancelled) frame = requestAnimationFrame(animate)
      }
      frame = requestAnimationFrame(animate)
    }).catch(() => {if (!cancelled) onError()})
    return () => {cancelled = true; cancelAnimationFrame(frame); result?.finalize()}
  }, [size, onError])
  return <div ref={chart} class="chart" aria-hidden="true" />
}

function DataChart({data, size, onError}: {data: Observation[]; size: Size; onError: () => void}) {
  const chart = useRef<HTMLDivElement>(null)
  const state = useRef<ChartState | null>(null)
  const ready = useRef<Promise<ChartState | null> | null>(null)
  const errorHandler = useRef(onError)
  errorHandler.current = onError

  useEffect(() => {
    let disposed = false
    ready.current = embed(chart.current!, densityChartSpec(size), {actions: false, renderer: "svg"}).then(result => {
      if (disposed) {result.finalize(); return null}
      const next: ChartState = {result, points: [], progress: 1, frame: 0, generation: 0, pending: Promise.resolve()}
      state.current = next
      return next
    })
    return () => {
      disposed = true
      const current = state.current
      if (current) {
        current.generation++
        cancelAnimationFrame(current.frame)
        void current.pending.finally(() => current.result.finalize())
        state.current = null
      }
    }
  }, [size])

  useEffect(() => {
    let cancelled = false
    let active: ChartState | null = state.current
    if (active) {active.generation++; cancelAnimationFrame(active.frame)}
    const update = async () => {
      const current = await ready.current
      if (!current || cancelled) return
      active = current
      const generation = ++current.generation
      cancelAnimationFrame(current.frame)
      await current.pending
      if (cancelled || generation !== current.generation) return
      const target = await densityCurves(data, temperatureDomain)
      if (cancelled || generation !== current.generation) return
      const previous = current.points.length ? interpolateCurves(current.points, current.progress) : target
      const points = pairCurves(previous, target, temperatureDomain)
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const duration = current.points.length && !reduced ? 500 : 0
      current.points = points
      current.progress = duration ? 0 : 1
      const setFrame = (progress: number) => {
        current.progress = progress
        return current.result.view.signal("progress", progress).runAsync()
      }
      current.result.view.change("curves", changeset().remove(() => true).insert(points)).resize()
      current.pending = setFrame(current.progress)
      await current.pending
      if (cancelled || generation !== current.generation || !duration) return
      const start = performance.now()
      const animate = async (time: number) => {
        if (cancelled || generation !== current.generation) return
        const t = Math.min((time - start) / duration, 1)
        current.pending = setFrame(t * t * (3 - 2 * t))
        await current.pending
        if (!cancelled && generation === current.generation && t < 1) current.frame = requestAnimationFrame(animate)
      }
      current.frame = requestAnimationFrame(animate)
    }
    update().catch(() => {if (!cancelled) errorHandler.current()})
    return () => {
      cancelled = true
      if (active) {active.generation++; cancelAnimationFrame(active.frame)}
    }
  }, [data, size])

  return <div ref={chart} class="chart" />
}

export function WeatherChart({data, loading, onError}: {data: Observation[]; loading: boolean; onError: () => void}) {
  const shell = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({width: 0, height: 0})
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect
      setSize(current => current.width === width && current.height === height ? current : {width, height})
    })
    observer.observe(shell.current!)
    return () => observer.disconnect()
  }, [])
  return <div ref={shell} class="chart-shell">
    {size.width > 0 && size.height > 0 && (loading ? <LoadingChart size={size} onError={onError} /> : <DataChart data={data} size={size} onError={onError} />)}
  </div>
}
