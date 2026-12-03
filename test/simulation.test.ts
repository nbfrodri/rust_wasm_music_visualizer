import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { instantiateKernel } from '../src/kernel.ts';
import { createSimulation, type Features, type Stem } from '../src/garden/simulation.ts';

const kernel = await instantiateKernel(
	await readFile(new URL('../public/wasm/visualizer_kernel.wasm', import.meta.url)),
);
const stems: Stem[] = [
	{ band: 'bass', frequencyHz: 0.8 },
	{ band: 'high', frequencyHz: 3 },
];
const silence: Features = { rms: 0, bass: 0, mid: 0, high: 0 };
const bassOnly: Features = { rms: 0.5, bass: 0.8, mid: 0, high: 0 };
const frame = 1 / 60;
const damping = 0.25;

test('silence leaves every stem exactly at rest', () => {
	const simulation = createSimulation(kernel, stems);
	for (let i = 0; i < 240; i++) simulation.step(silence, frame, damping);
	assert.deepEqual([...simulation.bends], [0, 0]);
});

test('a band bends only the stems that listen to it', () => {
	const simulation = createSimulation(kernel, stems);
	for (let i = 0; i < 30; i++) simulation.step(bassOnly, frame, damping);
	assert.ok(simulation.bends[0]! > 0.1, `bass stem moved: ${simulation.bends[0]}`);
	assert.equal(simulation.bends[1], 0);
});

test('a bent stem keeps swaying after the sound stops, then comes to rest', () => {
	const simulation = createSimulation(kernel, stems);
	for (let i = 0; i < 60; i++) simulation.step(bassOnly, frame, damping);
	for (let i = 0; i < 6; i++) simulation.step(silence, frame, damping);
	assert.ok(Math.abs(simulation.bends[0]!) > 0.05, 'still moving a tenth of a second later');
	for (let i = 0; i < 600; i++) simulation.step(silence, frame, damping);
	assert.ok(Math.abs(simulation.bends[0]!) < 1e-3, 'at rest ten seconds later');
});

test('reset clears position and velocity, like a fresh simulation', () => {
	const simulation = createSimulation(kernel, stems);
	for (let i = 0; i < 20; i++) simulation.step(bassOnly, frame, damping);
	assert.notEqual(simulation.bends[0], 0);
	simulation.reset();
	assert.deepEqual([...simulation.bends], [0, 0]);
	// Leftover velocity would move the stem on the next silent step.
	simulation.step(silence, frame, damping);
	assert.deepEqual([...simulation.bends], [0, 0]);
});

test('lower resilience leaves a stem swinging longer after the sound stops', () => {
	// Remaining swing one second into silence, for a loose and a tight setting.
	const remaining = (dampingRatio: number) => {
		const simulation = createSimulation(kernel, stems);
		for (let i = 0; i < 60; i++) simulation.step(bassOnly, frame, dampingRatio);
		let largest = 0;
		for (let i = 0; i < 120; i++) {
			simulation.step(silence, frame, dampingRatio);
			if (i >= 60) largest = Math.max(largest, Math.abs(simulation.bends[0]!));
		}
		return largest;
	};
	assert.ok(remaining(0.15) > 3 * remaining(0.9), `${remaining(0.15)} vs ${remaining(0.9)}`);
});

test('the same sequence of frames gives the same bends', () => {
	const run = () => {
		const simulation = createSimulation(kernel, stems);
		for (let i = 0; i < 90; i++) simulation.step(i < 45 ? bassOnly : silence, frame, damping);
		return [...simulation.bends];
	};
	assert.deepEqual(run(), run());
});

test('step reuses one output array instead of allocating each frame', () => {
	const simulation = createSimulation(kernel, stems);
	assert.equal(simulation.step(bassOnly, frame, damping), simulation.bends);
	assert.equal(simulation.step(silence, frame, damping), simulation.bends);
});
