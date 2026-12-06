# Evidence: the setting and the travelling wind

Recorded 2026-12-06, after the A3 release (`v1.0.0`). Everything here was run by the AI assistant, not by the student; see the last section. What was built and why is in the [concept](../concept.md#the-setting); how it works is in the [architecture](../architecture.md#wind-and-setting).

## What changed

The garden stood on a dark disc against a dark page. It now stands in a rolling meadow of grass and wild flowers, in a country with a castle, a windmill, cottages, standing stones, trees, hills, mountains, a sun, a moon and clouds. The sound no longer reaches every plant at once: it crosses the bed as wind, and the wind is drawn.

| Silence | Three registers playing |
| --- | --- |
| ![Nothing moves: pennants hang, sails are still, no streaks](setting-silence.png) | ![Reeds lean, pennants stream to the right, sails have turned](setting-playing.png) |

| Opposite side | Wind direction 90°, seen from the side | Reduced motion, sound playing |
| --- | --- | --- |
| ![The field with poppies and cornflowers, trees and hills behind](setting-back.png) | ![Pennant, reeds and grass all go toward the camera's left](setting-wind-90.png) | ![Plants upright, pennants hanging, sails stopped, no streaks](setting-reduced-motion.png) |

Screenshots: headless Chromium (Playwright 1.65.1) on the laptop's GPU, 1440 × 1000, against the production build, playing a generated file with 100 Hz, 660 Hz and 4.5 kHz sines together. In the first shot the page reads 29 FPS because it was taken less than a second after loading.

## The wind crosses the bed

Designed: the sound enters at the upwind edge of the bed and travels at 9 units a second.

Measured in the browser (`a gust crosses the garden: the reeds upwind bend before the reeds downwind`, `test/e2e/wind.spec.ts`): the three-register file is started, and on every frame the first moment each reed is seen bent by more than 0.03 is noted. The third of the reeds furthest downwind stands 3.16 units further along the wind than the third furthest upwind.

| Wind direction | Downwind third reached later by | Speed that implies |
| --- | --- | --- |
| 0° | 349 ms | 9.1 units a second |
| 180° | −373 ms: the same reeds are now upwind, and move first | 8.5 units a second |

Two runs on 2026-12-06 gave 356 and 349 ms at 0°, 351 and 373 ms at 180°. The measurement ran on the software renderer, where a frame takes about 80 ms, so each arrival is known to the nearest frame and the speeds are no better than ±15%. The order reversing with the direction is the point: it is the wind, not the plants.

`the wind profile handed to the scene rises upwind first and is calm in silence` checks the profile the surroundings read: all zero before Play, above 0.05 at both ends while playing, and back under 0.001 after a pause.

In unit tests (`test/wind.test.ts`, `test/simulation.test.ts`): a gust reaches a stem 6 units downwind two thirds of a second after one at the edge; turning the wind turns which stem is first; the same sequence of frames gives the same bends at any frame rate, because the record of the sound is kept at a fixed 120 samples a second; `reset()` clears the wind with the springs.

One consequence, also in the [concept](../concept.md#the-setting): after a pause the sound already in the air keeps crossing, so the downwind edge of the bed is pushed for up to 0.69 s more before its springs are left to decay. The tail lengths in [A2 evidence](a2.md) were measured before this change, from the moment of the pause, and were not measured again.

## Everything around the bed rests in silence

Each part has a unit test that calm air, an empty gust profile and reduced motion all leave it exactly where it was built:

| Part | Follows the wind by | Test file |
| --- | --- | --- |
| Grass, 2,600 tufts of three blades | Leaning tips, more for taller blades, with a shimmer of 25% | `test/field.test.ts` |
| Wild flowers, 960 in 30 patches | Leaning by the same rule; the head moves in one piece | `test/flowers.test.ts` |
| Streaks, 40 ribbons | Moving at the wind's speed where they are, as visible as it is strong | `test/streaks.test.ts` |
| Pennants, 4 | Hanging in calm, streaming out by 45% of full wind, rippling | `test/pennants.test.ts` |
| Windmill sails | Turning at up to 2.4 radians a second | `test/scenery.test.ts` |
| Clouds | Drifting round the garden | `test/resonant-garden.test.ts` |

The land is a function of place. `test/terrain.test.ts` checks that it is exactly level under the bed, rolls by less than half a unit where the camera can go, by more than a unit out in the field, never steps, and is level again where the hills begin. The grass, the flowers and the meadow are each checked to stand at the height it gives.

## Cost

Machine: laptop, Intel Core i7-1185G7 with Iris Xe graphics (Tiger Lake GT2), Linux, Mesa. Viewport 1440 × 1000, device pixel ratio 1.

| What | Before the setting ([A2](a2.md), [A3](a3.md)) | Now |
| --- | --- | --- |
| Triangles | 17,280 | 118,948: the bed's 17,280 and 101,668 around it |
| Draw calls | 5 | 17 |
| Frame rate on the GPU, three registers playing | 60.0 fps, median 16.7 ms | 60.0 fps over 300 frames, median 16.7 ms, 95th percentile 16.7 ms, slowest 16.8 ms, at full quality |
| Frame rate without a GPU (software renderer) | 20 fps at half the plants | 12.6 fps (79 ms a frame over 6 s) at the lowest step: a quarter of the plants, no grass, flowers or trees |
| The host's own timing test without a GPU, which averages from page load and so includes the seconds before the garden has stepped down | 15.4 fps (A2) | 9.7 and 9.8 fps in two runs |
| Browser suite, locally | 19 tests, 3.8 min | 21 tests, 6.8 and 7.0 min |

Triangles around the bed, counted from the built geometry: the country 50,052 (trees are most of it), grass 23,400, clouds 10,080, meadow 5,760, flowers 5,760, streaks 2,560, sky 2,208, mountains 720, hills 576, sails 424, the rest under 150.

The GPU figure is capped by the display's 60 Hz, so it shows that the setting fits in a frame on this machine, not how much room is left.

**Without a GPU the setting costs.** Parts were hidden one after another at the lowest quality step and the frame time read over 5 s each:

| Still drawn | Frame time |
| --- | --- |
| Everything left at the lowest step (then: 40% of the trees) | 104 ms |
| Without the country | 80 ms |
| and without the clouds | 79 ms |
| and without streaks, pennants and sails | 75 ms |
| and without hills, mountains, moon and sun | 70 ms |
| and without the meadow | 57 ms |
| and without the sky | 44 ms |

The trees were the largest single cost, so the quality steps were changed: they now draw half, then a quarter, then none of the trees, bushes and rocks, and the frame at the lowest step went from 104 ms to 79 ms. What is left is the meadow and the sky, 13 ms each. Both cover the screen where there used to be an empty background, and the garden cannot stop drawing the ground and the sky. So a machine with no usable GPU now gets about 13 frames a second where it had 20. Sound, controls and motion still work; all 21 browser tests pass on that renderer.

## Checks run

`pnpm run check`; unit tests, 104 passing (45 before); the browser suite, 21 passing on the software renderer, run twice, the second time on the code as committed. A test in `test/e2e/release.spec.ts` was corrected: it compared the geometry count after a lost graphics context with the count before it, which only held while nothing was ever hidden. A new context holds what has been drawn since, so the test now requires no more than before, and exactly the same after three track replacements.

## Not verified

- Nobody has watched the setting in a real browser except through these screenshots, and the student's own look at earlier versions during the session. Whether it helps the listener see the tail of a sound, or distracts from it, is a judgement nobody has made.
- No real weaker device, and no phone: the view was composed for a landscape stage. On a narrow screen the camera stands further back; that framing was not looked at.
- The tail lengths of A2 were not measured again with the travelling wind.
- No memory profile. Nothing is allocated per frame by reading the code, not by measurement.
- No screen reader, as before. The stage is decoration to assistive technology; the setting adds no control and no text, and the axe scan still passes.
- Only generated sine files were played, never music.
