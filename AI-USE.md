# AI-use declaration

Work in progress. Entries marked TODO are for the student to fill in from what they actually ran and checked; they must not be written by a tool.

## Tools and dates
- Tool/model: Claude Code (Anthropic), models Claude Opus 5.5 and Claude Fable 5.2.
- Assistant configuration: [tack](https://github.com/nbfrodri/agent-tack), my own open-source setup (instructions, skill sets, hooks and workflow rules for the assistant). Active sets: `go-rust`, `typescript`, `testing`, `accessibility`, `performance`, `review`; from A3 also `security` and `devops`.
- Dates or sessions: 2026-12-01, project setup and planning session; 2026-12-03, phase 0 (host import and tooling), phase A1, phase A2 and phase A3.
- What I supplied as context: the challenge brief (`docs/CHALLENGE.md`), the link to the professor's teaching pack, and my choices of concept (Resonant Garden) and web language (TypeScript).

## Contributions
- Explanation, planning or debugging assistance: read the brief and the professor's public teaching pack and X1 starter; proposed the Resonant Garden design, the kernel boundary and the studio roadmap; looked up current library versions.
- Code or prose generated or transformed: all prose listed below was drafted by the tool from my choices. In phase A1 (2026-12-03) I asked the tool to implement everything, and it wrote all of it: the bend curve and closed-form spring in `rust/src/lib.rs` with their tests, `test/wasm-boundary.mjs`, `src/kernel.ts`, `src/garden/simulation.ts`, `src/garden/layout.ts`, `src/visualizers/resonant-garden.ts`, their unit tests, the new browser test, the edits to `src/main.js` and `index.html`, the text of `public/architecture.html`, and `docs/evidence/a1.md` including its measurements. I did not write any of that code myself. In phase A2 (2026-12-03) I again asked the tool to continue, and it wrote all of it: the seeded layout in `src/garden/layout.ts`, the instanced rewrite of `src/visualizers/resonant-garden.ts`, the Resilience and Wind direction controls in `index.html` and `src/main.js`, their unit and browser tests, the screenshots and measurements in `docs/evidence/a2.md`, and the updates to the architecture, concept and ADR 0002. I chose none of the design values (species frequencies, counts, colours, sizes); the tool did. When I opened the first version in the browser I told the tool the stem models looked very ugly; it then wrote `src/visualizers/plants.ts` (cattails, grass tufts, stalks with buds) and its tests, and I did not design those shapes either. The tool also added, on its own initiative after CI failed, the rule that draws fewer plants when frames stay slow. On 2026-12-03 the tool imported the course host (see `CREDITS.md`), removed the bundled track and its references, switched the project to pnpm, and added `tsconfig.json`, the lint and check scripts in `package.json`, `.github/workflows/ci.yml` and `CREDITS.md`. The tool ran the host's test suite before and after the import; I have not yet run or reviewed these myself. In phase A3 (2026-12-03) I asked the tool to continue and it did the release work: it audited the tests against the brief, wrote `test/e2e/release.spec.ts` and `test/e2e/support.ts` (clean console, keyboard path, control names, an axe accessibility scan, refused files, leftover geometry), added `@axe-core/playwright`, took the measurements and screenshots in `docs/evidence/a3.md`, corrected the failure table in `docs/architecture.md` after one of its new tests contradicted it, and updated `CREDITS.md`. I asked whether a GitHub Pages site was needed and decided to publish one; the tool wrote the `deploy` job in `.github/workflows/ci.yml` and pinned the third-party actions after an automated security review flagged them. Every measurement and check in the A3 evidence was run by the tool, not by me.
- Files and sections affected: `README.md`, `AGENTS.md`, `docs/concept.md`, `docs/architecture.md`, `docs/roadmap.md`, `docs/plans/` (four phase plans), `docs/references.md`, `docs/adr/0001`–`0004`, `.editorconfig`, `.gitignore`, and the pre-filled parts of this file. The tool also created the GitHub repository and the commits.

## Verification
- Tests and commands I ran: TODO.
- Behaviours I checked in the browser: TODO.
- One suggestion I rejected and why: TODO.
- One limitation or uncertainty that remains: TODO. Known so far: the design numbers in `docs/concept.md` are untested.

## Authorship statement
I can explain the architecture, the feature-to-visual mapping, the main interaction path,
and the failure behavior in my own words. I accept responsibility for the submitted work.
