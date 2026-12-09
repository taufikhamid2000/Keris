"""Balairung: the throne hall inside the Istana's central block, with two side rooms in
the wings (armoury on the left, treasury on the right) and, beyond them, two rooms in each
outer wing (the hulubalang's hall and the scribes' room on the left, the dining hall and
the guest chamber on the right).

Run headless:
  blender -b -P scripts/blender/balairung.py -- <out_dir>
  (VIEW="x,y,z,tx,ty,tz" and LENS look from elsewhere without changing the model)

Writes <out_dir>/balairung.png and balairung.glb. It shares the Istana's origin and
dimensions (hall x -8..8, y -7..7, floor at z 2.4; front door at -Y opens onto the anjung,
the back door at +Y onto the covered walk to the inner palace), so the engine can swap it
in when the player enters.

Court seating follows rank: a carpeted aisle at floor level, raised side platforms for
the chiefs, a broad step for the ministers and the throne dais on it. Behind the step a
passage at floor level runs the width of the hall to the back door, curtained either side.
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import M, beam, blob, box, cyl, lathe  # noqa: E402

kit.reset()
GOLD = kit.flat("emas", (0.95, 0.66, 0.2), 0.3, **{"Metallic": 1.0})
LACQUER = kit.flat("lakuer", (0.38, 0.04, 0.03), 0.35)
SIRAP = kit.wood("sirap", (0.025, 0.015, 0.01), (0.11, 0.06, 0.03), scale=14, rough=0.85)
PAPER = kit.flat("kertas", (0.78, 0.72, 0.58), 0.9)

F = 2.4                 # floor
HD, MID, WING = 7.0, 8.0, 14.4
END, PART = 27.2, 20.8  # the Istana's end walls, and the partition across each outer wing
EAVE_MID, EAVE_WING = 6.0, 5.4
PITCH = math.tan(math.radians(40))
# the ministers' step (y STEP0..STEP1, out to +-STEP_X) and the throne dais on it (y DAIS0..DAIS1)
STEP0, STEP1, STEP_X = 1.6, 5.2, 5.2
DAIS0, DAIS1 = 3.0, 5.0
THRONE_Y = 4.2
c = kit.new_group("balairung")

# ---------------------------------------------------------------- walls with openings


def wall(a0, a1, fixed, z1, kinds, along_y=False):
    """A wall split into equal bays; kinds lists 'solid', 'window' or 'door' per bay."""
    bw = (a1 - a0) / len(kinds)

    def put(m, w, z0, z1_, mat=M["plank"], d=0.14, off=0.0, name="dinding"):
        if w <= 0 or z1_ <= z0:
            return
        if along_y:
            box((d, w, z1_ - z0), (fixed + off, m, (z0 + z1_) / 2), mat=mat, coll=c, name=name)
        else:
            box((w, d, z1_ - z0), (m, fixed + off, (z0 + z1_) / 2), mat=mat, coll=c, name=name)

    for i, k in enumerate(kinds):
        m = a0 + bw * (i + 0.5)
        if k == "solid":
            put(m, bw, F, z1)
            put(m, bw * 0.6, F + 1.0, F + 2.4, M["trim"], 0.18, name="ukiran")
            continue
        ow = 1.2 if k == "window" else 1.8
        lo = F + (0.9 if k == "window" else 0.0)
        hi = F + (2.3 if k == "window" else 2.7)
        put(m - (bw + ow) / 4, (bw - ow) / 2, F, z1)
        put(m + (bw + ow) / 4, (bw - ow) / 2, F, z1)
        put(m, ow, F, lo)
        put(m, ow, hi + 0.55, z1)
        put(m, ow, hi, hi + 0.55, M["trim"], 0.1, name="kerawang")  # carved lattice transom
        for s in (-1, 1):
            put(m + s * (ow / 2 + 0.06), 0.12, lo, hi + 0.55, GOLD, 0.2, name="jenang")
    put((a0 + a1) / 2, a1 - a0, z1 - 0.3, z1 - 0.18, GOLD, 0.2, name="lis_emas")


def hung_lamp(x, y, top, drop=1.4):
    """a brass lamp on its chain, one part so it sways as a whole (pelita_gantung), and its flame"""
    z = top - drop - 0.16
    prof = [(0.0, 0.0), (0.22, 0.05), (0.28, 0.16), (0.03, 0.17), (0.012, 0.2), (0.012, drop + 0.16), (0.0, drop + 0.16)]
    lathe(prof, (x, y, z), GOLD, c, segs=12, name="pelita_gantung")
    kit.lamp((x, y, z + 0.2), c, energy=80.0)


def floor_mat(x, y, w, d, mat=None, z=F, name="tikar"):
    box((w, d, 0.02), (x, y, z + 0.01), mat=mat or M["rattan"], coll=c, name=name)


def bolster(x, y, z=F, along_y=True, mat=None):
    cyl(0.13, 0.7, (x, y, z + 0.14), rot=(math.pi / 2, 0, 0) if along_y else (0, math.pi / 2, 0), mat=mat or M["red"], coll=c, verts=10, name="bantal")


def spear(x, y, lean=0.0, along_y=False):
    """a spear stood against a rack, leaning `lean` toward +x (or +y)"""
    top = (x, y + lean, F + 2.4) if along_y else (x + lean, y, F + 2.4)
    beam((x, y, F), top, 0.025, M["post"], c, verts=6, name="lembing")
    blob((top[0] + (0 if along_y else lean * 0.04), top[1] + (lean * 0.04 if along_y else 0), F + 2.5), (0.04, 0.02, 0.14), M["iron"], c, wobble=0.0, subdiv=1, name="mata_lembing")


def ceiling(x0, x1, z):
    box((x1 - x0, 2 * HD, 0.15), ((x0 + x1) / 2, 0, z + 0.08), mat=M["plank"], coll=c, name="siling")
    for y in (-3.5, 0.0, 3.5):
        beam((x0, y, z - 0.1), (x1, y, z - 0.1), 0.1, M["post"], c, verts=6, name="gelegar")


# hall: front (door to the anjung in the middle bay), back (door behind the throne), sides into the wings
wall(-MID, MID, -HD, EAVE_MID, ["window", "window", "door", "window", "window"])
wall(-MID, MID, HD, EAVE_MID, ["window", "solid", "door", "solid", "window"])
wall(-HD, HD, -MID, EAVE_MID, ["solid", "door", "solid"], along_y=True)
wall(-HD, HD, MID, EAVE_MID, ["solid", "door", "solid"], along_y=True)
# wing rooms, each with a door on through to the outer wing
for s in (-1, 1):
    a, b = sorted((s * MID, s * WING))
    wall(a, b, -HD, EAVE_WING, ["window", "window"])
    wall(a, b, HD, EAVE_WING, ["window", "solid"])
    wall(-HD, HD, s * WING, EAVE_WING, ["solid", "door", "solid"], along_y=True)
    ceiling(a, b, EAVE_WING)
# the outer wings: a partition across each with a door through, ceilings, and carved panels along the Istana's walls
for s in (-1, 1):
    wall(-HD, HD, s * PART, EAVE_WING, ["solid", "door", "solid"], along_y=True)
    a, b = sorted((s * WING, s * END))
    ceiling(a, b, EAVE_WING)
    for k in range(4):
        x = s * (WING + 1.6 + 3.2 * k)
        for y in (-HD + 0.09, HD - 0.09):
            box((1.9, 0.06, 0.45), (x, y, F + 2.65), mat=M["trim"], coll=c, name="ukiran")
            box((2.6, 0.05, 0.08), (x, y, F + 0.9), mat=GOLD, coll=c, name="lis_emas")

box((2 * WING, 2 * HD, 0.25), (0, 0, F - 0.12), mat=M["floor"], coll=c, name="lantai")

# ---------------------------------------------------------------- roof seen from inside

ridge = EAVE_MID + HD * PITCH
pts = [(-HD - 0.3, EAVE_MID - 0.25), (0, ridge), (HD + 0.3, EAVE_MID - 0.25), (HD + 0.3, EAVE_MID - 0.5), (0, ridge - 0.3), (-HD - 0.3, EAVE_MID - 0.5)]
kit.prism([(y, z + 0.3) for y, z in pts[:3]] + [(y, z + 0.3) for y, z in pts[3:]], 2 * MID + 0.4, 0.0, SIRAP, c, name="bumbung")
for s in (-1, 1):
    kit.prism([(-HD, EAVE_MID), (0, ridge), (HD, EAVE_MID)], 0.15, s * MID, M["plank"], c, name="dinding_tebar")
beam((-MID, 0, ridge - 0.1), (MID, 0, ridge - 0.1), 0.16, M["post"], c, name="tulang_perabung")
for x in (-6.4, -3.2, 0.0, 3.2, 6.4):
    beam((x, -HD, EAVE_MID), (x, HD, EAVE_MID), 0.14, M["post"], c, name="alang")
    beam((x, 0, EAVE_MID), (x, 0, ridge - 0.1), 0.1, M["post"], c, name="tiang_gantung")
    for s in (-1, 1):
        beam((x, s * HD, EAVE_MID), (x, 0, ridge), 0.09, M["post"], c, name="kasau")
for k in range(1, 10):
    for s in (-1, 1):
        y = s * HD * (1 - k / 10)
        beam((-MID, y, EAVE_MID + (HD - abs(y)) * PITCH + 0.05), (MID, y, EAVE_MID + (HD - abs(y)) * PITCH + 0.05), 0.04, M["post"], c, verts=4, name="reng")

# ---------------------------------------------------------------- the court

# lacquered pillars with gilded bands
for x in (-4.8, 4.8):
    for y in (-3.5, 0.0, 3.5):
        cyl(0.22, EAVE_MID - F, (x, y, (F + EAVE_MID) / 2), mat=LACQUER, coll=c, verts=12, name="tiang_seri")
        for z in (F + 0.15, F + 2.2, EAVE_MID - 0.25):
            cyl(0.25, 0.12, (x, y, z), mat=GOLD, coll=c, verts=12, name="gelang_emas")

# raised side platforms for the chiefs, mats and bolsters on top (none across the way to the side doors)
for s in (-1, 1):
    box((2.6, 9.0, 0.3), (s * 6.6, -0.5, F + 0.15), mat=M["floor"], coll=c, name="seri_balai")
    box((2.6, 9.0, 0.02), (s * 6.6, -0.5, F + 0.31), mat=M["rattan"], coll=c, name="tikar")
    box((0.06, 9.0, 0.3), (s * 5.3, -0.5, F + 0.15), mat=GOLD, coll=c, name="lis_emas")
    for y in (-4.0, -2.2, 2.0, 3.5):
        bolster(s * 7.6, y, F + 0.31, mat=M["red"] if y < 0 else M["gold_cloth"])

# the ministers' step and the throne dais on it, clear of the back wall
box((2 * STEP_X, STEP1 - STEP0, 0.4), (0, (STEP0 + STEP1) / 2, F + 0.2), mat=M["floor"], coll=c, name="tingkat_bendahara")
box((2 * STEP_X, 0.06, 0.4), (0, STEP0, F + 0.2), mat=GOLD, coll=c, name="lis_emas")
box((6.0, DAIS1 - DAIS0, 0.5), (0, (DAIS0 + DAIS1) / 2, F + 0.65), mat=LACQUER, coll=c, name="peterana")
for k in range(2):
    box((2.0, 0.4, 0.25 * (k + 1)), (0, DAIS0 - 0.6 + 0.4 * k, F + 0.4 + 0.125 * (k + 1)), mat=M["trim"], coll=c, name="anak_tangga")
TOP = F + 0.9
# the throne: carved seat, red cushion, gilded back with a flame-shaped crest
box((1.6, 1.0, 0.55), (0, THRONE_Y, TOP + 0.27), mat=M["trim"], coll=c, name="singgahsana")
box((1.4, 0.8, 0.15), (0, THRONE_Y - 0.05, TOP + 0.62), mat=M["red"], coll=c, name="kusyen")
box((1.6, 0.14, 1.6), (0, THRONE_Y + 0.45, TOP + 1.2), mat=GOLD, coll=c, name="sandaran")
crest = kit.prism([(-0.8, TOP + 2.0), (0, TOP + 2.5), (0.8, TOP + 2.0)], 0.12, 0.0, GOLD, c, name="mahkota_takhta")
crest.rotation_euler = (0, 0, math.pi / 2)  # the profile's y across the throne's back
crest.location = (0, THRONE_Y + 0.45, 0)
for s in (-1, 1):
    box((0.18, 0.9, 0.5), (s * 0.85, THRONE_Y, TOP + 0.8), mat=GOLD, coll=c, name="tangan_takhta")
# canopy over the throne, under the tie beams
CAN = TOP + 2.5
for x in (-1.6, 1.6):
    for y in (DAIS0 + 0.15, DAIS1 - 0.15):
        cyl(0.06, CAN - TOP, (x, y, (TOP + CAN) / 2), mat=GOLD, coll=c, verts=8, name="tiang_langit")
box((3.6, DAIS1 - DAIS0, 0.08), (0, (DAIS0 + DAIS1) / 2, CAN), mat=M["gold_cloth"], coll=c, name="langit_langit")
for s in (-1, 1):
    kit.sheet(3.6, 0.5, (0, (DAIS0 + DAIS1) / 2 + s * (DAIS1 - DAIS0) / 2, CAN - 0.25), mat=M["red"], coll=c, sag=0.08, nx=8, ny=2, name="tirai")
# royal yellow umbrellas (payung ubur-ubur) either side
for x in (-2.6, 2.6):
    cyl(0.03, 2.3, (x, THRONE_Y + 0.1, TOP + 1.15), mat=GOLD, coll=c, verts=6, name="batang_payung")
    lathe([(0.0, 0.0), (0.95, 0.0), (0.0, 0.45)], (x, THRONE_Y + 0.1, TOP + 2.05), M["gold_cloth"], c, segs=16, smooth=False, name="payung")
    kit.sheet(1.9, 0.3, (x, THRONE_Y + 0.1 - 0.95, TOP + 1.95), mat=M["gold_cloth"], coll=c, sag=0.05, nx=6, ny=2, name="rumbai")
# the tabir: drapes either side of the back door to the inner palace and a valance over it; the doorway itself is open
for s in (-1, 1):
    kit.sheet(0.8, 3.3, (s * 1.45, HD - 0.17, F + 1.65), mat=M["red"], coll=c, bulge=0.04, nx=3, ny=6, name="tabir")
kit.sheet(3.8, 0.55, (0, HD - 0.17, F + 3.0), mat=M["gold_cloth"], coll=c, bulge=0.03, nx=6, ny=2, name="tabir")
beam((-1.95, HD - 0.12, F + 3.3), (1.95, HD - 0.12, F + 3.3), 0.04, GOLD, c, name="kayu_tabir")

# carpet down the aisle to the step
box((2.0, STEP0 + HD, 0.02), (0, (STEP0 - HD) / 2, F + 0.01), mat=M["red"], coll=c, name="permaidani")
for s in (-1, 1):
    box((0.12, STEP0 + HD, 0.022), (s * 0.95, (STEP0 - HD) / 2, F + 0.012), mat=M["gold_cloth"], coll=c, name="tepi_permaidani")

# the nobat: drums, a gong and the long trumpet, by the front left
for i, (x, y, r, h) in enumerate(((-6.9, -5.7, 0.32, 0.6), (-6.2, -5.9, 0.28, 0.55), (-7.3, -4.9, 0.4, 0.75))):
    lathe([(0.0, 0.0), (r * 0.8, 0.0), (r, h * 0.5), (r * 0.9, h), (0.0, h)], (x, y, F), LACQUER, c, segs=16, name="gendang")
    cyl(r * 0.92, 0.02, (x, y, F + h + 0.01), mat=M["sack"], coll=c, verts=16, name="kulit")
for x in (-5.5, -4.1):
    beam((x, -6.4, F), (x, -6.4, F + 1.9), 0.06, LACQUER, c, name="ancak_gong")
beam((-5.6, -6.4, F + 1.85), (-4.0, -6.4, F + 1.85), 0.06, LACQUER, c, name="ancak_gong")
kit.torus(0.42, 0.06, (-4.8, -6.4, F + 1.2), rot=(math.pi / 2, 0, 0), mat=GOLD, coll=c, name="gong")
cyl(0.42, 0.04, (-4.8, -6.4, F + 1.2), rot=(math.pi / 2, 0, 0), mat=GOLD, coll=c, verts=20, name="gong")
blob((-4.8, -6.45, F + 1.2), (0.1, 0.06, 0.1), GOLD, c, wobble=0.0, subdiv=2, smooth=True, name="busut_gong")

# hanging brass lamps from the tie beams, and standing lamps on the step by the dais
for x in (-3.2, 0.0, 3.2):
    for y in (-3.5, 0.5):
        hung_lamp(x, y, EAVE_MID - 0.14, 1.45)
for x in (-3.6, 3.6):
    cyl(0.04, 1.5, (x, STEP0 + 0.6, F + 0.4 + 0.75), mat=GOLD, coll=c, verts=8, name="kaki_pelita")
    lathe([(0.0, 0.0), (0.16, 0.04), (0.2, 0.12), (0.0, 0.12)], (x, STEP0 + 0.6, F + 1.9), GOLD, c, segs=12, name="pelita")
    kit.lamp((x, STEP0 + 0.6, F + 2.05), c, energy=70.0)

# ---------------------------------------------------------------- side rooms

# armoury (left): spear racks and shields on its end wall either side of the door on, a keris stand by the back wall
for y in (-5.0, 5.0):
    beam((-WING + 0.4, y - 1.2, F + 1.6), (-WING + 0.4, y + 1.2, F + 1.6), 0.05, M["post"], c, name="rak")
    for k in range(7):
        spear(-WING + 0.3, y - 1.1 + k * 0.36, 0.08)
for k, y in enumerate((-3.0, 3.0)):
    cyl(0.45, 0.06, (-WING + 0.25, y, F + 1.8), rot=(0, math.pi / 2, 0), mat=LACQUER if k else M["rattan"], coll=c, verts=18, name="perisai")
box((1.4, 0.5, 0.9), (-9.8, HD - 0.4, F + 0.45), mat=M["trim"], coll=c, name="peti_keris")
for k in range(5):
    beam((-10.3 + k * 0.25, HD - 0.4, F + 0.9), (-10.3 + k * 0.25 + 0.04, HD - 0.35, F + 1.35), 0.02, GOLD if k % 2 else M["post"], c, verts=5, name="keris")

# treasury (right): bound chests, porcelain and bolts of cloth, clear of the door on
for i, (x, y) in enumerate(((11.0, -5.6), (12.6, -5.6), (13.4, -3.8), (13.4, 4.2))):
    box((1.2, 0.8, 0.7), (x, y, F + 0.35), mat=M["trim"], coll=c, name="peti")
    for dx in (-0.4, 0.4):
        box((0.06, 0.82, 0.72), (x + dx, y, F + 0.35), mat=GOLD, coll=c, name="pengikat")
for k in range(5):
    kit.tempayan(9.2 + k * 0.7, 5.9, F, 0.7, M["porcelain"] if k % 2 else M["blue"], coll=c)
for row in range(3):
    for k in range(5 - row):
        cyl(0.12, 1.3, (13.4, 1.9 + k * 0.26 + row * 0.13, F + 0.12 + row * 0.22), rot=(0, math.pi / 2, 0), mat=(M["red"], M["indigo"], M["gold_cloth"])[(k + row) % 3], coll=c, verts=10, name="gulung_kain")

# ---------------------------------------------------------------- the outer wings
# Left, past the armoury: the balai hulubalang, where the palace's warriors sit and sleep, and beyond it the scribes'
# room. Right, past the treasury: the dining hall (balai santapan), and beyond it a chamber for the Sultan's guests.
# Each room keeps a clear way from door to door along the middle.

# the hulubalang's hall (x -20.8..-14.4): mats along both walls with pillows, spear racks on the partition, a sirih set
for y in (-5.9, 5.9):
    floor_mat(-17.6, y, 5.6, 1.6)
    for k in range(4):
        bolster(-19.6 + k * 1.35, y + (0.55 if y > 0 else -0.55), F + 0.02, along_y=False, mat=(M["red"], M["indigo"])[k % 2])
for y0 in (-5.2, 2.4):
    beam((-PART + 0.35, y0, F + 1.6), (-PART + 0.35, y0 + 2.8, F + 1.6), 0.05, M["post"], c, name="rak")
    for k in range(7):
        spear(-PART + 0.45, y0 + 0.2 + k * 0.4, -0.1)
for y in (-1.7, 1.7):
    cyl(0.45, 0.06, (-PART + 0.2, y, F + 1.8), rot=(0, math.pi / 2, 0), mat=LACQUER, coll=c, verts=18, name="perisai")
box((1.1, 0.8, 0.28), (-17.6, 2.8, F + 0.14), mat=M["trim"], coll=c, name="meja_rendah")
cyl(0.3, 0.04, (-17.6, 2.8, F + 0.3), mat=M["brass"], coll=c, verts=14, name="dulang_tembaga")
box((0.34, 0.24, 0.14), (-17.75, 2.75, F + 0.39), mat=M["brass"], coll=c, name="tepak_sirih")
lathe([(0.0, 0.0), (0.1, 0.0), (0.13, 0.1), (0.07, 0.16), (0.12, 0.24), (0.0, 0.24)], (-16.9, 3.0, F), M["brass"], c, segs=12, name="ketur")
floor_mat(-17.6, 2.8, 3.0, 2.2, M["red"])
hung_lamp(-17.6, -2.2, EAVE_WING, 1.0)

# the scribes' room (x -27.2..-20.8): low writing desks with cushions, ink and paper, a chest of letters, a shelf of kitab
for y in (-3.4, 3.4):
    floor_mat(-24.2, y, 3.4, 2.4, M["red"])
    box((1.3, 0.6, 0.34), (-24.2, y, F + 0.17), mat=M["trim"], coll=c, name="meja_tulis")
    box((0.5, 0.36, 0.01), (-24.4, y, F + 0.345), mat=PAPER, coll=c, name="kertas")
    cyl(0.04, 0.06, (-23.8, y + 0.15, F + 0.37), mat=M["dark"], coll=c, verts=8, name="dakwat")
    box((0.6, 0.5, 0.08), (-24.2, y + (-0.95 if y < 0 else 0.95), F + 0.04), mat=M["gold_cloth"], coll=c, name="kusyen")
    for k in range(3):
        cyl(0.04, 0.4, (-24.9 + k * 0.1, y - 0.15, F + 0.38), rot=(0, math.pi / 2, 0), mat=PAPER, coll=c, verts=8, name="gulungan")
for k, y in enumerate((-1.6, 1.6)):
    box((0.6, 1.0, 0.6), (-END + 0.45, y, F + 0.3), mat=M["trim"] if k else M["plank"], coll=c, name="peti_surat")
    box((0.05, 0.12, 0.12), (-END + 0.77, y, F + 0.45), mat=M["brass"], coll=c, name="kunci_peti")
box((2.4, 0.45, 1.8), (-24.0, HD - 0.35, F + 0.9), mat=M["post"], coll=c, name="rak_kitab")
for row in range(3):
    for k in range(7):
        box((0.22, 0.32, 0.05 + 0.02 * (k % 2)), (-25.0 + k * 0.32, HD - 0.55, F + 0.45 + row * 0.55), mat=(M["red"], M["indigo"], M["trim"], PAPER)[(k + row) % 4], coll=c, name="kitab")
hung_lamp(-24.0, 0.0, EAVE_WING - 0.2, 1.0)

# the dining hall (x 14.4..20.8): two long saprah cloths with trays, dishes and water jugs, cushions along them, jars
for y in (-3.0, 3.0):
    floor_mat(17.6, y, 5.0, 1.2, M["red"], name="saprah")
    for k in range(3):
        x = 15.9 + k * 1.7
        cyl(0.32, 0.05, (x, y, F + 0.05), mat=M["brass"], coll=c, verts=16, name="dulang")
        for dx, dy in ((-0.12, -0.1), (0.14, 0.08)):
            cyl(0.12, 0.05, (x + dx, y + dy, F + 0.1), mat=M["porcelain"], coll=c, verts=12, name="pinggan")
        lathe([(0.0, 0.0), (0.09, 0.0), (0.11, 0.09), (0.05, 0.17), (0.025, 0.26), (0.0, 0.26)], (x + 0.5, y + 0.35, F + 0.02), M["clay"], c, segs=12, name="kendi")
    for k in range(5):
        for side in (-1, 1):
            box((0.5, 0.45, 0.07), (15.6 + k * 1.0, y + side * 0.9, F + 0.035), mat=M["gold_cloth"] if k % 2 else M["indigo"], coll=c, name="kusyen")
for k in range(3):
    kit.tempayan(PART - 0.6, -6.3 + k * 0.75, F, 0.85, coll=c)
hung_lamp(17.6, -2.2, EAVE_WING, 1.0)
hung_lamp(17.6, 2.2, EAVE_WING, 1.0)

# the guest chamber (x 20.8..27.2): a curtained bed on a low dais, a chest, a mat and a standing lamp
box((3.0, 3.4, 0.25), (25.2, 4.6, F + 0.125), mat=M["floor"], coll=c, name="peranginan")
box((2.0, 2.6, 0.35), (25.2, 4.8, F + 0.25 + 0.175), mat=M["trim"], coll=c, name="katil")
box((1.84, 2.44, 0.16), (25.2, 4.8, F + 0.25 + 0.43), mat=M["red"], coll=c, name="tilam")
for s in (-1, 1):
    box((0.6, 0.3, 0.16), (25.2 + s * 0.45, 5.8, F + 0.25 + 0.59), mat=M["gold_cloth"], coll=c, name="bantal")
for sx in (-1, 1):
    for sy in (-1, 1):
        cyl(0.05, 2.3, (25.2 + sx * 0.95, 4.8 + sy * 1.25, F + 0.25 + 1.15), mat=M["post"], coll=c, verts=8, name="tiang_katil")
    kit.sheet(2.3, 1.8, (25.2 + sx * 1.0, 4.8, F + 0.25 + 1.4), rot=(0, 0, math.pi / 2), mat=M["indigo"], coll=c, nx=4, ny=4, bulge=0.08, name="kain_gantung")
box((2.1, 2.7, 0.07), (25.2, 4.8, F + 0.25 + 2.34), mat=M["trim"], coll=c, name="kerawang")
floor_mat(24.0, -1.0, 3.6, 3.0, M["gold_cloth"])
box((0.9, 0.5, 0.5), (26.4, -6.5, F + 0.25), mat=M["trim"], coll=c, name="peti")
box((0.12, 0.05, 0.12), (26.4, -6.24, F + 0.38), mat=M["brass"], coll=c, name="kunci_peti")
cyl(0.04, 1.4, (22.4, -5.6, F + 0.7), mat=GOLD, coll=c, verts=8, name="kaki_pelita")
lathe([(0.0, 0.0), (0.16, 0.04), (0.2, 0.12), (0.0, 0.12)], (22.4, -5.6, F + 1.4), GOLD, c, segs=12, name="pelita")
kit.lamp((22.4, -5.6, F + 1.55), c, energy=60.0)

# ---------------------------------------------------------------- outside, light and render
kit.place(c, (0, 0, 0))
kit.ground(0.0, kit.fibre("halaman", (0.36, 0.28, 0.17), (0.60, 0.50, 0.34), scale=(3, 3, 3), bump=0.3))
kit.hills()
view = [float(v) for v in os.environ.get("VIEW", f"-2.6,-6.6,{F + 2.2},0.5,4.5,{F + 2.0}").split(",")]
kit.environment(cam=tuple(view[:3]), target=tuple(view[3:]), lens=float(os.environ.get("LENS", 18)), sun_elev=16, sun_rot=-140, sky=0.08, sun=8.0, haze=0.002, exposure=1.7)
if "kabus" in kit.bpy.data.objects:
    kit.bpy.data.objects["kabus"].hide_render = True  # an enclosed room: the haze volume only slows the render
kit.render_and_export("balairung", [c])
