import type { Stem } from './simulation.ts';

/** A stem with a place in the bed. Lengths are in scene units. */
export interface PlantedStem extends Stem {
	x: number;
	z: number;
	height: number;
}

/**
 * A1: a single bass reed in the middle of the bed. 0.8 Hz is Designed, chosen so
 * the sway visibly outlasts the sound. A2 replaces this with a seeded layout.
 */
export const STEMS: readonly PlantedStem[] = [
	{ band: 'bass', frequencyHz: 0.8, x: 0, z: 0, height: 2.4 },
];
