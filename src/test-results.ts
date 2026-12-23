import "./test-results.css"

if (import.meta.env.DEV) {
  import.meta.glob("./**/*.test.*", {eager: true})
  import("@benchristel/taste")
    .then(async ({getAllTests, runTests, formatTestResultsAsText}) => {
      const results = await runTests(getAllTests())
      const resultsElement = document.getElementById("test-results")!
      resultsElement.innerText = formatTestResultsAsText(results)
      resultsElement.className = results.results.some(result => result.error) ? "fail" : "pass"
    })
    .catch(error => {
      const resultsElement = document.getElementById("test-results")!
      resultsElement.innerText = String(error)
      resultsElement.className = "fail"
    })
}
