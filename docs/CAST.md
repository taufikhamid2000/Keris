# The cast: our own people for 1511 Melaka (plan, for approval)

## Where we are

- **One body for everyone.** The player, every guard and all the townsfolk use the same file: Quaternius's CC0
  *Universal Base Character*. `pendekar/character.glb` and `guard/character.glb` are byte-for-byte the same model.
  - Townsfolk are that body tinted, with a cylinder for a kain.
  - Riders are block figures.
- **One animation file.** All of them are driven by `shared/animations.glb`, Quaternius's *Universal Animation
  Library*. It holds 15 clips: Idle, Walk, Jog, Crouch ×2, Jump, Roll, Sword_Attack, Sword_Idle, Punch_Cross,
  Hit_Chest, Death01, Sitting_Idle, Swim ×2.
- **The skeleton** uses Unreal-style bone names: `pelvis`, `spine_01-03`, `hand_r`, and so on.

## The route

We keep the skeleton and the animations, and replace the bodies.

1. **Build each figure in Blender** in the same script style as the buildings (`scripts/blender/cast.py` on `kit.py`).
   The clothing is modelled over the Quaternius base body, so proportions and joints stay right.
2. **Skin it to the same armature.** A Data Transfer modifier copies the bone weights from the base body onto each
   piece of clothing. It's then joined into one skinned mesh per figure, which keeps 100+ figures on screen cheap.
3. **Export a GLB** with the armature and the mesh only, no clips. The game already shares `animations.glb` across
   roles, so every new figure animates on day one with no retargeting.
4. **Licence.** Quaternius is CC0, so the bodies can be committed and redistributed. Mixamo files can't be.

**Budget:** about 5–6k triangles and one material (vertex colours, like the buildings) per figure. Variety comes
from cloth colours, headwear and props, switched per person at no extra cost.

## Who (first pass)

| # | Figure | Dress (c. 1511) | Replaces |
|---|---|---|---|
| 1 | Orang kampung (townsman) | baju and seluar, kain sarung at the waist, destar or semutar; variants: terendak hat (farmer), bare-chested with sarung (fisherman) | the folk |
| 2 | Perempuan kampung (townswoman) | long baju kurung over kain sarung, selendang or kerudung over the head; variant: kemban for work | the folk |
| 3 | Soldado (Portuguese soldier) | morion helmet, padded doublet with a breastplate, hose and boots; arquebus or halberd | the guards |
| 4 | Pendekar (the player) | dark baju and seluar, songket samping, tengkolok, keris at the front of the waist | the player |
| 5 | Saudagar Cina (Chinese merchant) | long Ming robe, cloth cap, hair in a topknot | the kedai cina keepers |
| 6 | Saudagar Gujerat / Keling (merchant) | white jama or dhoti, turban, shawl | the cloth sellers, the Pasar |
| 7 | Ulama (religious teacher) | white jubah, serban, prayer beads | the rumah ulama, the imam |
| 8 | Penghulu / orang besar (village headman or noble) | songket samping, tanjak, keris; on the roads, the riders | the riders, chiefs |
| 9 | Hulubalang (the Laksamana's men, later) | baju, tengkolok, tombak and round shield | a Malay guard force |
| 10 | Pandai besi (smith; done, `FIGURE=pandai`, `pandai/`) | bare to the waist, as Barbosa says Melaka's men went (fact sheet H38); a plain cotton kain hitched up round the hips and thighs with its end pleated in front, a cloth belt, a headcloth; barefoot | the smith and his helper at the forges (the bench is minded by the townsfolk) |

**Colours follow the period and the law.** Indigo, red, brown and white for common people. **Yellow is only for
royalty** under the Undang-undang Melaka, so no townsperson wears it.

## Poses to add (keyed in Blender on the same skeleton)

Most of these are held poses, which are quick to key:

- for prayer: rukuk, sujud, duduk tahiyat;
- duduk bersila (sitting cross-legged);
- two talking gestures;
- silat: kuda-kuda stance, a tangkis (block), a kuncian (lock);
- rowing a sampan, carrying a basket, riding seated.

These replace the stand-and-sit stand-ins now used at prayer and silat.

## Steps (each one shippable)

1. **Tooling and the townsman (figure 1).** `cast.py`, a turntable render for you to check, the folk switched to it,
   and the crowd picking a variant for each person.
2. **The townswoman (figure 2).** This needs the female base character from the same free Quaternius pack. It's a
   download you'd do (itch.io, "No thanks, just take me to the downloads").
3. **The Portuguese soldier (figure 3).** Guards stop looking like the player.
4. **The pendekar (figure 4).**
5. **Merchants, ulama and headman (5–8), and the prayer, silat and talking poses.** Shopkeepers are matched to their
   shop: kedai cina → the Chinese merchant, cloth → the Gujarati merchant.

## Decided (2026-11-29)

1. **Style: realistic.** Cloth is the body's own surface lifted off it (it keeps the bone weights), with woven,
   creased textures and songket painted in numpy and baked by Cycles into one 2048 atlas per figure.
2. **The pendekar first** (done: `scripts/blender/cast.py`). Since the folk are Malays of the same town, they share
   his figure for now, each dressed in other colours by `src/game/cloth.ts` (skin tone, baju, samping, headcloth
   recoloured per atlas quarter, the songket's figures kept). The foreigners (Chinese, Gujarati, Portuguese) get
   their own figures, since they did look different.
3. **The townswoman from the male base** (done), no download: the bones stay put (the shared clips set every bone's
   place) and only the mesh is reshaped (limbs, neck, shoulders, waist, hips, jaw, nose). A long baju over an
   ankle-length kain sarung, a selendang over the head. Two in five on the roads and at home are women
   (`isWoman` in `src/game/folk.ts`). Build: `FIGURE=perempuan blender -b -P scripts/blender/cast.py -- <outdir>`.
4. **The Portuguese soldier** (done), replacing the red-tinted guards and targets: a morion, a breastplate over a quilted
   doublet, puffed breeches, hose and boots, bearded. The steel is a second material (the atlas has no metal). He
   carries a halberd (`src/game/halberd.ts`: set in his right hand by the game, not part of the model), no arquebus
   yet. Build with `FIGURE=soldado`.
5. **The Chinese merchant** (done): a cross-collared robe with wide sleeves, sash, six-panel cap and cloth shoes. The
   people of a kedai cina are him (`kindOf` in `src/game/folk.ts`), in varied robes (`dressMerchant`). Build with
   `FIGURE=cina`.
6. **The Gujarati merchant** (done): a white jama over a dhoti, wound turban, sash and shoulder shawl, pointed shoes,
   full beard. The people of the kedai deret (cloth) and the spice stalls are him. Build with `FIGURE=gujerat`.
7. **The ulama** (done): a long white jubah, a serban with its tail, a shoulder cloth, prayer beads, a grey beard,
   barefoot. He is the teacher at a rumah ulama (the first of the household) and the imam at prayer. Build with
   `FIGURE=ulama`.
8. **The penghulu** (done): a long coat open over his baju and songket samping, a waist band with a gold pending, a
   keris, a tall tanjak, a moustache. He heads one verandah house in eight (`isHeadman` in `src/game/homes.ts`) and is
   every rider on the roads, sat astride by `src/game/riding.ts`. Build with `FIGURE=penghulu`, and again with
   `RIDING=1` for the riders' version (`penunggang`: the samping hitched round the hips and thighs, the coat short).
9. **Prayer and sitting poses** (done): qiyam, rukuk, sujud and duduk tahiyat for the rows at prayer
   (`prayerPose`), and bersila for people sitting at home. Keyed by joint positions in `scripts/blender/poses.py`, which
   writes `shared/poses.glb`.
10. **Silat poses** (done): kuda-kuda, tumbuk, tangkis, and the kuncian with the one caught in it, in the pairs at
    the gelanggang (`silatPose`). Also in `scripts/blender/poses.py`.
    In the player's fights too (`src/game/kunci.ts`): kuda-kuda standing with a foe near, tangkis as the parry, and
    E on a guard reeling from a parry locks his arm before finishing him.
11. **Talking gestures** (done): explaining with one hand, and wondering with both. Two who stop to talk on the road
    take turns with them (`talkPose` in `src/game/folk.ts`). Also in `scripts/blender/poses.py`.

The budget, order and "female base" download in the sections above are the earlier plan; this section replaces them.

## The ground

`src/game/groundPaint.ts` paints eight tiling surfaces as the game loads (sand, mud, grass, jungle litter, laterite
path, rice, rock, beaten earth), each with a height and normals. `src/game/ground.ts` lays them by the terrain's
weights (`terrain_splat.png`, written by `scripts/blender/terrain.py` and copied by `npm run world:data`): blended
by height, ragged at the borders, wet at the shore, and puddled after rain (`Weather.soak`). `src/game/cover.ts`
grows tufts, lalang, weeds, ferns, flowers, litter, pebbles, stones and rice round the camera; it sways and parts
where the player walks. The district maps use the same surfaces, with weights made from their layout
(`src/game/groundFloor.ts`).

## Trees and plants

`src/game/plants.ts` makes the map's plant models leafy as they load: trunks, limbs and fruit stay as the Blender
scripts modelled them (with bark painted on), every leaf ball becomes a cloud of cut-out sprigs and every flat frond a
bent, painted one (`src/game/plantPaint.ts` paints the atlas), swaying in the wind. Far squares draw fewer, larger
sprigs. What blocks the way is still the model's own shape. The district maps' trees, ferns, bushes and palms, and the
ferns and weeds underfoot, use the same atlas.

## The horse

`scripts/blender/horse.py` builds it (`props/kuda.glb`): one smooth body of lofted parts remeshed together, skinned to a
small skeleton, vertex coloured (bay with black points), with mane, tail, red saddle cloth, leather saddle, girth,
stirrups and bridle. The neck has two joints and the skin weights are smoothed, so it curves without folding.
`src/game/horse.ts` swings the bones for the walk and gallop, draws the reins from the bit to the rider's hands (loose,
over the saddle horn), and keeps a block horse until it loads.

Standing, it has habits of its own (`src/game/horseLife.ts`): shaking its head, swishing its tail, grazing, pawing,
resting a hind leg and flicking its ears. After a long gallop it hangs its head and blows. Left alone it lies down,
soon and for long at night, and gets up when someone comes within 5 m. A ridden horse only shakes, swishes and blows.

    blender -b -P scripts/blender/horse.py

The player has a second build for the saddle (`FIGURE=pendekar RIDING=1`, `berkuda/`): the samping hitched round the
hips and thighs, shown in place of the walking figure on horseback. A called horse that was lying gets up before it
comes.

Riders, the player and those on the road, are live (`saddled` in `src/game/riding.ts`): carried by the horse's back,
leaning into a gallop and rising from the seat, feet held in the stirrups and fists closed on the reins. With a blade
drawn or a torch alight the player's right hand leaves the reins for it.
