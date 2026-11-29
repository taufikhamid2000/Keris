"""Gerai pasar: the market stalls of 1511 Melaka, one for each trade the Portuguese saw in its pasar.
Same frame as kedai.py's fruit gerai (four posts, a thatched hip roof, a rattan-topped table at the front,
the trader's mat behind), with the goods of its trade on the table and under the eave.

Run headless:
  blender -b -P scripts/blender/gerai.py -- <out_dir>

Writes <out_dir>/gerai.png and one GLB per variant:
  gerai_ikan    dried and salted fish: split fish on rattan trays, strings of them from the eave, a basket of
                small fry and a jar of budu
  gerai_beras   rice from Java and Pegu: open sacks heaped white, a wooden gantang to measure, a winnowing tray
  gerai_sirih   sirih pinang: stacks of betel leaf, baskets of areca nut, a brass tepak sirih and the lime pot
  gerai_rempah  spices from Maluku and the pepper coast: open baskets of pepper, cloves, nutmeg, mace and
                turmeric, and a dacing (steelyard) hung from the eave
Each sits at the origin with its front (the table) at -Y. Ground is Z=0.
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402

kit.reset()
M = kit.M
RICE = kit.flat("beras", (0.86, 0.84, 0.76), 0.7)
FISH = kit.flat("ikan_kering", (0.52, 0.42, 0.28), 0.6)
FISH_DARK = kit.flat("ikan_masin", (0.30, 0.26, 0.20), 0.6)
LEAF = kit.flat("daun_sirih", (0.12, 0.32, 0.06), 0.5)
PINANG = kit.flat("pinang", (0.70, 0.38, 0.08), 0.6)
PEPPER = kit.flat("lada_hitam", (0.06, 0.05, 0.04), 0.8)
CLOVE = kit.flat("cengkih", (0.28, 0.12, 0.06), 0.8)
NUTMEG = kit.flat("pala", (0.42, 0.26, 0.14), 0.7)
MACE = kit.flat("bunga_pala", (0.72, 0.16, 0.06), 0.7)
TURMERIC = kit.flat("kunyit", (0.85, 0.55, 0.05), 0.8)
LIME = kit.flat("kapur", (0.92, 0.92, 0.88), 0.6)

W, D = 3.2, 2.4
TY = -0.4  # the table's middle (y)
TZ = 0.8   # its top


def frame(c):
    """Posts, roof, the table and the trader's mat, as the fruit gerai."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            kit.cyl(0.08, 2.3, (sx * W / 2, sy * D / 2, 1.15), mat=M["post"], coll=c, name="tiang")
    kit.hip(0, 0, W / 2 + 0.5, D / 2 + 0.5, 0.4, 0.05, 2.25, 3.4, mat=M["thatch"], coll=c, name="atap")
    kit.beam((-W / 2, -D / 2, 2.2), (W / 2, -D / 2, 2.2), 0.05, M["post"], c, verts=6, name="alang")
    kit.box((W - 0.3, 1.1, 0.06), (0, TY, TZ), mat=M["rattan"], coll=c, name="meja")
    for sx in (-1, 1):
        for sy in (-1, 1):
            kit.cyl(0.04, 0.78, (sx * (W / 2 - 0.3), TY + sy * 0.45, 0.39), mat=M["post"], coll=c, name="kaki_meja")
    kit.box((1.8, 1.2, 0.02), (0.3, 0.7, 0.01), mat=M["rattan"], coll=c, name="tikar")


def tray(c, x, y, r=0.24):
    kit.cyl(r, 0.05, (x, y, TZ + 0.055), mat=M["rattan"], coll=c, name="dulang")


def basket(c, x, y, z, r=0.22, h=0.22):
    kit.cyl(r, h, (x, y, z + h / 2), mat=M["rattan"], coll=c, r2=r * 0.8, name="bakul")
    return z + h


def heap(c, x, y, z, r, h, mat, seed=0.0):
    kit.blob((x, y, z), (r, r, h), mat, c, wobble=0.15, seed=seed, subdiv=2, smooth=True, name="timbun")


def gerai_ikan(name, rnd):
    c = kit.new_group(name)
    frame(c)
    for k in range(4):  # split fish laid out on trays
        x = -1.1 + 0.72 * k
        tray(c, x, TY, 0.3)
        for j in range(5):
            a = j * 1.25 + rnd.uniform(-0.2, 0.2)
            kit.blob((x + 0.13 * math.cos(a), TY + 0.13 * math.sin(a), TZ + 0.1), (0.14, 0.05, 0.015), rnd.choice((FISH, FISH_DARK)), c,
                     wobble=0.1, subdiv=1, rot=(0, 0, a), name="ikan")
    # strings of salted fish from the eave beam
    for x in (-1.3, -0.9, -0.5, 0.6, 1.0, 1.4):
        kit.beam((x, -D / 2, 2.2), (x, -D / 2, 1.45), 0.008, M["rope"], c, verts=4, name="tali")
        for k in range(3):
            kit.blob((x, -D / 2, 2.05 - 0.22 * k), (0.035, 0.02, 0.11), FISH_DARK, c, wobble=0.1, subdiv=1, name="ikan_masin")
    top = basket(c, -0.9, 0.5, 0.0, 0.3, 0.3)  # small fry
    heap(c, -0.9, 0.5, top, 0.26, 0.08, FISH, 1.0)
    kit.tempayan(0.9, 0.6, 0.0, k=0.7, mat=M["glaze"], coll=c)  # budu
    return c


def gerai_beras(name, rnd):
    c = kit.new_group(name)
    frame(c)
    for k, x in enumerate((-1.0, 0.0, 1.0)):  # open sacks on the table, heaped
        kit.cyl(0.26, 0.32, (x, TY, TZ + 0.19), mat=M["sack"], coll=c, r2=0.3, name="guni")
        heap(c, x, TY, TZ + 0.35, 0.24, 0.1, RICE, k)
    kit.cyl(0.11, 0.12, (0.5, TY + 0.35, TZ + 0.09), mat=M["trim"], coll=c, name="gantang")
    kit.cyl(0.09, 0.02, (0.5, TY + 0.35, TZ + 0.15), mat=RICE, coll=c, name="beras_gantang")
    # sacks stacked behind, a winnowing tray (nyiru) against a post
    for k in range(5):
        kit.sack(-1.1 + (k % 3) * 0.55, 0.75 + (k // 3) * 0.1, 0.0 + (k // 3) * 0.45, k=0.9, seed=rnd.random() * 9, coll=c)
    kit.cyl(0.4, 0.03, (W / 2 - 0.1, D / 2 - 0.15, 0.6), rot=(1.3, 0, 0.3), mat=M["rattan"], coll=c, name="nyiru")
    return c


def gerai_sirih(name, rnd):
    c = kit.new_group(name)
    frame(c)
    for k in range(3):  # stacks of betel leaf
        x = -1.1 + 0.45 * k
        for j in range(6):
            kit.blob((x, TY - 0.1, TZ + 0.05 + 0.018 * j), (0.12, 0.09, 0.008), LEAF, c, wobble=0.05, subdiv=1, rot=(0, 0, rnd.uniform(-0.3, 0.3)), name="daun_sirih")
    for k, x in enumerate((0.35, 0.85)):  # baskets of areca nut
        top = basket(c, x, TY, TZ + 0.03, 0.2, 0.14)
        for j in range(9):
            a = j * 0.7
            kit.blob((x + 0.1 * math.cos(a) * (j % 3) / 2, TY + 0.1 * math.sin(a) * (j % 3) / 2, top + 0.02), (0.04, 0.04, 0.035), PINANG, c, subdiv=1, seed=j, name="pinang")
    # the brass tepak sirih with its little boxes, and the lime pot
    kit.box((0.34, 0.24, 0.1), (1.2, TY + 0.2, TZ + 0.08), mat=M["brass"], coll=c, name="tepak")
    for sx in (-1, 1):
        kit.cyl(0.045, 0.06, (1.2 + sx * 0.08, TY + 0.2, TZ + 0.16), mat=M["brass"], coll=c, name="cembul")
    kit.cyl(0.06, 0.1, (1.2, TY - 0.2, TZ + 0.08), mat=LIME, coll=c, name="kapur")
    kit.tempayan(-0.9, 0.7, 0.0, k=0.6, mat=M["clay"], coll=c)
    return c


def gerai_rempah(name, rnd):
    c = kit.new_group(name)
    frame(c)
    goods = (PEPPER, CLOVE, NUTMEG, MACE, TURMERIC)
    for k, mat in enumerate(goods):  # open baskets of spice along the table
        x = -1.15 + 0.57 * k
        top = basket(c, x, TY, TZ + 0.03, 0.2, 0.16)
        heap(c, x, TY, top, 0.18, 0.07, mat, k)
    # sacks of pepper behind, and a dacing (steelyard) from the eave
    for k in range(3):
        kit.sack(-0.9 + k * 0.6, 0.75, 0.0, k=0.85, seed=rnd.random() * 9, coll=c)
    kit.beam((1.1, -D / 2, 2.2), (1.1, -D / 2, 1.7), 0.006, M["rope"], c, verts=4, name="tali")
    kit.beam((0.75, -D / 2, 1.7), (1.45, -D / 2, 1.7), 0.015, M["trim"], c, verts=6, name="dacing")
    kit.cyl(0.1, 0.02, (0.78, -D / 2, 1.45), mat=M["brass"], coll=c, name="piring_dacing")
    kit.beam((0.78, -D / 2, 1.7), (0.78, -D / 2, 1.46), 0.004, M["rope"], c, verts=4, name="tali")
    kit.cyl(0.04, 0.08, (1.38, -D / 2, 1.62), mat=M["iron"], coll=c, name="batu_dacing")
    return c


if __name__ == "__main__":
    rnd = random.Random(1511)
    groups = [gerai_ikan("gerai_ikan", rnd), gerai_beras("gerai_beras", rnd), gerai_sirih("gerai_sirih", rnd), gerai_rempah("gerai_rempah", rnd)]
    for k, g in enumerate(groups):
        kit.place(g, (-6.0 + k * 4.2, 0, 0), 0.0)
    kit.ground(0.0, kit.fibre("jalan", (0.25, 0.18, 0.11), (0.45, 0.35, 0.23), scale=(3, 3, 3), bump=0.4))
    kit.hills()
    kit.environment(cam=(0.3, -10.5, 3.2), target=(0.3, 0.0, 1.0), lens=24, sun_elev=24, sun_rot=-130, sky=0.08, sun=8.0, haze=0.002, exposure=0.2)
    kit.render_and_export("gerai", groups)
