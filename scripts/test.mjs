import {readdir} from "node:fs/promises"
import {join} from "node:path"
import {getAllTests, runTests, formatTestResultsAsText} from "@benchristel/taste"
import {createServer} from "vite"

async function sourceFiles(directory) {
  const entries = await readdir(directory, {withFileTypes: true})
  const files = await Promise.all(entries.map(entry => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return /\.[cm]?[jt]sx?$/.test(entry.name) ? [path] : []
  }))
  return files.flat()
}

const server = await createServer({
  configFile: "vite.config.mjs",
  server: {middlewareMode: true},
  appType: "custom",
  logLevel: "error",
})
try {
  const files = await sourceFiles("src")
  for (const file of files.sort()) {
    // These browser bootstrap modules manipulate the DOM or run the suite themselves.
    if (file === "src/index.tsx" || file === "src/test-results.ts") continue
    await server.ssrLoadModule(`/${file}`)
  }
  const tests = getAllTests()
  if (!tests.length) throw new Error("No Taste tests were discovered")
  const result = await runTests(tests)
  console.log(formatTestResultsAsText(result))
  if (result.results.some(test => test.error)) process.exitCode = 1
} catch (error) {
  console.error(error)
  process.exitCode = 1
} finally {
  await server.close()
}
