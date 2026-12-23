import type {TopLevelSpec} from "vega-lite"
import {densityBandwidth, densityLimit, months, Observation, temperatureDomain} from "./weather"

export function densityChartSpec(size: {width: number; height: number}): TopLevelSpec {
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    data: {name: "curves"},
    params: [
      {name: "progress", value: 1},
    ],
    transform: [
      {calculate: "datum.from + (datum.to - datum.from) * progress", as: "density"},
      {calculate: "-datum.density / 2", as: "left"},
      {calculate: "datum.density / 2", as: "right"},
    ],
    spacing: 0,
    facet: {column: {field: "month", type: "ordinal", sort: months, header: {title: null, labelOrient: "bottom", labelPadding: 14, labelColor: "#b2bdb8", labelFontSize: 12}}},
    spec: {
      width: Math.max(28, Math.floor((size.width - 105) / 12)),
      height: Math.max(1, size.height - 70),
      mark: {type: "area", orient: "horizontal", color: "#a8d5bd", opacity: 0.88},
      encoding: {
        x: {field: "left", type: "quantitative", axis: null, scale: {domain: [-densityLimit / 2, densityLimit / 2], nice: false}},
        x2: {field: "right"},
        y: {field: "temperature", type: "quantitative", title: size.height < 250 ? null : "DAILY MEAN TEMPERATURE (°C)", scale: {domain: temperatureDomain, nice: false}, axis: {grid: true, gridColor: "#293c36", domain: false, ticks: false, labelColor: "#91a49a", titleColor: "#91a49a", titlePadding: 20, labelPadding: 8}},
      },
    },
    config: {background: "transparent", view: {stroke: null}, font: "Arial"},
  }
}

export function chartSpec(data: Observation[], loading: boolean, size: {width: number; height: number}): TopLevelSpec {
  const extent = temperatureDomain
  const illustration = loading ? months.flatMap((month, m) => Array.from({length: 40}, (_, i) => ({month, m, i}))) : []
  return {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    data: {values: loading ? illustration : data},
    params: loading ? [{name: "phase", value: 0}] : [],
    transform: [
      ...(loading ? [{calculate: "10 + 9 * sin(datum.m * 0.524 - 1.57) + 9 * sin(datum.i * 2.399 + phase + datum.m * 0.22) + 3 * sin(datum.i * 0.7 - phase * 0.7)", as: "temperature"}] : []),
      {density: "temperature", groupby: ["month"], bandwidth: densityBandwidth, extent, steps: 100, as: ["temperature", "density"]},
      {calculate: "-datum.density / 2", as: "left"},
      {calculate: "datum.density / 2", as: "right"},
    ],
    spacing: 0,
    facet: {column: {field: "month", type: "ordinal", sort: months, header: {title: null, labelOrient: "bottom", labelPadding: 14, labelColor: "#b2bdb8", labelFontSize: 12}}},
    spec: {
      width: Math.max(28, Math.floor((size.width - 105) / 12)),
      height: Math.max(1, size.height - 70),
      mark: {type: "area", orient: "horizontal", color: "#a8d5bd", opacity: loading ? 0.35 : 0.88},
      encoding: {
        x: {field: "left", type: "quantitative", axis: null, scale: {domain: [-densityLimit / 2, densityLimit / 2], nice: false}},
        x2: {field: "right"},
        y: {field: "temperature", type: "quantitative", title: loading || size.height < 250 ? null : "DAILY MEAN TEMPERATURE (°C)", scale: {domain: extent, nice: false}, axis: loading ? null : {grid: true, gridColor: "#293c36", domain: false, ticks: false, labelColor: "#91a49a", titleColor: "#91a49a", titlePadding: 20, labelPadding: 8}},
      },
    },
    config: {background: "transparent", view: {stroke: null}, font: "Arial"},
  }
}
