"""Dusun: the fruit trees of a Malay house yard, for dressing the kampung and the town.

Run headless:
  blender -b -P scripts/blender/dusun.py -- <out_dir>

Writes <out_dir>/dusun.png and one GLB per variant:
  pokok_mempelam  mango, ~10 m: short stout trunk, broad dense dark dome, fruit hanging on long stalks
  pokok_durian    durian, ~20 m: tall straight trunk, branches level from it, an open narrow crown, spiky
                  fruit along the boughs
  pokok_rambutan  rambutan, ~8 m: low spreading crown on a forked trunk, clusters of red hairy fruit
Each sits at the origin on the ground (Z=0).
"""

import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
import nature  # noqa: E402  (resets the scene; tube and frond)
from hutan import BARK, limb  # noqa: E402

V = Vector
MANGO_LEAF = kit.flat("daun_mempelam", (0.03, 0.12, 0.03), 0.55)
MANGO_LEAF_LIT = kit.flat("daun_mempelam_muda", (0.10, 0.20, 0.05), 0.55)
MANGO = kit.flat("buah_mempelam", (0.45, 0.50, 0.10), 0.5)
DURIAN_LEAF = kit.flat("daun_durian", (0.10, 0.15, 0.04), 0.6)
DURIAN_LEAF_LIT = kit.flat("daun_durian_muda", (0.22, 0.24, 0.08), 0.6)
DURIAN = kit.fibre("buah_durian", (0.25, 0.27, 0.08), (0.45, 0.42, 0.15), scale=(30, 30, 30), bump=1.0)
DURIAN_BARK = kit.fibre("kulit_durian", (0.25, 0.17, 0.11), (0.48, 0.36, 0.25), scale=(4, 4, 14), bump=0.7)
RAMB_LEAF = kit.flat("daun_rambutan", (0.06, 0.17, 0.04), 0.6)
RAMB_LEAF_LIT = kit.flat("daun_rambutan_muda", (0.16, 0.26, 0.06), 0.6)
RAMBUTAN = kit.flat("buah_rambutan", (0.62, 0.06, 0.04), 0.5)


def dome(c, rnd, centre, rx, ry, rz, n, mats, lobe=0.38, subdiv=2):
    """A leafy crown of many small lobes, most of them near the ellipsoid's skin so it reads as one rounded mass."""
    for _ in range(n):
        a = rnd.uniform(0, 2 * math.pi)
        e = math.asin(rnd.uniform(-0.6, 1.0))
        r = rnd.uniform(0.6, 0.95)
        p = V(centre) + V((math.cos(a) * math.cos(e) * rx * r, math.sin(a) * math.cos(e) * ry * r, math.sin(e) * rz * r))
        s = lobe * rnd.uniform(0.8, 1.2)
        kit.blob(tuple(p), (s * rx, s * ry, s * rz * 0.9), rnd.choice(mats), c, wobble=0.25, seed=rnd.random() * 9, subdiv=subdiv, name="daun")


def fruit(c, rnd, centre, rx, ry, rz, n, mat, size, drop=0.0, stalk=False):
    """n fruits hung under a crown's skin: on the lower half of an ellipsoid round centre."""
    for _ in range(n):
        a = rnd.uniform(0, 2 * math.pi)
        e = rnd.uniform(-0.8, 0.1)  # round the lower half of the crown, where they show
        p = V(centre) + V((math.cos(a) * rx * 1.04 * math.cos(e), math.sin(a) * ry * 1.04 * math.cos(e), rz * math.sin(e) - drop))
        if stalk:
            kit.cyl(0.012, drop + 0.15, tuple(p + V((0, 0, (drop + 0.15) / 2))), mat=BARK, coll=c, verts=4, name="tangkai")
        kit.blob(tuple(p), size, mat, c, wobble=0.08, seed=rnd.random() * 9, subdiv=1, name="buah")


def pokok_mempelam(name, rnd):
    c = kit.new_group(name)
    pts = [V((0.25 * math.sin(i * 0.8), 0.15 * math.cos(i), 2.6 * i / 4)) for i in range(5)]
    nature.tube(c, pts, [0.6, 0.5, 0.44, 0.4, 0.36], BARK, "batang", verts=10)
    top = pts[-1]
    for k in range(5):  # thick limbs spreading low into the dome
        az = k * 2 * math.pi / 5 + rnd.uniform(-0.3, 0.3)
        end = top + V((math.cos(az) * 3.2, math.sin(az) * 3.2, 2.8 + rnd.uniform(-0.5, 0.5)))
        limb(c, top, end, 0.28, 0.12, BARK, bend=0.5)
    centre = top + V((0, 0, 3.4))
    dome(c, rnd, centre, 5.0, 5.0, 3.8, 46, (MANGO_LEAF, MANGO_LEAF, MANGO_LEAF_LIT))
    fruit(c, rnd, centre, 5.0, 5.0, 3.8, 24, MANGO, (0.09, 0.08, 0.14), drop=0.3, stalk=True)
    return c


def pokok_durian(name, rnd):
    c = kit.new_group(name)
    H = 17.0
    pts = [V((0.1 * math.sin(i), 0.08 * math.cos(i * 0.7), H * i / 8)) for i in range(9)]
    nature.tube(c, pts, [0.48 - 0.33 * i / 8 for i in range(9)], DURIAN_BARK, "batang", verts=10)
    # level boughs in tiers up the trunk, each with its own leaf clumps and fruit along it
    for i, z in enumerate((6.5, 8.5, 10.5, 12.5, 14.5, 16.0)):
        for k in range(3):
            az = k * 2 * math.pi / 3 + i * 1.1 + rnd.uniform(-0.3, 0.3)
            L = 4.8 - 0.55 * i + rnd.uniform(-0.4, 0.4)
            a = V((0, 0, z))
            b = a + V((math.cos(az) * L, math.sin(az) * L, 0.6))
            limb(c, a, b, 0.12 - 0.012 * i, 0.04, DURIAN_BARK, bend=-0.3, n=4)
            dome(c, rnd, a.lerp(b, 0.7) + V((0, 0, 0.7)), L * 0.5, L * 0.5, 1.1, 6, (DURIAN_LEAF, DURIAN_LEAF, DURIAN_LEAF_LIT), lobe=0.4, subdiv=1)
            if i < 4 and rnd.random() < 0.8:
                for f in range(rnd.randint(1, 2)):
                    p = a.lerp(b, rnd.uniform(0.3, 0.8)) + V((0, 0, -0.35))
                    kit.cyl(0.02, 0.3, tuple(p + V((0, 0, 0.17))), mat=DURIAN_BARK, coll=c, verts=4, name="tangkai")
                    kit.blob(tuple(p), (0.14, 0.14, 0.18), DURIAN, c, wobble=0.15, seed=rnd.random() * 9, subdiv=1, name="durian")
    dome(c, rnd, pts[-1] + V((0, 0, 1.2)), 2.0, 2.0, 1.8, 12, (DURIAN_LEAF, DURIAN_LEAF_LIT))
    return c


def pokok_rambutan(name, rnd):
    c = kit.new_group(name)
    pts = [V((0.0, 0.0, 0.0)), V((0.05, 0.0, 0.9)), V((0.1, 0.05, 1.6))]
    nature.tube(c, pts, [0.26, 0.23, 0.21], BARK, "batang", verts=9)
    for k in range(3):  # forks low, the crown wider than tall
        az = k * 2 * math.pi / 3 + rnd.uniform(-0.4, 0.4)
        end = pts[-1] + V((math.cos(az) * 2.6, math.sin(az) * 2.6, 2.6))
        limb(c, pts[-1], end, 0.15, 0.07, BARK, bend=0.4)
    centre = pts[-1] + V((0, 0, 3.4))
    dome(c, rnd, centre, 4.4, 4.4, 3.2, 40, (RAMB_LEAF, RAMB_LEAF, RAMB_LEAF_LIT))
    for _ in range(34):  # red clusters at the crown's skin
        a = rnd.uniform(0, 2 * math.pi)
        e = rnd.uniform(-0.6, 0.6)
        p = V(centre) + V((math.cos(a) * 4.5 * math.cos(e), math.sin(a) * 4.5 * math.cos(e), 3.3 * math.sin(e)))
        # one lumpy blob per bunch keeps the tree light enough to plant in every yard
        kit.blob(tuple(p + V((0, 0, -0.15))), (0.24, 0.24, 0.3), RAMBUTAN, c, wobble=0.45, seed=rnd.random() * 9, subdiv=1, name="rambutan")
    return c


if __name__ == "__main__":
    rnd = random.Random(1511)
    BUILD = [(pokok_mempelam, (-9.0, 6.0)), (pokok_durian, (2.0, 14.0)), (pokok_rambutan, (9.0, 4.0))]
    groups = []
    for fn, (x, y) in BUILD:
        g = fn(fn.__name__, rnd)
        kit.place(g, (x, y, 0.0), rnd.uniform(0, 6.28))
        groups.append(g)
    kit.ground(0.0, kit.fibre("tanah_laman", (0.22, 0.17, 0.10), (0.42, 0.36, 0.22), scale=(3, 3, 3), bump=0.4))
    kit.hills()
    kit.environment(cam=(0.0, -24.0, 5.0), target=(0.0, 8.0, 7.0), lens=24, sun_elev=32, sun_rot=-130, sky=0.08, sun=8.0, haze=0.002, exposure=0.25)
    kit.render_and_export("dusun", groups)
