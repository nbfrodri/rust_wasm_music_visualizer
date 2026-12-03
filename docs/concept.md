# Concept: Resonant Garden

Status: built through A2. The garden has its three species and both controls. Numbers marked **Designed** were chosen, not measured; the predictions below were checked: see [A1 evidence](evidence/a1.md) and [A2 evidence](evidence/a2.md).

## Concept statement

A small bed of plants that sound bends like wind. Each register of the music pushes its own species; when the sound stops, every stem swings back to rest at its own pace.

- **Listener:** someone playing a track they already know, on a laptop with headphones or speakers.
- **Musical feature:** energy per register (bass, mid, high) and, above all, what happens *after* it ends.
- **Spatial metaphor:** a garden in a breeze. Heavy reeds answer the bass slowly, light stalks answer the highs quickly.
- **What the listener should notice:** the tail of a sound. A bar-graph equalizer drops to zero the instant the energy does; the garden keeps moving, so a kick drum visibly outlasts a hi-hat and a real silence becomes a still garden.

It is not an equalizer: no stem shows a level. Stems show *displacement with memory*, and three species share one bed so near stems occlude far ones.

## Composition sketch

```text
            camera (3/4 view, orbit allowed)
                      \
                       \            back  ┃ ┃  ┃ ┃ ┃   bass reeds: tall, thick, slow
                        \         middle  │ ││ │ │ ││  mid grasses: medium
                         ▼         front  ╿ ╿ ╿╿ ╿ ╿   high stalks: short, thin, glowing tip
        ─────────────────────────────────────────────  ground disc (receives shadows)
                    wind direction  ───▶  (user control)
```

- One ground disc, one key light casting shadows, soft ambient fill.
- Species are planted in three depth bands with seeded jitter, so front stems overlap and occlude back ones from the default camera.
- Reeds are cattails with a brown head and long leaves; grasses are tufts of arching leaves; stalks are thin, arch over and carry a glowing bud.
- Each plant leans from its base as a whole; its curves are modelled, not simulated. Flexing along the stem in the vertex shader is a stretch goal.

## Feature → property → perception

| Audio feature (0–1, from the host) | Rust transformation | Visual property | Intended perception |
| --- | --- | --- | --- |
| `bass` (35–250 Hz energy) | `bend_target` curve, then spring at ~0.8 Hz | Bend angle of the back reeds | Weight: low notes push slowly and keep swaying |
| `mid` (250–2000 Hz) | `bend_target`, spring at ~1.6 Hz | Bend angle of the middle grasses | The body of the melody moving through the bed |
| `high` (2–10 kHz) | `bend_target`, spring at ~3 Hz | Bend angle of the front stalks and emissive intensity of their tips | Sparkle: fast, short-lived shivers |
| `rms` (overall level) | `smooth` with a time constant | Key-light intensity ("daylight") | Loud passages brighten the scene, quiet ones dim it |
| Silence (all features 0) | Springs decay toward rest | Stems return upright and stop | Stillness means silence; no idle animation fakes activity |
| Seek, reset, new track | Host clears spring state | Stems snap to rest, no inherited sway | The picture never shows energy from audio that is no longer playing |

Frequencies and the damping ratio are **Designed**. Bass energy is not a beat: nothing here is called beat detection.

## Rust kernel behaviour

The student-authored kernel is a damped spring per stem, solved in closed form so the result depends on elapsed seconds, not on frame count. Details and the rejected alternative are in [ADR 0004](adr/0004-closed-form-spring.md); the boundary is in [architecture](architecture.md#kernel-contract).

| Case | Required behaviour |
| --- | --- |
| Normal input | Position stays in −2..2 (a target is 0..1 and the spring may overshoot it), velocity stays bounded, output is finite |
| Silence | Position and velocity converge to 0; an exact zero state stays exactly zero |
| Discontinuity (seek, reset, long tab pause) | Host resets state; `delta_seconds` is capped so a stall is not replayed as a jump |
| Hostile input (NaN, ±∞, out of range) | Treated as silence or clamped; never propagates |

## Controls

| Control | Range | Effect |
| --- | --- | --- |
| Resilience | Damping ratio 0.15–0.90 (**Designed**) | Low: the garden lingers and rings. High: it settles almost immediately |
| Wind direction | 0–360°, in steps of 5° | Turns the direction stems lean toward, so the user chooses which silhouettes overlap |

Both are labelled range inputs, reachable by keyboard, alongside the host's transport controls (play/pause, seek, gain, loop, reset).

## Reduced motion

With reduced motion on, stems stay upright. Energy is shown only through tip glow and light intensity, which the host smooths with a time constant of at least 0.6 s. The garden remains readable without spatial movement.

## Predictions to check in the browser

Written before building; results are recorded next to each.

1. **Tail length by species.** With damping ratio 0.25, the decay time constant is `1 / (ζ · 2π · f)`: about 0.80 s for reeds at 0.8 Hz and about 0.21 s for stalks at 3 Hz. Prediction: after pausing on a loud passage, the reeds keep visibly swaying roughly four times longer than the stalks. **Observed in A2:** 3.85 times longer at a 5% threshold (2.34 s against 0.61 s).
2. **Silence.** In the silent section of the test fixture every stem comes to rest and stays there; no residual jitter. **Observed in A1** for one reed; with 160 stems the largest bend 7 s after a pause was 0.00006.
3. **Frame rate.** The same one-second input at 30 Hz and 144 Hz ends in the same state (checked in a Rust test, not by eye). **Holds** in the Rust test.

## Stretch ideas, in order

1. Seeded presets: a control to "regrow" with another seed or stem count. The layout already takes both; the page uses seed 2026 and 160 stems.
2. Curved bending in the vertex shader instead of rigid rotation.
3. A tested onset rule driving a brief gust. Only if it is implemented and tested as an onset rule.
