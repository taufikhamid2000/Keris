"""Rumah yang bertambah: kampung houses that have grown, the way Malay houses did, a room at a time.

A Malay house began as the rumah ibu (the main house) and grew as the family did: a rumah dapur (kitchen house) on its
own lower floor and under its own roof, joined by a covered selang (walkway), and in better-off homes a second serambi
along the side and an open pelantar (washing platform) by the kitchen. See docs/sources/ch2-melaka-1511.md, 1.9.

Two models, each built round the rumah ibu of the plain house it replaces (scripts/blender/kampung.py), the same size
and on the same spot, so its front door and stair are where they were and the town can swap one for the other
(src/game/tumbuh.ts):
  rumah_dapur  rumah_bujang's one-room house, a selang out of its side wall, a 4 x 4 m dapur beside it, ridge
               turned across the main roof and lower
  rumah_besar  rumah_serambi's house and front serambi, a serambi samanalebih along its west side, a selang out of
               its back wall to a 5 x 4 m dapur behind (ridge turned across), and a pelantar with water jars
The doorways between the rooms are open (no leaf): only the front door and the kitchen's back door shut.

Run headless:
  blender -b -P scripts/blender/rumah_dapur.py -- <out_dir>
Writes <out_dir>/rumah_dapur.png and rumah_dapur.glb, rumah_besar.glb. Front stair at -Y, ground Z=0.
"""

import math
import os
import random
import sys

import bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kampung  # noqa: E402  (resets the scene; its helpers and roofs are ours)
import kit  # noqa: E402
import perabot  # noqa: E402

M = kit.M
gable, stilts, floor, stair, foot_jar, firewood = kampung.gable, kampung.stilts, kampung.floor, kampung.stair, kampung.foot_jar, kampung.firewood


def gable_y(c, cx, cy, length, hw, ze, **kw):
    """kampung.gable turned a quarter: the ridge runs along Y, the gable ends face front and back."""
    tmp = kit.new_group("_putar")
    zr = gable(tmp, 0, 0, length, hw, ze, **kw)
    bpy.context.view_layer.update()
    R = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(math.pi / 2, 4, "Z")
    for ob in list(tmp.objects):
        ob.matrix_world = R @ ob.matrix_world
        tmp.objects.unlink(ob)
        c.objects.link(ob)
    bpy.data.collections.remove(tmp)
    return zr


def walls(c, x0, x1, y0, y1, f, h, mat, ways=None, windows=1, door_h=2.0):
    """kampung.walls with doorways on any side. ways: {side: [s, ...]}, each the doorway's middle measured along the
    wall from its start (the walls run anticlockwise: S from x0, E from y0, N from x1, W from y1)."""
    ways = ways or {}
    sides = (((x0, y0), (x1, y0), "S"), ((x1, y0), (x1, y1), "E"), ((x1, y1), (x0, y1), "N"), ((x0, y1), (x0, y0), "W"))
    for a, b, nm in sides:
        n = math.hypot(b[0] - a[0], b[1] - a[1])
        doors = ways.get(nm, [])
        holes = [(n * (k + 1) / (windows + 1), 0.8, 0.75, 1.75) for k in range(windows)]
        holes = [w for w in holes if all(abs(w[0] - s) > 1.1 for s in doors)] + [(s, 0.95, 0.0, door_h) for s in doors]
        kit.wall(c, a, b, f, h, 0.07, mat, holes)
        ux, uy = (b[0] - a[0]) / n, (b[1] - a[1]) / n
        for s, w, lo, hi in holes:
            if lo > 0:  # shutters swung open against the wall
                for k in (-1, 1):
                    p = s + k * 0.62
                    kit.box((0.42 if abs(ux) > 0.5 else 0.04, 0.04 if abs(ux) > 0.5 else 0.42, hi - lo),
                            (a[0] + ux * p + uy * 0.06, a[1] + uy * p - ux * 0.06, f + (lo + hi) / 2), mat=M["trim"], coll=c, name="daun_tingkap")
    for x in (x0, x1):
        for y in (y0, y1):
            kit.box((0.14, 0.14, h), (x, y, f + h / 2), mat=M["post"], coll=c, name="tiang_seri")


def rail(c, a, b, f, gap=None):
    """A half-height railing from a to b (x, y) at floor f; gap: (s0, s1) along it left open."""
    (ax, ay), (bx, by) = a, b
    n = math.hypot(bx - ax, by - ay)
    ux, uy = (bx - ax) / n, (by - ay) / n
    k = 0.0
    while k <= n + 0.01:
        if not gap or not gap[0] < k < gap[1]:
            kit.box((0.05, 0.05, 0.7), (ax + ux * k, ay + uy * k, f + 0.35), mat=M["trim"], coll=c, name="jejari")
        k += 0.9
    runs = [(0.0, n)] if not gap else [(0.0, gap[0]), (gap[1], n)]
    for s0, s1 in runs:
        if s1 - s0 > 0.1:
            m = (s0 + s1) / 2
            kit.box(((s1 - s0) if abs(ux) > 0.5 else 0.08, 0.08 if abs(ux) > 0.5 else (s1 - s0), 0.08),
                    (ax + ux * m, ay + uy * m, f + 0.72), mat=M["trim"], coll=c, name="susur")


def dapur_timur(c, x0, x1, y0, y1, f):
    """perabot.dapur's things laid for rumah_dapur's kitchen: the hearth against the far (east) wall, so the way in from
    the selang along the south wall and out of the back door stays clear."""
    hx, hy = x1 - 0.55, y0 + 1.6
    kit.box((0.9, 1.3, 0.45), (hx, hy, f + 0.225), mat=M["weathered"], coll=c, name="para_api")
    kit.box((0.8, 1.2, 0.04), (hx, hy, f + 0.46), mat=M["clay"], coll=c, name="tanah_dapur")
    for k in range(3):
        a = k * 2 * math.pi / 3
        kit.blob((hx + 0.16 * math.cos(a), hy - 0.25 + 0.16 * math.sin(a), f + 0.53), (0.07, 0.07, 0.06), M["rock"], c, wobble=0.15, subdiv=1, name="batu_tungku")
    kit.cyl(0.16, 0.2, (hx, hy - 0.25, f + 0.67), r2=0.12, mat=M["iron"], coll=c, verts=8, name="periuk")
    kit.blob((hx, hy - 0.25, f + 0.5), (0.1, 0.1, 0.03), M["flame"], c, wobble=0.2, subdiv=1, name="bara")
    kit.cyl(0.12, 0.2, (hx, hy + 0.3, f + 0.56), mat=M["clay"], coll=c, verts=8, name="belanga")
    for k in range(4):
        kit.cyl(0.04, 0.8, (hx - 0.15 + k * 0.1, hy, f + 0.05), rot=(math.pi / 2, 0, 0), mat=M["trunk"], coll=c, verts=5, name="kayu_api")
    # water jar in the north-east corner under a rack of bowls on the east wall
    perabot.jar(c, x1 - 0.4, y1 - 0.45, f, 1.0, M["glaze"])
    kit.box((0.25, 1.0, 0.03), (x1 - 0.14, y1 - 1.0, f + 1.2), mat=M["plank"], coll=c, name="rak_pinggan")
    for k in range(4):
        kit.cyl(0.09, 0.05, (x1 - 0.14, y1 - 1.36 + k * 0.24, f + 1.24), r2=0.05, mat=M["porcelain"] if k % 2 else M["blue"], coll=c, verts=8, name="mangkuk")
    # winnowing tray leaning on the south wall by the hearth, mortar and pestle in the north-west corner
    kit.cyl(0.32, 0.02, (x1 - 0.7, y0 + 0.1, f + 0.33), rot=(math.pi / 2 + 0.25, 0, 0), mat=M["rattan"], coll=c, verts=10, name="nyiru")
    kit.cyl(0.18, 0.38, (x0 + 0.45, y1 - 0.45, f + 0.19), r2=0.14, mat=M["post"], coll=c, verts=8, name="lesung")
    kit.beam((x0 + 0.45, y1 - 0.45, f + 0.3), (x0 + 0.5, y1 - 0.5, f + 1.3), 0.03, M["trim"], c, verts=5, name="alu")


def posts(c, pts, f, h, r=0.09):
    for x, y in pts:
        kit.cyl(r, h, (x, y, f + h / 2), mat=M["post"], coll=c, verts=7, name="tiang_selang")


def rumah_dapur(name, rnd):
    c = kit.new_group(name)
    # the rumah ibu: rumah_bujang's, the same to the centimetre, with a doorway in its east wall
    W, D, F, H = 6.0, 4.6, 1.6, 2.3
    stilts(c, -W / 2, W / 2, -D / 2, D / 2, F)
    floor(c, -W / 2, W / 2, -D / 2, D / 2, F)
    walls(c, -W / 2, W / 2, -D / 2, D / 2, F, H, M["plank"], ways={"S": [W / 2], "E": [1.0]})
    perabot.bilik(c, rnd, -W / 2 + 0.05, W / 2 - 0.05, -D / 2 + 0.05, D / 2 - 0.05, F)
    gable(c, 0, 0, W + 1.2, D / 2, F + H, pitch=42)
    kit.box((1.3, 0.8, 0.06), (0, -D / 2 - 0.4, F - 0.05), mat=M["floor"], coll=c, name="lantai_tangga")
    yb = stair(c, 0, -D / 2 - 0.8, F)
    foot_jar(c, 0.9, yb + 0.2)
    # the selang: a step down out of the side door, open sides, a railing on the street side, its own low roof
    FD = F - 0.3
    SX0, SX1, SY = W / 2, W / 2 + 2.0, -1.3
    # (its posts and railing kept back from the doorways at either end, so the way through stays wide)
    SW = 0.9
    stilts(c, SX0 + 0.4, SX1 - 0.4, SY - 0.7, SY + 0.7, FD, step=1.4, r=0.09)
    floor(c, SX0, SX1, SY - SW, SY + SW, FD)
    posts(c, [(SX0 + 0.6, SY - SW + 0.05), (SX1 - 0.6, SY - SW + 0.05), (SX0 + 0.6, SY + SW - 0.05), (SX1 - 0.6, SY + SW - 0.05)], FD, 1.9)
    rail(c, (SX0 + 0.6, SY - SW + 0.05), (SX1 - 0.6, SY - SW + 0.05), FD)
    gable(c, (SX0 + SX1) / 2 - 0.05, SY, SX1 - SX0 - 0.1, SW, FD + 1.95, pitch=25, ov=0.35, horns=False)
    # the dapur: lower floor, weathered boards, its roof turned across the main one and a metre lower
    DX0, DX1, DY0, DY1 = SX1, SX1 + 4.0, -2.0, 2.0
    stilts(c, DX0, DX1, DY0, DY1, FD)
    floor(c, DX0, DX1, DY0, DY1, FD)
    walls(c, DX0, DX1, DY0, DY1, FD, 2.1, M["weathered"], ways={"N": [(DX1 - DX0) / 2], "W": [DY1 - SY]})
    dapur_timur(c, DX0 + 0.05, DX1 - 0.05, DY0 + 0.05, DY1 - 0.05, FD)
    gable_y(c, (DX0 + DX1) / 2, (DY0 + DY1) / 2, DY1 - DY0 + 1.0, (DX1 - DX0) / 2, FD + 2.1, pitch=38, horns=False)
    yd = stair(c, (DX0 + DX1) / 2, DY1 + 0.1, FD, toward=1)
    kit.tempayan(DX1 - 0.5, yd - 0.2, 0.0, k=1.1, mat=M["clay"], coll=c)
    firewood(c, DX1 + 0.4, DY0 + 0.5, rnd)
    return c


def rumah_besar(name, rnd):
    c = kit.new_group(name)
    # the rumah ibu and its front serambi: rumah_serambi's, with doorways in the back and west walls
    W, D, F, H = 8.0, 6.0, 1.8, 2.4
    FS, SD = F - 0.35, 2.6
    stilts(c, -W / 2, W / 2, -D / 2, D / 2, F)
    stilts(c, -W / 2, W / 2, -D / 2 - SD, -D / 2 - 1.3, FS)
    floor(c, -W / 2, W / 2, -D / 2, D / 2, F)
    floor(c, -W / 2, W / 2, -D / 2 - SD, -D / 2, FS)
    BX = 1.75  # the back doorway's middle
    walls(c, -W / 2, W / 2, -D / 2, D / 2, F, H, M["plank"], ways={"S": [W / 2], "N": [W / 2 - BX], "W": [D / 2 + 1.8]}, windows=2)
    perabot.bilik(c, rnd, -W / 2 + 0.05, W / 2 - 0.05, -D / 2 + 0.05, D / 2 - 0.05, F, rich=True)
    zr = gable(c, 0, 0, W + 1.4, D / 2, F + H, pitch=42)
    for x in [-W / 2 + i * 1.0 for i in range(9)]:
        if abs(x) > 0.6:
            kit.box((0.05, 0.05, 0.7), (x, -D / 2 - SD, FS + 0.35), mat=M["trim"], coll=c, name="jejari")
    for s in (-1, 1):
        kit.box((W / 2 - 0.6, 0.08, 0.08), (s * (W / 4 + 0.3), -D / 2 - SD, FS + 0.72), mat=M["trim"], coll=c, name="susur")
        kit.box((0.08, SD, 0.08), (s * W / 2, -D / 2 - SD / 2, FS + 0.72), mat=M["trim"], coll=c, name="susur")
    for x in (-W / 2, -0.75, 0.75, W / 2):
        kit.cyl(0.1, 2.0, (x, -D / 2 - SD, FS + 1.0), mat=M["post"], coll=c, name="tiang_serambi")
    gable(c, 0, -D / 2 - SD / 2 + 0.1, W + 0.8, SD / 2, FS + 2.0, pitch=30, ov=0.6, horns=False)
    kit.box((1.5, 1.0, 0.04), (-1.8, -D / 2 - 1.3, FS + 0.02), mat=M["rattan"], coll=c, name="tikar")
    yb = stair(c, 0, -D / 2 - SD, FS)
    foot_jar(c, 0.9, yb + 0.2)
    # the serambi samanalebih along the west wall, open to the front serambi, railed on the outside, its own roof
    LX0, LX1 = -W / 2 - 2.4, -W / 2
    stilts(c, LX0, LX0 + 1.2, -D / 2, D / 2, FS)
    floor(c, LX0, LX1, -D / 2, D / 2, FS)
    rail(c, (LX0, -D / 2), (LX0, D / 2), FS)
    rail(c, (LX0, D / 2), (LX1, D / 2), FS)
    posts(c, [(LX0 + 0.1, -D / 2 + 0.1), (LX0 + 0.1, 0.0), (LX0 + 0.1, D / 2 - 0.1)], FS, 2.0, r=0.1)
    gable_y(c, (LX0 + LX1) / 2, 0.0, D + 0.8, (LX1 - LX0) / 2, FS + 2.0, pitch=30, ov=0.6, horns=False)
    kit.box((1.2, 2.0, 0.04), ((LX0 + LX1) / 2, 0.6, FS + 0.02), mat=M["rattan"], coll=c, name="tikar")
    # the selang out of the back door: a step down, open sides, a short roof turned across, a railing on the east
    FD = F - 0.3
    SY0, SY1 = D / 2, D / 2 + 2.0
    # (its post at mid-length and its railing short, kept back from the doorways at either end)
    SW = 1.0
    stilts(c, BX - 0.8, BX + 0.8, SY0 + 0.5, SY1 - 0.3, FD, step=1.6, r=0.09)
    floor(c, BX - SW, BX + SW, SY0, SY1, FD)
    posts(c, [(BX + SW - 0.05, (SY0 + SY1) / 2)], FD, 1.95)  # the west side open onto the pelantar
    rail(c, (BX + SW - 0.05, SY0 + 0.6), (BX + SW - 0.05, SY1 - 0.6), FD)
    gable_y(c, BX, (SY0 + SY1) / 2 + 0.2, SY1 - SY0 - 0.2, SW, FD + 2.0, pitch=25, ov=0.35, horns=False)
    # the pelantar beside it: open slats a step lower, the household's water jars and washing
    PX0, PX1, PF = -1.7, BX - SW, FD - 0.2
    stilts(c, PX0, PX1, SY0 + 0.3, SY1 - 0.2, PF, step=1.6, r=0.08)
    kit.box((PX1 - PX0, SY1 - SY0 - 0.2, 0.08), ((PX0 + PX1) / 2, (SY0 + SY1) / 2 + 0.1, PF - 0.04), mat=M["weathered"], coll=c, name="pelantar")
    for k, (x, y) in enumerate(((PX0 + 0.4, SY1 - 0.4), (PX0 + 1.05, SY1 - 0.35))):
        perabot.jar(c, x, y, PF, 1.2 - 0.2 * k, M["glaze"] if k else M["clay"])
    rail(c, (PX0, SY0 + 0.3), (PX0, SY1 - 0.1), PF)
    # the dapur behind: lower, weathered, its ridge across the main roof's; back door and stair
    DX0, DX1, DY0, DY1 = 0.0, 5.0, SY1, SY1 + 4.0
    stilts(c, DX0, DX1, DY0, DY1, FD)
    floor(c, DX0, DX1, DY0, DY1, FD)
    walls(c, DX0, DX1, DY0, DY1, FD, 2.1, M["weathered"], ways={"S": [BX - DX0], "N": [DX1 - 2.5]})
    perabot.dapur(c, rnd, DX0 + 0.05, DX1 - 0.05, DY0 + 0.05, DY1 - 0.05, FD)
    gable_y(c, (DX0 + DX1) / 2, (DY0 + DY1) / 2, DY1 - DY0 + 1.0, (DX1 - DX0) / 2, FD + 2.1, pitch=38, horns=False)
    yd = stair(c, 2.5, DY1 + 0.1, FD, toward=1)
    kit.tempayan(DX1 + 0.5, yd + 0.1, 0.0, k=1.2, mat=M["clay"], coll=c)
    firewood(c, DX0 - 0.9, DY1 - 0.8, rnd)
    print("rumah_besar ridge", round(zr, 2))
    return c


if __name__ == "__main__":
    rnd = random.Random(1512)
    groups = [rumah_dapur("rumah_dapur", rnd), rumah_besar("rumah_besar", rnd)]
    for g, ((x, y), yaw) in zip(groups, [((-12.0, 3.0), 18), ((7.0, 0.0), -22)]):
        kit.place(g, (x, y, 0), math.radians(yaw))
    kit.ground(0.0, kit.fibre("halaman", (0.30, 0.25, 0.14), (0.52, 0.46, 0.28), scale=(3, 3, 3), bump=0.3))
    kit.hills()
    kit.environment(cam=(-2.0, -27.0, 5.5), target=(-2.0, 2.0, 2.2), lens=18, sun_elev=22, sun_rot=-130, sky=0.08, sun=8.0, haze=0.002, exposure=0.2)
    kit.render_and_export("rumah_dapur", groups)
