import type * as Three from 'three';
import type { PlantedStem } from '../garden/layout.ts';
import type { Features } from '../garden/simulation.ts';

/** What the simulation hands the garden each frame. No audio or DOM reaches this module. */
export interface GardenValues {
	/** Bend of each stem, in the order of `options.stems`. Rest is 0. */
	bends: ArrayLike<number>;
	/** Smoothed overall level in 0..1; brightens the scene. */
	daylight: number;
}

export interface VisualizerContext {
	scene: Three.Scene;
	THREE: typeof Three;
	/** Refreshed by the host before every update. Unused so far: values carry everything. */
	features: Readonly<Features>;
	options: { stems: readonly PlantedStem[] };
}

export interface UpdateFrame {
	values: GardenValues;
	/** Media time in seconds. */
	time: number;
	/** Seconds since the previous frame, bounded by the host. */
	delta?: number;
	reducedMotion: boolean;
}

export interface Visualizer {
	update(frame: UpdateFrame): void;
	resize(viewport: { width: number; height: number; pixelRatio: number }): void;
	dispose(): void;
}

/**
 * Lean of a stem at bend 1, in radians. Designed. The kernel bounds a bend to
 * -2..2, so twice this value must stay under a quarter turn to keep stems above ground.
 */
export const MAX_BEND_RADIANS = 0.7;
const GROUND_Y = -1.2;
const GROUND_RADIUS = 6;

const finite = (value: number | undefined) => (Number.isFinite(value) ? (value as number) : 0);

export function createVisualizer({ scene, THREE, options }: VisualizerContext): Visualizer {
	const root = new THREE.Group();
	root.name = 'Resonant Garden';
	scene.add(root);

	const soil = new THREE.MeshStandardMaterial({ color: '#16211c', roughness: 0.95 });
	const reed = new THREE.MeshStandardMaterial({ color: '#4f8a5b', roughness: 0.7 });
	const tipMaterial = new THREE.MeshStandardMaterial({
		color: '#f2d68a', emissive: '#f2c14e', emissiveIntensity: 0.15, roughness: 0.4,
	});

	const ground = new THREE.Mesh(new THREE.CircleGeometry(GROUND_RADIUS, 64), soil);
	ground.name = 'Ground';
	ground.rotation.x = -Math.PI / 2;
	ground.position.y = GROUND_Y;
	ground.receiveShadow = true;
	root.add(ground);

	// Each stem is a group pivoting at its base, so rotating it bends the whole plant.
	const tipGeometry = new THREE.SphereGeometry(0.11, 16, 12);
	const pivots = options.stems.map((stem, index) => {
		const pivot = new THREE.Group();
		pivot.name = `Stem ${index}`;
		pivot.position.set(stem.x, GROUND_Y, stem.z);
		const stalkGeometry = new THREE.CylinderGeometry(0.03, 0.09, stem.height, 10);
		// Move the cylinder up by half its height so its base sits on the pivot.
		stalkGeometry.translate(0, stem.height / 2, 0);
		const stalk = new THREE.Mesh(stalkGeometry, reed);
		stalk.castShadow = true;
		const tip = new THREE.Mesh(tipGeometry, tipMaterial);
		tip.position.y = stem.height;
		tip.castShadow = true;
		pivot.add(stalk, tip);
		root.add(pivot);
		return pivot;
	});

	const fill = new THREE.HemisphereLight('#dff5e6', '#1a2622', 1.2);
	const key = new THREE.DirectionalLight('#fff1d6', 1.5);
	key.name = 'Key light';
	key.position.set(3, 6, 4);
	key.castShadow = true;
	key.shadow.mapSize.set(1024, 1024);
	key.shadow.camera.left = key.shadow.camera.bottom = -GROUND_RADIUS;
	key.shadow.camera.right = key.shadow.camera.top = GROUND_RADIUS;
	key.shadow.normalBias = 0.025;
	root.add(fill, key);

	let disposed = false;
	return {
		update({ values, reducedMotion }) {
			if (disposed) return;
			pivots.forEach((pivot, index) => {
				// Reduced motion keeps the shape still; the light below still tells the story.
				const bend = reducedMotion ? 0 : finite(values.bends[index]);
				pivot.rotation.z = -bend * MAX_BEND_RADIANS;
			});
			const daylight = Math.min(1, Math.max(0, finite(values.daylight)));
			key.intensity = 1.5 + daylight * 3.5;
			tipMaterial.emissiveIntensity = 0.15 + daylight * 1.2;
		},
		resize(viewport) {
			// The host owns the camera and renderer size; nothing here depends on resolution yet.
			root.userData.viewport = { ...viewport };
		},
		dispose() {
			if (disposed) return;
			disposed = true;
			scene.remove(root);
			const geometries = new Set<Three.BufferGeometry>();
			const materials = new Set<Three.Material>();
			root.traverse((object) => {
				const mesh = object as Three.Mesh;
				if (mesh.geometry) geometries.add(mesh.geometry);
				if (mesh.material) materials.add(mesh.material as Three.Material);
			});
			geometries.forEach((geometry) => geometry.dispose());
			materials.forEach((material) => material.dispose());
			key.shadow.map?.dispose();
			root.clear();
		},
	};
}
