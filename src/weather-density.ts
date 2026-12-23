import * as vega from "vega"
import {months, Observation} from "./weather"

export type Extent = [number, number]
export type DensityPoint = {month: string; temperature: number; density: number}
export type CurvePoint = {month: string; temperature: number; from: number; to: number}

const steps = 100

export function temperatureExtent(data: Observation[]): Extent {
  let min = Infinity, max = -Infinity
  for (const {temperature} of data) {
    min = Math.min(min, temperature)
    max = Math.max(max, temperature)
  }
  const low = Math.floor(min / 5) * 5
  const high = Math.ceil(max / 5) * 5
  return low === high ? [low - 5, high + 5] : [low, high]
}

export async function densityCurves(data: Observation[], extent: Extent): Promise<DensityPoint[]> {
  const runtime = vega.parse({
    $schema: "https://vega.github.io/schema/vega/v6.json",
    data: [
      {name: "weather", values: data},
      {name: "density", source: "weather", transform: [{type: "kde", field: "temperature", groupby: ["month"], extent, steps, as: ["temperature", "density"]}]},
    ],
  })
  const view = new vega.View(runtime, {renderer: "none"})
  try {
    await view.runAsync()
    return (view.data("density") as DensityPoint[]).map(({month, temperature, density}) => ({month, temperature, density}))
  } finally {
    view.finalize()
  }
}

export function pairCurves(previous: DensityPoint[], next: DensityPoint[], extent: Extent): CurvePoint[] {
  const group = (points: DensityPoint[]) => months.map(month => points.filter(point => point.month === month).sort((a, b) => a.temperature - b.temperature))
  const oldGroups = group(previous), newGroups = group(next)
  const at = (points: DensityPoint[], temperature: number) => {
    if (!points.length || temperature < points[0].temperature || temperature > points[points.length - 1].temperature) return 0
    const position = (temperature - points[0].temperature) / (points[points.length - 1].temperature - points[0].temperature) * (points.length - 1)
    const index = Math.min(Math.floor(position), points.length - 1)
    const fraction = position - index
    return points[index].density + ((points[index + 1]?.density ?? points[index].density) - points[index].density) * fraction
  }
  return months.flatMap((month, index) => Array.from({length: steps + 1}, (_, i) => {
    const temperature = extent[0] + (extent[1] - extent[0]) * i / steps
    return {month, temperature, from: at(oldGroups[index], temperature), to: at(newGroups[index], temperature)}
  }))
}

export function interpolateCurves(points: CurvePoint[], progress: number): DensityPoint[] {
  return points.map(({month, temperature, from, to}) => ({month, temperature, density: from + (to - from) * progress}))
}
