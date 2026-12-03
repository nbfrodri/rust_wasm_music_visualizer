# Credits

## Course host

The application host is the X1 vertical slice ("Tidal Orrery") from <https://github.com/ruvebal/rust-wasm-music-visualizer>, by Rubén Vega Balbás, PhD (UDIT), copied at commit `8850af1` from `web-foundations/private/x1-vertical-slice/`. The upstream repository has no license file; it is the course starter for this assignment.

Files that come from the host:

- `index.html`, `vite.config.js`, `playwright.config.js`, `package.json` (scripts and dependencies, since edited)
- `src/audio.js`, `src/features.js`, `src/rhythm.js`, `src/main.js`, `src/style.css`
- `rust/Cargo.toml` and, inside `rust/src/lib.rs`, the functions `unit` and `smooth`
- `test/features.test.mjs`, `test/e2e/instrument.spec.js` (since extended), `playwright.config.js`
- `scripts/generate-fixture.py`, and the styling and structure of `public/architecture.html`

The host's reference visualizer (`src/visualizers/tidal-orrery.js`), its test and its three mapping functions were removed in A1 and replaced by this project's own: the bend curve and spring in `rust/src/lib.rs`, `src/kernel.ts`, `src/garden/`, `src/visualizers/resonant-garden.ts`, their tests, and the text of `public/architecture.html`. `test/wasm-boundary.mjs` follows the host's approach with new checks.
- `docs/host-readme.md`, the upstream README, kept unchanged for reference

Changes made to the host on import are listed in commit `d8315a7`: the bundled music track and everything that referenced it were removed, the package manager was switched to pnpm, and the Pages base path was set to this repository's name.

## Audio

- `public/audio/fixture-tone.wav`: synthetic test signal shipped with the host; the host's README says it can be rebuilt with `python3 scripts/generate-fixture.py`.
- The host's demo track "Thais Theme · Owls" (© 2024 Rubén Vega Balbás & Thais Vega Egido) is **not** included here: its rights were cleared for the professor's demo only.

No other audio, fonts, textures or models are bundled.

## Libraries

Three.js (MIT) at runtime. Development only: Vite, Playwright, TypeScript, oxlint and the `@types/*` packages. Versions are in `package.json`.

## Tooling

Development is assisted by [tack](https://github.com/nbfrodri/agent-tack) and Claude Code; see [AI-USE.md](AI-USE.md).
