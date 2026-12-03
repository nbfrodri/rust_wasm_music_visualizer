import type { Kernel } from '../kernel.ts';

/** The register of the music a stem listens to. */
export type Band = 'bass' | 'mid' | 'high';

/** Normalized readings from the host, each in 0..1; silence is all zeros. */
export interface Features {
	rms: number;
	bass: number;
	mid: number;
	high: number;
}

export interface Stem {
	band: Band;
	/** How fast the stem swings back, in Hz. Lower means a longer tail. */
	frequencyHz: number;
}

export interface Simulation {
	/** Current bend of each stem, in the order the stems were given. Reused every frame. */
	readonly bends: Float32Array;
	/** Advance every stem by `deltaSeconds` and return `bends`. */
	step(features: Features, deltaSeconds: number, dampingRatio: number): Float32Array;
	/** Forget all motion: used on seek, reset, a new track and a return from a hidden tab. */
	reset(): void;
}

/**
 * Holds the spring state of the garden. The Rust kernel is stateless, so position
 * and velocity live here and are passed in on every call.
 */
export function createSimulation(kernel: Kernel, stems: readonly Stem[]): Simulation {
	const bends = new Float32Array(stems.length);
	const velocities = new Float32Array(stems.length);
	const targets: Record<Band, number> = { bass: 0, mid: 0, high: 0 };

	return {
		bends,
		step(features, deltaSeconds, dampingRatio) {
			// One curve evaluation per band, not per stem.
			targets.bass = kernel.bend_target(features.bass);
			targets.mid = kernel.bend_target(features.mid);
			targets.high = kernel.bend_target(features.high);
			stems.forEach((stem, index) => {
				const position = bends[index]!;
				const velocity = velocities[index]!;
				const target = targets[stem.band];
				// Both calls read the previous state, so compute both before storing either.
				const nextPosition = kernel.spring_position(
					position, velocity, target, deltaSeconds, stem.frequencyHz, dampingRatio,
				);
				velocities[index] = kernel.spring_velocity(
					position, velocity, target, deltaSeconds, stem.frequencyHz, dampingRatio,
				);
				bends[index] = nextPosition;
			});
			return bends;
		},
		reset() {
			bends.fill(0);
			velocities.fill(0);
		},
	};
}
