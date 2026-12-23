import {parseWeather} from "./weather"

function errorMessage(payload: unknown): string {
  try {
    parseWeather(payload)
    return "No error"
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

test("weather response validation", {
  "converts dates to months and skips missing temperatures"() {
    expect(parseWeather({daily: {
      time: ["2024-02-29", "2024-03-01", "2024-12-31"],
      temperature_2m_mean: [3.5, null, -2],
    }}), equals, [
      {month: "Feb", temperature: 3.5},
      {month: "Dec", temperature: -2},
    ])
  },
  "rejects invalid calendar dates"() {
    expect(errorMessage({daily: {time: ["2024-02-30"], temperature_2m_mean: [3]}}), is, "Weather data is unavailable")
  },
  "rejects mismatched observation arrays"() {
    expect(errorMessage({daily: {time: ["2024-01-01", "2024-01-02"], temperature_2m_mean: [3]}}), is, "Weather data is unavailable")
  },
  "rejects non-numeric temperatures"() {
    expect(errorMessage({daily: {time: ["2024-01-01"], temperature_2m_mean: ["3"]}}), is, "Weather data is unavailable")
  },
  "reports a response with no usable observations"() {
    expect(errorMessage({daily: {time: ["2024-01-01"], temperature_2m_mean: [null]}}), is, "No temperature observations were returned")
  },
})
