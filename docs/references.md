# References, libraries and tooling

Checked 2026-12-01. Versions are what the registries and the local machine reported that day, not a tested lockfile.

## Course material

| What | Where | Use |
| --- | --- | --- |
| Teaching pack | <https://github.com/ruvebal/web-atelier-udit/tree/main/frontend-pedagogy/DEV_PLAN/RUST-WASM-MUSIC-VISUALIZER> (read at commit `c7d3951`, MIT) | Source of the brief. `ARCHITECTURE.md`, `CURRICULUM.md` and `TEACHER-GUIDE.md` explain what each studio expects |
| Runnable starter, X1 "Tidal Orrery" | <https://github.com/ruvebal/rust-wasm-music-visualizer> (commit `8850af1`, no license file), app in `web-foundations/private/x1-vertical-slice/` | The host we plan to build on ([ADR 0001](adr/0001-course-x1-host.md)). Its README documents the module contract and every Rust function |
| Live demo | <https://ruvebal.github.io/rust-wasm-music-visualizer/> | Reference behaviour for transport, keyboard and reduced motion |
| Our copy of the brief | [CHALLENGE.md](CHALLENGE.md) | Requirements and rubric |

Author of all course material: Rubén Vega Balbás, UDIT.

## Libraries

The starter's choices are kept unless there is a reason to change them, because its tests were verified against those versions.

| Library | Starter uses | Latest seen | Plan |
| --- | --- | --- | --- |
| `three` | `^0.180.0` | 0.187.0 | Keep the starter's range for A1; upgrade only if a needed feature requires it |
| `vite` | `^7.1.7` | 8.4.0 | Keep the starter's range |
| `@playwright/test` | `^1.65.1` | 1.65.1 | Keep; browser acceptance tests |
| `typescript` | not used | 7.0.2 | Add as a dev dependency for `tsc --noEmit` ([ADR 0003](adr/0003-typescript-student-modules.md)) |
| `@types/three` | not used | 0.187.0 | Add, matching the installed `three` minor |
| Rust crates | none | — | None. The kernel stays dependency-free ([ADR 0002](adr/0002-scalar-c-abi-kernel.md)) |

Considered and not planned: `wasm-bindgen` 0.2.130 and `wasm-pack` 0.15.1 (ADR 0002), `vitest` 5.1.2 (only if `node --test` cannot run our TypeScript tests), `@rive-app/webgl2` 2.55.1 (stretch work in the brief), React or React Three Fiber (the host is framework-free).

## Tooling on this machine

| Tool | Found | Needed |
| --- | --- | --- |
| Rust | rustc and cargo 1.100.1 | Edition 2024 support: yes |
| Wasm target | `wasm32-unknown-unknown`, installed 2026-12-01 | Required to build the kernel |
| Node.js | 26.12.0 | Starter asks for 22.12 or later |
| Package manager | pnpm 12.15.0, npm 12.2.1 | pnpm; the starter ships an npm lockfile, so a pnpm lockfile is generated on import |
| Playwright browser | not checked | `pnpm exec playwright install chromium` before the browser tests |

## Technical references

- Web Audio: [AnalyserNode in the specification](https://www.w3.org/TR/webaudio/#AnalyserNode), [MDN visualizations guide](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Visualizations_with_Web_Audio_API), [`AudioContext.getOutputTimestamp`](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/getOutputTimestamp).
- Three.js: [InstancedMesh](https://threejs.org/docs/#api/en/objects/InstancedMesh), [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer), [how to dispose of objects](https://threejs.org/manual/pages/how-to-dispose-of-objects.html), [OrbitControls](https://threejs.org/docs/pages/OrbitControls.html).
- Rust: [The Rust Programming Language](https://doc.rust-lang.org/book/) chapters 1, 4–6, 9 and 11 (the course reading path), [Rust and WebAssembly without a bundler: `wasm32-unknown-unknown` target notes](https://doc.rust-lang.org/rustc/platform-support/wasm32-unknown-unknown.html).
- Accessibility: [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion), [WCAG 2.2 success criterion 2.3.3, animation from interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions).
- Spring maths: the damped harmonic oscillator solution used in [ADR 0004](adr/0004-closed-form-spring.md) is standard; cite the textbook or page actually read when writing the defence.

The Three.js `InstancedMesh` and Rust platform-support links were written from memory and not opened today; check them before citing.

## tack sets

Sets load extra skills into every session, so only the ones the work needs are worth activating.

| Set | Why | When |
| --- | --- | --- |
| `go-rust` | Rust review and memory-safety guidance, rust-analyzer | Phase 0 |
| `typescript` | TypeScript patterns and language server | Phase 0 |
| `testing` | Behavioural and browser tests, Playwright, property-based testing for the kernel bounds | Phase 0 |
| `accessibility` | Keyboard path, labels, status region, reduced motion (15 rubric points) | A2 |
| `performance` | Measure before optimizing; weaker-device evidence | A3 |

Not needed: `react`, `motion` (aimed at UI animation, not a 3D scene), `design` unless the control panel gets a visual redesign.

Activate with `tack set use NAME` and remove with `tack set drop NAME`.
