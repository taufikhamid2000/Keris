"""Istana Melaka: the Sultan's palace, after the Sejarah Melayu description (17 bays,
tiered roofs, gilded finials, Chinese glass) and the 1980s replica, scaled up for the game.

Run headless:
  blender -b -P scripts/blender/istana.py -- <out_dir>

Writes <out_dir>/istana.png and istana.glb (palace at the origin, front facing -Y).
Layout: a long stilted hall of 17 bays along X, a taller central block with three
roof tiers, two-tier wings, a front verandah (serambi) and a gabled audience porch
(anjung) with the grand stair.
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import M, beam, box, cyl, lathe  # noqa: E402

kit.reset()
SIRAP = kit.wood("sirap", (0.025, 0.015, 0.01), (0.11, 0.06, 0.03), scale=14, rough=0.85)
GOLD = kit.flat("emas", (0.95, 0.66, 0.2), 0.3, **{"Metallic": 1.0})

BAY = 3.2
NB = 17
HALF_L = BAY * NB / 2          # 27.2
HD = 7.0                       # half depth of the main hall
FLOOR = 2.4                    # main floor
FLOOR_LOW = 2.0                # verandah and porch
EAVE_WING, EAVE_MID = 5.4, 6.0
MID = 8.0                      # central block spans x -MID..MID

# ---------------------------------------------------------------- roofs


def _frame(cx, cy, along_y):
    """Local (x along ridge, y across, z) to world."""
    if along_y:
        return lambda x, y, z: (cx - y, cy + x, z)
    return lambda x, y, z: (cx + x, cy + y, z)


def gable(c, cx, cy, length, hw, z0, pitch, along_y=False, ends=(True, True), ov=1.2, t=0.25):
    """One gable roof slab with gilded eaves; ends=(-x end, +x end) get a carved
    gable panel (tebar layar), crossed horns and glass roundels. Returns the ridge z."""
    tn = math.tan(math.radians(pitch))
    a, zr, ze = hw + ov, z0 + hw * tn, z0 - ov * tn
    pts = [(-a, ze), (0, zr), (a, ze), (a, ze - t), (0, zr - t / math.cos(math.radians(pitch))), (-a, ze - t)]
    T = _frame(cx, cy, along_y)

    def orient(ob):
        ob.location = (cx, cy, 0)
        ob.rotation_euler = (0, 0, math.pi / 2 if along_y else 0)

    orient(kit.prism(pts, length, 0.0, SIRAP, c, name="bumbung"))
    for s in (-1, 1):
        beam(T(-length / 2, s * a, ze), T(length / 2, s * a, ze), 0.11, GOLD, c, verts=6, name="papan_cantik")
    for k, s in enumerate((-1, 1)):
        if not ends[k]:
            continue
        xe = s * (length / 2 - 0.35)
        orient(kit.prism([(-hw * 0.92, z0 - 0.1), (0, zr - 0.45), (hw * 0.92, z0 - 0.1)], 0.14, xe, M["trim"], c, name="tebar_layar"))
        xg = s * (length / 2 + 0.02)
        for sy in (-1, 1):
            beam(T(xg, sy * a, ze), T(xg, 0, zr), 0.09, GOLD, c, verts=6, name="kepala_cicak")
            beam(T(xg, sy * 0.9, zr - 0.9 * tn), T(xg, -sy * 0.7, zr + 0.8), 0.08, GOLD, c, verts=6, name="silang_gunting")
        for yy, zz, rr in ((0, z0 + hw * tn * 0.45, 0.35), (-hw * 0.42, z0 + 0.5, 0.22), (hw * 0.42, z0 + 0.5, 0.22)):
            p = T(s * (length / 2 - 0.25), yy, zz)
            cyl(rr, 0.06, p, rot=(0, math.pi / 2, 0) if not along_y else (math.pi / 2, 0, 0), mat=M["glaze"], coll=c, verts=14, name="cermin")
    return zr


def tiers(c, cx, cy, length, hw, z0, pitches, along_y=False, ends=(True, True), shrink=0.68, gap=0.7, ov=1.2):
    """Stacked gables (tumpang): each tier narrower and steeper, its eave lifted just
    clear of the roof below, with a lattice clerestory between. Returns the top ridge z."""
    T = _frame(cx, cy, along_y)
    zr = z0
    for k, p in enumerate(pitches):
        if k:
            h2 = hw * shrink
            t0, t1 = math.tan(math.radians(pitches[k - 1])), math.tan(math.radians(p))
            z_new = z0 + (hw - h2 - ov) * t0 + gap + ov * t1
            for s in (-1, 1):
                bot = z0 + (hw - h2) * t0 - 0.6
                a, b = T(-length / 2 + 1.6, s * h2, (bot + z_new) / 2), T(length / 2 - 1.6, s * h2, (bot + z_new) / 2)
                ctr = tuple((a[i] + b[i]) / 2 for i in range(3))
                size = (abs(b[0] - a[0]) or 0.12, abs(b[1] - a[1]) or 0.12, z_new - bot)
                box(size, ctr, mat=M["trim"], coll=c, name="kerawang")
            hw, z0, length = h2, z_new, length - 3.2
        zr = gable(c, cx, cy, length, hw, z0, p, along_y, ends, ov)
    return zr


# ---------------------------------------------------------------- walls, posts, floors


def wall(c, a0, a1, fixed, z0, z1, out, along_y=False, door=None):
    """Plank wall in bays with dark window openings and a carved panel above each; bay `door` is an open doorway
    (1.8 m wide, 2.7 m high, as the balairung's) with a gilded frame and a carved transom."""
    n = max(1, round((a1 - a0) / BAY))
    bw = (a1 - a0) / n
    for i in range(n):
        m = a0 + bw * (i + 0.5)
        if along_y:
            P = lambda d, z: (fixed + d, m, z)  # noqa: E731
            S = lambda w, d, h: (d, w, h)  # noqa: E731
        else:
            P = lambda d, z: (m, fixed + d, z)  # noqa: E731
            S = lambda w, d, h: (w, d, h)  # noqa: E731
        if i == door:
            ow, hi = 1.8, z0 + 2.7
            side = (bw - 0.04 - ow) / 2
            for k in (-1, 1):
                o = k * (ow + side) / 2
                box(S(side, 0.12, z1 - z0), (P(0, (z0 + z1) / 2)[0] + (0 if along_y else o), P(0, 0)[1] + (o if along_y else 0), (z0 + z1) / 2), mat=M["plank"], coll=c, name="dinding")
                box(S(0.12, 0.2, hi - z0), (P(0, 0)[0] + (0 if along_y else k * (ow / 2 + 0.06)), P(0, 0)[1] + (k * (ow / 2 + 0.06) if along_y else 0), (z0 + hi) / 2), mat=GOLD, coll=c, name="jenang")
            box(S(ow, 0.12, z1 - hi), P(0, (hi + z1) / 2), mat=M["plank"], coll=c, name="dinding")
            box(S(ow, 0.16, 0.5), P(out * 0.04, hi + 0.3), mat=M["trim"], coll=c, name="kerawang")
            box(S(bw, 0.08, 0.12), P(out * 0.1, z1 - 0.1), mat=GOLD, coll=c, name="lis_emas")
            continue
        box(S(bw - 0.04, 0.12, z1 - z0), P(0, (z0 + z1) / 2), mat=M["plank"], coll=c, name="dinding")
        box(S(1.1, 0.06, 1.5), P(out * 0.08, z0 + 1.35), mat=M["dark"], coll=c, name="tingkap")
        box(S(1.3, 0.06, 0.5), P(out * 0.08, z0 + 2.55), mat=M["trim"], coll=c, name="ukiran")
        box(S(bw, 0.08, 0.12), P(out * 0.1, z1 - 0.1), mat=GOLD, coll=c, name="lis_emas")


def post(c, x, y, top, r=0.18):
    box((0.6, 0.6, 0.3), (x, y, 0.15), mat=M["weathered"], coll=c, name="batu_alas")
    cyl(r, top - 0.3, (x, y, 0.3 + (top - 0.3) / 2), mat=M["post"], coll=c, verts=8, name="tiang")


def railing(c, a, b, z):
    """A carved lattice balustrade between two (x, y) points."""
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    yaw = math.atan2(b[1] - a[1], b[0] - a[0])
    box((ln, 0.06, 0.65), (mx, my, z + 0.4), rot=(0, 0, yaw), mat=M["trim"], coll=c, name="kekisi")
    box((ln, 0.14, 0.08), (mx, my, z + 0.76), rot=(0, 0, yaw), mat=M["post"], coll=c, name="susur")


# ---------------------------------------------------------------- the palace

c = kit.new_group("istana")
xs = [-HALF_L + BAY * i for i in range(NB + 1)]

# stilts and the main hall
for x in xs:
    for y in (-HD, -HD / 2, 0, HD / 2, HD):
        edge = y in (-HD, HD) or x in (xs[0], xs[-1])
        top = (EAVE_MID if abs(x) <= MID else EAVE_WING) if edge else FLOOR
        post(c, x, y, top, 0.2 if abs(x) <= MID else 0.17)
box((2 * HALF_L + 0.4, 2 * HD + 0.4, 0.25), (0, 0, FLOOR - 0.12), mat=M["floor"], coll=c, name="lantai")
for s in (-1, 1):
    wall(c, -HALF_L, -MID, s * HD, FLOOR, EAVE_WING, s)
    wall(c, MID, HALF_L, s * HD, FLOOR, EAVE_WING, s)
    wall(c, -MID, MID, s * HD, FLOOR, EAVE_MID, s, door=2)  # the front door onto the anjung, and the rear door to the covered walk
    wall(c, -HD, HD, s * HALF_L, FLOOR, EAVE_WING, s, along_y=True)
# the central block rises above the wings: a band of wall where they meet
for s in (-1, 1):
    box((0.15, 2 * HD, EAVE_MID - EAVE_WING + 1.2), (s * MID, 0, EAVE_WING + 0.3), mat=M["plank"], coll=c, name="dinding_tinggi")

# verandah (serambi) along the front, under a lean-to roof
SY = -HD - 3.0
for x in xs:
    post(c, x, SY, 5.0, 0.15)
box((2 * HALF_L + 0.4, 3.9, 0.2), (0, (SY - HD) / 2, FLOOR_LOW - 0.1), mat=M["floor"], coll=c, name="lantai_serambi")
run = HD - SY + 1.0
ang = math.atan2(0.7, run)
box((2 * HALF_L + 1.2, math.hypot(run, 0.7), 0.2), (0, (SY - 1.0 - HD) / 2, 5.15), rot=(ang, 0, 0), mat=SIRAP, coll=c, name="atap_serambi")
beam((-HALF_L - 0.6, SY - 1.0, 4.8), (HALF_L + 0.6, SY - 1.0, 4.8), 0.11, GOLD, c, verts=6, name="papan_cantik")
for x0, x1 in ((-HALF_L, -5.0), (5.0, HALF_L)):
    railing(c, (x0, SY), (x1, SY), FLOOR_LOW)

# audience porch (anjung) with its own two-tier gable facing the courtyard
AY0, AY1 = SY - 6.0, SY
for x in (-4.8, 4.8):
    for y in (AY0, AY0 + 3.0, AY1):
        post(c, x, y, 5.6, 0.2)
box((10.4, AY1 - AY0 + 0.4, 0.2), (0, (AY0 + AY1) / 2, FLOOR_LOW - 0.1), mat=M["floor"], coll=c, name="lantai_anjung")
for x in (-4.8, 4.8):
    railing(c, (x, AY0), (x, AY1), FLOOR_LOW)
for x0, x1 in ((-4.8, -2.4), (2.4, 4.8)):
    railing(c, (x0, AY0), (x1, AY0), FLOOR_LOW)
tiers(c, 0.0, (AY0 + AY1) / 2 - 0.4, AY1 - AY0 + 2.6, 5.4, 5.6, (40, 52), along_y=True, ends=(True, False))

# the grand stair
for k in range(10):
    zt = FLOOR_LOW - k * 0.2
    box((4.6, 0.38, zt), (0, AY0 - 0.2 - k * 0.38, zt / 2), mat=M["plank"], coll=c, name="anak_tangga")
for x in (-2.4, 2.4):
    box((0.2, 3.9, 0.3), (x, AY0 - 1.95, 1.0), rot=(math.atan2(2.0, 3.8), 0, 0), mat=M["trim"], coll=c, name="ibu_tangga")
    beam((x, AY0, FLOOR_LOW + 0.9), (x, AY0 - 3.9, 0.9), 0.06, GOLD, c, verts=6, name="susur_emas")
    for y, z in ((AY0, FLOOR_LOW), (AY0 - 3.9, 0.0)):
        cyl(0.08, 0.95, (x, y, z + 0.47), mat=M["post"], coll=c, verts=8, name="tiang_tangga")
        lathe([(0.0, 0.0), (0.1, 0.0), (0.12, 0.12), (0.0, 0.3)], (x, y, z + 0.95), GOLD, c, segs=10, name="buah_butung")

# main roofs: two-tier wings and a three-tier central block, with a gilded crown on top
wl = HALF_L - MID + 1.2
tiers(c, -(MID + HALF_L) / 2 - 0.6, 0, wl, HD, EAVE_WING, (32, 44), ends=(True, False))
tiers(c, (MID + HALF_L) / 2 + 0.6, 0, wl, HD, EAVE_WING, (32, 44), ends=(False, True))
top = tiers(c, 0, 0, 2 * MID + 2.0, HD, EAVE_MID, (40, 50, 58), gap=1.1)
lathe([(0.0, 0.0), (0.5, 0.0), (0.6, 0.3), (0.35, 0.7), (0.45, 1.0), (0.2, 1.6), (0.08, 2.6), (0.0, 3.0)], (0, 0, top - 0.3), GOLD, c, segs=16, name="mahkota")

# ---------------------------------------------------------------- the inner palace (istana dalam)
# Behind the hall, past a covered walk from its rear door: the Sultan's own house, two storeys. Below, a central room for
# taking meals and receiving the family, the consort's chamber on one side and the stair on the other; above, the
# Sultan's bedchamber (peraduan) with its canopied bed and a balcony over the garden. A separate kitchen block (dapur)
# stands off the east side, joined by a short bridge.

IX, IY0, IY1 = 8.0, 18.0, 30.8          # the inner house: half width, front and back
F2 = FLOOR + 3.6                        # upper floor
EAVE_IN = F2 + 3.2
KX0, KX1, KY0 = 14.4, 24.0, 24.4        # the kitchen block: west and east sides, front (its back is the house's)
xs_in = [-IX + BAY * i for i in range(6)]
ys_in = (IY0, (IY0 + IY1) / 2, IY1)


def hung_lamp(x, y, top, drop=0.9):
    """a brass lamp on its chain: one part, so it sways as a whole (pelita_gantung)"""
    z = top - drop - 0.38
    prof = [(0.0, 0.0), (0.09, 0.02), (0.16, 0.12), (0.12, 0.28), (0.05, 0.34), (0.016, 0.38), (0.016, drop + 0.38), (0.0, drop + 0.38)]
    lathe(prof, (x, y, z), M["brass"], c, segs=12, name="pelita_gantung")


def curtain(x, y, top, w, h, mat, along_y=False):
    kit.sheet(w, h, (x, y, top - h / 2), rot=(0, 0, math.pi / 2 if along_y else 0), mat=mat, coll=c, nx=4, ny=4, bulge=0.08, name="kain_gantung")


def room_wall(a0, a1, fixed, z0, z1, door=None, door_w=1.6, door_h=2.4, along_y=False):
    """a plank partition from a0 to a1 with a doorway at `door` (a position along it)"""
    def seg(p, q, lo, hi):
        if q - p < 0.05:
            return
        m, ln, h = (p + q) / 2, q - p, hi - lo
        if along_y:
            box((0.12, ln, h), (fixed, m, (lo + hi) / 2), mat=M["plank"], coll=c, name="dinding")
        else:
            box((ln, 0.12, h), (m, fixed, (lo + hi) / 2), mat=M["plank"], coll=c, name="dinding")

    if door is None:
        seg(a0, a1, z0, z1)
        return
    seg(a0, door - door_w / 2, z0, z1)
    seg(door + door_w / 2, a1, z0, z1)
    seg(door - door_w / 2, door + door_w / 2, z0 + door_h, z1)
    for k in (-1, 1):
        p = door + k * (door_w / 2 + 0.05)
        if along_y:
            box((0.2, 0.1, door_h), (fixed, p, z0 + door_h / 2), mat=GOLD, coll=c, name="jenang")
        else:
            box((0.1, 0.2, door_h), (p, fixed, z0 + door_h / 2), mat=GOLD, coll=c, name="jenang")


def mat_floor(x, y, w, d, z, mat, name="tikar"):
    box((w, d, 0.03), (x, y, z + 0.015), mat=mat, coll=c, name=name)


def bed(x, y, z, yaw=0.0):
    """a canopied bed: a carved frame, a red mattress and pillows, four posts under a canopy, curtains drawn back"""
    k = (math.cos(yaw), math.sin(yaw))
    box((2.0, 2.6, 0.4), (x, y, z + 0.2), rot=(0, 0, yaw), mat=M["trim"], coll=c, name="katil")
    box((1.84, 2.44, 0.16), (x, y, z + 0.48), rot=(0, 0, yaw), mat=M["red"], coll=c, name="tilam")
    for s in (-1, 1):
        box((0.6, 0.3, 0.16), (x + s * 0.45 * k[0] - 1.0 * k[1], y + s * 0.45 * k[1] + 1.0 * k[0], z + 0.66), rot=(0, 0, yaw), mat=M["gold_cloth"], coll=c, name="bantal")
    for sx in (-1, 1):
        for sy in (-1, 1):
            px = x + sx * 0.95 * k[0] - sy * 1.25 * k[1]
            py = y + sx * 0.95 * k[1] + sy * 1.25 * k[0]
            cyl(0.05, 2.3, (px, py, z + 1.15), mat=M["post"], coll=c, verts=8, name="tiang_katil")
    box((2.1, 2.7, 0.07), (x, y, z + 2.34), rot=(0, 0, yaw), mat=M["trim"], coll=c, name="kerawang")
    for sx in (-1, 1):
        curtain(x + sx * 1.0 * k[0], y + sx * 1.0 * k[1], z + 2.3, 2.3, 1.8, M["indigo"], along_y=abs(k[0]) > 0.5)


def chest(x, y, z, yaw=0.0, mat=None):
    box((0.9, 0.5, 0.5), (x, y, z + 0.25), rot=(0, 0, yaw), mat=mat or M["trim"], coll=c, name="peti")
    box((0.12, 0.05, 0.12), (x + 0.0, y - 0.26, z + 0.38), rot=(0, 0, yaw), mat=M["brass"], coll=c, name="kunci_peti")


# the stilts, and the two floors
for x in xs_in:
    for y in ys_in:
        edge = x in (xs_in[0], xs_in[-1]) or y in (IY0, IY1)
        post(c, x, y, EAVE_IN if edge else F2, 0.2 if edge else 0.17)
box((2 * IX + 0.4, IY1 - IY0 + 0.4, 0.25), (0, (IY0 + IY1) / 2, FLOOR - 0.12), mat=M["floor"], coll=c, name="lantai")
STAIR_X, STAIR_Y0, STAIR_RISE, STAIR_RUN, STAIR_N = 7.0, 20.0, 0.24, 0.4, 15
GAP_X, GAP_Y = 5.8, STAIR_Y0 + STAIR_RUN * STAIR_N - 0.2     # the upper floor's opening for the stair
box((GAP_X + IX + 0.2, IY1 - IY0 + 0.4, 0.25), ((GAP_X - IX) / 2 - 0.1, (IY0 + IY1) / 2, F2 - 0.12), mat=M["floor"], coll=c, name="lantai_atas")
box((IX - GAP_X + 0.2, IY1 - GAP_Y + 0.2, 0.25), ((GAP_X + IX) / 2 + 0.1, (GAP_Y + IY1) / 2 + 0.1, F2 - 0.12), mat=M["floor"], coll=c, name="lantai_atas")
for k in range(STAIR_N):
    zt = FLOOR + STAIR_RISE * (k + 1)
    box((1.9, STAIR_RUN, zt), (STAIR_X, STAIR_Y0 + STAIR_RUN * (k + 0.5), zt / 2), mat=M["plank"], coll=c, name="anak_tangga")
railing(c, (GAP_X, IY0 + 0.4), (GAP_X, GAP_Y), F2)

# walls: below and above, with a door in the front (from the covered walk), a door on the east to the kitchen and an upper door to the balcony
wall(c, -IX, IX, IY0, FLOOR, F2, -1, door=2)
wall(c, -IX, IX, IY1, FLOOR, F2, 1)
wall(c, IY0, IY1, -IX, FLOOR, F2, -1, along_y=True)
wall(c, IY0, IY1, IX, FLOOR, F2, 1, along_y=True, door=3)
wall(c, -IX, IX, IY0, F2, EAVE_IN, -1)
wall(c, -IX, IX, IY1, F2, EAVE_IN, 1, door=2)
for s in (-1, 1):
    wall(c, IY0, IY1, s * IX, F2, EAVE_IN, s, along_y=True)
box((2 * IX + 0.4, IY1 - IY0 + 0.4, 0.15), (0, (IY0 + IY1) / 2, EAVE_IN + 0.08), mat=M["plank"], coll=c, name="siling")
# the rooms below: the central room and, to each side, the consort's chamber and the stair hall
for sx in (-1, 1):
    room_wall(IY0, IY1, sx * 3.2, FLOOR, F2, door=24.4, along_y=True)

# the balcony over the garden
box((6.4, 3.0, 0.2), (0, IY1 + 1.5, F2 - 0.1), mat=M["floor"], coll=c, name="lantai_balkoni")
for x in (-3.2, 3.2):
    post(c, x, IY1 + 3.0, F2 + 0.2, 0.15)
railing(c, (-3.2, IY1 + 3.0), (3.2, IY1 + 3.0), F2)
for x in (-3.2, 3.2):
    railing(c, (x, IY1), (x, IY1 + 3.0), F2)

# the covered walk from the hall's rear door to the inner house's front door
for y in (HD + 1.5, (HD + IY0) / 2, IY0 - 1.5):
    for x in (-1.7, 1.7):
        post(c, x, y, 4.6, 0.12)
box((3.8, IY0 - HD, 0.2), (0, (HD + IY0) / 2, FLOOR - 0.1), mat=M["floor"], coll=c, name="lantai_lorong")
for x in (-1.7, 1.7):
    railing(c, (x, HD + 0.2), (x, IY0 - 0.2), FLOOR)
for s in (-1, 1):
    box((2.4, IY0 - HD + 0.6, 0.12), (s * 1.0, (HD + IY0) / 2, 4.75 + 0.18), rot=(0, -s * 0.28, 0), mat=SIRAP, coll=c, name="atap_lorong")
curtain(0.0, IY0 - 0.2, 4.4, 1.8, 0.6, M["red"])

# the roof: three tiers over the inner house, a gilded crown on its ridge
inner_top = tiers(c, 0, (IY0 + IY1) / 2, 2 * IX + 2.0, (IY1 - IY0) / 2, EAVE_IN, (38, 48, 56), gap=1.0)
lathe([(0.0, 0.0), (0.4, 0.0), (0.5, 0.25), (0.3, 0.6), (0.36, 0.85), (0.15, 1.4), (0.06, 2.1), (0.0, 2.4)], (0, (IY0 + IY1) / 2, inner_top - 0.25), GOLD, c, segs=14, name="mahkota")

# below, the central room (ruang tengah): a carpet, a low table with dishes, hung lamps and curtains at its doors
mat_floor(0, 24.4, 5.2, 8.4, FLOOR, M["red"])
mat_floor(0, 24.4, 3.4, 5.6, FLOOR + 0.03, M["gold_cloth"], "tikar_tengah")
box((1.7, 0.9, 0.32), (0, 24.4, FLOOR + 0.18), mat=M["trim"], coll=c, name="dulang")
for dx, dy in ((-0.5, -0.2), (0.0, 0.25), (0.5, -0.15)):
    cyl(0.17, 0.08, (dx, 24.4 + dy, FLOOR + 0.38), mat=M["porcelain"], coll=c, verts=12, name="pinggan")
for x in (-1.6, 1.6):
    hung_lamp(x, 24.4, F2 - 0.25)
for sx in (-1, 1):
    curtain(sx * 3.2, 24.4 - 0.9, FLOOR + 2.4, 0.9, 2.2, M["indigo"], along_y=True)
chest(-2.6, IY1 - 0.5, FLOOR, 0.0)
chest(2.6, IY1 - 0.5, FLOOR, 0.0)

# the consort's chamber (west): a bed, a looking-glass stand, chests and a lamp
bed(-6.0, 27.0, FLOOR, 0.0)
mat_floor(-5.6, 23.0, 3.2, 3.0, FLOOR, M["gold_cloth"])
chest(-7.2, 21.0, FLOOR, 0.0)
chest(-4.6, 20.6, FLOOR, 0.0, M["plank"])
box((0.7, 0.06, 0.9), (-7.9, 24.0, FLOOR + 1.3), rot=(0, 0, math.pi / 2), mat=M["brass"], coll=c, name="cermin_tembaga")
hung_lamp(-5.2, 23.4, F2 - 0.25)

# the stair hall (east): a water jar and a chest at the back (nothing hangs over the stair)
kit.tempayan(4.4, 29.9, FLOOR, 0.9, coll=c)
chest(5.4, 30.2, FLOOR, 0.0)

# above, the Sultan's chamber (peraduan): the bed on a dais at the back, carpets, chests, an almari and lamps
box((5.0, 3.6, 0.3), (-1.0, 28.3, F2 + 0.15), mat=M["floor"], coll=c, name="peranginan")
bed(-1.0, 28.3, F2 + 0.3, 0.0)
mat_floor(-1.0, 23.8, 6.4, 4.6, F2, M["red"])
mat_floor(-1.0, 23.8, 4.4, 3.0, F2 + 0.03, M["gold_cloth"], "tikar_tengah")
chest(-5.8, 21.0, F2, 0.0)
chest(-5.8, 29.2, F2, 0.0, M["plank"])
box((1.5, 0.55, 1.9), (3.4, IY1 - 0.5, F2 + 0.95), mat=M["trim"], coll=c, name="almari")
box((1.3, 0.04, 1.5), (3.4, IY1 - 0.78, F2 + 1.0), mat=M["plank"], coll=c, name="pintu_almari")
cyl(0.35, 0.05, (1.2, 22.4, F2 + 0.42), mat=M["brass"], coll=c, verts=14, name="dulang_tembaga")
for x, y in ((-3.6, 24.4), (1.8, 24.4), (-1.0, 20.0)):
    hung_lamp(x, y, EAVE_IN - 0.15)
for sx in (-1, 1):
    curtain(sx * 1.2, IY1 - 0.15, F2 + 2.9, 2.2, 2.5, M["indigo"] if sx < 0 else M["red"])

# the kitchen (dapur): a low block with a clay hearth, pots, jars, a rack and a heap of firewood
for x in [KX0, KX0 + BAY, KX0 + 2 * BAY, KX1]:
    for y in (KY0, (KY0 + IY1) / 2, IY1):
        edge = x in (KX0, KX1) or y in (KY0, IY1)
        post(c, x, y, 5.0 if edge else FLOOR, 0.15)
box((KX1 - KX0 + 0.4, IY1 - KY0 + 0.4, 0.25), ((KX0 + KX1) / 2, (KY0 + IY1) / 2, FLOOR - 0.12), mat=M["floor"], coll=c, name="lantai_dapur")
wall(c, KX0, KX1, KY0, FLOOR, 5.0, -1)
wall(c, KX0, KX1, IY1, FLOOR, 5.0, 1)
wall(c, KY0, IY1, KX1, FLOOR, 5.0, 1, along_y=True)
wall(c, KY0, IY1, KX0, FLOOR, 5.0, -1, along_y=True, door=1)
box((KX1 - KX0 + 0.4, IY1 - KY0 + 0.4, 0.15), ((KX0 + KX1) / 2, (KY0 + IY1) / 2, 5.08), mat=M["plank"], coll=c, name="siling")
tiers(c, (KX0 + KX1) / 2, (KY0 + IY1) / 2, KX1 - KX0 + 2.4, (IY1 - KY0) / 2, 5.0, (36,), ends=(True, True))
# the bridge from the inner house's east door
box((KX0 - IX, 1.9, 0.2), ((KX0 + IX) / 2, 29.2, FLOOR - 0.1), mat=M["floor"], coll=c, name="jambatan_dapur")
for y in (28.2, 30.2):
    railing(c, (IX + 0.2, y), (KX0 - 0.2, y), FLOOR)
# the hearth and what goes with it
box((2.0, 1.3, 0.45), (21.8, 28.6, FLOOR + 0.22), mat=M["clay"], coll=c, name="dapur")
for dx in (-0.55, 0.0, 0.55):
    cyl(0.17, 0.18, (21.8 + dx, 28.6, FLOOR + 0.54), mat=M["rock"], coll=c, verts=8, name="batu_tungku")
kit.lamp((21.8, 28.6, FLOOR + 0.62), c, 30.0)
kit.tempayan(21.2, 28.6, FLOOR + 0.45, 0.5, mat=M["iron"], coll=c)
for k in range(4):
    kit.tempayan(15.6 + 0.55 * k, 30.3, FLOOR, 0.75 + 0.1 * (k % 2), coll=c)
box((2.6, 0.9, 0.12), (19.0, 25.4, FLOOR + 0.9), mat=M["post"], coll=c, name="para")
for k in range(5):
    cyl(0.04, 0.6, (17.9 + 0.35 * k, 25.4, FLOOR + 1.3), mat=M["brass"], coll=c, verts=6, name="senduk")
for k in range(6):
    cyl(0.07, 0.8, (23.4, 25.8 + 0.18 * k, FLOOR + 0.12 + 0.12 * (k % 3)), rot=(math.pi / 2, 0, 0), mat=M["trunk"], coll=c, verts=7, name="kayu_api")
box((1.6, 0.8, 0.8), (17.4, 29.0, FLOOR + 0.4), mat=M["plank"], coll=c, name="meja_dapur")
hung_lamp(19.2, 27.6, 4.9)

# courtyard: a few banners on poles
for x in (-12.0, 12.0):
    cyl(0.08, 9.0, (x, SY - 9.0, 4.5), mat=M["post"], coll=c, verts=8, name="tiang_panji")
    kit.sheet(0.9, 3.0, (x + 0.45, SY - 9.0, 7.2), mat=M["gold_cloth"], coll=c, nx=2, ny=6, bulge=0.1, name="panji")

kit.ground(0.0, kit.fibre("halaman", (0.36, 0.28, 0.17), (0.60, 0.50, 0.34), scale=(3, 3, 3), bump=0.3))
kit.hills()
# VIEW="x,y,z,tx,ty,tz" looks from elsewhere (the rear, above, inside) without changing the model
view = [float(v) for v in os.environ.get("VIEW", "-34,-60,6,0,-3,8").split(",")]
kit.environment(cam=tuple(view[:3]), target=tuple(view[3:]), lens=float(os.environ.get("LENS", 42)), sun_elev=16, sun_rot=-140, sky=0.08, sun=8.0, haze=0.002, exposure=0.3)
kit.place(c, (0, 0, 0))
kit.render_and_export("istana", [c])
