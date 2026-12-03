import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { STEMS } from '../src/garden/layout.ts';
import { createVisualizer, MAX_BEND_RADIANS } from '../src/visualizers/resonant-garden.ts';

const features = { rms: 0, bass: 0, mid: 0, high: 0 };

function setup() {
	const scene = new THREE.Scene();
	const visualizer = createVisualizer({ scene, THREE, features, options: { stems: STEMS } });
	const root = scene.children[0]!;
	const stem = root.getObjectByName('Stem 0')!;
	const key = root.getObjectByName('Key light') as THREE.DirectionalLight;
	const update = (bend: number, daylight = 0, reducedMotion = false) =>
		visualizer.update({ values: { bends: [bend], daylight }, time: 0, delta: 1 / 60, reducedMotion });
	const transforms = () => {
		root.updateMatrixWorld(true);
		const result: number[][] = [];
		root.traverse((object) => result.push([...object.matrixWorld.elements]));
		return result;
	};
	return { scene, visualizer, root, stem, key, update, transforms };
}

test('the stem leans by its bend and stands upright at rest', () => {
	const { stem, update } = setup();
	update(0);
	assert.equal(Math.abs(stem.rotation.z), 0);
	update(0.5);
	assert.ok(Math.abs(stem.rotation.z + 0.5 * MAX_BEND_RADIANS) < 1e-6);
});

test('the same values always give the same transforms', () => {
	const { update, transforms } = setup();
	update(0.3, 0.2);
	const first = transforms();
	update(0.9, 0.8);
	assert.notDeepEqual(transforms(), first);
	update(0.3, 0.2);
	assert.deepEqual(transforms(), first);
});

test('the largest bend the kernel can return never puts the stem below the ground', () => {
	const { stem, update } = setup();
	update(2);
	assert.ok(Math.abs(stem.rotation.z) < Math.PI / 2);
	update(-2);
	assert.ok(Math.abs(stem.rotation.z) < Math.PI / 2);
});

test('reduced motion keeps the stem upright while the light still follows the sound', () => {
	const { update, transforms, key } = setup();
	update(0, 0, true);
	const still = transforms();
	const dim = key.intensity;
	update(1.4, 0.9, true);
	assert.deepEqual(transforms(), still);
	assert.ok(key.intensity > dim);
});

test('a missing or non-finite bend is drawn as rest', () => {
	const { visualizer, stem } = setup();
	visualizer.update({ values: { bends: [], daylight: 0 }, time: 0, reducedMotion: false });
	assert.equal(Math.abs(stem.rotation.z), 0);
	visualizer.update({ values: { bends: [Number.NaN], daylight: Number.NaN }, time: 0, reducedMotion: false });
	assert.equal(Math.abs(stem.rotation.z), 0);
});

test('resize records the viewport and leaves the garden alone', () => {
	const { visualizer, root, update, transforms } = setup();
	update(0.4);
	const before = transforms();
	visualizer.resize({ width: 390, height: 500, pixelRatio: 1.5 });
	assert.deepEqual(root.userData.viewport, { width: 390, height: 500, pixelRatio: 1.5 });
	assert.deepEqual(transforms(), before);
});

test('dispose frees each resource once, empties the scene and is safe to repeat', () => {
	const { scene, visualizer, root } = setup();
	const resources = new Set<THREE.BufferGeometry | THREE.Material>();
	root.traverse((object) => {
		const mesh = object as THREE.Mesh;
		if (mesh.geometry) resources.add(mesh.geometry);
		if (mesh.material) resources.add(mesh.material as THREE.Material);
	});
	assert.ok(resources.size >= 4, 'ground, stem and tip own geometry and materials');
	const counts = new Map([...resources].map((resource) => [resource, 0]));
	for (const resource of resources) {
		resource.addEventListener('dispose', () => counts.set(resource, counts.get(resource)! + 1));
	}
	visualizer.dispose();
	visualizer.dispose();
	assert.equal(scene.children.length, 0);
	assert.ok([...counts.values()].every((count) => count === 1));
	// Updating after disposal must not throw or touch the scene.
	visualizer.update({ values: { bends: [1], daylight: 1 }, time: 0, reducedMotion: false });
	assert.equal(scene.children.length, 0);
});
