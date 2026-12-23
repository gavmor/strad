import {defineConfig} from "vite"
import {injectPlugin} from "rolldown/plugins"

export default defineConfig({
  // Relative assets work both locally and under a GitHub Pages subpath.
  base: "./",
  oxc: {
    jsx: {runtime: "classic", pragma: "h", pragmaFrag: "Fragment"},
  },
  plugins: [
    injectPlugin({
      test: ["@benchristel/taste", "test"],
      expect: ["@benchristel/taste", "expect"],
      is: ["@benchristel/taste", "is"],
      equals: ["@benchristel/taste", "equals"],
      not: ["@benchristel/taste", "not"],
      which: ["@benchristel/taste", "which"],
      debug: ["@benchristel/taste", "debug"],
    }, {include: "src/**/*.{ts,tsx,js,jsx}"}),
  ],
  resolve: {
    alias: {
      "react": "preact/compat",
      "react-dom/test-utils": "preact/test-utils",
      "react-dom": "preact/compat", // Must be below test-utils
      "react/jsx-runtime": "preact/jsx-runtime",
    },
  },
})
