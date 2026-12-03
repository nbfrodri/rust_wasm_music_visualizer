# ADR 0002: Scalar C ABI kernel instead of wasm-bindgen

Status: accepted for A1 (2026-12-03); revisit with measurements in A2.

## Context

The kernel must be student-authored Rust that the browser calls every frame. The garden needs spring state (position and velocity) for each stem. Two boundaries are plausible.

## Decision

Keep the host's boundary: `#[unsafe(no_mangle)] pub extern "C"` functions that take and return `f32`, built with plain `cargo build --target wasm32-unknown-unknown`. The kernel holds no state. JavaScript keeps position and velocity for each stem in `Float32Array`s and passes them in on each call.

## Comparison

| | Scalar C ABI (chosen) | wasm-bindgen + wasm-pack |
| --- | --- | --- |
| Rust dependencies | None | `wasm-bindgen`, plus a CLI whose version must match the crate |
| State | Explicit, owned by the caller | A Rust struct can own all stems and step them in one call |
| Types on the JS side | A hand-written interface of four functions | Generated `.d.ts` |
| Testing | Native `cargo test` plus instantiating the `.wasm` in Node, as the host already does | Same native tests; Wasm tests need the generated glue |
| Per-frame cost | Two calls per stem | One call, then a copy or view of a buffer |
| What must be explained in the defence | Four pure functions | The functions plus generated glue and memory views |

## Why

For a few hundred stems the call overhead is expected to be negligible; that is a prediction to measure in A3, not a fact. No allocator, no pointers and no generated code keeps every line of the boundary explainable, and reset is trivial because there is no hidden state to forget.

## Revisit when

Profiling shows the per-stem calls are a real share of frame time, or a stretch feature needs structured data across the boundary. Then move the stem loop into Rust behind wasm-bindgen.
