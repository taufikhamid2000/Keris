"""Pandai besi: a smith's forge in 1511 Melaka, the open thatched shed where knives, parang, tombak heads and keris
blades are made, and where the player's own blades are honed and re-forged (src/game/forge.ts).

Run headless:
  blender -b -P scripts/blender/pandai.py -- <out_dir>

Writes <out_dir>/pandai_besi.png and pandai_besi.glb. It sits at the origin with its open front at -Y; ground is Z=0.
  - six posts under a hipped thatch roof in two tiers, the upper lifted clear of the lower to let the smoke out
  - a woven screen across the back and the left end
  - the hearth (dapur): a raised clay platform ringed with stones, its bed of glowing coals (bara) behind a low fire
    wall with the clay nozzle the bellows blow through
  - the upright double bellows of the Malay world: two hollow logs bound in a frame, their pipes running from the feet
    to the nozzle; a helper works the pistons up and down in turn (the pistons are his work props, workProps.ts)
  - the anvil (landasan), an iron block set in a stump, the smith's low seat behind it and a jar of water to quench in
  - hammers and tongs hung on the back screen, a rack of finished parang and tombak, a bench at the front with blades
    laid out for sale, charcoal in baskets and heaped, iron bars and scrap, a whetstone on its block
The spots the game sets the smith and his people at (src/game/homes.ts) are the seat, the bellows and the bench; keep
SEAT, BELLOWS and ANVIL here and there the same.
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402

kit.reset()
M = kit.M
COAL = kit.flat("arang", (0.03, 0.025, 0.025), 0.95)
EMBER = kit.glow("bara", (1.0, 0.36, 0.06), 7.0)
BAMBOO = kit.flat("buluh", (0.55, 0.48, 0.24), 0.6)
SCREEN = kit.fibre("tepas", (0.36, 0.27, 0.14), (0.66, 0.52, 0.30), scale=(30, 30, 30), bump=0.5)
STONE = kit.fibre("batu_dapur", (0.20, 0.18, 0.16), (0.42, 0.38, 0.33), scale=(6, 6, 6), bump=0.8)
QUENCH = kit.flat("air_sepuh", (0.04, 0.06, 0.06), 0.1)
RUST = kit.flat("karat", (0.24, 0.12, 0.06), 0.9)
WHET = kit.flat("batu_asah", (0.36, 0.34, 0.30), 0.7)

W, D = 5.8, 4.2      # between the posts' middles
EAVE = 2.25
SEAT = (-0.5, 0.55)   # the smith sits here facing -Y, the anvil before him
ANVIL = (-0.5, -0.05)  # its top at ANVIL_TOP
ANVIL_TOP = 0.42
BELLOWS = (-2.65, 1.55)  # the helper stands here facing +X; the two logs are under his hands
HEARTH = (-1.1, 1.55)  # the platform's middle: 1.6 by 0.9, its top at 0.55


def shed(c):
    for sx in (-1, 0, 1):
        for sy in (-1, 1):
            kit.cyl(0.09, EAVE + 0.05, (sx * W / 2, sy * D / 2, (EAVE + 0.05) / 2), mat=M["post"], coll=c, name="tiang")
    for sy in (-1, 1):
        kit.beam((-W / 2, sy * D / 2, EAVE - 0.05), (W / 2, sy * D / 2, EAVE - 0.05), 0.07, M["post"], c, verts=6, name="alang")
    for sx in (-1, 0, 1):
        kit.beam((sx * W / 2, -D / 2, EAVE - 0.05), (sx * W / 2, D / 2, EAVE - 0.05), 0.06, M["post"], c, verts=6, name="alang")
    # two tiers: the upper stands clear above the lower's open top, so the smoke goes out between them
    kit.hip(0, 0, W / 2 + 0.65, D / 2 + 0.6, 1.7, 0.55, EAVE, 3.35, mat=M["thatch"], coll=c, name="atap")
    kit.hip(0, 0, 2.1, 0.95, 1.4, 0.08, 3.5, 4.15, mat=M["thatch"], coll=c, name="atap")
    for sx in (-1, 1):  # short posts on the lower tier's top holding up the upper
        for sy in (-1, 1):
            kit.cyl(0.04, 0.4, (sx * 1.6, sy * 0.5, 3.33), mat=M["post"], coll=c, name="tiang_atap")
    # the woven screen across the back and the left end, a hand's breadth off the ground
    kit.box((W, 0.04, 1.85), (0, D / 2 + 0.06, 0.12 + 0.925), mat=SCREEN, coll=c, name="dinding")
    kit.box((0.04, D * 0.62, 1.85), (-W / 2 - 0.06, D / 2 - D * 0.31, 0.12 + 0.925), mat=SCREEN, coll=c, name="dinding")


def hearth(c, rnd):
    hx, hy = HEARTH
    kit.box((1.6, 0.9, 0.55), (hx, hy, 0.275), mat=M["clay"], coll=c, name="dapur")
    for k in range(18):  # stones round its top
        a = k / 18 * 2 * math.pi
        x = hx + 0.78 * math.copysign(min(1, abs(math.cos(a)) * 1.6), math.cos(a))
        y = hy + 0.43 * math.copysign(min(1, abs(math.sin(a)) * 1.6), math.sin(a))
        kit.blob((x, y, 0.58), (0.09, 0.08, 0.06), STONE, c, wobble=0.25, seed=k, subdiv=1, name="batu")
    kit.blob((hx + 0.1, hy - 0.05, 0.57), (0.42, 0.26, 0.05), COAL, c, wobble=0.2, seed=2, subdiv=2, name="arang")
    kit.blob((hx + 0.08, hy - 0.05, 0.6), (0.3, 0.17, 0.045), EMBER, c, wobble=0.25, seed=5, subdiv=2, name="bara")
    # the low stone fire wall on the bellows' side and the clay nozzle through it
    kit.box((0.2, 0.78, 0.3), (hx - 0.62, hy, 0.7), mat=STONE, coll=c, name="dinding_api")
    kit.beam((hx - 0.85, hy - 0.05, 0.62), (hx - 0.35, hy - 0.05, 0.6), 0.06, M["clay"], c, verts=8, name="muncung")
    # charcoal heaped at the back of the hearth and in baskets before it
    kit.blob((hx + 0.55, hy + 0.25, 0.6), (0.22, 0.14, 0.1), COAL, c, wobble=0.3, seed=7, subdiv=2, name="arang")
    for k, (x, y) in enumerate(((-2.25, 0.5), (-1.85, 0.2))):
        kit.cyl(0.21, 0.26, (x, y, 0.13), mat=M["rattan"], coll=c, r2=0.17, name="bakul")
        kit.blob((x, y, 0.27), (0.18, 0.18, 0.07), COAL, c, wobble=0.3, seed=11 + k, subdiv=2, name="arang")
    kit.sack(0.15, 1.85, 0.0, k=0.8, seed=rnd.random() * 9, coll=c)
    kit.blob((0.2, 1.85, 0.42), (0.16, 0.12, 0.05), COAL, c, wobble=0.3, seed=13, subdiv=1, name="arang")


def bellows(c):
    bx, by = BELLOWS
    x = bx + 0.32  # under the helper's hands, a hand either side of him
    for k, y in enumerate((by + 0.15, by - 0.15)):
        kit.cyl(0.12, 0.85, (x, y, 0.425), mat=M["weathered"], coll=c, verts=12, name="tabung")
        kit.cyl(0.095, 0.012, (x, y, 0.852), mat=M["dark"], coll=c, verts=12, name="mulut_tabung")
        for z in (0.2, 0.7):  # rattan bindings
            kit.cyl(0.128, 0.04, (x, y, z), mat=M["rattan"], coll=c, verts=12, name="ikat")
        # a pipe from its foot to the nozzle in the fire wall
        kit.beam((x + 0.1, y, 0.12), (HEARTH[0] - 0.85, HEARTH[1] - 0.05 + (0.03 if k == 0 else -0.03), 0.6), 0.032, BAMBOO, c, verts=6, name="buluh")
    kit.box((0.34, 0.66, 0.1), (x, by, 0.05), mat=M["post"], coll=c, name="pelapik")
    kit.box((0.06, 0.66, 0.06), (x, by, 0.62), mat=M["post"], coll=c, name="pengapit")


def anvil(c):
    ax, ay = ANVIL
    kit.cyl(0.18, ANVIL_TOP - 0.12, (ax, ay, (ANVIL_TOP - 0.12) / 2), mat=M["weathered"], coll=c, verts=12, name="tunggul")
    kit.box((0.26, 0.16, 0.12), (ax, ay, ANVIL_TOP - 0.06), mat=M["iron"], coll=c, name="landasan")
    kit.box((0.3, 0.3, 0.22), (SEAT[0], SEAT[1] + 0.02, 0.11), mat=M["weathered"], coll=c, name="bangku")
    kit.tempayan(0.15, 0.2, 0.0, k=0.72, mat=M["clay"], coll=c)
    kit.cyl(0.105, 0.01, (0.15, 0.2, 0.6), mat=QUENCH, coll=c, verts=12, name="air_sepuh")
    # iron bars leant on the back screen and a heap of scrap
    for k in range(4):
        kit.beam((0.55 + 0.06 * k, 1.7, 0.0), (0.6 + 0.06 * k, 2.06, 0.9), 0.016, M["iron"], c, verts=5, name="besi")
    for k in range(5):
        kit.blob((0.62 + 0.12 * (k % 3), 1.3 + 0.1 * (k // 3), 0.05), (0.09, 0.06, 0.04), RUST if k % 2 else M["iron"], c, wobble=0.3, seed=20 + k, subdiv=1, name="besi_buruk")


def hammer(c, x, y, z, k=1.0):
    kit.beam((x, y, z), (x, y, z - 0.32 * k), 0.012, M["post"], c, verts=5, name="ulu_tukul")
    kit.box((0.1 * k, 0.045, 0.045), (x, y, z - 0.34 * k), mat=M["iron"], coll=c, name="tukul")


def tongs(c, x, y, z):
    for s in (-1, 1):
        kit.beam((x + s * 0.02, y, z), (x + s * 0.035, y, z - 0.5), 0.008, M["iron"], c, verts=4, name="sepit")


def tools(c):
    """hung on a batten across the back screen, behind the anvil"""
    y = D / 2 - 0.02
    kit.beam((-0.9, y, 1.45), (0.9, y, 1.45), 0.025, M["post"], c, verts=6, name="penyangkut")
    hammer(c, -0.7, y, 1.43, 1.3)
    hammer(c, -0.45, y, 1.43)
    tongs(c, -0.2, y, 1.43)
    tongs(c, 0.0, y, 1.43)
    hammer(c, 0.25, y, 1.43, 0.8)
    tongs(c, 0.5, y, 1.43)


def parang(c, x, y, z, yaw=0.0, k=1.0):
    ca, sa = math.cos(yaw), math.sin(yaw)
    kit.box((0.36 * k, 0.07 * k, 0.012), (x + ca * 0.12 * k, y + sa * 0.12 * k, z), rot=(0, 0, yaw), mat=M["iron"], coll=c, name="parang")
    kit.box((0.13 * k, 0.03, 0.03), (x - ca * 0.13 * k, y - sa * 0.13 * k, z + 0.004), rot=(0, 0, yaw), mat=M["post"], coll=c, name="hulu")


def blade(c, x, y, z, yaw=0.0, k=1.0):
    """a keris blade, laid flat: a tapered body with a waved edge, and the broad gandik at its foot"""
    ca, sa = math.cos(yaw), math.sin(yaw)
    for j in range(5):
        t = j / 5
        off = 0.012 * math.sin(j * 1.9)
        px, py = x + ca * (0.04 + 0.27 * t) * k - sa * off, y + sa * (0.04 + 0.27 * t) * k + ca * off
        kit.box((0.065 * k, (0.034 - 0.018 * t) * k, 0.008), (px, py, z), rot=(0, 0, yaw + 0.25 * math.sin(j * 1.9)), mat=M["iron"], coll=c, name="bilah")
    kit.box((0.06 * k, 0.05 * k, 0.012), (x, y, z), rot=(0, 0, yaw), mat=M["iron"], coll=c, name="ganja")


def wares(c, rnd):
    # the bench at the front: parang, keris blades, knives and a hoe head laid out
    bx0, bx1, by = 0.9, 2.7, -1.45
    kit.box((bx1 - bx0, 0.6, 0.05), ((bx0 + bx1) / 2, by, 0.72), mat=M["plank"], coll=c, name="meja")
    for sx in (bx0 + 0.1, bx1 - 0.1):
        for sy in (by - 0.24, by + 0.24):
            kit.cyl(0.035, 0.7, (sx, sy, 0.35), mat=M["post"], coll=c, name="kaki_meja")
    top = 0.75
    for k in range(3):
        parang(c, 1.1 + 0.42 * k, by - 0.12, top, yaw=0.1 * (k - 1))
    for k in range(2):
        blade(c, 1.15 + 0.5 * k, by + 0.14, top, yaw=0.05)
    for k in range(4):
        kit.box((0.16, 0.025, 0.01), (2.25 + 0.035 * k, by + 0.12, top), rot=(0, 0, 1.45), mat=M["iron"], coll=c, name="pisau")
    kit.box((0.15, 0.12, 0.014), (2.48, by - 0.17, top), rot=(0, 0, 0.3), mat=M["iron"], coll=c, name="cangkul")
    # the rack against the back screen, right of the tools: parang hung on pegs, tombak leaning
    rx0, rx1, ry = 1.1, 2.75, D / 2 - 0.12
    for x in (rx0, rx1):
        kit.cyl(0.04, 1.7, (x, ry, 0.85), mat=M["post"], coll=c, name="tiang_rak")
    for z in (0.7, 1.45):
        kit.beam((rx0, ry, z), (rx1, ry, z), 0.025, M["post"], c, verts=6, name="palang_rak")
    for k in range(4):
        x = 1.3 + 0.32 * k
        kit.box((0.07, 0.012, 0.36), (x, ry - 0.04, 1.2), mat=M["iron"], coll=c, name="parang")
        kit.box((0.03, 0.03, 0.13), (x, ry - 0.04, 1.44), mat=M["post"], coll=c, name="hulu")
    for k in range(5):  # tombak leaning on the upper bar, heads up
        x = 1.25 + 0.3 * k + rnd.uniform(-0.04, 0.04)
        foot, top_ = (x - 0.08, ry - 0.45, 0.0), (x, ry - 0.06, 2.0)
        kit.beam(foot, top_, 0.016, M["post"], c, verts=5, name="batang_tombak")
        kit.cyl(0.026, 0.2, (top_[0], top_[1] + 0.01, top_[2] + 0.1), rot=(0.19, 0, 0), mat=M["iron"], coll=c, verts=6, r2=0.002, name="mata_tombak")
    # the whetstone on its block, a jar of water by it
    kit.cyl(0.16, 0.38, (2.2, 0.55, 0.19), mat=M["weathered"], coll=c, verts=10, name="tunggul")
    kit.box((0.36, 0.11, 0.07), (2.2, 0.55, 0.415), mat=WHET, coll=c, name="batu_asah")
    kit.tempayan(2.55, 0.85, 0.0, k=0.55, mat=M["glaze"], coll=c)


def pandai_besi(name, rnd):
    c = kit.new_group(name)
    shed(c)
    hearth(c, rnd)
    bellows(c)
    anvil(c)
    tools(c)
    wares(c, rnd)
    return c


if __name__ == "__main__":
    rnd = random.Random(1511)
    groups = [pandai_besi("pandai_besi", rnd)]
    kit.place(groups[0], (0, 0, 0), 0.0)
    kit.ground(0.0, kit.fibre("jalan", (0.25, 0.18, 0.11), (0.45, 0.35, 0.23), scale=(3, 3, 3), bump=0.4))
    kit.hills()
    kit.environment(cam=(5.2, -7.6, 2.5), target=(-0.4, 0.5, 0.9), lens=26, sun_elev=26, sun_rot=-130, sky=0.08, sun=7.0, haze=0.002, exposure=0.25)
    kit.render_and_export("pandai_besi", groups)
