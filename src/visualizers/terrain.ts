import { GROUND_RADIUS, GROUND_Y } from '../garden/layout.ts';

/**
 * The shape of the land. The bed is flat, the meadow around it rolls, and the land
 * rises under the castle and the windmill. Everything that stands on the ground asks
 * this module how high the ground is there. All numbers here are Designed.
 */

/** Where the castle and the windmill stand, as x and z. */
export const CASTLE: readonly [number, number] = [-5.3, -29.3];
export const WINDMILL: readonly [number, number] = [-11.1, -11.5];

/** Swells of the meadow: how often each repeats along x and z, its phase and its weight. */
const SWELLS: readonly (readonly [number, number, number, number])[] = [
	[0.21, 0.13, 0.4, 1], [-0.11, 0.24, 2.1, 0.8], [0.34, -0.19, 4, 0.45], [0.06, 0.05, 1.3, 1.2],
];
const SWELL_WEIGHT = SWELLS.reduce((sum, swell) => sum + swell[3], 0);
/** Height of the swells close to the bed and out in the field. */
const NEAR_SWELL = 0.3;
const FAR_SWELL = 1.5;
/** Past this distance the land flattens again, so it meets the foot of the hills. */
const FLAT_FROM = 30;
const FLAT_BY = 38;
/** A rounded rise: where, how far from its middle it reaches and how high it is. */
const KNOLLS: readonly { at: readonly [number, number]; reach: number; height: number }[] = [
	{ at: CASTLE, reach: 9, height: 2.6 },
	{ at: WINDMILL, reach: 5, height: 0.9 },
];

/** 0 below `from`, 1 above `to`, and a smooth slope between them. */
function ramp(value: number, from: number, to: number): number {
	const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
}

/** How far the ground at x, z is above the level of the bed. Negative in a dip. */
export function heightAt(x: number, z: number): number {
	const distance = Math.hypot(x, z);
	let swell = 0;
	for (const [alongX, alongZ, phase, weight] of SWELLS) swell += weight * Math.sin(x * alongX + z * alongZ + phase);
	// Nothing under the bed, a little just outside it, the most out in the field.
	const size = ramp(distance, GROUND_RADIUS, 9) * NEAR_SWELL + ramp(distance, 8, 26) * FAR_SWELL;
	let height = (swell / SWELL_WEIGHT) * size * (1 - ramp(distance, FLAT_FROM, FLAT_BY));
	for (const knoll of KNOLLS) {
		const away = Math.hypot(x - knoll.at[0], z - knoll.at[1]);
		// Level on top, sloping down to nothing at its reach.
		height += knoll.height * (1 - ramp(away, 0, knoll.reach));
	}
	return height;
}

/** The height of the ground at x, z in the scene. */
export const groundAt = (x: number, z: number): number => GROUND_Y + heightAt(x, z);
