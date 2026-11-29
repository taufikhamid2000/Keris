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

## For you to decide

1. **Style:** low-poly and stylised like the buildings (recommended, matches the world), or more realistic?
2. **Start with figure 1 as above,** or with the soldier or the pendekar first?
3. **The female base:** fetch it now, or build the townswoman later from the male base with changed proportions
   (weaker result)?
