# ADR 0001: Start from the course X1 host

Status: proposed (2026-12-01). Needs the professor's confirmation, see Open questions.

## Context

The brief requires local audio to drive a 3D scene "through the shared Web Audio → Rust/Wasm → visualizer boundary" and asks for a student-owned `createVisualizer({ scene, THREE, features, options })` module. The course publishes a working host with exactly that boundary: the X1 vertical slice ("Tidal Orrery") in `ruvebal/rust-wasm-music-visualizer`. It already provides transport, feature extraction, keyboard access, reduced motion, status and error paths, and a test suite.

There are three sessions of four hours.

## Decision

Copy the X1 slice (pinned at commit `8850af1`) into this repository as the host. Replace the Tidal Orrery module with our own visualizer and the reference kernel with our own Rust. Keep host edits small and listed: the visualizer import, the kernel wiring, and our two controls.

## Alternative rejected

**Write the whole host ourselves.** It would make every file ours, but the brief scores the concept, the Rust kernel, the 3D craft and the evidence, not a second audio transport. Rebuilding transport, seek, loop, context-loss recovery and their tests would consume most of the twelve hours and add risk in the parts the brief says are shared.

## Consequences

- Authorship must stay legible: [architecture](../architecture.md#ownership) marks which files are host and which are ours, and the credits file names the source and commit.
- Host behaviour we rely on (silence gate, reset on seek, failure states) must be re-verified after our edits, not assumed.
- The host is plain JavaScript; see [ADR 0003](0003-typescript-student-modules.md) for how our TypeScript sits beside it.

## Open questions

- The starter repository has no license file. Confirm with the professor that students may copy the host into a public repository, and how to credit it.
- The bundled track "Thais Theme · Owls" is cleared for the professor's demo only. Do not copy it; ship only the synthetic test tone and let users pick local files.
