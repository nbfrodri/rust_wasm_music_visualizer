import type * as Three from 'three';
import { GROUND_RADIUS, random } from '../garden/layout.ts';
import { distanceAlongWind, strengthAt } from '../garden/wind.ts';
import { HAZE, SKY_RADIUS } from './backdrop.ts';
import { faceted, lumpy, merge, paint } from './build.ts';
import { createPennants, type PennantPlace } from './pennants.ts';
import { CASTLE, groundAt, WINDMILL } from './terrain.ts';

/**
 * The world the garden stands in: a castle on its hill, a windmill, cottages, a ring
 * of standing stones, trees, bushes and rocks, with mountains and a moon behind them.
 * It is scenery: none of it listens to a band. Only the windmill's sails and the
 * pennants move, and only with the wind. All shapes, places and colours are Designed.
 *
 * Everything that stands still is built from many simple shapes, painted and merged
 * into one mesh, so the whole world costs one draw call.
 */

const STONE = '#b9b2a2';
const STONE_DARK = '#958f82';
const SLATE = '#4d5896';
const TILE = '#a8523a';
const PLASTER = '#e6dcc0';
const TIMBER = '#5b4030';
const WINDOW = '#2b2a33';
/** Trees, bushes and rocks, before those that would stand on something built are left out. */
const WILD_THINGS = 120;
/** Radians a second the sails turn in full wind. */
const SAIL_SPEED = 2.4;
/** The sails face this way round the vertical: toward where the page first looks from. */
const SAIL_FACING = 0.64;
/** Where the garden's own two banners stand, behind the bed. */
const BANNERS: readonly (readonly [number, number])[] = [[-5, -1], [2.7, -4.9]];
const BANNER_HEIGHT = 3.3;
const STONE_RING: readonly [number, number] = [-4.1, -9.8];
/** The castle is modelled large and shrunk to this share, so that it fits the view from the garden. */
const CASTLE_SCALE = 0.8;
/** Tip of the spire and top of the keep's mast in the castle's own measure, before it is shrunk: x, height, z. */
const SPIRE_TOP: readonly [number, number, number] = [1.5, 8, -0.9];
const KEEP_TOP: readonly [number, number, number] = [0, 6.9, 0.2];

type Parts = Three.BufferGeometry[];

export interface Scenery {
	group: Three.Group;
	/** Turn the sails and shape the pennants for the wind. `still` leaves both at rest. */
	blow(gusts: ArrayLike<number>, windRadians: number, seconds: number, deltaSeconds: number, still: boolean): void;
	/** Draw only this share of the trees, bushes and rocks, 0..1. What is built always stays. */
	thin(share: number): void;
	/** Brightness of the mountains and the moon, which no light reaches: 1 is as designed. */
	light(brightness: number): void;
}

/** A ridged roof lying along x: `length` long, `width` across and `rise` high, with its eaves at height 0. */
function ridge(THREE: typeof Three, length: number, width: number, rise: number): Three.BufferGeometry {
	// A cylinder with three sides is a prism with a triangle for its ends. Turned, one
	// corner of the triangle points up: 1 above the middle, the other two 0.5 below it.
	const prism = new THREE.CylinderGeometry(1, 1, length, 3).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);
	return faceted(prism.translate(0, 0.5, 0).scale(1, rise / 1.5, width / Math.sqrt(3)));
}

/** Walls, corner towers, a gatehouse, a hall, a keep and a tall spire, around 0, 0 with their feet below 0. */
function castle(THREE: typeof Three, next: () => number): Parts {
	const parts: Parts = [];
	/** How far the stonework goes into the hill, so that no foot shows on the slope. */
	const BURIED = 1.2;
	// No two pieces are quite the same stone.
	const stone = () => new THREE.Color(STONE).lerp(new THREE.Color(STONE_DARK), next() * 0.7);
	/** A round tower. With a `roof` it ends in a cone of that height, without one in battlements. */
	const tower = (x: number, z: number, radius: number, height: number, roof: number) => {
		const put = (shape: Three.BufferGeometry, y: number, colour: Three.ColorRepresentation) => {
			parts.push(paint(THREE, shape.translate(x, y, z), colour));
		};
		put(new THREE.CylinderGeometry(radius, radius * 1.12, height + BURIED, 16), (height - BURIED) / 2, stone());
		// The top steps outward on a ring of stone, as real towers do.
		put(new THREE.CylinderGeometry(radius * 1.2, radius, 0.3, 16), height - 0.15, STONE_DARK);
		put(new THREE.CylinderGeometry(radius * 1.2, radius * 1.2, 0.25, 16), height + 0.125, stone());
		if (roof > 0) {
			put(new THREE.ConeGeometry(radius * 1.32, roof, 16), height + 0.25 + roof / 2, SLATE);
			put(new THREE.SphereGeometry(0.08, 8, 6), height + 0.25 + roof, '#d8b24a');
		}
		for (let around = 0; around < 8; around++) {
			const angle = (around / 8) * Math.PI * 2;
			// Battlements round an open top, and narrow windows lower down on every other side.
			if (roof === 0) put(new THREE.BoxGeometry(0.3, 0.4, 0.22).translate(0, 0, radius * 1.09).rotateY(angle), height + 0.45, STONE_DARK);
			if (around % 2 === 0) put(new THREE.BoxGeometry(0.12, 0.5, 0.06).translate(0, 0, radius * 1.02).rotateY(angle + 0.4), height * 0.68, WINDOW);
		}
	};
	const HALF = 3.2;
	for (let side = 0; side < 4; side++) {
		// Each wall is built along x at the far side, then turned to its own side.
		const turn = (side * Math.PI) / 2;
		parts.push(paint(THREE, new THREE.BoxGeometry(HALF * 2, 2.4 + BURIED, 0.5).translate(0, (2.4 - BURIED) / 2, HALF).rotateY(turn), stone()));
		// A walk along the top, wider than the wall, and the teeth that stand on it.
		parts.push(paint(THREE, new THREE.BoxGeometry(HALF * 2, 0.14, 0.7).translate(0, 2.4, HALF).rotateY(turn), STONE_DARK));
		for (let along = -2.6; along <= 2.6; along += 0.65) {
			parts.push(paint(THREE, new THREE.BoxGeometry(0.36, 0.38, 0.2).translate(along, 2.66, HALF + 0.24).rotateY(turn), STONE_DARK));
		}
	}
	for (const [x, z] of [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]] as const) tower(x, z, 0.8, 3.4, 1.7);
	// The gatehouse faces the garden: two small towers with the gate between them.
	tower(-0.85, HALF + 0.15, 0.45, 3, 1.1);
	tower(0.85, HALF + 0.15, 0.45, 3, 1.1);
	parts.push(paint(THREE, new THREE.BoxGeometry(1.1, 1.5, 0.6).translate(0, 0.75, HALF + 0.1), WINDOW));
	parts.push(paint(THREE, new THREE.BoxGeometry(0.8, 1.2, 0.66).translate(0, 0.6, HALF + 0.1), TIMBER));
	// Inside the walls: a hall with a ridged roof, the round keep with its mast, and the spire.
	parts.push(paint(THREE, new THREE.BoxGeometry(2.6, 3.2, 1.5).translate(-1.4, 1.4, -1.5), stone()));
	parts.push(paint(THREE, ridge(THREE, 2.9, 1.8, 1.1).translate(-1.4, 3, -1.5), SLATE));
	tower(KEEP_TOP[0], KEEP_TOP[2], 1.35, KEEP_TOP[1] - 1.5, 0);
	parts.push(paint(THREE, new THREE.CylinderGeometry(0.03, 0.04, 1.3, 6).translate(KEEP_TOP[0], KEEP_TOP[1] - 0.65, KEEP_TOP[2]), TIMBER));
	tower(SPIRE_TOP[0], SPIRE_TOP[2], 0.6, SPIRE_TOP[1] - 2.25, 2);
	return parts.map((part) => part.scale(CASTLE_SCALE, CASTLE_SCALE, CASTLE_SCALE));
}

/** A timber-framed cottage with a ridged roof, a door and a chimney, standing on 0, 0. */
function cottage(THREE: typeof Three, size: number, thatched: boolean): Parts {
	const parts: Parts = [
		// The walls go a little into the ground, for when the land slopes.
		paint(THREE, new THREE.BoxGeometry(1.7, 1.5, 1.2).translate(0, 0.35, 0), PLASTER),
		paint(THREE, ridge(THREE, 2, 1.56, 0.9).translate(0, 1.1, 0), thatched ? '#b59a58' : TILE),
		paint(THREE, new THREE.BoxGeometry(0.22, 0.7, 0.22).translate(0.5, 1.6, 0.2), STONE_DARK),
		paint(THREE, new THREE.BoxGeometry(0.32, 0.62, 0.06).translate(-0.3, 0.31, 0.61), TIMBER),
		paint(THREE, new THREE.BoxGeometry(0.28, 0.26, 0.06).translate(0.42, 0.62, 0.61), WINDOW),
	];
	// The frame: posts up both long walls and a rail along each.
	for (const face of [-0.61, 0.61]) {
		for (const post of [-0.82, -0.05, 0.82]) {
			parts.push(paint(THREE, new THREE.BoxGeometry(0.07, 1.1, 0.04).translate(post, 0.55, face), TIMBER));
		}
		parts.push(paint(THREE, new THREE.BoxGeometry(1.7, 0.07, 0.04).translate(0, 1.06, face), TIMBER));
	}
	return parts.map((part) => part.scale(size, size, size));
}

/** The windmill without its sails: a tapering tower with a gallery, a door, windows and a domed cap. */
function millTower(THREE: typeof Three): Parts {
	const front = (shape: Three.BufferGeometry, turn: number) => shape.rotateY(SAIL_FACING + turn);
	return [
		paint(THREE, new THREE.CylinderGeometry(0.75, 1.25, 4, 16).translate(0, 1.6, 0), PLASTER),
		paint(THREE, new THREE.CylinderGeometry(1.38, 1.3, 0.1, 16).translate(0, 1.35, 0), TIMBER),
		// Half a ball, drawn out upward.
		paint(THREE, new THREE.SphereGeometry(0.86, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 1).translate(0, 3.6, 0), TILE),
		paint(THREE, front(new THREE.BoxGeometry(0.42, 0.85, 0.1).translate(0, 0.42, 1.2), 0.9), TIMBER),
		paint(THREE, front(new THREE.BoxGeometry(0.22, 0.3, 0.1).translate(0, 2.1, 0.99), 0.9), WINDOW),
		paint(THREE, front(new THREE.BoxGeometry(0.22, 0.3, 0.1).translate(0, 2.6, 0.92), -1.1), WINDOW),
	];
}

/** Four sails round a hub, built facing +z with the hub on 0, 0, 0. Each is a frame of laths with cloth on it. */
function sails(THREE: typeof Three): Three.BufferGeometry {
	const parts: Parts = [paint(THREE, new THREE.CylinderGeometry(0.16, 0.16, 0.5, 10).rotateX(Math.PI / 2), TIMBER)];
	for (let sail = 0; sail < 4; sail++) {
		const turn = (sail * Math.PI) / 2;
		const lath = (width: number, height: number, x: number, y: number) => {
			parts.push(paint(THREE, new THREE.BoxGeometry(width, height, 0.05).translate(x, y, 0.2).rotateZ(turn), TIMBER));
		};
		lath(0.08, 2.7, 0, 1.35);
		lath(0.04, 1.95, 0.58, 1.65);
		for (let bar = 0; bar < 5; bar++) lath(0.58, 0.04, 0.29, 0.7 + bar * 0.47);
		parts.push(paint(THREE, new THREE.BoxGeometry(0.52, 1.9, 0.02).translate(0.31, 1.65, 0.19).rotateZ(turn), '#efe6cf'));
	}
	return merge(THREE, parts);
}

/** A tree standing on 0, 0: a pine, or a round-headed tree, sometimes in blossom. */
function tree(THREE: typeof Three, kind: number, size: number, shade: number): Parts {
	const trunk = (height: number, radius: number) => (
		paint(THREE, new THREE.CylinderGeometry(radius * 0.5, radius, height, 8).translate(0, height / 2 - 0.2, 0), TIMBER)
	);
	const parts: Parts = [];
	if (kind < 0.3) {
		parts.push(trunk(1.3, 0.16));
		const low = new THREE.Color('#1f4731');
		const high = new THREE.Color('#3f7648').lerp(new THREE.Color('#5c8f50'), shade);
		// Five skirts of branches, each smaller, higher and lighter than the one below.
		for (let tier = 0; tier < 5; tier++) {
			const skirt = new THREE.ConeGeometry(0.95 - tier * 0.16, 1.05, 12);
			parts.push(paint(THREE, skirt.translate(0, 1 + tier * 0.52, 0), low.clone().lerp(high, tier / 4)));
		}
	} else {
		parts.push(trunk(2.1, 0.2));
		const dark = kind > 0.86 ? new THREE.Color('#d48fb8') : new THREE.Color('#2f5f31').lerp(new THREE.Color('#5c8a3c'), shade);
		const light = kind > 0.86 ? new THREE.Color('#f6dbe8') : dark.clone().lerp(new THREE.Color('#a9c463'), 0.55);
		// A crown of four uneven balls: x, height, z and size of each. The higher, the lighter.
		const balls = [[0, 2.3, 0, 1], [0.65, 1.95, 0.25, 0.68], [-0.55, 2.05, -0.35, 0.62], [0.1, 2.95, -0.1, 0.58]] as const;
		balls.forEach(([x, y, z, radius], ball) => {
			const round = lumpy(new THREE.IcosahedronGeometry(radius, 2), 0.22, shade * 9 + ball);
			parts.push(paint(THREE, round.scale(1, 0.85, 1).translate(x, y, z), dark.clone().lerp(light, (y - 1.9) / 1.1)));
		});
	}
	return parts.map((part) => part.scale(size, size, size));
}

/** A bush: two uneven balls, low and wide. */
function bush(THREE: typeof Three, size: number, shade: number): Parts {
	const colour = new THREE.Color('#355f33').lerp(new THREE.Color('#6a9146'), shade);
	return [[0, 0.35, 0, 1], [0.6, 0.25, 0.2, 0.7]].map(([x, y, z, radius], ball) => {
		const round = lumpy(new THREE.IcosahedronGeometry(radius! * size, 2), 0.25, shade * 7 + ball);
		return paint(THREE, round.scale(1, 0.7, 1).translate(x! * size, y! * size, z! * size), ball === 0 ? colour : colour.clone().multiplyScalar(0.85));
	});
}

/** Trees, bushes and rocks scattered over the land, clear of the bed and of what is built. */
function wilds(THREE: typeof Three, next: () => number, add: (parts: Parts, x: number, z: number, turn?: number) => void): void {
	const between = (min: number, max: number) => min + (max - min) * next();
	const built: readonly (readonly [number, number, number])[] = [
		[...CASTLE, 8.5], [...WINDMILL, 3.5], [...STONE_RING, 3.6], [BANNERS[0]![0], BANNERS[0]![1], 1], [BANNERS[1]![0], BANNERS[1]![1], 1],
	];
	// Kinds take turns, so drawing only the first part of the list thins every kind alike.
	for (let thing = 0; thing < WILD_THINGS; thing++) {
		const kind = thing % 4;
		// Trees keep clear of where the camera can go; only low things grow close to the bed.
		const [from, to] = kind < 2 ? [15, 37] : kind === 2 ? [GROUND_RADIUS + 0.9, 16] : [GROUND_RADIUS + 0.6, 30];
		const angle = between(0, Math.PI * 2);
		const radius = between(from, to);
		const x = Math.cos(angle) * radius;
		const z = Math.sin(angle) * radius;
		let parts: Parts;
		if (kind < 2) parts = tree(THREE, next(), between(0.75, 1.5), next());
		else if (kind === 2) parts = bush(THREE, between(0.3, 0.65), next());
		else {
			const size = between(0.2, 0.6);
			parts = [paint(THREE, lumpy(new THREE.IcosahedronGeometry(size, 1), 0.3, next() * 9).scale(1, 0.6, 0.8).translate(0, size * 0.2, 0), '#8f8f86')];
		}
		// Made before the place is judged, so that leaving one out does not move the rest.
		if (built.some(([bx, bz, room]) => Math.hypot(x - bx, z - bz) < room)) parts.forEach((part) => part.dispose());
		else add(parts, x, z, between(0, Math.PI * 2));
	}
}

/**
 * Everything that stands still, as one geometry. `steps` counts its corners after what
 * is built and then after each wild thing, so that fewer of those can be drawn.
 */
function landmarks(THREE: typeof Three, next: () => number): { geometry: Three.BufferGeometry; steps: number[] } {
	const all: Parts = [];
	let corners = 0;
	/** Turn shapes that stand on 0, 0 and put them on the land at x, z. */
	const add = (parts: Parts, x: number, z: number, turn = 0) => {
		for (const part of parts) {
			all.push(part.rotateY(turn).translate(x, groundAt(x, z), z));
			// Merging lists three corners for every triangle.
			corners += part.index ? part.index.count : part.getAttribute('position').count;
		}
	};
	add(castle(THREE, next), ...CASTLE);
	add(millTower(THREE), ...WINDMILL);
	// A hamlet below the castle and a farm by the mill.
	const cottages: readonly (readonly [number, number, number, number])[] = [
		[-13.5, -24, 0.4, 1], [-11.5, -27, 1.9, 0.85], [3.5, -24.5, 2.6, 1.1], [5.5, -27.5, 0.9, 0.9], [-15.5, -10, 1.2, 0.9], [-14.5, -14.5, 2.9, 0.75],
	];
	cottages.forEach(([x, z, turn, size], house) => add(cottage(THREE, size, house % 2 === 1), x, z, turn));
	// Seven standing stones in a ring, each a little different and none quite upright.
	for (let stone = 0; stone < 7; stone++) {
		const angle = (stone / 7) * Math.PI * 2;
		const height = 1.5 + next() * 1.2;
		const block = lumpy(new THREE.CylinderGeometry(0.26, 0.4, height + 0.6, 7, 3), 0.18, stone);
		const leaning = faceted(block.scale(1, 1, 0.6).translate(0, height / 2 - 0.3, 0).rotateZ((next() - 0.5) * 0.25));
		add([paint(THREE, leaning, '#9c9c92')], STONE_RING[0] + Math.cos(angle) * 2.3, STONE_RING[1] + Math.sin(angle) * 2.3, -angle);
	}
	for (const [x, z] of BANNERS) {
		add([paint(THREE, new THREE.CylinderGeometry(0.035, 0.06, BANNER_HEIGHT + 0.4, 8).translate(0, BANNER_HEIGHT / 2 - 0.2, 0), TIMBER)], x, z);
	}
	const steps = [corners];
	wilds(THREE, next, (parts, x, z, turn) => {
		add(parts, x, z, turn);
		steps.push(corners);
	});
	return { geometry: merge(THREE, all), steps };
}

/** A ring of sharp peaks, pale with distance, with snow on the highest. Drawn without fog, already hazed. */
function createMountains(THREE: typeof Three, next: () => number): Three.Mesh {
	const STEPS = 180;
	const RADIUS = SKY_RADIUS - 9;
	const foot = new THREE.Color(HAZE);
	const rock = new THREE.Color('#8fa3ba');
	const snow = new THREE.Color('#f5f8fc');
	const top = new THREE.Color();
	// Whole numbers of ridges fit round the circle, so the end meets the start.
	const ridges = [3, 5, 8, 13, 21].map((count) => ({ count, phase: next() * Math.PI * 2, weight: 1 / Math.sqrt(count) }));
	const total = ridges.reduce((sum, ridge) => sum + ridge.weight, 0);
	const positions: number[] = [];
	const colours: number[] = [];
	const indices: number[] = [];
	for (let step = 0; step < STEPS; step++) {
		const angle = (step / STEPS) * Math.PI * 2;
		let level = 0;
		// 1 - |sin| has sharp tops and round valleys: the opposite of a rolling hill.
		for (const ridge of ridges) level += ridge.weight * (1 - Math.abs(Math.sin((angle * ridge.count) / 2 + ridge.phase)));
		const height = 5 + 15 * (level / total) ** 1.6;
		const x = Math.cos(angle) * RADIUS;
		const z = Math.sin(angle) * RADIUS;
		const ground = groundAt(x, z);
		// Foot, a line of bare rock most of the way up, and the peak.
		positions.push(x, ground, z, x, ground + height * 0.6, z, x, ground + height, z);
		top.lerpColors(rock, snow, THREE.MathUtils.smoothstep(height, 9, 15));
		colours.push(foot.r, foot.g, foot.b, rock.r, rock.g, rock.b, top.r, top.g, top.b);
		const here = step * 3;
		const there = ((step + 1) % STEPS) * 3;
		indices.push(here, here + 1, there, there, here + 1, there + 1, here + 1, here + 2, there + 1, there + 1, here + 2, there + 2);
	}
	const geometry = new THREE.BufferGeometry();
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
	geometry.setIndex(indices);
	const mountains = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
	mountains.name = 'Mountains';
	return mountains;
}

/** A large pale moon, low in the day sky beside the castle. */
function createMoon(THREE: typeof Three): Three.Mesh {
	const direction = new THREE.Vector3(-0.02, 0.3, -1).normalize();
	const disc = new THREE.CircleGeometry(3, 40);
	disc.lookAt(direction);
	// See-through, as the moon is by day; it writes no depth so the sky behind it is untouched.
	const moon = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({
		color: '#f3f7fb', transparent: true, opacity: 0.6, depthWrite: false, fog: false, side: THREE.DoubleSide,
	}));
	moon.name = 'Moon';
	moon.position.copy(direction).multiplyScalar(SKY_RADIUS - 2);
	return moon;
}

export function createScenery(THREE: typeof Three, seed: number): Scenery {
	const next = random(seed);
	const mountains = createMountains(THREE, next);
	const moon = createMoon(THREE);
	const material = new THREE.MeshLambertMaterial({ vertexColors: true });
	const { geometry, steps } = landmarks(THREE, next);
	const world = new THREE.Mesh(geometry, material);
	world.name = 'Landmarks';

	const wheel = new THREE.Mesh(sails(THREE), material);
	wheel.name = 'Sails';
	// The hub sits high on the tower, in front of it on the side the sails face.
	wheel.position.set(
		WINDMILL[0] + Math.sin(SAIL_FACING) * 1.1, groundAt(...WINDMILL) + 3.2, WINDMILL[1] + Math.cos(SAIL_FACING) * 1.1,
	);
	wheel.rotation.y = SAIL_FACING;

	const castleTop = groundAt(...CASTLE);
	const flags: PennantPlace[] = [
		...[SPIRE_TOP, KEEP_TOP].map(([x, height, z], tower) => ({
			x: CASTLE[0] + x * CASTLE_SCALE, y: castleTop + height * CASTLE_SCALE, z: CASTLE[1] + z * CASTLE_SCALE,
			length: 1.6, colour: tower === 0 ? '#c8322c' : '#e3b93c',
		})),
		...BANNERS.map(([x, z], banner) => ({
			x, y: groundAt(x, z) + BANNER_HEIGHT, z, length: 1.3, colour: banner === 0 ? '#c8322c' : '#3c5fc0',
		})),
	];
	const pennants = createPennants(THREE, flags);
	const group = new THREE.Group();
	group.name = 'Scenery';
	group.add(mountains, moon, world, wheel, pennants.mesh);
	const far = [mountains.material, moon.material] as Three.MeshBasicMaterial[];
	const moonColour = far[1]!.color.clone();

	return {
		group,
		blow(gusts, windRadians, seconds, deltaSeconds, still) {
			pennants.wave(gusts, windRadians, seconds, still);
			if (still) return;
			// No wind, no turning: like everything else here, the mill rests in silence.
			const strength = strengthAt(gusts, distanceAlongWind(WINDMILL[0], WINDMILL[1], windRadians));
			wheel.rotation.z -= strength * SAIL_SPEED * Math.max(0, deltaSeconds);
		},
		thin(share) {
			// `steps` has one entry more than there are wild things: the first is what is built.
			const kept = Math.round((steps.length - 1) * Math.min(1, Math.max(0, share)));
			geometry.setDrawRange(0, steps[kept]!);
		},
		light(brightness) {
			far[0]!.color.setScalar(brightness);
			far[1]!.color.copy(moonColour).multiplyScalar(brightness);
		},
	};
}
