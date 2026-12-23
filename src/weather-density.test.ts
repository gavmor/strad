import {densityCurves, interpolateCurves, pairCurves, temperatureExtent} from "./weather-density"

test("weather density transitions", {
  async "sample both locations on one grid and preserve transition endpoints"() {
    const london = [{month: "Jan", temperature: 0}, {month: "Jan", temperature: 5}, {month: "Jan", temperature: 10}]
    const tokyo = [{month: "Jan", temperature: 15}, {month: "Jan", temperature: 20}, {month: "Jan", temperature: 25}]
    const extent: [number, number] = [0, 25]
    const old = await densityCurves(london, extent)
    const next = await densityCurves(tokyo, extent)
    const paired = pairCurves(old, next, extent).filter(point => point.month === "Jan")
    const first = interpolateCurves(paired, 0)
    const last = interpolateCurves(paired, 1)
    expect(first[50].density, equals, old[50].density)
    expect(last[50].density, equals, next[50].density)
    const middle = interpolateCurves(paired, 0.5)
    expect(middle[50].density, equals, (first[50].density + last[50].density) / 2)
    expect(pairCurves(old, next, extent).find(point => point.month === "Feb")!.to, equals, 0)
  },
  "uses a nonzero domain for constant temperatures"() {
    expect(temperatureExtent([{month: "Jan", temperature: 10}]), equals, [5, 15])
  },
})
