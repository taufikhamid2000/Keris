# Assets in the jetty

Everything here is free from [Poly Haven](https://polyhaven.com/license) under CC0: free to use, also in a paid game, no credit needed. Cost: US$0.

The files in `assets/v1` are smaller copies of the originals, saved as WebP. Shapes and the sky light are gzipped. A player downloads about 45 MB.

## Models

| Asset | Size | Used for |
| --- | --- | --- |
| [modular_wooden_pier](https://polyhaven.com/a/modular_wooden_pier) | 2K | path, posts, beams, gates, table, rope texture |
| [dutch_ship_large_01](https://polyhaven.com/a/dutch_ship_large_01) | 1K | the ship |
| [wooden_barrels_01](https://polyhaven.com/a/wooden_barrels_01) | 1K | barrels |
| [wine_barrel_01](https://polyhaven.com/a/wine_barrel_01) | 1K | one barrel |
| [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) | 1K | lanterns |
| [wicker_basket_02](https://polyhaven.com/a/wicker_basket_02) | 1K | baskets |
| [wooden_bucket_01](https://polyhaven.com/a/wooden_bucket_01) | 1K | buckets |
| [wooden_crate_01](https://polyhaven.com/a/wooden_crate_01) | 1K | wooden boxes |
| [cannon_01](https://polyhaven.com/a/cannon_01) | 1K | cannon |
| [brass_pot_01](https://polyhaven.com/a/brass_pot_01) | 1K | pot on the table |
| [antique_ceramic_vase_01](https://polyhaven.com/a/antique_ceramic_vase_01) | 1K | blue and white vase |
| [ceramic_vase_02](https://polyhaven.com/a/ceramic_vase_02) | 1K | brown jars (white vase, coloured brown) |
| [fern_02](https://polyhaven.com/a/fern_02) | 1K | ferns |

## The house in 2026

All of these are in one file, `models/house`, with fewer triangles and smaller pictures: [television_02](https://polyhaven.com/a/television_02), [painted_wooden_cabinet](https://polyhaven.com/a/painted_wooden_cabinet), [wooden_table_02](https://polyhaven.com/a/wooden_table_02), [plastic_monobloc_chair_01](https://polyhaven.com/a/plastic_monobloc_chair_01), [ceiling_fan](https://polyhaven.com/a/ceiling_fan), [wall_clock](https://polyhaven.com/a/wall_clock), [hanging_picture_frame_02](https://polyhaven.com/a/hanging_picture_frame_02), [hanging_picture_frame_03](https://polyhaven.com/a/hanging_picture_frame_03), [standing_picture_frame_01](https://polyhaven.com/a/standing_picture_frame_01), [round_spectacles](https://polyhaven.com/a/round_spectacles), [vintage_oil_lamp](https://polyhaven.com/a/vintage_oil_lamp), [sungka_board](https://polyhaven.com/a/sungka_board), [digital_wrist_watch](https://polyhaven.com/a/digital_wrist_watch), [plastic_thermos](https://polyhaven.com/a/plastic_thermos), [desk_lamp_arm_01](https://polyhaven.com/a/desk_lamp_arm_01), [mounted_fluorescent_lights](https://polyhaven.com/a/mounted_fluorescent_lights).

The keris, the cloth, the city outside and the family photos are made by code. The photos show people from the jetty.

## Surfaces

| Asset | Size | Used for |
| --- | --- | --- |
| [moss_wood](https://polyhaven.com/a/moss_wood) | 1K | moss |
| [bamboo_wall_02](https://polyhaven.com/a/bamboo_wall_02) | 1K | woven walls and trays |
| [thatch_roof_angled](https://polyhaven.com/a/thatch_roof_angled) | 2K | roof leaves, palm leaves |
| [hessian_230](https://polyhaven.com/a/hessian_230) | 1K | sacks |
| [rough_wood](https://polyhaven.com/a/rough_wood) | 1K | cracks in wet wood |
| [old_linoleum_flooring_01](https://polyhaven.com/a/old_linoleum_flooring_01) | 1K | floor in 2026 |
| [distressed_painted_planks](https://polyhaven.com/a/distressed_painted_planks) | 1K | walls in 2026 |
| [white_planks_clean](https://polyhaven.com/a/white_planks_clean) | 1K | ceiling and trim in 2026 |

## Sky

| Asset | Size | Used for |
| --- | --- | --- |
| [kloofendal_misty_morning_puresky](https://polyhaven.com/a/kloofendal_misty_morning_puresky) | 1K | soft sky light |
| [kloofendal_48d_partly_cloudy_puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | 2K | the clear day, in `assets/day1` |
| [dirt_floor](https://polyhaven.com/a/dirt_floor) | 1K | the paths, in `assets/day1` |


## Code

- [three.js 0.180.0](https://www.npmjs.com/package/three/v/0.180.0) (MIT licence)
- Copied from Keris (`src/`): the controls.
- Made by code in this folder, not downloaded: palm shapes, roof leaves, loose rope, sacks, water, fog and mist.

## The hero and the people

| What | Used for | Licence |
| --- | --- | --- |
| [MakeHuman](https://github.com/makehumancommunity/makehuman) body, eyes and skins, [MPFB2](https://github.com/makehumancommunity/mpfb2) bones | bodies and faces | CC0 |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) idle, walk and run | their movements | MIT, notice in MOVES-LICENSE.txt and in the page |

Their clothes, hats, hair and the keris were made by code. The nine people come from the older game: names, trades, spoken lines and clothes colours.

## The horse and the elephant

Made by code for this game, not downloaded. To rebuild `assets/ride1`, run `npm i --no-save meshoptimizer`, then `node horse.bake.mjs` and `node elephant.bake.mjs` in `jetty/sculpt`. Browsers keep these files for a year, so save a changed model in a new folder and update `DIR` in `jetty/src/steeds.js`.
