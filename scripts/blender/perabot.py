"""Perabot: what is inside a Malay house, c. 1511, for the kampung houses and the Bendahara's compound.

Kept to boxes and low-sided cylinders: these rooms are instanced by the hundred, so each one adds only a few hundred
triangles. Everything stands against the side and back walls, clear of the doorway and of head height (the game's
player is 1.75 m), so the room stays open to walk through.

  bilik(c, rnd, x0, x1, y0, y1, f, door, ...)   a living room: mats, pillows and a rolled sleeping mat, a chest,
                                                a wall shelf with pots and an oil lamp, a sarong on a line
  dapur(c, rnd, x0, x1, y0, y1, f, door, ...)   a kitchen: a raised clay hearth with its three stones and a pot,
                                                a water jar, a dish rack, a winnowing tray, a mortar and pestle
Rooms are axis-aligned (x0 < x1, y0 < y1) with the floor at f; `door` ('S' at y0 or 'N' at y1) is the wall kept
clear. `ransacked` (the Bendahara's house in 1511) leaves things knocked over, open and missing.
"""

import math

import kit

M = kit.M


def jar(c, x, y, f, k=1.0, mat=None, name="tempayan"):
    """A small water or rice jar: an 8-sided lathe, far lighter than kit.tempayan."""
    p = [(0.0, 0.0), (0.16, 0.0), (0.26, 0.15), (0.28, 0.35), (0.2, 0.55), (0.12, 0.62), (0.13, 0.66), (0.0, 0.66)]
    return kit.lathe([(r * k, h * k) for r, h in p], (x, y, f), mat=mat or M["clay"], coll=c, segs=8, smooth=False, name=name)


def _walls(x0, x1, y0, y1, door):
    """The room's back wall (opposite the door) as y and its inward normal, and the side walls' x."""
    back, inward = (y1, -1.0) if door == "S" else (y0, 1.0)
    return back, inward


def bilik(c, rnd, x0, x1, y0, y1, f, door="S", ransacked=False, rich=False):
    back, inn = _walls(x0, x1, y0, y1, door)
    W, D = x1 - x0, y1 - y0
    cx = (x0 + x1) / 2
    yb = back + inn * 0.35  # just off the back wall
    # mengkuang mats over most of the floor, one pandan-red
    mw, md = W * 0.62, D * 0.5
    kit.box((mw, md, 0.02), (cx, (y0 + y1) / 2 + inn * 0.25, f + 0.01), rot=(0, 0, rnd.uniform(-0.6, 0.6) if ransacked else 0), mat=M["rattan"], coll=c, name="tikar")
    if rich:
        kit.box((mw * 0.5, md * 0.6, 0.021), (cx, (y0 + y1) / 2 + inn * 0.4, f + 0.012), mat=M["red"], coll=c, name="tikar_bersuji")
    # pillows and a rolled sleeping mat against the back wall
    n = 4 if rich else 2
    for i in range(n):
        if ransacked and rnd.random() < 0.4:
            continue
        x = cx - (n - 1) * 0.35 + i * 0.7
        kit.box((0.5, 0.3, 0.12), (x, yb + (rnd.uniform(-0.6, 0.6) * inn if ransacked else 0), f + 0.07), rot=(0, 0, rnd.uniform(-0.5, 0.5) if ransacked else 0),
                mat=(M["red"], M["indigo"], M["gold_cloth"])[i % 3], coll=c, name="bantal")
    kit.cyl(0.13, min(1.6, W * 0.35), (x0 + W * 0.25, yb, f + 0.13), rot=(0, math.pi / 2, 0), mat=M["rattan"], coll=c, verts=6, name="tikar_gulung")
    # a chest in one back corner, a brass band round it; open and empty in a ransacked house
    px = x1 - 0.65
    kit.box((0.9, 0.5, 0.45), (px, back + inn * 0.3, f + 0.225), mat=M["trim"], coll=c, name="peti")
    kit.box((0.92, 0.04, 0.47), (px, back + inn * 0.3, f + 0.225), mat=M["brass"], coll=c, name="pengikat_peti")
    if ransacked:
        kit.box((0.9, 0.5, 0.04), (px, back + inn * 0.58, f + 0.5), rot=(inn * 1.2, 0, 0), mat=M["trim"], coll=c, name="tudung_peti")
    # a shelf on a side wall with pots and a clay oil lamp, and a sarong on a line along the other
    sx = x0 + 0.17
    kit.box((0.22, min(1.6, D * 0.45), 0.04), (sx, (y0 + y1) / 2, f + 1.45), mat=M["plank"], coll=c, name="rak")
    for k in range(3):
        if ransacked and k == 1:
            kit.cyl(0.07, 0.16, (sx + 0.4, (y0 + y1) / 2 + 0.2, f + 0.08), rot=(math.pi / 2, 0, 0.7), mat=M["clay"], coll=c, verts=8, name="periuk_jatuh")
            continue
        kit.cyl(0.07, 0.16, (sx, (y0 + y1) / 2 - 0.45 + k * 0.4, f + 1.55), mat=(M["clay"], M["glaze"], M["clay"])[k], coll=c, verts=8, name="periuk")
    kit.cyl(0.06, 0.05, (sx, (y0 + y1) / 2 + 0.65, f + 1.5), mat=M["clay"], coll=c, verts=8, name="pelita")
    lx = x1 - 0.12
    kit.cyl(0.008, D * 0.55, (lx, (y0 + y1) / 2 - inn * 0.3, f + 1.85), rot=(math.pi / 2, 0, 0), mat=M["rope"], coll=c, verts=4, name="ampaian")
    if not ransacked:
        kit.box((0.02, 0.8, 0.9), (lx, (y0 + y1) / 2 - inn * 0.3, f + 1.4), mat=M["indigo"] if rnd.random() < 0.5 else M["red"], coll=c, name="kain_sarung")
    if rich:
        # a low lacquered dais at the back with bolsters, the betel set and a brass spittoon before it
        kit.box((2.4, 1.2, 0.18), (cx, back + inn * 0.75, f + 0.09), mat=M["trim"], coll=c, name="geta")
        for s in (-1, 1):
            kit.cyl(0.12, 0.7, (cx + s * 0.95, back + inn * 0.75, f + 0.3), rot=(math.pi / 2, 0, 0), mat=M["gold_cloth"], coll=c, verts=8, name="bantal_peluk")
        if not ransacked:
            kit.box((0.36, 0.26, 0.16), (cx + 0.5, back + inn * 1.7, f + 0.08), mat=M["brass"], coll=c, name="tepak_sirih")
            kit.lathe([(0.0, 0.0), (0.09, 0.0), (0.06, 0.1), (0.12, 0.2), (0.0, 0.2)], (cx - 0.5, back + inn * 1.7, f), mat=M["brass"], coll=c, segs=8, smooth=False, name="ketur")
        # spears racked on the side wall by the shelf
        for k in range(5):
            if ransacked and k % 2:
                continue
            y = (y0 + y1) / 2 + 1.1 + k * 0.18
            kit.beam((x0 + 0.1, y, f + 0.05), (x0 + 0.16, y, f + 2.2), 0.018, M["post"], c, verts=4, name="lembing")
            kit.box((0.02, 0.05, 0.22), (x0 + 0.16, y, f + 2.3), mat=M["iron"], coll=c, name="mata_lembing")


def dapur(c, rnd, x0, x1, y0, y1, f, door="N", ransacked=False):
    back, inn = _walls(x0, x1, y0, y1, door)
    D = y1 - y0
    cy = (y0 + y1) / 2
    # the hearth: a clay-filled timber box against one side wall, three stones and the rice pot, firewood under it
    hx = x0 + 0.55
    kit.box((0.9, 1.3, 0.45), (hx, cy, f + 0.225), mat=M["weathered"], coll=c, name="para_api")
    kit.box((0.8, 1.2, 0.04), (hx, cy, f + 0.46), mat=M["clay"], coll=c, name="tanah_dapur")
    for k in range(3):
        a = k * 2 * math.pi / 3
        kit.blob((hx + 0.16 * math.cos(a), cy - 0.25 + 0.16 * math.sin(a), f + 0.53), (0.07, 0.07, 0.06), M["rock"], c, wobble=0.15, subdiv=1, name="batu_tungku")
    if ransacked:
        kit.cyl(0.16, 0.2, (hx + 0.7, cy + 0.4, f + 0.16), rot=(math.pi / 2, 0, 1.0), mat=M["iron"], coll=c, verts=8, name="periuk_jatuh")
    else:
        kit.cyl(0.16, 0.2, (hx, cy - 0.25, f + 0.67), r2=0.12, mat=M["iron"], coll=c, verts=8, name="periuk")
        kit.blob((hx, cy - 0.25, f + 0.5), (0.1, 0.1, 0.03), M["flame"], c, wobble=0.2, subdiv=1, name="bara")
    kit.cyl(0.12, 0.2, (hx, cy + 0.3, f + 0.56), mat=M["clay"], coll=c, verts=8, name="belanga")
    for k in range(4):
        kit.cyl(0.04, 0.8, (hx - 0.15 + k * 0.1, cy + 0.9, f + 0.05), rot=(math.pi / 2, 0, 0), mat=M["trunk"], coll=c, verts=5, name="kayu_api")
    # water jar with its ladle, and a rack of bowls on the other side wall
    jar(c, x1 - 0.4, back + inn * 0.4, f, 1.0, M["glaze"])
    kit.box((0.25, 1.0, 0.03), (x1 - 0.14, cy, f + 1.2), mat=M["plank"], coll=c, name="rak_pinggan")
    for k in range(4):
        if ransacked and k % 2:
            continue
        kit.cyl(0.09, 0.05, (x1 - 0.14, cy - 0.36 + k * 0.24, f + 1.24), r2=0.05, mat=M["porcelain"] if k % 2 else M["blue"], coll=c, verts=8, name="mangkuk")
    # winnowing tray leaning on the back wall, mortar and pestle by it
    kit.cyl(0.32, 0.02, (x1 - 1.2, back + inn * 0.08, f + 0.33), rot=(math.pi / 2 - 0.25 * inn, 0, 0), mat=M["rattan"], coll=c, verts=10, name="nyiru")
    if D > 2.5:
        kit.cyl(0.18, 0.38, (x1 - 1.9, back + inn * 0.35, f + 0.19), r2=0.14, mat=M["post"], coll=c, verts=8, name="lesung")
        kit.beam((x1 - 1.9, back + inn * 0.35, f + 0.3), (x1 - 1.85, back + inn * 0.3, f + 1.3), 0.03, M["trim"], c, verts=5, name="alu")
