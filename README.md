# Preact, TypeScript, Vite, @benchristel/taste

## Setup

Install Node.js 22.13 or later and pnpm 11.5.0, then run the one-time setup script to install dependencies and git hooks:
   ```
   pnpm run setup
   ```

## Development

### Server and Typechecker

```
pnpm dev
pnpm ts
```

- Opening the project in **Visual Studio Code** automatically starts the dev server and `typescript` typechecker.
- The dev server runs at http://localhost:5173 (the port number is `vite` in 1337... sort of).
- Output appears in the terminal pane (accessed via `ctrl+~`).
- Type errors also show up in the problems pane (`ctrl+shift+M`).
- The server and typechecker stop automatically when VS Code quits.

### Tests

- **Tests** run in the browser. The test report appears at the top of the screen.
- The page will refresh (re-running the tests) whenever you save a file.
- The tests and test report are completely removed from production builds.
- You can write tests in-source, or in files named `*.test.*`, e.g. `example.test.ts`. The test file pattern is configured in `src/test-results.ts`.

The test framework is `@benchristel/taste`. For more information, see [@benchristel/taste on NPM](https://www.npmjs.com/package/@benchristel/taste). Run `pnpm test` to run tests in Node. It loads source modules and test files except the browser bootstrap modules (`src/index.tsx` and `src/test-results.ts`); tests requiring browser APIs still need a browser.

### Formatting

- The pre-commit hook runs TypeScript, Oxlint, and Taste against the working tree. Run the same checks with `pnpm check`.
- To format all files, run `pnpm format`.
- The code formatter is `prettier`. See `.prettierrc` for configuration.

## Building for production

```
pnpm build
```

This outputs files in the ignored `dist` directory; build artifacts are not committed.

To [smoketest](<https://en.wikipedia.org/wiki/Smoke_testing_(electrical)>) your production build locally before deploying it, run:

```
pnpm smoke
```

This runs an HTTP server (via [`vite preview`](https://vitejs.dev/guide/cli.html#vite-preview)) and opens the built app in your browser.

## Deploying

In the repository's **Settings → Pages**, set the source to **GitHub Actions**.
Every push to `main` builds the app and deploys it to GitHub Pages if the build succeeds. You can also run the Deploy workflow manually.
