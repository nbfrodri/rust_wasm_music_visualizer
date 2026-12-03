import type * as Three from 'three';
import type { PlantedStem } from '../garden/layout.ts';
import type { Band, Features } from '../garden/simulation.ts';

/** What the host hands the garden each frame. No audio or DOM reaches this module. */
export interface GardenValues {
	/** Bend of each stem, in the order of `options.stems`. Rest is 0. */
	bends: ArrayLike<number>;
	/** Smoothed overall level in 0..1; brightens the scene. */
	daylight: number;
	/** Smoothed high-band level in 0..1; lights the tips of the stalks. */
	glow: number;
	/** Direction the stems lean toward, as an angle in the ground plane. 0 is +x. */
	windRadians: number;
}

export interface VisualizerContext {
	scene: Three.Scene;
	THREE: typeof Three;
	/** Refreshed by the host before every update. Unused: `values` carries everything. */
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
export const GROUND_Y = -1.15;
const GROUND_RADIUS = 4.2;
const TIP_RADIUS = 0.065;

/** Designed look of each species: instanced mesh name, base radius, colours at tint 0 and 1. */
const LOOK: Readonly<Record<Band, { name: string; radius: number; from: string; to: string }>> = {
	bass: { name: 'Reeds', radius: 0.05, from: '#3f7a52', to: '#6b9a5c' },
	mid: { name: 'Grasses', radius: 0.032, from: '#6fae62', to: '#a8c66c' },
	high: { name: 'Stalks', radius: 0.02, from: '#b9c98a', to: '#e2d6a0' },
};
const ORDER: readonly Band[] = ['bass', 'mid', 'high'];

const finite = (value: number | undefined) => (Number.isFinite(value) ? (value as number) : 0);
const unit = (value: number | undefined) => Math.min(1, Math.max(0, finite(value)));

export function createVisualizer({ scene, THREE, options }: VisualizerContext): Visualizer {
	const { stems } = options;
	const root = new THREE.Group();
	root.name = 'Resonant Garden';
	scene.add(root);

	const ground = new THREE.Mesh(
		new THREE.CircleGeometry(GROUND_RADIUS, 64),
		new THREE.MeshStandardMaterial({ color: '#33443a', roughness: 0.95 }),
	);
	ground.name = 'Ground';
	ground.rotation.x = -Math.PI / 2;
	ground.position.y = GROUND_Y;
	ground.receiveShadow = true;
	root.add(ground);

	// One instanced mesh per species: a unit-height stem, scaled per instance. The
	// geometry is moved up by half its height so its base sits on the instance origin.
	const species = ORDER.map((band) => {
		const look = LOOK[band];
		const first = stems.findIndex((stem) => stem.band === band);
		const count = stems.filter((stem) => stem.band === band).length;
		const geometry = new THREE.CylinderGeometry(0.35, 1, 1, 6, 1).translate(0, 0.5, 0);
		const mesh = new THREE.InstancedMesh(
			geometry, new THREE.MeshStandardMaterial({ roughness: 0.75 }), count,
		);
		mesh.name = look.name;
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		// Instances move every frame, so the bounds computed once would go stale.
		mesh.frustumCulled = false;
		const from = new THREE.Color(look.from);
		const to = new THREE.Color(look.to);
		const colour = new THREE.Color();
		for (let i = 0; i < count; i++) {
			mesh.setColorAt(i, colour.lerpColors(from, to, stems[first + i]!.tint));
		}
		root.add(mesh);
		return { mesh, first: Math.max(first, 0), radius: look.radius };
	});

	const stalks = species[2]!;
	const tipMaterial = new THREE.MeshStandardMaterial({
		color: '#f2d68a', emissive: '#f2c14e', emissiveIntensity: 0.2, roughness: 0.4,
	});
	const tips = new THREE.InstancedMesh(
		new THREE.SphereGeometry(TIP_RADIUS, 12, 8), tipMaterial, stalks.mesh.count,
	);
	tips.name = 'Tips';
	tips.castShadow = true;
	tips.frustumCulled = false;
	root.add(tips);

	const fill = new THREE.HemisphereLight('#dff5e6', '#1a2622', 1.4);
	const key = new THREE.DirectionalLight('#fff1d6', 1.5);
	key.name = 'Key light';
	key.position.set(4, 7, 5);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.camera.left = key.shadow.camera.bottom = -GROUND_RADIUS;
	key.shadow.camera.right = key.shadow.camera.top = GROUND_RADIUS;
	key.shadow.normalBias = 0.02;
	root.add(fill, key);

	// Scratch objects reused every frame: update() allocates nothing.
	const matrix = new THREE.Matrix4();
	const position = new THREE.Vector3();
	const quaternion = new THREE.Quaternion();
	const scale = new THREE.Vector3();
	const axis = new THREE.Vector3();
	const tipScale = new THREE.Vector3(1, 1, 1);
	const upright = new THREE.Quaternion();

	let disposed = false;
	return {
		update({ values, reducedMotion }) {
			if (disposed) return;
			// Leaning the vertical toward the wind means turning around the horizontal
			// axis at right angles to it.
			const wind = finite(values.windRadians);
			const windX = Math.cos(wind);
			const windZ = Math.sin(wind);
			axis.set(windZ, 0, -windX);

			for (const { mesh, first, radius } of species) {
				for (let i = 0; i < mesh.count; i++) {
					const stem = stems[first + i]!;
					// Reduced motion keeps the shape still; light and glow still tell the story.
					const bend = reducedMotion ? 0 : finite(values.bends[first + i]);
					const lean = bend * MAX_BEND_RADIANS;
					quaternion.setFromAxisAngle(axis, lean);
					position.set(stem.x, GROUND_Y, stem.z);
					scale.set(radius, stem.height, radius);
					mesh.setMatrixAt(i, matrix.compose(position, quaternion, scale));
					if (mesh === stalks.mesh) {
						// The end of the stalk: its height along the leaned vertical.
						const sideways = Math.sin(lean) * stem.height;
						position.set(
							stem.x + windX * sideways,
							GROUND_Y + Math.cos(lean) * stem.height,
							stem.z + windZ * sideways,
						);
						tips.setMatrixAt(i, matrix.compose(position, upright, tipScale));
					}
				}
				mesh.instanceMatrix.needsUpdate = true;
			}
			tips.instanceMatrix.needsUpdate = true;

			key.intensity = 1.5 + unit(values.daylight) * 3.5;
			tipMaterial.emissiveIntensity = 0.2 + unit(values.glow) * 2.2;
		},
		resize(viewport) {
			// The host owns the camera and renderer size; nothing here depends on resolution.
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
			// An instanced mesh also owns GPU buffers for its matrices and colours.
			for (const { mesh } of species) mesh.dispose();
			tips.dispose();
			key.shadow.map?.dispose();
			root.clear();
		},
	};
}
