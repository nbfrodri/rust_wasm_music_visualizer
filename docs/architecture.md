# Architecture

Status: **host imported, our modules planned** (2026-12-03). The files marked "Course host" below exist and run with the host's reference visualizer (`src/visualizers/tidal-orrery.js`) and reference kernel. The files marked **Student** do not exist yet; they replace the reference ones in phases A1–A2. Correct this page against the code as each phase lands.

The design follows the course's X1 vertical slice ("Tidal Orrery"), which supplies the host. See [ADR 0001](adr/0001-course-x1-host.md) and [references](references.md#course-material).

## Data path

```mermaid
flowchart TD
	file[Local audio file or test tone] --> media[HTMLAudioElement<br/>decode, seek, loop]
	media --> gain[GainNode]
	gain --> analyser[AnalyserNode<br/>2048-sample FFT]
	analyser --> speakers[Speakers]
	analyser --> features[features.js<br/>rms, bass, mid, high in 0..1]
	features --> sim[simulation.ts<br/>per-stem position and velocity]
	sim <--> kernel[Rust/Wasm kernel<br/>bend_target, spring step, smooth]
	sim --> values[Bounded values<br/>bend per stem, glow, daylight]
	values --> visualizer[createVisualizer<br/>Resonant Garden]
	visualizer --> gpu[Three.js / WebGL2<br/>depth-tested scene]
	controls[HTML controls and keyboard] --> media
	controls --> sim
```

One audio graph, one clock and one frame loop, all owned by the host. The visualizer never touches audio, the DOM or the kernel; the kernel never touches the browser.

## Ownership

| Part | File | Owner | Responsibility |
| --- | --- | --- | --- |
| Audio transport | `src/audio.js` | Course host | One media element and audio graph, play/pause/seek/loop/gain, disposal |
| Feature extraction | `src/features.js` | Course host | Normalized `rms`, `bass`, `mid`, `high`; silence gate |
| Host shell | `src/main.js`, `index.html`, `src/style.css` | Course host, edited for our controls and kernel wiring | DOM, keyboard, Wasm loading, renderer, camera, frame loop, status and errors |
| Kernel | `rust/src/lib.rs` | **Student** | Spring step, bend curve, smoothing; native tests |
| Kernel loader | `src/kernel.ts` | **Student** | Fetch and instantiate the Wasm file, typed exports, failure reporting |
| Simulation | `src/garden/simulation.ts` | **Student** | Per-stem position and velocity, calls the kernel each frame, produces `values`, `reset()` |
| Visualizer | `src/visualizers/resonant-garden.ts` | **Student** | Owned scene subtree drawn from `values`; `update`/`resize`/`dispose`. No kernel or audio access |
| Layout | `src/garden/layout.ts` | **Student** | Seeded, deterministic stem positions and per-stem parameters |

## Contracts

### Features

Refreshed by the host before every `update`. All values are finite and in 0..1; silence is exactly zero.

| Field | Meaning |
| --- | --- |
| `rms` | Overall level of the current analyser window |
| `bass` | Relative energy, 35–250 Hz |
| `mid` | Relative energy, 250–2000 Hz |
| `high` | Relative energy, 2–10 kHz |

These are relative readings, not calibrated loudness, pitch or beats.

### Kernel contract

Scalar `f32` in, scalar `f32` out, through plain C ABI exports. The kernel keeps no state: the caller passes the previous position and velocity. See [ADR 0002](adr/0002-scalar-c-abi-kernel.md).

| Export | Inputs | Output and bound |
| --- | --- | --- |
| `bend_target(energy)` | Feature in 0..1 | Nonlinear curve, 0..1 |
| `spring_position(position, velocity, target, delta_seconds, frequency_hz, damping_ratio)` | Previous state and target | New position, −1..1 |
| `spring_velocity(position, velocity, target, delta_seconds, frequency_hz, damping_ratio)` | Same arguments | New velocity, bounded |
| `smooth(previous, input, delta_seconds, tau_seconds)` | Previous value and input | Exponential smoothing, 0..1 |

Every export treats NaN and infinities as silence, clamps `delta_seconds` to 0..0.1 and clamps its parameters to a documented range. Exact ranges are fixed when the kernel is written and recorded here.

### Visualizer lifecycle

The host's contract, unchanged:

```ts
createVisualizer({ scene, THREE, features, options }): {
	update({ values, time, delta, reducedMotion }): void;
	resize({ width, height, pixelRatio }): void;
	dispose(): void; // idempotent
}
```

The module adds and removes only its own root group. It does not change the scene background, replace the camera, start a second animation loop or create an audio graph. `dispose()` frees every geometry, material and texture it created, once.

## Time and discontinuities

- Motion uses elapsed seconds (`delta`), never a frame count.
- Seek, reset, a new track and a return from a background tab are discontinuities: the host clears feature history and calls the simulation's `reset()`, which zeroes spring state.
- `requestAnimationFrame` schedules drawing, not audio. No sample-accurate audio-to-picture alignment is claimed.

## Failure paths

| Failure | Behaviour |
| --- | --- |
| Wasm file missing or fails to instantiate | Playback is not started disconnected from the visual; status region explains how to recover |
| WebGL2 unavailable or context lost | Audio pauses, status message shown, controls stay usable; restoring the context re-enables Play |
| Invalid or undecodable file | Current track is kept, a readable message is shown |
| Non-finite numbers at the kernel boundary | Clamped to silence inside Rust |

The first three are inherited from the host and must be re-verified after our edits.

Springs are fed the raw features, because the spring is itself the smoothing. `smooth` is used only for `rms` to daylight. This differs from the host, which smooths every feature first; confirm the choice in A1.

## Decisions

- [ADR 0001: start from the course X1 host](adr/0001-course-x1-host.md)
- [ADR 0002: scalar C ABI kernel instead of wasm-bindgen](adr/0002-scalar-c-abi-kernel.md)
- [ADR 0003: TypeScript for student-owned modules](adr/0003-typescript-student-modules.md)
- [ADR 0004: closed-form spring instead of Euler steps](adr/0004-closed-form-spring.md)
