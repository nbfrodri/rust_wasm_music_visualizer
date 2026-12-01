# Project instructions

Resonant Garden: a student project for the UDIT "Make Sound Visible" challenge. Local audio drives a 3D garden through Web Audio → Rust/Wasm → Three.js. The repository is at the planning stage: documentation only, no application code.

This is assessed individual work. The student must be able to explain every line submitted, and AI assistance is declared in `AI-USE.md`. Keep that file truthful: record what was actually generated, run and checked, and never fill in the student's verification or authorship answers for them.

## Commands
None yet. Phase 0 imports the course host and adds the real commands here; planned ones are in [docs/plans/phase-0-setup.md](<docs/plans/phase-0-setup.md>). Do not present a planned command as verified.

## Documentation
- [Challenge brief](<docs/CHALLENGE.md>): requirements and rubric. Canonical; do not edit.
- [Concept](<docs/concept.md>): metaphor, mapping table, controls, predictions.
- [Architecture](<docs/architecture.md>): data path, ownership, contracts. Keep it current when components or flows change.
- [General plan](<docs/roadmap.md>) with one detailed plan per phase in `docs/plans/`. Follow the current phase's plan and its exit gate.
- [Decisions](<docs/adr/>): one ADR per stack decision, each with the rejected alternative.
- [References](<docs/references.md>): course repositories, library versions, tooling, tack sets.

## Conventions
- Documentation and code in English.
- Tabs for indentation, except Rust (rustfmt defaults) and YAML.
- pnpm for JavaScript and TypeScript.
- Values chosen by design are labelled **Designed** until they are observed; observations go in `docs/evidence/` with machine and method.
- Files copied from the course host stay recognisable and credited; our own modules are listed in the architecture ownership table.

## Setup choices
Reviewed 2026-12-01.

- Accepted and created: `.editorconfig`, `.gitignore`, ADRs in `docs/adr/`, `AI-USE.md`, README.
- Accepted, deferred to phase 0: CI in `.github/workflows/ci.yml` (no commands exist to run yet), tests (arrive with the host).
- Not selected: PR template, issue templates, security policy, release automation, Docker.
- Decisions: concept Resonant Garden; TypeScript for student-owned modules; course X1 host as the base (pending the professor's confirmation, ADR 0001).
- tack sets active in the owner's clone since 2026-12-01: `go-rust`, `typescript`, `testing`, `accessibility`, `performance`, `review`. Activation is local to a clone, not stored in the repository.

## Project capabilities
Reuse existing local skills and agent definitions. Add and index project-local capabilities when authorized work demonstrates a reusable need; follow the lessons skill's project-capabilities policy. Do not create empty catalogs.
