# TypeScript development

## Run the studio

Use Node.js 20+ and npm in a source checkout. CI builds with Node.js 24.

```sh
npm ci
npm run dev
```

Open the address in the terminal. Keep `npm run watch` running in a second terminal while editing. Reload the tab after changes. On Windows, `run.bat --web` also installs dependencies on first use and opens the studio. Set `NO_OPEN=1` to suppress the browser and `PORT=0` to request a free loopback port. Use the same origin when reopening local saves.

For a shared site use [Docker](docker.md). The web distribution is static. Local project streaming and tool calls use the separate [MCP server](MCP.md).

## Where changes belong

| Area | Source | Entry point after compilation |
| --- | --- | --- |
| Browser editor | [src/ui/app.ts](../src/ui/app.ts) | `src/ui/app.js` |
| Registry and effects | [src/core](../src/core), [src/packs](../src/packs) | See [Extending](EXTENDING.md) |
| Project and export API | [src/api/index.ts](../src/api/index.ts) | `src/api/index.js` |
| MCP tools | [mcp/server.mts](../mcp/server.mts) | `mcp/server.mjs` |
| Build and local server | [scripts](../scripts) | `scripts/build.mjs` and `scripts/serve.mjs` |
| Browser bundles | [scripts/assets.mts](../scripts/assets.mts) | `dist/app.js` and lazy chunks |

Edit the TypeScript file, including for tests. Keep the emitted extension in import specifiers, worker URLs and integrations. The [compiler](../tools/compile.mts) strips erasable TypeScript syntax and writes adjacent, ignored ESM files. This preserves existing URLs, embedded shader code and unbundled examples. `npm ci`, `npm test`, `npm run dev`, `npm run mcp` and `npm run build` compile automatically. Use `npm run compile` before running an individual script directly. Use `npm run compile -- --force` to regenerate all managed outputs.

The [project configuration](../tsconfig.json) checks every first-party module, including callbacks, `this` bindings, overrides, side-effect imports and switch fallthrough. The [strict configuration](../tsconfig.strict.json) also requires explicit parameter types where inference is missing and checks nullability in the catalog indexes, ballistics, shared contracts, deployment and portable launcher. Extend that list as modules acquire complete boundary types. Keep external JavaScript under `vendor/` and maintain licenses when updating it.

## Search and load behavior

The studio keeps the active catalog in memory. [Card queries](../src/catalog/groups.ts) avoid constructing the text index for the unfiltered first view. On the first text query, [search](../src/catalog/search.ts) indexes the current language. It intersects [letter and pair masks](../src/catalog/searchBits.ts) before checking full words. At 65,536 or more records it also indexes up to 128 common three-letter sequences. A sample determines which sequences to accelerate. The masks cover every row. Family selection preserves catalog order, including for filtered results. Use `page(options, offset, limit)` for a bounded result and an exact total. The index caches up to 65,536 row numbers for the last plain text query. The editor uses the full result when grouping or displaying matches.

The separate [static index client](../src/catalog/indexClient.ts) loads a manifest, relevant term buckets and only the rows required by a page. Its token-based search has different semantics from the editor's substring and localized search. [Index generation](../scripts/indexData.mts) keeps the public `eteru-index/2` format. A large-index benchmark measures retrieval and JSON parsing separately from the cost of loading a complete editor catalog.

### Reproduce a scale test

Run each case in a fresh process. The default row count is 100,000. The million-row static builder needs several gigabytes of free memory.

```sh
npm run measure:catalog -- editor 1000000
npm run measure:catalog -- static 1000000
npm run measure:catalog -- static 1000000 --no-sparse-cards
```

The editor case repeats real catalog descriptions in synthetic families of four. It reports construction time, first page, subsequent pages, typing through several queries and peak process memory. The static cases generate the same records with and without embedding selected rows for rare words. Compare `sparseq` to see how many files and bytes a scattered result needs. File reads are simulated in memory. Reported gzip bytes estimate a compressed transfer. Measure network latency, UI paint time and GPU cost separately.

## Verify and distribute

```sh
npm run typecheck
npm run i18n:check
npm run ratchet
npm run golden:check -- --workers 4
npm run release
```

`npm run release` runs both type checks, the normal tests and the build. With Edge or Chrome available, set `VFX_BROWSER_TESTS=1` before running the browser suites. Set `VFX_BROWSER` to the executable if detection fails. Keep browser test profiles separate from normal editor sessions. The default tests skip cases requiring a real browser.

The build produces `dist/` for static hosting and a cross-platform ZIP under `build/`. The optional `source.zip` contains the TypeScript sources and runnable ESM modules. It is fetched on demand. Only publish `dist/` to a static host.

```sh
npm run build:windows
```

Extract the entire `build/Eteru-VFX-<version>-windows-x64.zip` and run `run.bat`. The launcher's server binds to `127.0.0.1`. The portable ZIP contains an unmodified Windows x64 Node.js executable and its license. Neither is added to the site. [Packaging](../scripts/windowsRuntime.mts) pins both SHA-256 digests, reuses a matching local Node installation when available and downloads the required files from the official Node.js distribution and repository. For an offline build, point `VFX_NODE_EXE` and `VFX_NODE_LICENSE` at the matching local files. When changing the pinned runtime, verify both files and retest extraction and startup on a machine without Node.js in PATH.
