# Credits

## Course host

The application host is the X1 vertical slice ("Tidal Orrery") from <https://github.com/ruvebal/rust-wasm-music-visualizer>, by Rubén Vega Balbás, PhD (UDIT), copied at commit `8850af1` from `web-foundations/private/x1-vertical-slice/`. The upstream repository has no license file; it is the course starter for this assignment.

Files that come from the host:

- `index.html`, `vite.config.js`, `playwright.config.js`, `package.json` (scripts and dependencies, since edited)
- `src/audio.js`, `src/features.js`, `src/rhythm.js`, `src/main.js`, `src/style.css`
- `src/visualizers/tidal-orrery.js`, the reference visualizer, to be replaced by ours
- `rust/`, the reference kernel, to be replaced by ours
- `test/`, `scripts/generate-fixture.py`, `public/architecture.html`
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
