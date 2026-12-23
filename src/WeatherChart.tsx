import {h} from "preact"
import {useEffect, useRef, useState} from "preact/hooks"
import embed, {Result} from "vega-embed"
import {changeset} from "vega"
import {chartSpec, densityChartSpec} from "./chart-spec"
import {CurvePoint, densityCurves, Extent, interpolateCurves, pairCurves, temperatureExtent} from "./weather-density"
import {Observation} from "./weather"

type Size = {width: number; height: number}
type ChartState = {
  result: Result
  points: CurvePoint[]
  grid: Extent
  domain: Extent
  densityLimit: number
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
      const next: ChartState = {result, points: [], grid: [0, 0], domain: [0, 0], densityLimit: 1, progress: 1, frame: 0, generation: 0, pending: Promise.resolve()}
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
      const targetDomain = temperatureExtent(data)
      const grid: Extent = current.points.length
        ? [Math.min(current.grid[0], targetDomain[0]), Math.max(current.grid[1], targetDomain[1])]
        : targetDomain
      const target = await densityCurves(data, grid)
      if (cancelled || generation !== current.generation) return
      const previous = current.points.length ? interpolateCurves(current.points, current.progress) : target
      const points = pairCurves(previous, target, grid)
      const targetLimit = Math.max(...target.map(point => point.density), 0.000001)
      const startDomain = current.points.length ? current.domain : targetDomain
      const startLimit = current.points.length ? current.densityLimit : targetLimit
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const duration = current.points.length && !reduced ? 500 : 0
      current.points = points
      current.grid = grid
      current.progress = duration ? 0 : 1
      const setFrame = (progress: number) => {
        current.progress = progress
        current.domain = [startDomain[0] + (targetDomain[0] - startDomain[0]) * progress, startDomain[1] + (targetDomain[1] - startDomain[1]) * progress]
        current.densityLimit = startLimit + (targetLimit - startLimit) * progress
        return current.result.view.signal("progress", progress).signal("low", current.domain[0]).signal("high", current.domain[1]).signal("densityLimit", current.densityLimit).runAsync()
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
  const [size, setSize] = useState({width: window.innerWidth, height: window.innerHeight})
  useEffect(() => {
    const resize = () => setSize({width: window.innerWidth, height: window.innerHeight})
    window.addEventListener("resize", resize)
    return () => window.removeEventListener("resize", resize)
  }, [])
  return loading ? <LoadingChart size={size} onError={onError} /> : <DataChart data={data} size={size} onError={onError} />
}
