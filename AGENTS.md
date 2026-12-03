# Project instructions

Resonant Garden: a student project for the UDIT "Make Sound Visible" challenge. Local audio drives a 3D garden through Web Audio → Rust/Wasm → Three.js. Phase 0 is done: the course host runs here with its reference visualizer and kernel; ours are built in phases A1–A3.

This is assessed individual work. The student must be able to explain every line submitted, and AI assistance is declared in `AI-USE.md`. Keep that file truthful: record what was actually generated, run and checked, and never fill in the student's verification or authorship answers for them.

## Commands
Verified on 2026-12-03 (Node 26.12, pnpm 12.15, rustc 1.100.1). Source: `package.json`.

| Command | Does |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm run dev` | Build the Wasm kernel, then start Vite |
| `pnpm run check` | `cargo fmt --check`, clippy with warnings denied, oxlint with warnings denied, `tsc --noEmit` |
| `pnpm test` | Rust tests, unit tests (`node --test`, `.mjs` and `.ts`), Wasm ABI check, Playwright in Chromium |
| `pnpm run test:rust`, `test:unit`, `test:browser`, `test:e2e` | One suite at a time; `test:browser` is the Node Wasm ABI check, `test:e2e` is the real browser |
| `pnpm run build` | Production build into `dist/` |

The browser suite takes about a minute and a half; run the narrower suites while iterating. Playwright needs `pnpm exec playwright install chromium` once.

## Documentation
- [Challenge brief](<docs/CHALLENGE.md>): requirements and rubric. Canonical; do not edit.
- [Concept](<docs/concept.md>): metaphor, mapping table, controls, predictions.
- [Architecture](<docs/architecture.md>): data path, ownership, contracts. Keep it current when components or flows change.
- [General plan](<docs/roadmap.md>) with one detailed plan per phase in `docs/plans/`. Follow the current phase's plan and its exit gate.
- [Decisions](<docs/adr/>): one ADR per stack decision, each with the rejected alternative.
- [References](<docs/references.md>): course repositories, library versions, tooling, tack sets.
- [Host README](<docs/host-readme.md>): the upstream starter's own documentation, unchanged. Its commands use npm; ours use pnpm.

## Conventions
- Documentation and code in English.
- Tabs for indentation in our TypeScript, JSON and Markdown. Host JavaScript, HTML and CSS keep their two spaces; Rust follows rustfmt; YAML uses two spaces.
- pnpm for JavaScript and TypeScript.
- Values chosen by design are labelled **Designed** until they are observed; observations go in `docs/evidence/` with machine and method.
- Files copied from the course host stay recognisable and credited; our own modules are listed in the architecture ownership table.

## Setup choices
Reviewed 2026-12-01.

- Accepted and created: `.editorconfig`, `.gitignore`, ADRs in `docs/adr/`, `AI-USE.md`, README.
- Added in phase 0 (2026-12-03): the course host and its tests, `CREDITS.md`, TypeScript, oxlint, CI in `.github/workflows/ci.yml`. CI has not run yet: the host files are not pushed until the professor confirms (ADR 0001).
- Not selected: PR template, issue templates, security policy, release automation, Docker.
- Decisions: concept Resonant Garden; TypeScript for student-owned modules; course X1 host as the base (pending the professor's confirmation, ADR 0001).
- tack sets active in the owner's clone since 2026-12-01: `go-rust`, `typescript`, `testing`, `accessibility`, `performance`, `review`. Activation is local to a clone, not stored in the repository.

## Project capabilities
Reuse existing local skills and agent definitions. Add and index project-local capabilities when authorized work demonstrates a reusable need; follow the lessons skill's project-capabilities policy. Do not create empty catalogs.
