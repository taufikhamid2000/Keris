# Assets in the jetty

Everything here is free from [Poly Haven](https://polyhaven.com/license) under CC0: free to use, also in a paid game, no credit needed. Cost: US$0.

The files in `assets/v1` are smaller copies of the originals, saved as WebP. Shapes and the sky light are gzipped. A player downloads about 29 MB.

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

## Surfaces

| Asset | Size | Used for |
| --- | --- | --- |
| [moss_wood](https://polyhaven.com/a/moss_wood) | 1K | moss |
| [bamboo_wall_02](https://polyhaven.com/a/bamboo_wall_02) | 1K | woven walls and trays |
| [thatch_roof_angled](https://polyhaven.com/a/thatch_roof_angled) | 2K | roof leaves, palm leaves |
| [hessian_230](https://polyhaven.com/a/hessian_230) | 1K | sacks |
| [rough_wood](https://polyhaven.com/a/rough_wood) | 1K | cracks in wet wood |

## Sky

| Asset | Size | Used for |
| --- | --- | --- |
| [kloofendal_misty_morning_puresky](https://polyhaven.com/a/kloofendal_misty_morning_puresky) | 1K | soft sky light |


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
