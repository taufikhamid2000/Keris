# The cast: our own people for 1511 Melaka, built over Quaternius's CC0 Universal Base Character so they keep its
# skeleton and the shared animation library (docs/CAST.md).
#
#   blender -b -P scripts/blender/cast.py -- <outdir>          (FIGURE=pendekar by default)
#
# Writes assets-src/models/<figure>/<figure>.glb: the armature, one skinned mesh with one material (a 2048 atlas:
# skin top-left, baju and seluar top-right, samping bottom-left, headcloth bottom-right; the game recolours the folk by
# quadrant), and the eyes and brows. scripts/optimize-models.mjs then ships it as public/models/<figure>/character.glb.
#
# How a figure is made:
#   - the baju and seluar are the body's own surface lifted off it: copied, smoothed (no muscles through the cloth),
#     pushed out from each bone (loose, wider at the cuffs and ankles), creased, and given a turned-in hem. Being the
#     body's copy they keep its bone weights, so they move with it;
#   - the samping is a lathe that falls straight from the waist over the hips and thighs, measured round the clothed
#     body, weighted from the pelvis into the thighs; a rolled sash at the top;
#   - the tengkolok is a lathe fitted round the skull, with its folded peak, all on the Head bone;
#   - the body under the cloth is cut away (no skin poking through, fewer triangles);
#   - the cloth patterns are painted with numpy (songket: a diamond lattice of gold flowers, a pucuk rebung panel and
#     gold bands), the plain cloth is shaded procedurally, and Cycles bakes it all, with the body's own textures, into
#     the atlas (colour, normal, roughness).
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else ".")
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FIGURE = os.environ.get("FIGURE", "pendekar")
BASE = os.path.join(REPO, "assets-src", "models", "pendekar", "character.gltf")
ATLAS = int(os.environ.get("ATLAS", "2048"))

# ---------------------------------------------------------------- the figures

FIGURES = {
    # a pendekar: a dark baju and seluar, a maroon songket samping with gold, a dark red tengkolok; brown skin
    "pendekar": {
        "skin": (0.80, 0.62, 0.48),  # multiplied into the base texture
        "brow": (0.06, 0.045, 0.04),
        "baju": (0.016, 0.018, 0.032),  # linear: hitam, an indigo near black
        "trim": (0.30, 0.17, 0.05),
        "samping": {"base": (92, 18, 22), "gold": (214, 168, 74), "sash": (40, 30, 26)},  # sRGB
        "kepala": {"base": (70, 20, 16), "gold": (196, 150, 70)},
    },
    # a townswoman, from the same male base reshaped: a long baju over an ankle-length kain sarung, a selendang over
    # the head
    "perempuan": {
        "woman": True,
        "skin": (0.84, 0.66, 0.52),
        "brow": (0.028, 0.017, 0.012),
        "baju": (0.10, 0.018, 0.022),
        "trim": (0.30, 0.17, 0.05),
        "samping": {"base": (38, 44, 82), "gold": (206, 164, 86), "sash": (38, 44, 82)},
        "kepala": {"base": (44, 66, 58), "gold": (190, 150, 80)},
    },
    # a Portuguese soldier: a morion and breastplate over a padded doublet, puffed breeches, hose and boots; bearded
    "soldado": {
        "soldier": True,
        "skin": (1.45, 1.38, 1.30),
        "brow": (0.045, 0.024, 0.012),
        "baju": (0.11, 0.075, 0.035),  # the doublet: a faded tawny
        "trim": (0.045, 0.03, 0.018),
        "slops": (0.12, 0.022, 0.018),
        "hose": (0.055, 0.045, 0.04),
        "leather": (0.035, 0.018, 0.009),
    },
    # a Chinese merchant of Ming times: a long cross-collared robe with wide sleeves, a sash, a six-panel cap, cloth shoes
    "cina": {
        "merchant": True,
        "skin": (1.42, 1.38, 1.18),
        "brow": (0.010, 0.008, 0.007),
        "baju": (0.022, 0.045, 0.085),  # the robe: indigo blue
        "trim": (0.30, 0.30, 0.27),
        "sash": (0.09, 0.018, 0.014),
        "cap": (0.008, 0.008, 0.009),
    },
    # a Gujarati merchant: a white cotton jama over a dhoti, a wound turban, a sash and shawl, pointed shoes; bearded
    "gujerat": {
        "gujarati": True,
        "skin": (0.78, 0.62, 0.50),
        "brow": (0.012, 0.009, 0.008),
        "beard": (0.009, 0.007, 0.006),
        "baju": (0.50, 0.47, 0.40),  # the jama and dhoti: undyed cotton
        "trim": (0.22, 0.17, 0.10),
        "sash": (0.14, 0.014, 0.014),
        "cap": (0.17, 0.018, 0.012),
    },
    # an ulama: a long white jubah, a serban wound over his head with its tail down his back, a shoulder cloth, prayer
    # beads in his right hand; an old man with a grey beard, barefoot
    "ulama": {
        "ulama": True,
        "skin": (0.78, 0.63, 0.52),
        "brow": (0.16, 0.15, 0.14),
        "beard": (0.30, 0.29, 0.27),
        "baju": (0.52, 0.50, 0.45),  # the jubah: white cotton
        "trim": (0.30, 0.27, 0.20),
        "sash": (0.045, 0.085, 0.055),  # the shoulder cloth
        "cap": (0.62, 0.60, 0.55),
        "beads": (0.030, 0.012, 0.006),
    },
    # a penghulu, an orang besar: a long coat open down the front over his baju and a songket samping, a waist band with
    # a gold pending, a keris with its hilt standing out of it, a tall tanjak, a moustache; a man of some girth
    "penghulu": {
        "noble": True,
        "skin": (0.80, 0.62, 0.48),
        "brow": (0.030, 0.024, 0.020),
        "beard": (0.030, 0.024, 0.020),
        "baju": (0.070, 0.010, 0.016),  # the coat: deep madder
        "inner": (0.135, 0.034, 0.030),  # the baju at the breast: a lighter madder (under the game's gold-thread cut)
        "seluar": (0.012, 0.014, 0.030),
        "trim": (0.42, 0.25, 0.055),
        "wood": (0.23, 0.105, 0.022),
        "band": (0.024, 0.019, 0.034),  # dark: under the cut, so the game dyes it with the songket
        "samping": {"base": (30, 26, 62), "gold": (222, 178, 80), "sash": (30, 26, 62)},
        "kepala": {"base": (34, 28, 66), "gold": (214, 168, 74)},
    },
    # a smith at his forge, dressed as the men of Melaka went about (Barbosa, c. 1516: they "go bare from the waist
    # upwards", with silk and cotton cloths below, "girt with belts"): bare to the waist, a plain cotton kain hitched up
    # round his hips and thighs out of the way of his work, a cloth rolled round his waist over it, a headcloth;
    # barefoot, his skin darker from the sun and the fire
    "pandai": {
        "smith": True,
        "skin": (0.72, 0.55, 0.41),
        "brow": (0.030, 0.022, 0.018),
        "baju": (0.10, 0.032, 0.026),  # the belt: madder (in the baju's quarter, which he has no baju for)
        "trim": (0.10, 0.032, 0.026),
        "kain": (0.30, 0.27, 0.21),  # undyed cotton, worn
        "cap": (0.040, 0.034, 0.030),  # a dark headcloth
    },
}
F = FIGURES[FIGURE]
ULAMA = F.get("ulama", False)
NOBLE = F.get("noble", False)
SMITH = F.get("smith", False)
# the penghulu or the player dressed for the saddle (RIDING=1): the samping hitched to a hip wrap (and the penghulu's
# coat cut short), so nothing is stretched from knee to knee across the horse
RIDING = (NOBLE or FIGURE == "pendekar") and bool(os.environ.get("RIDING"))
GUJARATI = F.get("gujarati", False)
MERCHANT = F.get("merchant", False)
SOLDIER = F.get("soldier", False)
WOMAN = F.get("woman", False)

# the body's heights (metres, Blender Z up; the figure faces -Y, its left is +X)
HEM = 0.9  # the baju's lower edge, under the samping
WRIST = 0.69  # |x| where the sleeve ends
ANKLE = 0.13  # where the seluar ends
WAIST = 1.085 if SMITH else 1.04  # the samping's top (the smith's kain is tucked higher, over the base body's painted shorts)
KNEE = 0.6 if RIDING else 0.58 if SMITH else 0.46  # the samping's lower edge (hitched up to ride, or to work)

TORSO = {"pelvis", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r"}
ARMS = {"upperarm_l", "upperarm_r", "lowerarm_l", "lowerarm_r"}
LEGS = {"thigh_l", "thigh_r", "calf_l", "calf_r"}


def say(*a):
    print("[cast]", *a, flush=True)


# ---------------------------------------------------------------- the base

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BASE)
for o in list(bpy.data.objects):
    if o.type == "MESH" and o.name == "Icosphere":
        bpy.data.objects.remove(o)
ARM = next(o for o in bpy.data.objects if o.type == "ARMATURE")
BODY = bpy.data.objects["SuperHero_Male"]
BROWS = bpy.data.objects["Eyebrows"]
EYES = bpy.data.objects["Eyes"]

BONES = {b.name: (ARM.matrix_world @ b.head_local, ARM.matrix_world @ b.tail_local) for b in ARM.data.bones}


def dominant(obj):
    """each vertex's strongest bone"""
    names = {g.index: g.name for g in obj.vertex_groups}
    out = []
    for v in obj.data.vertices:
        best = max(v.groups, key=lambda g: g.weight, default=None)
        out.append(names.get(best.group) if best else None)
    return out


def on_bone(p, bone):
    """the closest point on a bone to p, and how far along it (0..1)"""
    a, b = BONES[bone]
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
    return a + ab * t, t


def smoothstep(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)



def reshape_woman():
    """
    The male base made a woman. The bones stay where they are (the shared clips set every bone's place), so only the
    flesh moves: thinner limbs and neck, narrower shoulders and waist, wider hips, a softer jaw. Each vertex blends the
    change by its bone weights, so nothing tears.
    """
    thin = {"upperarm": 0.72, "lowerarm": 0.8, "hand": 0.9, "neck_01": 0.82, "thigh": 0.94, "calf": 0.88, "foot": 0.92}
    for _s in ("_l", "_r"):
        for n in ("upperarm", "lowerarm", "hand", "thigh", "calf", "foot"):
            thin[n + _s] = thin[n]
    names = {g.index: g.name for g in BODY.vertex_groups}
    eye = sum(v.co.z for v in EYES.data.vertices) / len(EYES.data.vertices)

    EYE_Y = sum(v.co.y for v in EYES.data.vertices) / len(EYES.data.vertices)

    def width(z):
        pts = ((0.85, 1.03), (0.96, 1.07), (1.10, 0.84), (1.25, 0.87), (1.42, 0.86), (1.56, 0.94))
        if z <= pts[0][0]:
            return pts[0][1]
        for (a, va), (b, vb) in zip(pts, pts[1:]):
            if z <= b:
                return va + (vb - va) * smoothstep(a, b, z)
        return pts[-1][1]

    for v in BODY.data.vertices:
        p = v.co.copy()
        move = Vector((0, 0, 0))
        total = sum(g.weight for g in v.groups) or 1.0
        for g in v.groups:
            n = names[g.group]
            d = Vector((0, 0, 0))
            if n in thin and n in BONES:
                q, _ = on_bone(p, n)
                d = (q - p) * (1 - thin[n])
            elif n in TORSO:
                w = width(p.z)
                d = Vector((p.x * (w - 1), (p.y - BONES["spine_02"][0].y) * (min(w, 1.0) - 1) * 0.8, 0))
            elif n == "Head":
                jaw = smoothstep(eye - 0.02, eye - 0.1, p.z)
                d = Vector((-p.x * 0.06 * jaw, 0, 0))
            move += d * (g.weight / total)
        v.co = p + move
    womans_face()
    womans_frame()


# the face's landmarks on the base head (metres): the eyes' centres, the nose tip 1.657, the mouth 1.622, the chin 1.59
EYE_X, EYE_Z = 0.0338, 1.6985


def bump(p, x, z, rx, rz):
    return math.exp(-(((p.x - x) / rx) ** 2) - ((p.z - z) / rz) ** 2)


def face_move(p):
    """where a point of the face goes to make it a woman's"""
    q = p.copy()
    if p.z < 1.55 or p.z > 1.76 or p.y > -0.02:
        return q
    front = smoothstep(-0.035, -0.07, p.y)
    # a small nose: shorter, narrower, the tip up
    tip = bump(p, 0, 1.657, 0.022, 0.017) * smoothstep(-0.085, -0.108, p.y)
    wing = bump(p, 0, 1.655, 0.026, 0.014) * smoothstep(-0.08, -0.095, p.y)
    bridge = bump(p, 0, 1.682, 0.013, 0.022) * front
    q.y += 0.01 * tip + 0.003 * bridge
    q.z += 0.0045 * tip
    q.x -= p.x * (0.34 * wing + 0.14 * bridge)
    # no heavy brow ridge
    q.y += 0.0045 * bump(p, 0, 1.719, 0.07, 0.011) * front
    # soft full cheeks
    for side in (-1, 1):
        q.y -= 0.0045 * bump(p, side * 0.04, 1.662, 0.022, 0.022) * front
    # full lips, a smaller mouth
    lips = bump(p, 0, 1.6285, 0.019, 0.0055) + bump(p, 0, 1.6145, 0.017, 0.0065)
    q.y -= 0.0032 * lips * front
    q.x -= p.x * 0.09 * bump(p, 0, 1.622, 0.035, 0.016) * front
    for side in (-1, 1):  # the corners of the mouth lifted: no scowl
        q.z += 0.0032 * bump(p, side * 0.021, 1.622, 0.009, 0.007) * front
    # a short, narrow, rounded chin and a slim jaw
    low = smoothstep(1.665, 1.595, p.z) * smoothstep(1.55, 1.578, p.z)
    q.x -= p.x * 0.17 * low
    chin = smoothstep(1.618, 1.592, p.z) * smoothstep(1.55, 1.578, p.z) * front
    q.z += 0.0075 * chin
    q.y += 0.004 * chin
    # larger eyes
    for side in (-1, 1):
        r = math.hypot(p.x - side * EYE_X, (p.z - EYE_Z) * 1.25)
        w = smoothstep(0.036, 0.019, r) * front
        q.x += (p.x - side * EYE_X) * 0.1 * w
        q.z += (p.z - EYE_Z) * 0.3 * w
        q.y -= 0.0012 * w
    return q


def only(*obs):
    """select just these, the first one active"""
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        o.select_set(o in obs)
    bpy.context.view_layer.objects.active = obs[0]


def womans_face():
    for v in BODY.data.vertices:
        v.co = face_move(v.co)
    for v in EYES.data.vertices:
        side = 1 if v.co.x > 0 else -1
        v.co.x = side * EYE_X + (v.co.x - side * EYE_X) * 1.1
        v.co.z = EYE_Z + (v.co.z - EYE_Z) * 1.16
        v.co.y -= 0.0012

def lashes():
    """a dark line along each upper lid: found by looking at the eye from the front, column by column"""
    from mathutils.bvhtree import BVHTree
    lid = BVHTree.FromPolygons([v.co.copy() for v in BODY.data.vertices], [list(p.vertices) for p in BODY.data.polygons])
    ball = BVHTree.FromPolygons([v.co.copy() for v in EYES.data.vertices], [list(p.vertices) for p in EYES.data.polygons])
    cards = len(BROWS.data.vertices)
    ahead = Vector((0, 1, 0))
    verts, faces = [], []
    for side in (-1, 1):
        edge = []
        for i in range(-18, 19):
            x = side * EYE_X + i * 0.001
            seen = False
            z = EYE_Z + 0.016
            while z > EYE_Z - 0.004:
                o = Vector((x, -0.3, z))
                e, s = ball.ray_cast(o, ahead), lid.ray_cast(o, ahead)
                if e[0] is not None and (s[0] is None or e[3] < s[3]):
                    edge.append(Vector((x, e[0].y, z + 0.0002)))
                    seen = True
                    break
                z -= 0.00025
            if not seen and edge and len(edge) > 4:
                break
        say("lash points", len(edge))
        for _ in range(2):
            edge = [edge[0]] + [(edge[i - 1] + edge[i] * 2 + edge[i + 1]) / 4 for i in range(1, len(edge) - 1)] + [edge[-1]]
        base = len(verts)
        for p in edge:
            outer = max(0.0, (abs(p.x) - EYE_X) / 0.015)
            verts.append(p + Vector((0, -0.0014, -0.0005)))
            verts.append(p + Vector((side * 0.0016 * outer, -0.003, 0.0019 + 0.0022 * outer)))
        for i in range(len(edge) - 1):
            n = base + i * 2
            faces.append((n, n + 2, n + 3, n + 1))
    me = bpy.data.meshes.new("lashes")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name=BROWS.data.uv_layers[0].name)
    ob = bpy.data.objects.new("lashes", me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(BROWS.data.materials[0])
    ob.vertex_groups.new(name="Head").add(list(range(len(verts))), 1.0, "REPLACE")
    ob.parent = BROWS.parent
    ob.matrix_world = BROWS.matrix_world.copy()
    # the man's brow cards go (hers are painted): the lashes take their place in the brows' mesh
    only(BROWS, ob)
    bpy.ops.object.join()
    bm = bmesh.new()
    bm.from_mesh(BROWS.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=list(bm.verts)[:cards], context="VERTS")
    bm.to_mesh(BROWS.data)
    bm.free()


SHOULDER_IN, HAND = 0.03, 0.85


def womans_frame():
    """
    Narrower shoulders and smaller hands, bones and flesh together. The game drops the shared clips' bone places for
    her (models.ts), so she keeps her own.
    """
    heads = {b.name: b.head_local.copy() for b in ARM.data.bones}
    arm = {"upperarm", "lowerarm", "hand", "thumb", "index", "middle", "ring", "pinky"}

    def moved(bone, p):
        kind = bone.split("_")[0]
        side = 1 if bone.endswith("_l") else -1 if bone.endswith("_r") else 0
        if not side:
            return p
        if kind == "clavicle":
            return p - Vector((side * SHOULDER_IN * smoothstep(0.03, 0.2, abs(p.x)), 0, 0))
        if kind not in arm:
            return p
        if kind not in ("upperarm", "lowerarm"):
            h = heads["hand" + bone[-2:]]
            p = h + (p - h) * HAND
        return p - Vector((side * SHOULDER_IN, 0, 0))

    names = {g.index: g.name for g in BODY.vertex_groups}
    for v in BODY.data.vertices:
        total = sum(g.weight for g in v.groups) or 1.0
        new = Vector((0, 0, 0))
        for g in v.groups:
            new += moved(names[g.group], v.co.copy()) * (g.weight / total)
        v.co = new
    only(ARM)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = ARM.data.edit_bones
    ends = {b.name: (b.head.copy(), b.tail.copy(), b.roll) for b in eb}
    for b in eb:
        b.use_connect = False
    for b in eb:
        h, t, roll = ends[b.name]
        if b.name.startswith("clavicle"):
            continue
        b.head, b.tail, b.roll = moved(b.name, h), moved(b.name, t), roll
    bpy.ops.object.mode_set(mode="OBJECT")
    for b in ARM.data.bones:
        BONES[b.name] = (ARM.matrix_world @ b.head_local, ARM.matrix_world @ b.tail_local)


TORSO = {"pelvis", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r"}
if WOMAN:
    reshape_woman()
    HEM = 0.955
    WRIST -= 0.035

if SOLDIER:
    HEM = 0.975

def merchant_face():
    """East Asian features on the base head: narrower eyes lifted a little at the outer corner, a low bridge, broad cheekbones"""
    for v in BODY.data.vertices:
        p = v.co.copy()
        if p.z < 1.55 or p.z > 1.76 or p.y > -0.02:
            continue
        front = smoothstep(-0.035, -0.07, p.y)
        for side in (-1, 1):
            dx, dz = p.x - side * 0.0338, p.z - 1.6985
            w = smoothstep(0.036, 0.018, math.hypot(dx, dz * 1.3)) * front
            v.co.z -= dz * 0.34 * w
            v.co.z += 0.16 * max(-0.01, dx * side) * w
            v.co.y -= 0.0016 * w
        v.co.y += 0.006 * math.exp(-((p.x / 0.016) ** 2) - ((p.z - 1.688) / 0.022) ** 2) * front
        v.co.y += 0.004 * math.exp(-((p.x / 0.02) ** 2) - ((p.z - 1.657) / 0.016) ** 2) * front
        v.co.y += 0.003 * math.exp(-((p.x / 0.07) ** 2) - ((p.z - 1.719) / 0.012) ** 2) * front
        cheek = math.exp(-((p.z - 1.672) / 0.024) ** 2) * front
        v.co.x *= 1 + 0.055 * cheek
        v.co.x *= 1 - 0.06 * smoothstep(1.64, 1.595, p.z)
    for v in BROWS.data.vertices:
        u = min(1.0, max(0.0, (abs(v.co.x) - 0.008) / 0.054))
        v.co.z = 1.7165 + 0.006 * u + (v.co.z - 1.7115 - 0.006 * math.sin(math.pi * u)) * 0.45
        v.co.y += 0.002


if MERCHANT:
    HEM = 0.95
    merchant_face()

def gujarati_face():
    """a longer, higher-bridged nose"""
    for v in BODY.data.vertices:
        p = v.co
        if p.y > -0.04:
            continue
        v.co.y -= 0.0042 * math.exp(-((p.x / 0.013) ** 2) - ((p.z - 1.678) / 0.015) ** 2)
        v.co.z -= 0.003 * math.exp(-((p.x / 0.016) ** 2) - ((p.z - 1.653) / 0.012) ** 2)


if GUJARATI:
    HEM = 1.0
    gujarati_face()

BODY_DOM = dominant(BODY)
BODY_CO = [v.co.copy() for v in BODY.data.vertices]


def elder_face():
    """an old man's face: hollowed cheeks, bags under the eyes, a heavier brow"""
    for v in BODY.data.vertices:
        p = v.co
        if p.y > -0.03 or p.z < 1.55 or p.z > 1.76:
            continue
        ax = abs(p.x)
        v.co.x *= 1 - 0.075 * math.exp(-((p.z - 1.628) / 0.022) ** 2) * smoothstep(0.02, 0.045, ax)
        v.co.y += 0.0035 * math.exp(-(((ax - 0.043) / 0.016) ** 2) - ((p.z - 1.638) / 0.018) ** 2)
        v.co.y -= 0.0018 * math.exp(-(((ax - 0.033) / 0.018) ** 2) - ((p.z - 1.681) / 0.0045) ** 2)
        v.co.y -= 0.0016 * math.exp(-((p.x / 0.055) ** 2) - ((p.z - 1.722) / 0.008) ** 2)


if ULAMA:
    HEM = 0.98
    elder_face()

if NOBLE:
    KNEE = 0.6 if RIDING else 0.34  # his samping is longer (hitched up to ride)
    HEM = 0.97
    elder_face()
    for v in BODY.data.vertices:  # and a heavier jaw and neck
        if 1.5 < v.co.z < 1.66:
            v.co.x *= 1 + 0.07 * math.exp(-((v.co.z - 1.6) / 0.035) ** 2)
    BODY_CO = [v.co.copy() for v in BODY.data.vertices]

def in_baju(i):
    d, p = BODY_DOM[i], BODY_CO[i]
    if d in TORSO:
        return p.z >= HEM
    if d in ARMS:
        return abs(p.x) <= WRIST
    if d == "neck_01":
        return p.z < 1.545  # the standing collar
    return False


def in_seluar(i):
    d, p = BODY_DOM[i], BODY_CO[i]
    if d == "pelvis":
        return p.z < 1.02
    if d in LEGS:
        return p.z >= ANKLE
    return False


def garment(name, keep):
    """a copy of the body holding only the faces whose corners all pass keep(i)"""
    ob = BODY.copy()
    ob.data = BODY.data.copy()
    ob.name = ob.data.name = name
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    gone = [f for f in bm.faces if not all(keep(v.index) for v in f.verts)]
    bmesh.ops.delete(bm, geom=gone, context="FACES")
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    # the import split the body at its UV seams: weld them, or the cloth opens along them
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(ob.data)
    bm.free()
    return ob


# each limb's tube of cloth: its radius at the bone's start and end
TUBE = {}
for _s in ("_l", "_r"):
    TUBE["upperarm" + _s] = (0.092, 0.078)
    TUBE["lowerarm" + _s] = (0.078, 0.082)
    TUBE["calf" + _s] = (0.102, 0.108)


def loosen(ob, how, smooth=6, hem=0.012, tubes=True):
    """
    Lift a garment off the body: smooth the muscles out, push each vertex out from its bone by how(bone, t, p),
    crease it, and turn its open edges in as a hem.
    """
    dom = dominant(ob)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    inner = [v for v in bm.verts if not v.is_boundary]
    for _ in range(smooth * (3 if WOMAN else 1)):
        bmesh.ops.smooth_vert(bm, verts=inner, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    for v in bm.verts:
        bone = dom[v.index]
        if bone is None:
            continue
        if bone in TORSO or bone == "neck_01":
            # round the spine's vertical line
            axis = Vector((0.0, 0.0, v.co.z))
            axis.y = 0.0
            t = 0.0
            out = Vector((v.co.x, v.co.y, 0.0))
        else:
            q, t = on_bone(v.co, bone)
            out = v.co - q
        if out.length < 1e-6:
            out = v.normal.copy()
        out.normalize()
        d = out.lerp(v.normal, 0.35).normalized()
        amount = how(bone, t, v.co)
        if tubes and bone in TUBE:
            # sleeves and trouser legs hang as straight tubes, not round the muscles
            a, b = TUBE[bone]
            if MERCHANT and bone in ARMS:
                a, b = (a * 1.1, b * 1.18) if bone.startswith("upperarm") else (a * 1.35, b * 1.85)
            if WOMAN:
                a, b = a * 0.8, b * 0.8
            amount = max(0.01, 0.8 * (a + (b - a) * t - (v.co - q).length) + 0.2 * amount)
        # creases: long soft folds plus a little crumple
        n = noise.noise(v.co * 9.0) * 0.006 + noise.noise(v.co * 23.0) * 0.002
        v.co += d * (amount + n)
    for _ in range(2):
        bmesh.ops.smooth_vert(bm, verts=inner, factor=0.35, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    # the open edges run smooth (the body's triangles left them ragged)
    rim = [v for v in bm.verts if v.is_boundary and dom[v.index]]
    for _ in range(8):
        new = {}
        for v in rim:
            ns = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
            if len(ns) == 2:
                new[v] = v.co * 0.5 + (ns[0].co + ns[1].co) * 0.25
        for v, c in new.items():
            # along the limb only: a rim smoothed all round would draw in like elastic
            if dom[v.index] in ARMS:
                v.co.x = c.x
            elif v.co.z < 1.3:
                v.co.z = c.z
            else:
                v.co = c
    # the hem: the open edges turned in towards the body
    edges = [e for e in bm.edges if e.is_boundary]
    if edges and hem > 0:
        ret = bmesh.ops.extrude_edge_only(bm, edges=edges)
        new = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]
        bm.normal_update()
        for v in new:
            n = Vector((0, 0, 0))
            for f in v.link_faces:
                n += f.normal
            if n.length > 0:
                v.co -= n.normalized() * hem
    bm.normal_update()
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.update()


def baju_loose(bone, t, p):
    if bone in ("upperarm_l", "upperarm_r"):
        return 0.024 + 0.006 * t
    if bone in ("lowerarm_l", "lowerarm_r"):
        return 0.03 + 0.022 * t  # wider to the cuff
    if bone == "neck_01":
        return 0.012
    # the body of the baju hangs loose, more so low down
    bust = 0.0
    if WOMAN and p.y < 0:
        bust = 0.022 * math.exp(-(((abs(p.x) - 0.075) / 0.07) ** 2) - ((p.z - 1.31) / 0.065) ** 2)
    if NOBLE and p.y < 0:
        bust = 0.024 * math.exp(-((p.x / 0.13) ** 2) - ((p.z - 1.11) / 0.1) ** 2)  # his girth
    return 0.026 + 0.008 * smoothstep(1.3, 0.95, p.z) + bust


def seluar_loose(bone, t, p):
    if bone in ("thigh_l", "thigh_r"):
        return 0.04 + 0.01 * t
    if bone in ("calf_l", "calf_r"):
        return 0.05 + 0.02 * t  # wide at the ankle
    return 0.045


say("cutting the cloth")
baju = garment("baju", in_baju)
loosen(baju, baju_loose)
if not WOMAN and not SOLDIER and not MERCHANT and not GUJARATI:
    seluar = garment("seluar", in_seluar)
    loosen(seluar, seluar_loose, hem=0.016)

# ---------------------------------------------------------------- the samping


CY = BONES["pelvis"][0].y
NS = 56


def ring_radii(obs, z, n, cy, slab=0.035, pick=None):
    """the farthest the given meshes reach from the vertical axis (0, cy) in each of n directions, at height z"""
    r = [0.0] * n
    for ob in obs:
        mw = ob.matrix_world
        for v in ob.data.vertices:
            p = mw @ v.co
            if abs(p.z - z) > slab or (pick and not pick(p)):
                continue
            dx, dy = p.x, p.y - cy
            a = math.atan2(dx, -dy) % (2 * math.pi)  # 0 at the front (-Y), turning to the figure's left (+X)
            k = int(a / (2 * math.pi) * n) % n
            d = math.hypot(dx, dy)
            for j in (k - 1, k, k + 1):
                r[j % n] = max(r[j % n], d)
    return r


def lathe_mesh(name, rings, uv_v, cy, close_top=False):
    """a tube through rings[i] = (z, [radius per direction]); u runs round from the front, v as given"""
    n = len(rings[0][1])
    me = bpy.data.meshes.new(name)
    verts, faces, uvs = [], [], []
    for z, rad in rings:
        for k in range(n + 1):
            a = 2 * math.pi * k / n
            r = rad[k % n]
            verts.append((r * math.sin(a), cy - r * math.cos(a), z[k % n] if isinstance(z, list) else z))
    w = n + 1
    for i in range(len(rings) - 1):
        for k in range(n):
            faces.append((i * w + k, i * w + k + 1, (i + 1) * w + k + 1, (i + 1) * w + k))
            uvs.append([(k / n, uv_v[i]), ((k + 1) / n, uv_v[i]), ((k + 1) / n, uv_v[i + 1]), (k / n, uv_v[i + 1])])
    if close_top:
        top = len(verts)
        verts.append((0.0, cy, rings[-1][0]))
        i = len(rings) - 1
        for k in range(n):
            faces.append((i * w + k, i * w + k + 1, top))
            uvs.append([(k / n, uv_v[i]), ((k + 1) / n, uv_v[i]), ((k + 0.5) / n, 1.0)])
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    li = 0
    for f, fu in zip(me.polygons, uvs):
        for j, li in enumerate(f.loop_indices):
            uv.data[li].uv = fu[j]
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    return ob


def fix_normals_out(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()


def hem_in(ob, depth, edge_pick):
    """turn the chosen open edges in (a hem), so the cloth doesn't look paper thin"""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    edges = [e for e in bm.edges if e.is_boundary and edge_pick(e)]
    ret = bmesh.ops.extrude_edge_only(bm, edges=edges)
    for v in [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]:
        d = Vector((v.co.x, v.co.y - CY, 0.0))
        if d.length > 1e-6:
            v.co -= d.normalized() * depth
    bm.to_mesh(ob.data)
    bm.free()


def long_skirt(name, lo, hi, extra, rows):
    """a tube from hi down to lo round the legs and hips, never narrower going down, flaring so she can stride"""
    rings = []
    for i in range(rows + 1):
        z = lo + (hi - lo) * i / rows
        r = ring_radii([BODY], z, NS, CY, slab=0.035, pick=lambda p: abs(p.x) < 0.27)
        for _ in range(5):
            r = [max(r[k], (r[k - 1] + r[(k + 1) % NS]) / 2) for k in range(NS)]
        rings.append([z, r])
    return rings


def finish_skirt(name, rings, lo, hi, extra):
    n = len(rings) - 1
    out = []
    for i, (z, r) in enumerate(rings):
        down = max(0.0, min(1.0, (1.0 - z) / 0.85))
        row = []
        for k in range(NS):
            a = 2 * math.pi * k / NS
            top = smoothstep(0.93, 0.99, z)  # snug at the waist, inside the baju: no edge showing
            rr = max(r[k], (0.115 + 0.05 * down) * (1 - top)) + extra * (1 - top) + 0.006 * top + 0.012 * down * (1 - top)
            rr *= 1 + 0.035 * down * math.sin(a * 9 + 0.4) + 0.015 * down * math.sin(a * 15)
            row.append(rr)
        out.append((z, row))
    ob = lathe_mesh(name, out, [i / n for i in range(n + 1)], CY)
    hem_in(ob, 0.012, lambda e: all(v.co.z < lo + 0.005 for v in e.verts))
    fix_normals_out(ob)
    weigh_skirt(ob)
    return ob


def jubah_skirt(top):
    """the jubah's lower part, rising over the bodice to lie close on it, so the robe reads as one piece"""
    lo, hi, rows = 0.12, 1.2, 44
    rings = []
    for i in range(rows + 1):
        z = lo + (hi - lo) * i / rows
        on = smoothstep(0.96, 1.12, z)  # 1: lying on the bodice
        r = ring_radii([BODY], z, NS, CY, slab=0.035, pick=lambda p: abs(p.x) < 0.27)
        b = ring_radii([top], z, NS, CY, slab=0.035, pick=lambda p: abs(p.x) < 0.25)
        for _ in range(5):
            r = [max(r[k], (r[k - 1] + r[(k + 1) % NS]) / 2) for k in range(NS)]
        for _ in range(3):
            b = [max(b[k], (b[k - 1] + b[(k + 1) % NS]) / 2) for k in range(NS)]
        down = max(0.0, min(1.0, (1.0 - z) / 0.85))
        row = []
        for k in range(NS):
            a = 2 * math.pi * k / NS
            loose = max(r[k], 0.115 + 0.05 * down) + 0.032 + 0.012 * down
            loose *= 1 + 0.035 * down * math.sin(a * 9 + 0.4) + 0.015 * down * math.sin(a * 15)
            close = (b[k] if b[k] > 0.05 else loose) + 0.007 * (1 - smoothstep(1.13, 1.2, z)) + 0.001
            row.append(max(loose, close) * (1 - on) + close * on)
        rings.append((z, row))
    ob = lathe_mesh("jubah", rings, [i / rows for i in range(rows + 1)], CY)
    hem_in(ob, 0.012, lambda e: all(v.co.z < lo + 0.005 for v in e.verts))
    fix_normals_out(ob)
    weigh_skirt(ob)
    upper = [v.index for v in ob.data.vertices if v.co.z > 1.0]
    for g in ob.vertex_groups:
        g.remove(upper)
    from mathutils.kdtree import KDTree
    kd = KDTree(len(top.data.vertices))
    for v in top.data.vertices:
        kd.insert(v.co, v.index)
    kd.balance()
    for i in upper:
        u = top.data.vertices[kd.find(ob.data.vertices[i].co)[1]]
        for g in u.groups:
            n = top.vertex_groups[g.group].name
            (ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)).add([i], g.weight, "REPLACE")
    # the bodice under it goes
    bm = bmesh.new()
    bm.from_mesh(top.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z < 1.14 and abs(v.co.x) < 0.25 for v in f.verts)], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(top.data)
    bm.free()
    return ob


def weigh_skirt(ob):
    """by place alone, so the baju's skirt and the sarung under it move as one: hips above, each side with its leg"""
    groups = {}

    def grp(n):
        if n not in groups:
            groups[n] = ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)
        return groups[n]

    for v in ob.data.vertices:
        s = smoothstep(1.02, 0.66, v.co.z) * 0.95
        left = smoothstep(-0.13, 0.13, v.co.x)
        calf = smoothstep(0.6, 0.38, v.co.z)
        acc = {"pelvis": 1 - s, "thigh_l": s * left * (1 - calf), "calf_l": s * left * calf, "thigh_r": s * (1 - left) * (1 - calf), "calf_r": s * (1 - left) * calf}
        top = sorted(acc.items(), key=lambda kv: -kv[1])[:4]
        tw = sum(w for _, w in top)
        for n, w in top:
            if w > 1e-4:
                grp(n).add([v.index], w / tw, "REPLACE")


def selendang_cloth():
    """over the crown, open round the face, falling to the shoulders and in a longer drape before and behind"""
    head = [BODY_CO[i] for i, d in enumerate(BODY_DOM) if d == "Head"]
    top = max(p.z for p in head)
    hcy = sum(p.y for p in head) / len(head)
    eye = sum(v.co.z for v in EYES.data.vertices) / len(EYES.data.vertices)
    n, rows = 80, 44
    around = [o.matrix_world @ v.co for o in (BODY, baju) for v in o.data.vertices]
    around = [p for p in around if p.z > 1.15 and abs(p.x) < 0.2]
    zs = []
    for i in range(rows + 1):
        t = i / rows
        row = []
        for k in range(n):
            a = 2 * math.pi * k / n
            low = 1.37 - 0.15 * max(0.0, math.cos(a)) ** 2 - 0.17 * max(0.0, -math.cos(a)) ** 2
            row.append(low + (top + 0.026 - low) * t)
        zs.append(row)
    rad = []
    for i in range(rows + 1):
        row = []
        for k in range(n):
            a = 2 * math.pi * k / n
            best = 0.04
            for p in around:
                if abs(p.z - zs[i][k]) > 0.016:
                    continue
                dx, dy = p.x, p.y - hcy
                da = abs((math.atan2(dx, -dy) - a + math.pi) % (2 * math.pi) - math.pi)
                if da < 0.13:
                    best = max(best, math.hypot(dx, dy))
            row.append(best)
        rad.append(row)
    for i in range(rows - 1, -1, -1):  # it hangs: never narrower going down
        rad[i] = [max(x, y * 0.995) for x, y in zip(rad[i], rad[i + 1])]
    for _ in range(4):
        rad = [[(rad[i][k - 1] + 2 * rad[i][k] + rad[i][(k + 1) % n]) / 4 for k in range(n)] for i in range(rows + 1)]
        rad = [[(rad[max(i - 1, 0)][k] + 2 * rad[i][k] + rad[min(i + 1, rows)][k]) / 4 for k in range(n)] for i in range(rows + 1)]
    rings = []
    for i in range(rows + 1):
        t = i / rows
        row = []
        for k in range(n):
            a = 2 * math.pi * k / n
            fold = 0.006 * (1 - t) * math.sin(a * 11 + t * 4)
            dome = math.sqrt(max(0.06, 1 - (max(0.0, t - 0.8) / 0.205) ** 2))
            row.append((rad[i][k] + 0.02 + fold) * dome)
        rings.append((zs[i], row))
    ob = lathe_mesh("selendang", rings, [i / rows * 0.8 for i in range(rows + 1)], hcy, close_top=False)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    # close the crown
    rim = [e for e in bm.edges if e.is_boundary and all(v.co.z > top for v in e.verts)]
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    rim = [e for e in bm.edges if e.is_boundary and all(v.co.z > top for v in e.verts)]
    bmesh.ops.holes_fill(bm, edges=rim, sides=0)

    def in_face(f):
        c = f.calc_center_median()
        x, z = c.x, c.z
        if c.y > hcy:
            return False
        mid, half = eye - 0.028, 0.098
        return (x / 0.074) ** 2 + ((z - mid) / half) ** 2 < 1

    bmesh.ops.delete(bm, geom=[f for f in bm.faces if in_face(f)], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    # the opening's edge: pulled onto the oval (the faces left it in steps), then turned in
    mid, half = eye - 0.028, 0.098
    for v in bm.verts:
        q = math.hypot(v.co.x / 0.074, (v.co.z - mid) / half)
        if v.is_boundary and v.co.y < hcy and q < 1.6:
            v.co.x /= q
            v.co.z = mid + (v.co.z - mid) / q
    rim = [v for v in bm.verts if v.is_boundary and v.co.y < hcy and math.hypot(v.co.x / 0.074, (v.co.z - mid) / half) < 1.1]
    for _ in range(12):
        new = {}
        for v in rim:
            ns = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
            if len(ns) == 2:
                new[v] = v.co * 0.5 + (ns[0].co + ns[1].co) * 0.25
        for v, c in new.items():
            q = math.hypot(c.x / 0.074, (c.z - mid) / half)
            v.co = Vector((c.x / q, c.y, mid + (c.z - mid) / q))
    edges = [e for e in bm.edges if e.is_boundary and all(v.co.y < hcy and math.hypot(v.co.x / 0.074, (v.co.z - mid) / half) < 1.1 for v in e.verts)]
    ret = bmesh.ops.extrude_edge_only(bm, edges=edges)
    for v in [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]:
        v.co.y += 0.014
        v.co.x *= 0.96
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    for p in ob.data.polygons:
        p.use_smooth = True
    g = {nm: ob.vertex_groups.new(name=nm) for nm in ("Head", "neck_01", "spine_03")}
    for v in ob.data.vertices:
        h = smoothstep(1.50, 1.62, v.co.z)
        s = smoothstep(1.52, 1.42, v.co.z)
        for nm, w in (("Head", h), ("spine_03", s), ("neck_01", max(0.0, 1 - h - s))):
            if w > 1e-4:
                g[nm].add([v.index], w, "REPLACE")
    return ob, max(v.co.z for v in ob.data.vertices)


def steel():
    m = bpy.data.materials.new("steel")
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (0.22, 0.23, 0.25, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.85
    bsdf.inputs["Roughness"].default_value = 0.42
    return m


def clothed(name, keep, how, smooth=6, hem=0.012):
    ob = garment(name, keep)
    loosen(ob, how, smooth=smooth, hem=hem)
    return ob


def trim_steel(ob):
    """the plate's rolled edge: its open rim raised a little"""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.normal_update()
    inner = [v for v in bm.verts if v.is_boundary]
    for v in inner:
        n = Vector((v.co.x, v.co.y - 0.02, 0))
        if n.length > 0:
            v.co += n.normalized() * 0.004
    bm.to_mesh(ob.data)
    bm.free()


def rivet_row(plate, mat):
    """rivets along the plate's waist"""
    zs = [v.co.z for v in plate.data.vertices]
    z = min(zs) + 0.035
    out = bmesh.new()
    r = ring_radii([plate], z, NS, CY, slab=0.025)
    for k in range(0, NS, 3):
        a = 2 * math.pi * (k + 0.5) / NS
        if not r[k]:
            continue
        at = Vector((r[k] * math.sin(a), CY - r[k] * math.cos(a), z))
        ret = bmesh.ops.create_icosphere(out, subdivisions=1, radius=0.0065)
        bmesh.ops.translate(out, verts=ret["verts"], vec=at)
    me = bpy.data.meshes.new("rivets")
    out.to_mesh(me)
    out.free()
    me.uv_layers.new(name="UVMap")
    ob = bpy.data.objects.new("rivets", me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(mat)
    ob.vertex_groups.new(name="spine_01").add(list(range(len(me.vertices))), 1.0, "REPLACE")
    return ob


def in_slops(i):
    d, p = BODY_DOM[i], BODY_CO[i]
    return (d == "pelvis" and p.z < 1.03) or (d in ("thigh_l", "thigh_r") and p.z >= 0.6)


def in_hose(i):
    d, p = BODY_DOM[i], BODY_CO[i]
    return d in LEGS and 0.3 <= p.z < 0.66


def in_boot(i):
    d, p = BODY_DOM[i], BODY_CO[i]
    return d is not None and d.split("_")[0] in ("calf", "foot", "ball") and p.z < 0.37


def in_plate(i):
    d, p = BODY_DOM[i], BODY_CO[i]
    if d not in TORSO or p.z < 1.07:
        return False
    ax = abs(p.x)
    wide = 0.18 - 0.065 * smoothstep(1.30, 1.40, p.z)  # cut away for the arms
    neck = (1.432 + 0.9 * ax) if p.y < 0.02 else (1.46 + 0.5 * ax)  # scooped at the throat
    strap = 0.06 < ax < 0.125 and p.z <= 1.518  # up to the shoulders
    return strap or (ax < wide and p.z <= min(neck, 1.495))


def slops_loose(bone, t, p):
    # puffed breeches: full at mid thigh, gathered in above the knee, slashed in ribs round each leg
    if bone in ("thigh_l", "thigh_r"):
        q, _ = on_bone(p, bone)
        a = math.atan2(p.x - q.x, p.y - q.y)
        full = math.sin(math.pi * max(0.0, min(1.0, (p.z - 0.58) / 0.42))) ** 0.7
        return 0.016 + 0.04 * full + 0.008 * full * abs(math.sin(a * 5))
    return 0.03


def helmet():
    """a morion: a round skull with a comb from brow to nape, the brim swept up to points before and behind"""
    head = [BODY_CO[i] for i, d in enumerate(BODY_DOM) if d == "Head"]
    top = max(p.z for p in head)
    eye = sum(v.co.z for v in EYES.data.vertices) / len(EYES.data.vertices)
    hcy = sum(p.y for p in head) / len(head)
    n = 48
    base = eye + 0.05
    band = [p for p in head if abs(p.z - (base + 0.01)) < 0.02]
    rx = max(abs(p.x) for p in band if abs(p.x) < 0.11) + 0.012
    ry = max(abs(p.y - hcy) for p in band) + 0.014
    verts, faces = [], []

    def ring(fx, fy, zf):
        start = len(verts)
        for k in range(n):
            a = 2 * math.pi * k / n
            verts.append((fx(a) * math.sin(a), hcy - fy(a) * math.cos(a), zf(a)))
        return start

    def join_rings(a, b):
        for k in range(n):
            faces.append((a + k, a + (k + 1) % n, b + (k + 1) % n, b + k))

    sweep = lambda a: abs(math.cos(a)) ** 3
    edge = ring(lambda a: rx + 0.035, lambda a: ry + 0.042 + 0.035 * sweep(a), lambda a: base - 0.018 + 0.07 * sweep(a))
    mid = ring(lambda a: rx + 0.018, lambda a: ry + 0.022 + 0.012 * sweep(a), lambda a: base - 0.006 + 0.025 * sweep(a))
    join_rings(edge, mid)
    prev = mid
    for i in range(0, 8):
        t = i / 8
        f = math.cos(t * math.pi / 2) ** 0.75
        r = ring(lambda a, f=f: rx * f, lambda a, f=f: ry * f, lambda a, t=t: base + 0.004 + (top + 0.03 - base) * math.sin(t * math.pi / 2))
        join_rings(prev, r)
        prev = r
    apex = len(verts)
    verts.append((0.0, hcy, top + 0.036))
    for k in range(n):
        faces.append((prev + k, prev + (k + 1) % n, apex))
    # the comb
    m = 20
    first = len(verts)
    for j in range(m + 1):
        s = -1 + 2 * j / m  # brow to nape
        y = hcy + s * ry * 0.97
        z = base + 0.004 + (top + 0.03 - base) * math.sqrt(max(0.0, 1 - (s * 0.95) ** 2))
        h = 0.052 * math.sqrt(max(0.0, 1 - s * s)) + 0.004
        verts += [(-0.006, y, z - 0.01), (0.0, y, z + h), (0.006, y, z - 0.01)]
    for j in range(m):
        a, b = first + j * 3, first + (j + 1) * 3
        faces += [(a, b, b + 1, a + 1), (a + 1, b + 1, b + 2, a + 2)]
    me = bpy.data.meshes.new("morion")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    ob = bpy.data.objects.new("morion", me)
    bpy.context.scene.collection.objects.link(ob)
    for p in me.polygons:
        p.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # the metal has thickness: an inner face, so the brim is seen from below
    ret = bmesh.ops.duplicate(bm, geom=bm.faces[:])
    inner = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMFace)]
    bmesh.ops.reverse_faces(bm, faces=inner)
    for v in {v for f in inner for v in f.verts}:
        v.co.z -= 0.004
    bm.to_mesh(me)
    bm.free()
    ob.vertex_groups.new(name="Head").add(list(range(len(me.vertices))), 1.0, "REPLACE")
    return ob, top + 0.085


def belt():
    z0, z1 = 0.985, 1.045
    rings = []
    for z in (z0, z0 + 0.008, z1 - 0.008, z1):
        r = ring_radii([baju, samping], z, NS, CY, slab=0.03, pick=lambda p: abs(p.x) < 0.25)
        for _ in range(3):
            r = [max(r[k], (r[k - 1] + r[(k + 1) % NS]) / 2) for k in range(NS)]
        rings.append((z, [x + (0.012 if z0 < z < z1 else 0.0) for x in r]))
    ob = lathe_mesh("belt", rings, [0, 0.1, 0.9, 1], CY)
    fix_normals_out(ob)
    g = {nm: ob.vertex_groups.new(name=nm) for nm in ("pelvis", "spine_01")}
    g["pelvis"].add(list(range(len(ob.data.vertices))), 0.5, "REPLACE")
    g["spine_01"].add(list(range(len(ob.data.vertices))), 0.5, "REPLACE")
    return ob


def beard_and_hair(color=(0.030, 0.015, 0.007), full=True):
    """a full short beard (or, not full, the moustache alone) and cropped hair, painted on the skin"""
    for v in BODY.data.vertices:  # the beard stands off the chin a little
        p = v.co
        w = full * math.exp(-((p.x / 0.045) ** 2) - ((p.z - 1.592) / 0.022) ** 2) * smoothstep(-0.03, -0.07, p.y)
        v.co.y -= 0.008 * w
        v.co.z -= 0.006 * w
    for m in BODY.data.materials:
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        X, Y, Z = sep.outputs[0], sep.outputs[1], sep.outputs[2]

        def mth(op, a, b=None):
            n = nt.nodes.new("ShaderNodeMath")
            n.operation = op
            for i, x in enumerate((a, b)):
                if isinstance(x, (int, float)):
                    n.inputs[i].default_value = x
                elif x is not None:
                    nt.links.new(x, n.inputs[i])
            return n.outputs[0]

        def soft(value, edge, width):
            return mth("MINIMUM", mth("MAXIMUM", mth("ADD", mth("DIVIDE", mth("SUBTRACT", value, edge), width), 0.5), 0.0), 1.0)

        def both(*a):
            r = a[0]
            for b in a[1:]:
                r = mth("MULTIPLY", r, b)
            return r

        def less(value, edge, width):
            return mth("SUBTRACT", 1.0, soft(value, edge, width))

        ax = mth("ABSOLUTE", X)
        x2 = mth("POWER", X, 2.0)
        head = both(less(ax, 0.1, 0.004), soft(Z, 1.555, 0.012))
        # the jaw's beard: below a line from under the lip up to the ears
        jaw = less(Z, mth("ADD", 1.607, mth("MULTIPLY", x2, 17.0)), 0.007)
        jaw = both(jaw, less(Y, 0.01, 0.02), less(Z, 1.69, 0.01))
        if not full:
            jaw = mth("MULTIPLY", jaw, 0.0)
        tache = both(less(ax, 0.03, 0.006), soft(Z, mth("SUBTRACT", 1.6325, mth("MULTIPLY", x2, 6.0)), 0.003), less(Z, 1.6415, 0.003), less(Y, -0.07, 0.006))
        # hair: the crown, the back and the sides behind the face
        top = soft(Z, 1.758, 0.006)
        back = both(soft(Y, -0.012, 0.01), soft(Z, mth("SUBTRACT", 1.66, mth("MULTIPLY", Y, 0.7)), 0.012))
        hair = mth("MAXIMUM", mth("MAXIMUM", jaw, tache), mth("MAXIMUM", top, back))
        # the lips stay clear
        lips = less(mth("ADD", mth("POWER", mth("DIVIDE", X, 0.02), 2.0), mth("POWER", mth("DIVIDE", mth("SUBTRACT", Z, 1.6215), 0.0085), 2.0)), 1.0, 0.4)
        hair = both(hair, head, mth("SUBTRACT", 1.0, lips))
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 420.0
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        link = next(l for l in nt.links if l.to_socket == bsdf.inputs["Base Color"])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(both(hair, soft(nz.outputs["Fac"], 0.36, 0.22)), mix.inputs["Factor"])
        nt.links.new(link.from_socket, mix.inputs[6])
        mix.inputs[7].default_value = (*color, 1.0)
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])


def wide_sleeves(ob):
    """the robe's sleeves hang: below the arm the cloth sags, most near the cuff"""
    dom = dominant(ob)
    for v in ob.data.vertices:
        d = dom[v.index]
        if d not in ARMS:
            continue
        a = BONES["upperarm_l"][0].z
        along_arm = smoothstep(0.28, 0.66, abs(v.co.x))
        under = smoothstep(0.02, -0.08, v.co.z - a)
        v.co.z -= 0.085 * along_arm * under


def sash():
    z0, z1 = 1.0, 1.065
    rings = []
    for z in (z0, z0 + 0.01, z1 - 0.01, z1):
        r = ring_radii([baju, seluar], z, NS, CY, slab=0.03, pick=lambda p: abs(p.x) < 0.25)
        for _ in range(3):
            r = [max(r[k], (r[k - 1] + r[(k + 1) % NS]) / 2) for k in range(NS)]
        rings.append((z, [x + (0.013 if z0 < z < z1 else 0.003) for x in r]))
    ob = lathe_mesh("sash", rings, [0, 0.15, 0.85, 1], CY)
    fix_normals_out(ob)
    # the knot's two ends falling in front
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    uv = bm.loops.layers.uv["UVMap"]
    front = min(v.co.y for v in bm.verts)
    for x, low in ((-0.035, 0.66), (0.012, 0.72)):
        vs = [bm.verts.new(c) for c in ((x, front - 0.006, z0 + 0.01), (x + 0.032, front - 0.006, z0 + 0.01), (x + 0.036, front - 0.05, low), (x - 0.004, front - 0.05, low))]
        f = bm.faces.new(vs[::-1])
        for loop in f.loops:
            loop[uv].uv = (0.5 + (loop.vert.co.x - x) * 3, 0.3 + (loop.vert.co.z - low))
    bm.to_mesh(ob.data)
    bm.free()
    weigh_skirt(ob)
    return ob


def skullcap():
    """a six-panel cap with its button, close on the crown"""
    head = [BODY_CO[i] for i, d in enumerate(BODY_DOM) if d == "Head"]
    top = max(p.z for p in head)
    eye = sum(v.co.z for v in EYES.data.vertices) / len(EYES.data.vertices)
    hcy = sum(p.y for p in head) / len(head)
    n, rows = 48, 14
    base = [eye + 0.052 + 0.014 * math.cos(2 * math.pi * k / n) for k in range(n)]
    zs = [[base[k] + (top + 0.034 - base[k]) * math.sin(i / rows * math.pi / 2) for k in range(n)] for i in range(rows + 1)]
    rad = []
    for i in range(rows + 1):
        row = []
        for k in range(n):
            a = 2 * math.pi * k / n
            z = min(zs[i][k], top - 0.012)
            near = [math.hypot(p.x, p.y - hcy) for p in head if abs(p.z - z) < 0.014 and abs((math.atan2(p.x, -(p.y - hcy)) - a + math.pi) % (2 * math.pi) - math.pi) < 0.17 and abs(p.x) < 0.1]
            row.append(max(near) if near else 0.05)
        for _ in range(4):
            row = [(row[k - 1] + 2 * row[k] + row[(k + 1) % n]) / 4 for k in range(n)]
        rad.append(row)
    rings = []
    for i in range(rows + 1):
        t = i / rows
        dome = math.cos(t * math.pi / 2 * 0.93) ** 0.55
        seam = lambda k: 1 - 0.025 * (abs(math.cos(3 * 2 * math.pi * k / n)) ** 12) * t
        band = 0.004 if t < 0.16 else 0.0
        rings.append((zs[i], [((rad[2][k] + 0.009) * dome + band) * seam(k) for k in range(n)]))
    ob = lathe_mesh("cap", rings, [0.82 * i / rows for i in range(rows + 1)], hcy)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary and all(v.co.z > top for v in e.verts)], sides=0)
    uv = bm.loops.layers.uv["UVMap"]
    knob = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.014)
    bmesh.ops.translate(bm, verts=knob["verts"], vec=Vector((0, hcy, top + 0.044)))
    for v in knob["verts"]:
        for loop in v.link_loops:
            loop[uv].uv = (0.1 + v.co.x * 3, 0.92)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.vertex_groups.new(name="Head").add(list(range(len(ob.data.vertices))), 1.0, "REPLACE")
    return ob, top + 0.058


def merchant_hair():
    """black hair drawn up under the cap, a thin drooping moustache and a small chin tuft"""
    for m in BODY.data.materials:
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        for n in nt.nodes:
            if n.type == "NORMAL_MAP":
                n.inputs["Strength"].default_value = 0.55
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        X, Y, Z = sep.outputs[0], sep.outputs[1], sep.outputs[2]

        def mth(op, a, b=None):
            n = nt.nodes.new("ShaderNodeMath")
            n.operation = op
            for i, x in enumerate((a, b)):
                if isinstance(x, (int, float)):
                    n.inputs[i].default_value = x
                elif x is not None:
                    nt.links.new(x, n.inputs[i])
            return n.outputs[0]

        def soft(value, edge, width):
            return mth("MINIMUM", mth("MAXIMUM", mth("ADD", mth("DIVIDE", mth("SUBTRACT", value, edge), width), 0.5), 0.0), 1.0)

        def both(*a):
            r = a[0]
            for b in a[1:]:
                r = mth("MULTIPLY", r, b)
            return r

        def less(value, edge, width):
            return mth("SUBTRACT", 1.0, soft(value, edge, width))

        ax = mth("ABSOLUTE", X)
        x2 = mth("POWER", X, 2.0)
        front = less(Y, -0.06, 0.006)
        # moustache: thin, falling past the corners of the mouth
        line = mth("SUBTRACT", 1.6365, mth("MULTIPLY", x2, 17.0))
        tache = both(less(mth("ABSOLUTE", mth("SUBTRACT", Z, line)), 0.0022, 0.0016), less(ax, 0.031, 0.006), soft(ax, 0.003, 0.003), front)
        goat = both(less(mth("ADD", mth("POWER", mth("DIVIDE", X, 0.016), 2.0), mth("POWER", mth("DIVIDE", mth("SUBTRACT", Z, 1.593), 0.014), 2.0)), 1.0, 0.7), less(Y, -0.04, 0.01))
        head = both(less(ax, 0.1, 0.004), soft(Z, 1.6, 0.01))
        crown = soft(Z, mth("SUBTRACT", 1.762, mth("MULTIPLY", x2, 3.0)), 0.005)
        back = both(soft(Y, -0.014, 0.01), soft(Z, mth("SUBTRACT", 1.662, mth("MULTIPLY", Y, 0.6)), 0.012))
        hair = both(mth("MAXIMUM", crown, back), head)
        face = mth("MAXIMUM", tache, goat)
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 520.0
        nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
        link = next(l for l in nt.links if l.to_socket == bsdf.inputs["Base Color"])
        last = link.from_socket
        for mask in (hair, both(face, soft(nz.outputs["Fac"], 0.34, 0.2))):
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            nt.links.new(mask, mix.inputs["Factor"])
            nt.links.new(last, mix.inputs[6])
            mix.inputs[7].default_value = (0.006, 0.005, 0.005, 1.0)
            last = mix.outputs[2]
        nt.links.new(last, bsdf.inputs["Base Color"])


def take_weights(ob, froms):
    """each vertex takes the bone weights of the nearest point of the cloth it lies on"""
    from mathutils.kdtree import KDTree
    src = [(o, v) for o in froms for v in o.data.vertices]
    kd = KDTree(len(src))
    for i, (_, v) in enumerate(src):
        kd.insert(v.co, i)
    kd.balance()
    groups = {}
    for v in ob.data.vertices:
        o, u = src[kd.find(v.co)[1]]
        for g in u.groups:
            n = o.vertex_groups[g.group].name
            if n not in groups:
                groups[n] = ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)
            groups[n].add([v.index], g.weight, "REPLACE")


def clear_of(rows, on, gap):
    """push the points of a strip out of the cloth under it: each at least gap off the nearest of its faces"""
    from mathutils.bvhtree import BVHTree
    trees = []
    for o in on:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        trees.append(BVHTree.FromBMesh(bm))
        bm.free()
    for _ in range(2):
        for r in rows:
            for p in r:
                for t in trees:
                    at, n, _, d = t.find_nearest(p, 0.08)
                    if at is None:
                        continue
                    if n.dot(Vector((at.x, at.y - CY, max(0.0, at.z - 1.4) * 2))) < 0:
                        n = -n  # outward, from the body's axis
                    h = (p - at).dot(n)
                    if h < gap:
                        p += n * (gap - h)


def shawl(on):
    """a long shawl over the left shoulder, hanging before and behind"""
    pts = [o.matrix_world @ v.co for o in on for v in o.data.vertices]

    def surface(x, z, back):
        near = [p.y for p in pts if abs(p.x - x) < 0.03 and abs(p.z - z) < 0.03]
        if not near:
            return None
        return max(near) + 0.027 if back else min(near) - 0.027

    xs = [0.045 + 0.0205 * k for k in range(7)]
    rows = []
    for back, zs in ((False, [0.78 + 0.044 * i for i in range(15)]), (True, [1.396 - 0.044 * i for i in range(14)])):
        if back:  # over the top of the shoulder, following it from front to back
            for y in (-0.085, -0.055, -0.025, 0.005, 0.035, 0.065, 0.095):
                top = []
                for x in xs:
                    near = [p.z for p in pts if abs(p.x - x) < 0.018 and abs(p.y - y) < 0.022 and 1.35 < p.z < 1.6]
                    top.append(Vector((x, y, (max(near) if near else 1.47) + 0.026)))
                rows.append(top)
        for z in zs:
            ys = [surface(x, z, back) for x in xs]
            known = [y for y in ys if y is not None]
            if not known:
                continue
            ys = [y if y is not None else sum(known) / len(known) for y in ys]
            for _ in range(3):
                ys = [ys[0]] + [(ys[i - 1] + 2 * ys[i] + ys[i + 1]) / 4 for i in range(1, len(ys) - 1)] + [ys[-1]]
            rows.append([Vector((x + (0.006 * math.sin(z * 23) if k in (0, 6) else 0), y + (0.008 if k % 2 else -0.002) * (1 if back else -1), z)) for k, (x, y) in enumerate(zip(xs, ys))])
    for _ in range(3):  # no sharp corner over the shoulder
        rows = [rows[0]] + [[(rows[i - 1][k] + rows[i][k] * 2 + rows[i + 1][k]) / 4 for k in range(len(xs))] for i in range(1, len(rows) - 1)] + [rows[-1]]
    rows = [r for i in range(len(rows) - 1) for r in (rows[i], [(a + b) / 2 for a, b in zip(rows[i], rows[i + 1])])] + [rows[-1]]
    clear_of(rows, on, 0.017)
    verts = [p for r in rows for p in r]
    w = len(xs)
    faces = [(i * w + k, i * w + k + 1, (i + 1) * w + k + 1, (i + 1) * w + k) for i in range(len(rows) - 1) for k in range(w - 1)]
    me = bpy.data.meshes.new("shawl")
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for f, p in enumerate(me.polygons):
        for li in p.loop_indices:
            i = me.loops[li].vertex_index
            uv.data[li].uv = ((i % w) / (w - 1), (i // w) / (len(rows) - 1))
        p.use_smooth = True
    ob = bpy.data.objects.new("shawl", me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ret = bmesh.ops.duplicate(bm, geom=bm.faces[:])  # seen from both sides
    inner = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMFace)]
    bmesh.ops.reverse_faces(bm, faces=inner)
    bm.normal_update()
    for v in {v for f in inner for v in f.verts}:
        v.co += v.normal * 0.002
    bm.to_mesh(me)
    bm.free()
    take_weights(ob, on)
    return ob


def serban_tail(hcy, back_z):
    """the end of the serban left hanging between the shoulders"""
    pts = [o.matrix_world @ v.co for o in (BODY, baju) for v in o.data.vertices]
    rows, w = [], 5
    zs = [back_z, 1.66, 1.615, 1.57, 1.535, 1.50, 1.46, 1.42, 1.38, 1.34, 1.30]
    y = 0.0
    for i, z in enumerate(zs):
        half = 0.034 + 0.016 * i / (len(zs) - 1)
        near = [p.y for p in pts if abs(p.z - z) < 0.025 and abs(p.x) < half + 0.01]
        want = (max(near) if near else y) + 0.017
        y = want if i == 0 else max(want, y - 0.012)  # it hangs clear of the nape
        rows.append([Vector((half * (k / (w - 1) * 2 - 1) - 0.012 * i / len(zs), y + (0.006 if k % 2 else 0.0), z)) for k in range(w)])
    ob = ribbon("tail", rows)
    groups = {n: ob.vertex_groups.new(name=n) for n in ("Head", "neck_01", "spine_03")}
    for v in ob.data.vertices:
        h = smoothstep(1.56, 1.66, v.co.z)
        c = smoothstep(1.56, 1.46, v.co.z)
        for n, wt in (("Head", h), ("spine_03", c), ("neck_01", max(0.0, 1 - h - c))):
            if wt > 1e-4:
                groups[n].add([v.index], wt, "REPLACE")
    return ob


def ribbon(name, rows):
    """a strip of cloth through rows of points, seen from both sides"""
    w = len(rows[0])
    verts = [p for r in rows for p in r]
    faces = [(i * w + k, i * w + k + 1, (i + 1) * w + k + 1, (i + 1) * w + k) for i in range(len(rows) - 1) for k in range(w - 1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for p in me.polygons:
        for li in p.loop_indices:
            i = me.loops[li].vertex_index
            uv.data[li].uv = ((i % w) / (w - 1), 0.05 + 0.7 * (i // w) / (len(rows) - 1))
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ret = bmesh.ops.duplicate(bm, geom=bm.faces[:])
    inner = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMFace)]
    bmesh.ops.reverse_faces(bm, faces=inner)
    bm.normal_update()
    for v in {v for f in inner for v in f.verts}:
        v.co += v.normal * 0.002
    bm.to_mesh(me)
    bm.free()
    return ob


def beard_tuft():
    """a grey beard standing off the chin and falling to the top of the breast"""
    chin = min((p for p, d in zip(BODY_CO, BODY_DOM) if d == "Head" and abs(p.x) < 0.012 and 1.588 < p.z < 1.605), key=lambda p: p.y)
    n, rows = 24, 10
    verts, faces = [], []
    for i in range(rows + 1):
        t = i / rows
        z = 1.605 - 0.098 * t
        y = chin.y + 0.024 - 0.012 * math.sin(t * math.pi * 0.8)
        rx = 0.040 * math.sin(math.pi * (0.28 + 0.7 * t)) ** 0.9 + 0.002
        ry = 0.003 + 0.022 * math.sin(math.pi * (0.1 + 0.86 * t)) ** 0.8
        for k in range(n):
            a = 2 * math.pi * k / n
            ragged = 1 + (0.09 * math.sin(a * 11) + 0.07 * math.sin(a * 7 + i * 1.7)) * (0.4 + t)
            lift = 0.024 * abs(math.sin(a)) ** 1.5 * (1 - t) ** 3  # rising along the jaw
            hang = 0.014 * math.sin(a * 6 + 1.0) * t ** 4  # an uneven end
            verts.append((rx * math.sin(a) * ragged, y - ry * math.cos(a) * ragged, z + lift + hang))
    for i in range(rows):
        for k in range(n):
            faces.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    faces.append(tuple(rows * n + k for k in range(n)))
    me = bpy.data.meshes.new("tuft")
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for p in me.polygons:
        for li in p.loop_indices:
            v = me.loops[li].vertex_index
            uv.data[li].uv = ((v % n) / n, 0.82 + 0.15 * (v // n) / rows)
        p.use_smooth = True
    ob = bpy.data.objects.new("tuft", me)
    bpy.context.scene.collection.objects.link(ob)
    fix_normals_out(ob)
    ob.vertex_groups.new(name="Head").add(list(range(len(me.vertices))), 1.0, "REPLACE")
    return ob


def tasbih():
    """prayer beads looped over the right hand"""
    wrist = BONES["hand_r"][0]
    knuckle = BONES["middle_01_r"][0]
    along = (knuckle - wrist).normalized()
    side = Vector((0.0, 1.0, 0.0))
    up = along.cross(side).normalized()
    if up.z < 0:
        up.negate()
    mid = knuckle + along * 0.045 - up * 0.012
    me = bpy.data.meshes.new("beads")
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    n = 33
    for i in range(n):
        a = 2 * math.pi * i / n
        p = mid + along * (0.075 * math.cos(a)) + side * (0.034 * math.sin(a)) - up * (0.018 * max(0.0, math.cos(a)))
        ball = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.0065 if i else 0.01)
        bmesh.ops.translate(bm, verts=ball["verts"], vec=p)
        for v in ball["verts"]:
            for loop in v.link_loops:
                loop[uv].uv = (0.9 + (v.co.x - p.x) * 3, 0.9 + (v.co.z - p.z) * 3)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("beads", me)
    bpy.context.scene.collection.objects.link(ob)
    ob.vertex_groups.new(name="hand_r").add(list(range(len(me.vertices))), 1.0, "REPLACE")
    return ob


def turban(over=0.078, fat=1.0):
    """a wound turban: full above the ears, its folds crossing round it"""
    head = [BODY_CO[i] for i, d in enumerate(BODY_DOM) if d == "Head"]
    top = max(p.z for p in head)
    eye = sum(v.co.z for v in EYES.data.vertices) / len(EYES.data.vertices)
    hcy = sum(p.y for p in head) / len(head)
    n, rows = 64, 26
    base = [eye + 0.022 + 0.032 * math.cos(2 * math.pi * k / n) for k in range(n)]
    ref = []
    for k in range(n):
        a = 2 * math.pi * k / n
        near = [math.hypot(p.x, p.y - hcy) for p in head if abs(p.z - (eye + 0.055)) < 0.022 and abs((math.atan2(p.x, -(p.y - hcy)) - a + math.pi) % (2 * math.pi) - math.pi) < 0.2 and abs(p.x) < 0.095]
        ref.append(max(near) if near else 0.09)
    for _ in range(5):
        ref = [(ref[k - 1] + 2 * ref[k] + ref[(k + 1) % n]) / 4 for k in range(n)]
    rings = []
    for i in range(rows + 1):
        t = i / rows
        zs = [base[k] + (top + over - base[k]) * math.sin(t * math.pi / 2) ** 1.1 for k in range(n)]
        r = []
        for k in range(n):
            a = 2 * math.pi * k / n
            bulge = 0.014 + fat * 0.026 * math.sin(math.pi * min(1.0, t * 1.15)) ** 0.8
            fold = 0.012 * abs(math.sin(a * 1.0 + t * 12)) ** 0.5 + 0.007 * abs(math.sin(-a * 1.0 + t * 9 + 1.2)) ** 0.5
            r.append((ref[k] + bulge + fold * (1 - t * 0.6)) * math.cos(t * math.pi / 2 * 0.95) ** 0.42)
        rings.append((zs, r))
    ob = lathe_mesh("turban", rings, [0.8 * i / rows for i in range(rows + 1)], hcy)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary and all(v.co.z > top for v in e.verts)], sides=0)
    low = [e for e in bm.edges if e.is_boundary]
    ret = bmesh.ops.extrude_edge_only(bm, edges=low)
    for v in [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]:
        d = Vector((v.co.x, v.co.y - hcy, 0))
        v.co -= d.normalized() * 0.014
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    ob.vertex_groups.new(name="Head").add(list(range(len(ob.data.vertices))), 1.0, "REPLACE")
    return ob, top + over + 0.002


if ULAMA:
    say("dressing the ulama")
    wide_sleeves(baju)
    seluar = jubah_skirt(baju)
    samping = shawl([baju, seluar])
    tengkolok, FIG_TOP = turban(over=0.062, fat=0.8)
    hcy = sum(p.y for p, d in zip(BODY_CO, BODY_DOM) if d == "Head") / BODY_DOM.count("Head")
    tail = serban_tail(hcy + 0.095, 1.72)
    tuft = beard_tuft()
    beads = tasbih()
    TOP = max(BODY_CO[i].z for i, d in enumerate(BODY_DOM) if d == "Head")
elif GUJARATI:
    say("dressing the Gujarati")
    seluar = finish_skirt("jama", long_skirt("jama", 0.55, 1.03, 0.046, 26), 0.55, 1.03, 0.046)
    dhoti = garment("dhoti", lambda i: BODY_DOM[i] in LEGS and 0.095 <= BODY_CO[i].z < 0.62)
    loosen(dhoti, lambda b, t, p: (0.03 if b.startswith("thigh") else 0.036 - 0.026 * smoothstep(0.35, 0.12, p.z)) + 0.008 * math.sin(p.z * 95 + p.x * 40), smooth=8, hem=0.008, tubes=False)
    samping = sash()
    wrap = shawl([baju, seluar])
    shoes = garment("shoes", lambda i: (BODY_DOM[i] or "").split("_")[0] in ("calf", "foot", "ball") and BODY_CO[i].z < 0.14)
    loosen(shoes, lambda b, t, p: 0.01, smooth=5, hem=0.003, tubes=False)
    for v in shoes.data.vertices:  # the mojari's upturned point
        k = smoothstep(-0.1, -0.17, v.co.y) * smoothstep(0.06, 0.0, abs(abs(v.co.x) - 0.11))
        v.co.y -= 0.028 * k
        v.co.z += 0.022 * k * k
    tengkolok, FIG_TOP = turban()
    TOP = max(BODY_CO[i].z for i, d in enumerate(BODY_DOM) if d == "Head")
elif MERCHANT:
    say("dressing the merchant")
    wide_sleeves(baju)
    seluar = finish_skirt("robe", long_skirt("robe", 0.13, 1.03, 0.03, 40), 0.13, 1.03, 0.03)
    samping = sash()
    shoes = garment("shoes", lambda i: (BODY_DOM[i] or "").split("_")[0] in ("calf", "foot", "ball") and BODY_CO[i].z < 0.17)
    loosen(shoes, lambda b, t, p: 0.011, smooth=5, hem=0.003, tubes=False)
    shoes.data.materials.clear()
    tengkolok, FIG_TOP = skullcap()
    TOP = max(BODY_CO[i].z for i, d in enumerate(BODY_DOM) if d == "Head")
elif SOLDIER:
    say("arming the soldier")
    samping = clothed("slops", in_slops, slops_loose, smooth=4)
    seluar = clothed("hose", in_hose, lambda b, t, p: 0.007, hem=0.0)
    boots = clothed("boots", in_boot, lambda b, t, p: 0.016 if p.z < 0.3 else 0.02, smooth=5, hem=0.008)
    plate = clothed("plate", in_plate, lambda b, t, p: 0.052 + (0.016 * math.exp(-((p.x / 0.035) ** 2)) if p.y < 0 else 0.0), smooth=18, hem=0.016)
    # the doublet under the plate goes: it can't come through
    bm = bmesh.new()
    bm.from_mesh(baju.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(1.12 < v.co.z < 1.37 and abs(v.co.x) < 0.13 for v in f.verts)], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(baju.data)
    bm.free()
    trim_steel(plate)
    plate.data.materials.clear()
    plate.data.materials.append(steel())
    rivets = rivet_row(plate, plate.data.materials[0])
    tengkolok = belt()
    morion, FIG_TOP = helmet()
    morion.data.materials.append(plate.data.materials[0])
    TOP = max(BODY_CO[i].z for i, d in enumerate(BODY_DOM) if d == "Head")
    ARMOUR = [plate, morion, rivets]
elif WOMAN:
    say("wrapping the sarung and the long baju")
    samping = finish_skirt("sarung", long_skirt("sarung", 0.11, 0.66, 0.012, 22), 0.11, 0.66, 0.012)
    seluar = finish_skirt("labuh", long_skirt("labuh", 0.57, 1.02, 0.03, 20), 0.57, 1.02, 0.03)
    say("draping the selendang")
    tengkolok, FIG_TOP = selendang_cloth()
    TOP = max(BODY_CO[i].z for i, d in enumerate(BODY_DOM) if d == "Head")
else:
    say("wrapping the samping")
    NS = 56
    rows = 24
    rings = []
    last = None
    for i in range(rows + 1):
        t = i / rows  # 0 at the knee, 1 at the waist
        z = KNEE + (WAIST - KNEE) * t
        r = ring_radii([baju, seluar], z, NS, CY, slab=0.03)
        r = [max(r[k], r[k - 1] * 0.97, r[(k + 1) % NS] * 0.97) for k in range(NS)]
        rings.append([z, r])
    # the cloth falls straight: going down from the waist, a ring is never narrower than the one above it
    for i in range(rows - 1, -1, -1):
        above = rings[i + 1][1]
        rings[i][1] = [max(a, b) for a, b in zip(rings[i][1], above)]
    for i, (z, r) in enumerate(rings):
        t = i / rows
        down = 1 - t
        out = []
        for k in range(NS):
            a = 2 * math.pi * k / NS
            rr = r[k] + 0.012 + 0.03 * down * down
            # soft pleats towards the hem, and the overlap of the wrap at the front left
            rr *= 1 + 0.03 * down * math.sin(a * 7 + 0.6) + 0.012 * down * math.sin(a * 13)
            if 0.25 < a < 0.45:
                rr += 0.006
            out.append(rr)
        # the rolled sash at the top
        if t > 0.9:
            out = [x + 0.012 * math.sin((t - 0.9) / 0.1 * math.pi) for x in out]
        rings[i][1] = out
    samping = lathe_mesh("samping", rings, [i / rows for i in range(rows + 1)], CY)
    hem_in(samping, 0.014, lambda e: all(v.co.z < KNEE + 0.01 for v in e.verts))
    hem_in(samping, 0.02, lambda e: all(v.co.z > WAIST - 0.01 for v in e.verts))
    fix_normals_out(samping)


    def weigh_samping(ob, legs):
        """
        From the pelvis at the waist to the legs at the hem: low down each vertex takes the weights of the nearest point
        of the seluar (so a striding thigh carries the cloth in front of it instead of pushing through)
        """
        from mathutils.kdtree import KDTree
        lv = legs.data.vertices
        names = {g.index: g.name for g in legs.vertex_groups}
        kd = KDTree(len(lv))
        for v in lv:
            kd.insert(v.co, v.index)
        kd.balance()
        groups = {}

        def grp(n):
            if n not in groups:
                groups[n] = ob.vertex_groups.get(n) or ob.vertex_groups.new(name=n)
            return groups[n]

        for v in ob.data.vertices:
            down = 1 - max(0.0, min(1.0, (v.co.z - KNEE) / (WAIST - KNEE)))
            s = smoothstep(0.1, 0.75, down)
            acc = {"pelvis": 1 - s}
            near = kd.find_n(v.co, 6)
            tot = sum(1 / (d + 1e-3) for _, _, d in near)
            for _, i, d in near:
                k = (1 / (d + 1e-3)) / tot
                for g in lv[i].groups:
                    acc[names[g.group]] = acc.get(names[g.group], 0) + s * k * g.weight
            top = sorted(acc.items(), key=lambda kv: -kv[1])[:4]
            tw = sum(w for _, w in top)
            for n, w in top:
                if w > 1e-4:
                    grp(n).add([v.index], w / tw, "REPLACE")


    weigh_samping(samping, seluar)


    def cut_hidden(ob, hidden):
        """the cloth that the samping covers goes: what isn't there can't come through it"""
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(hidden(v.co) for v in f.verts)], context="FACES")
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
        bm.to_mesh(ob.data)
        bm.free()


    cut_hidden(seluar, lambda p: p.z > KNEE + 0.17)
    cut_hidden(baju, lambda p: p.z < WAIST - 0.05 and abs(p.x) < 0.35)

    def hitched(how=lambda b, t, p: seluar_loose(b, t, p) + 0.011):
        """
        astride, a tube round both thighs would be cut through by them: the samping hitched up is wrapped close round
        the hips and each thigh instead, a copy of the body there, so it parts and bends with the legs
        """
        waist = ("pelvis", "spine_01", "spine_02") if SMITH else ("pelvis", "spine_01")
        ob = garment("hitched", lambda i: (BODY_DOM[i] in LEGS or BODY_DOM[i] in waist) and KNEE - 0.02 <= BODY_CO[i].z <= WAIST + 0.015)
        loosen(ob, how, hem=0.012)
        uv = ob.data.uv_layers["UVMap"]
        for face in ob.data.polygons:
            us = [(math.atan2(ob.data.vertices[v].co.x, -(ob.data.vertices[v].co.y - CY)) / (2 * math.pi)) % 1.0 for v in face.vertices]
            if max(us) - min(us) > 0.5:  # a face across the seam at the front
                us = [u + 1.0 if u < 0.5 else u for u in us]
            for u, li, v in zip(us, face.loop_indices, face.vertices):
                uv.data[li].uv = (u, max(0.0, min(1.0, (ob.data.vertices[v].co.z - KNEE) / (WAIST - KNEE))))
        ob.data.materials.clear()
        return ob


    if RIDING:
        bpy.data.objects.remove(samping)
        samping = hitched()
    if SMITH:
        # squatting at the anvil his knees would cut through a falling samping: his kain is hitched up as the rider's
        # is, snug where it is tucked in at the waist and fuller over the hips and thighs
        bpy.data.objects.remove(samping)
        samping = hitched(lambda b, t, p: 0.012 + 0.028 * smoothstep(WAIST - 0.02, WAIST - 0.16, p.z) + (0.008 * t if b.startswith("thigh") else 0.0))
        say("pleating the kain's end")
        # its end pleated and tucked in at the front, falling between his thighs: a cloth wrapped, not breeches
        sv = [samping.matrix_world @ v.co for v in samping.data.vertices]
        cols, frows = 8, 10
        top_z, low_z = WAIST - 0.015, KNEE + 0.16
        fv, ff = [], []
        reach = None
        for i in range(frows + 1):
            t = i / frows
            z = top_z + (low_z - top_z) * t
            half = 0.062 - 0.016 * t  # gathered: narrower as it falls
            near = [p.y for p in sv if abs(p.z - z) < 0.025 and abs(p.x) < half + 0.03]
            y = min(near) - 0.006 if near else reach
            reach = y if reach is None else min(reach, y)  # it falls straight: never back into the cloth above it
            for k in range(cols + 1):
                fv.append((-half + 2 * half * k / cols, reach + 0.007 * (0.4 + 0.6 * t) * (1 if k % 2 else -1), z))
        w = cols + 1
        back = len(fv)
        fv += [(x, y + 0.004, z) for x, y, z in fv]  # a second layer behind, facing back
        for i in range(frows):
            for k in range(cols):
                a, b, c, d = i * w + k, (i + 1) * w + k, (i + 1) * w + k + 1, i * w + k + 1
                ff.append((a, b, c, d))
                ff.append((back + d, back + c, back + b, back + a))
        fme = bpy.data.meshes.new("punca")
        fme.from_pydata(fv, [], ff)
        fuvl = fme.uv_layers.new(name="UVMap")
        for f in fme.polygons:
            f.use_smooth = True
            for li in f.loop_indices:
                p = fv[fme.loops[li].vertex_index]
                fuvl.data[li].uv = (0.5 + p[0], (p[2] - KNEE) / (WAIST - KNEE))
        fme.update()
        punca = bpy.data.objects.new("punca", fme)
        bpy.context.scene.collection.objects.link(punca)
        weigh_samping(punca, samping)  # from his hips at the top to both thighs below, so it hangs between them
        # but held more by his hips than a samping's hem is, so that squatting it falls between his knees instead of
        # being pulled out flat across his lap
        pel = punca.vertex_groups.get("pelvis") or punca.vertex_groups.new(name="pelvis")
        for v in punca.data.vertices:
            gs = [(punca.vertex_groups[g.group], g.weight) for g in v.groups]
            for vg, wt in gs:
                vg.add([v.index], wt * 0.6, "REPLACE")
            pel.add([v.index], 0.6 * next((wt for vg, wt in gs if vg.name == "pelvis"), 0.0) + 0.4, "REPLACE")
        say("rolling the belt")
        z0, z1 = WAIST - 0.035, WAIST + 0.02
        rings = []
        for z, add in ((z0, 0.003), (z0 + 0.012, 0.012), (z1 - 0.012, 0.012), (z1, 0.003)):
            r = ring_radii([samping, punca, BODY], min(z, WAIST + 0.01), NS, CY, slab=0.025, pick=lambda p: abs(p.x) < 0.25)
            for _ in range(3):
                r = [max(r[k], (r[k - 1] + r[(k + 1) % NS]) / 2) for k in range(NS)]
            rings.append((z, [x + add for x in r]))
        belt = lathe_mesh("belt", rings, [0, 0.15, 0.85, 1], CY)
        fix_normals_out(belt)
        take_weights(belt, [samping])
        # no baju and no seluar: the belt takes the baju's quarter of the atlas
        for ob in (baju, seluar):
            bpy.data.objects.remove(ob)
        baju, seluar = belt, None

    # ---------------------------------------------------------------- the tengkolok

    say("tying the tengkolok")
    head_verts = [BODY_CO[i] for i, d in enumerate(BODY_DOM) if d == "Head"]
    TOP = max(p.z for p in head_verts)
    eye_z = sum(v.co.z for v in EYES.data.vertices) / len(EYES.data.vertices)
    HCY = sum(p.y for p in head_verts) / len(head_verts)
    NT = 48
    krows = 14
    front_z = eye_z + 0.05  # across the brow
    back_z = eye_z - 0.025  # lower behind, over the nape
    cap = []
    for i in range(krows + 1):
        t = i / krows
        rad = []
        zs = []
        for k in range(NT):
            a = 2 * math.pi * k / NT
            zb = back_z + (front_z - back_z) * (1 + math.cos(a)) / 2
            zs.append(zb + (TOP + 0.03 - zb) * (t ** 0.85))
        cap.append((t, zs))
    # radii: the skull's reach at each height and direction, plus the cloth; built ring by ring
    NTK = NT
    kv, kf, kuv = [], [], []
    rad_grid = {}
    for i, (t, zs) in enumerate(cap):
        for k in range(NTK + 1):
            kk = k % NTK
            a = 2 * math.pi * kk / NTK
            z = zs[kk]
            best = 0.0
            for p in head_verts:
                if abs(p.z - z) > 0.012:
                    continue
                dx, dy = p.x, p.y - HCY
                pa = math.atan2(dx, -dy) % (2 * math.pi)
                da = abs((pa - a + math.pi) % (2 * math.pi) - math.pi)
                if da < 2 * math.pi / NTK:
                    best = max(best, math.hypot(dx, dy))
            if best == 0.0:
                best = None
            rad_grid.setdefault(i, []).append(best)
    for i in rad_grid:
        row = rad_grid[i][:NTK]
        known = [r for r in row if r]
        row = [r if r else (sum(known) / len(known) if known else 0.02) for r in row]
        for _ in range(4):  # smooth round the ring
            row = [(row[k - 1] + 2 * row[k] + row[(k + 1) % NTK]) / 4 for k in range(NTK)]
        rad_grid[i] = row
    for _ in range(2):  # and from ring to ring
        rad_grid = {i: [(rad_grid[max(i - 1, 0)][k] + 2 * rad_grid[i][k] + rad_grid[min(i + 1, krows)][k]) / 4 for k in range(NTK)] for i in rad_grid}
    # a cap never narrows going down
    for i in range(krows - 1, -1, -1):
        rad_grid[i] = [max(a, b) for a, b in zip(rad_grid[i], rad_grid[i + 1])]
    for i, (t, zs) in enumerate(cap):
        for k in range(NTK + 1):
            kk = k % NTK
            a = 2 * math.pi * kk / NTK
            z = zs[kk]
            best = rad_grid[i][kk]
            # the wrapped band is thick at the bottom, thinner over the crown; the top tapers in
            r = best + 0.012 + 0.006 * (1 - smoothstep(0.0, 0.3, t)) + 0.003 * math.sin(a * 5 + t * 9)
            r *= 1 - 0.15 * smoothstep(0.82, 1.0, t)
            kv.append((r * math.sin(a), HCY - r * math.cos(a), z))
    w = NTK + 1
    for i in range(krows):
        for k in range(NTK):
            kf.append((i * w + k, i * w + k + 1, (i + 1) * w + k + 1, (i + 1) * w + k))
            kuv.append([(k / NTK, i / krows * 0.8), ((k + 1) / NTK, i / krows * 0.8), ((k + 1) / NTK, (i + 1) / krows * 0.8), (k / NTK, (i + 1) / krows * 0.8)])
    top = len(kv)
    kv.append((0.0, HCY, TOP + 0.032))
    for k in range(NTK):
        i = krows
        kf.append((i * w + k, i * w + k + 1, top))
        kuv.append([(k / NTK, 0.8), ((k + 1) / NTK, 0.8), ((k + 0.5) / NTK, 0.82)])
    # the folded peak (the solok): a thick crescent rising off the crown, leaning forward and to the right
    peak_base = len(kv)
    PEAK = 0.135 if NOBLE else 0.085
    P = 24 if NOBLE else 9
    for j in range(P + 1):
        s = j / P
        a = -0.6 + 1.9 * s  # across the crown, front-right to back-left
        x = 0.07 * math.sin(a) - 0.02
        y = HCY - 0.07 * math.cos(a) * 0.9
        h = math.sin(math.pi * s) ** 0.8 * PEAK
        if NOBLE:  # a sharp tall point toward the right, a lower second fold behind it
            h = PEAK * max(max(0.0, 1 - abs(s - 0.38) / 0.36) ** 1.3, 0.55 * max(0.0, 1 - abs(s - 0.75) / 0.22) ** 1.2) + 0.012 * math.sin(math.pi * s)
        zb = TOP + 0.01
        lean = Vector((0.0, -0.03, 0.0)) * (h / PEAK)
        for side in (-1, 1):
            thick = 0.007 if NOBLE else 0.011
            nx, ny = math.cos(a) * thick * side, math.sin(a) * thick * side
            kv.append((x + nx, y + ny, zb))
            kv.append((x + nx * 0.4 + lean.x, y + ny * 0.4 + lean.y, zb + h))
    for j in range(P):
        b0 = peak_base + j * 4
        b1 = b0 + 4
        # outer, inner and top faces of each slice
        kf.append((b0, b1, b1 + 1, b0 + 1))
        kf.append((b0 + 3, b1 + 3, b1 + 2, b0 + 2))
        kf.append((b0 + 1, b1 + 1, b1 + 3, b0 + 3))
        for face in range(3):
            v0, v1 = (0.052, 0.068) if NOBLE and face == 2 else (0.86, 0.97)  # his fold's top edge is gold
            kuv.append([(0.05, v0), (0.2, v0), (0.2, v1), (0.05, v1)])
    kme = bpy.data.meshes.new("tengkolok")
    kme.from_pydata(kv, [], kf)
    kuvl = kme.uv_layers.new(name="UVMap")
    for f, fu in zip(kme.polygons, kuv):
        for j, li in enumerate(f.loop_indices):
            kuvl.data[li].uv = fu[j]
        f.use_smooth = True
    kme.update()
    tengkolok = bpy.data.objects.new("tengkolok", kme)
    bpy.context.scene.collection.objects.link(tengkolok)
    fix_normals_out(tengkolok)
    hem_in_head = True
    tengkolok.vertex_groups.new(name="Head").add(list(range(len(kme.vertices))), 1.0, "REPLACE")
    FIG_TOP = max(v[2] for v in kv)

# ---------------------------------------------------------------- the penghulu's coat, band and keris


def coat_edge(z):
    """how far from the middle the coat's front edge stands, at height z"""
    return 0.034 + 0.075 * smoothstep(1.04, 0.45, z)


COAT_LOW = 0.80 if RIDING else 0.46


def coat_skirt():
    """the coat below the waist: round the samping from one front edge to the other"""
    lo, hi, rows, n = COAT_LOW, 1.05, 30, 56
    verts, faces, uvs = [], [], []
    for i in range(rows + 1):
        z = lo + (hi - lo) * i / rows
        r = ring_radii([baju, samping], z, n, CY, slab=0.03, pick=lambda p: abs(p.x) < 0.27)
        for _ in range(4):
            r = [max(r[k], (r[k - 1] + r[(k + 1) % n]) / 2) for k in range(n)]
        down = smoothstep(1.0, lo, z)
        r = [x + 0.013 + 0.022 * down for x in r]
        gap = math.asin(min(0.9, coat_edge(z) / r[0]))
        for k in range(n + 1):
            a = gap + (2 * math.pi - 2 * gap) * k / n
            t = a / (2 * math.pi) * n
            j = int(t) % n
            rr = r[j] + (r[(j + 1) % n] - r[j]) * (t - int(t))
            rr *= 1 + 0.028 * down * math.sin(a * 9 + 1.1)
            verts.append((rr * math.sin(a), CY - rr * math.cos(a), z))
    w = n + 1
    for i in range(rows):
        for k in range(n):
            faces.append((i * w + k, i * w + k + 1, (i + 1) * w + k + 1, (i + 1) * w + k))
            uvs.append([(k / n, i / rows), ((k + 1) / n, i / rows), ((k + 1) / n, (i + 1) / rows), (k / n, (i + 1) / rows)])
    me = bpy.data.meshes.new("coat")
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    for f, fu in zip(me.polygons, uvs):
        for j, li in enumerate(f.loop_indices):
            uv.data[li].uv = fu[j]
        f.use_smooth = True
    ob = bpy.data.objects.new("coat", me)
    bpy.context.scene.collection.objects.link(ob)
    hem_in(ob, 0.012, lambda e: all(v.co.z < lo + 0.005 for v in e.verts))
    fix_normals_out(ob)
    take_weights(ob, [samping, baju])
    return ob


def solid(name, bm, bone):
    uv = bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for loop in f.loops:
            loop[uv].uv = (0.5 + loop.vert.co.x, loop.vert.co.z * 0.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.vertex_groups.new(name=bone).add(list(range(len(me.vertices))), 1.0, "REPLACE")
    return ob


def swept(name, path, radii, sides=10):
    """a tube along path, radii[i] = (across, through)"""
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(path):
        p = Vector(p)
        d = (Vector(path[min(i + 1, len(path) - 1)]) - Vector(path[max(i - 1, 0)])).normalized()
        u = d.cross(Vector((0, 1, 0))).normalized()
        v = d.cross(u).normalized()
        a, b = radii[i]
        rings.append([bm.verts.new(p + u * a * math.cos(2 * math.pi * k / sides) + v * b * math.sin(2 * math.pi * k / sides)) for k in range(sides)])
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((r0[k], r0[(k + 1) % sides], r1[(k + 1) % sides], r1[k]))
    bm.faces.new(rings[0][::-1])
    bm.faces.new(rings[-1])
    return solid(name, bm, "pelvis")


def waist_band():
    z0, z1 = 0.99, 1.048
    rings = []
    for z in (z0, z0 + 0.01, z1 - 0.01, z1):
        r = ring_radii([baju, coat, samping], z, NS, CY, slab=0.03, pick=lambda p: abs(p.x) < 0.25)
        for _ in range(3):
            r = [max(r[k], (r[k - 1] + r[(k + 1) % NS]) / 2) for k in range(NS)]
        rings.append((z, [x + (0.007 if z0 < z < z1 else 0.001) for x in r]))
    ob = lathe_mesh("band", rings, [0, 0.12, 0.88, 1], CY)
    fix_normals_out(ob)
    take_weights(ob, [baju, samping])
    return ob


def front_of(ob, x, z):
    """the foremost reach of ob near (x, z)"""
    return min(v.co.y for v in ob.data.vertices if abs(v.co.x - x) < 0.04 and abs(v.co.z - z) < 0.05)


def pending():
    """the gold buckle"""
    bm = bmesh.new()
    y = front_of(band, 0.0, 1.015)
    ball = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    for v in ball["verts"]:
        v.co = Vector((v.co.x * 0.054, y - 0.002 + v.co.y * 0.01, 1.015 + v.co.z * 0.034))
    return solid("pending", bm, "pelvis")


def keris():
    """tucked into the band left of the middle: the sheath slanting down inside it, the broad sampir, the bent hilt"""
    y = front_of(band, 0.085, 1.03) - 0.014
    sheath = swept("sheath", [(0.07, y + 0.004, 1.062), (0.088, y, 0.98), (0.118, y - 0.008, 0.86), (0.14, y - 0.012, 0.78)], [(0.021, 0.011), (0.019, 0.01), (0.015, 0.009), (0.011, 0.008)])
    sampir = swept("sampir", [(0.018, y, 1.082), (0.04, y, 1.066), (0.072, y, 1.064), (0.112, y, 1.076), (0.128, y, 1.092)], [(0.006, 0.008), (0.012, 0.014), (0.016, 0.016), (0.01, 0.012), (0.004, 0.006)])
    hilt = swept("hilt", [(0.07, y, 1.078), (0.066, y - 0.002, 1.115), (0.055, y - 0.008, 1.147), (0.034, y - 0.014, 1.162)], [(0.011, 0.011), (0.0135, 0.013), (0.014, 0.014), (0.0085, 0.0085)])
    collar = swept("collar", [(0.071, y, 1.072), (0.069, y, 1.094)], [(0.018, 0.017), (0.0155, 0.0155)])
    foot = swept("foot", [(0.138, y - 0.012, 0.786), (0.148, y - 0.013, 0.752)], [(0.0135, 0.0105), (0.008, 0.007)])
    for ob in (sheath, sampir, hilt, collar, foot):
        for v in ob.data.vertices:  # a hand's breadth bigger about the sampir
            v.co.x = 0.08 + (v.co.x - 0.08) * 1.22
            v.co.z = 1.065 + (v.co.z - 1.065) * 1.2
    return [sheath, sampir], [hilt, collar, foot]


if NOBLE:
    say("putting on his coat")
    coat = coat_skirt()
    band = waist_band()
    buckle = pending()
    kwood, kgold = keris()

# ---------------------------------------------------------------- the body under the cloth goes

say("cutting the body away under the cloth")
# (the neck and collarbones stay: the collar is open)
cover = [((in_baju(i) and BODY_DOM[i] != "neck_01" and not (BODY_CO[i].z > 1.44 and abs(BODY_CO[i].x) < 0.115) and abs(BODY_CO[i].x) < WRIST - 0.05) or (in_seluar(i) and BODY_CO[i].z > ANKLE + 0.06)) for i in range(len(BODY_CO))]
if WOMAN:  # the long baju and sarung cover everything from the waist to the ankles
    cover = [c or (BODY_DOM[i] in LEGS or BODY_DOM[i] == "pelvis") and BODY_CO[i].z > 0.16 for i, c in enumerate(cover)]
if SOLDIER:  # breeches, hose and boots cover everything from the waist down
    cover = [(in_baju(i) and BODY_DOM[i] != "neck_01" and abs(BODY_CO[i].x) < WRIST - 0.05 and not (BODY_CO[i].z > 1.44 and abs(BODY_CO[i].x) < 0.115)) or in_slops(i) or in_hose(i) or in_boot(i) or (BODY_DOM[i] or "").split("_")[0] in ("foot", "ball", "calf", "thigh", "pelvis") for i in range(len(BODY_CO))]
if ULAMA:  # the jubah covers everything from the throat to the ankles; his feet are bare
    cover = [(in_baju(i) and BODY_DOM[i] != "neck_01" and abs(BODY_CO[i].x) < WRIST - 0.05 and not (BODY_CO[i].z > 1.44 and abs(BODY_CO[i].x) < 0.115)) or (BODY_DOM[i] or "").split("_")[0] in ("calf", "thigh", "pelvis") and BODY_CO[i].z > 0.17 for i in range(len(BODY_CO))]
if MERCHANT or GUJARATI:  # the robe and shoes cover everything below the throat
    cover = [(in_baju(i) and BODY_DOM[i] != "neck_01" and abs(BODY_CO[i].x) < WRIST - 0.05 and not (BODY_CO[i].z > 1.44 and abs(BODY_CO[i].x) < 0.115)) or (BODY_DOM[i] or "").split("_")[0] in ("foot", "ball", "calf", "thigh", "pelvis") for i in range(len(BODY_CO))]
if SMITH:  # bare but for his kain: only the hips and thighs under it go
    cover = [(BODY_DOM[i] in LEGS or BODY_DOM[i] in ("pelvis", "spine_01", "spine_02")) and KNEE + 0.03 < BODY_CO[i].z < WAIST - 0.02 for i in range(len(BODY_CO))]
bm = bmesh.new()
bm.from_mesh(BODY.data)
if WOMAN:
    brow = sum(v.co.z for v in EYES.data.vertices) / len(EYES.data.vertices) + 0.088
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.z > brow for v in f.verts)], context="FACES")
    bm.verts.index_update()
    # (the indices below are the old ones: match what is left by place)
    cover_at = {tuple(round(c, 5) for c in BODY_CO[i]) for i in range(len(BODY_CO)) if cover[i]}
    bm.verts.index_update()
    cover = [tuple(round(c, 5) for c in v.co) in cover_at for v in bm.verts]
gone = [f for f in bm.faces if all(cover[v.index] for v in f.verts)]
bmesh.ops.delete(bm, geom=gone, context="FACES")
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
bm.to_mesh(BODY.data)
bm.free()

# ---------------------------------------------------------------- the cloth: patterns and materials


def to_image(name, rgb, size, non_color=False):
    img = bpy.data.images.new(name, size, size, alpha=False)
    if non_color:
        img.colorspace_settings.name = "Non-Color"
    h, w = rgb.shape[:2]
    a = np.ones((h, w, 4), np.float32)
    a[..., :3] = rgb
    img.pixels.foreach_set(a.ravel())
    img.pack()
    return img


def songket(size, base, gold, sash, around=1.45, tall=0.58, seed=3):
    """the samping's cloth, u round the body from the front, v up from the hem: colour and gold mask"""
    v, u = np.mgrid[0:size, 0:size].astype(np.float32) / size
    X, Y = u * around, v * tall
    rng = np.random.default_rng(seed)
    base = np.array(base, np.float32) / 255
    gold_c = np.array(gold, np.float32) / 255
    sash = np.array(sash, np.float32) / 255
    # the body of the cloth: bunga tabur, small gold diamonds on a half-drop lattice
    cell = 0.05
    cx, cy = X / cell, Y / cell
    row = np.floor(cy)
    fx = (cx + 0.5 * (row % 2)) % 1 - 0.5
    fy = cy % 1 - 0.5
    flower = (np.abs(fx) + np.abs(fy)) < 0.16
    flower |= ((np.abs(fx) + np.abs(fy)) < 0.24) & ((np.abs(fx) < 0.03) | (np.abs(fy) < 0.03))
    g = flower.astype(np.float32)
    # the kepala at the back: a panel of gold lattice between rows of pucuk rebung
    s = (u - 0.38) / 0.24
    panel = (s > 0) & (s < 1)
    lat = (np.abs(((X - Y) / 0.025) % 1 - 0.5) < 0.12) | (np.abs(((X + Y) / 0.025) % 1 - 0.5) < 0.12)
    tri_y = (Y / 0.07) % 1
    for edge, sign in ((0.0, 1), (1.0, -1)):
        d = (s - edge) * sign  # 0 at the panel's edge, growing inward
        tri = (d > 0.02) & (d < 0.2) & (np.abs(tri_y - 0.5) * 2 < 1 - (d - 0.02) / 0.18)
        g = np.where(panel & tri, 1.0, g)
    mid = panel & (s > 0.24) & (s < 0.76)
    g = np.where(mid, lat.astype(np.float32), g)
    g = np.where(panel & ((np.abs(s - 0.22) < 0.012) | (np.abs(s - 0.78) < 0.012)), 1.0, g)
    # gold bands along the hem (the kaki)
    for y0, w in ((0.025, 0.006), (0.045, 0.012), (0.068, 0.006)):
        g = np.where(np.abs(Y - y0) < w / 2, 1.0, g)
    # the weave: fine weft lines and slubs
    weft = 0.92 + 0.08 * np.sin(Y * 2 * np.pi / 0.0016)
    slub = 1 + 0.06 * (rng.random((size // 8, size // 8)).repeat(8, 0).repeat(8, 1)[:size, :size] - 0.5)
    shade = (weft * slub)[..., None]
    col = base * shade * (1 - g[..., None]) + gold_c * (0.85 + 0.15 * weft[..., None]) * g[..., None]
    # the sash rolled at the top
    sash_band = (v > 0.9)[..., None]
    col = np.where(sash_band, sash * shade, col)
    g = np.where(v > 0.9, 0.0, g)
    return np.clip(col, 0, 1), g


def kepala_cloth(size, base, gold):
    """the tengkolok's cloth: folds wound round it, a gold border at the lower edge, plain on the peak"""
    v, u = np.mgrid[0:size, 0:size].astype(np.float32) / size
    base = np.array(base, np.float32) / 255
    gold_c = np.array(gold, np.float32) / 255
    fold = 0.82 + 0.18 * np.abs(np.sin((u * 18 + v * 6) * np.pi)) ** 0.5
    g = ((np.abs(v - 0.06) < 0.02) | (np.abs(v - 0.11) < 0.006)).astype(np.float32)
    g = np.where(v > 0.82, 0.0, g)
    dots = ((np.abs(((u * 40) % 1) - 0.5) + np.abs(((v * 30) % 1) - 0.5)) < 0.12) & (v > 0.15) & (v < 0.8)
    g = np.maximum(g, dots.astype(np.float32) * 0.8)
    col = base * fold[..., None] * (1 - g[..., None]) + gold_c * g[..., None]
    return np.clip(col, 0, 1), g


def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs[0], nt.nodes["Material Output"].inputs[0])
    return m, nt, bsdf


def image_cloth(name, col, gmask, rough_cloth=0.88, rough_gold=0.4, bump=0.35):
    m, nt, bsdf = node_mat(name)
    uvn = nt.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = "UVMap"
    size = col.shape[0]
    ci = nt.nodes.new("ShaderNodeTexImage")
    ci.image = to_image(name + "_col", col, size)
    gi = nt.nodes.new("ShaderNodeTexImage")
    gi.image = to_image(name + "_gold", np.repeat(gmask[..., None], 3, 2), size, non_color=True)
    for n in (ci, gi):
        nt.links.new(uvn.outputs[0], n.inputs[0])
    nt.links.new(ci.outputs[0], bsdf.inputs["Base Color"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs[3].default_value = rough_cloth
    mr.inputs[4].default_value = rough_gold
    nt.links.new(gi.outputs[0], mr.inputs[0])
    nt.links.new(mr.outputs[0], bsdf.inputs["Roughness"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    bp.inputs["Distance"].default_value = 0.002
    nt.links.new(gi.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
    return m


SLIT = 1.36  # how far down the breast the neck slit reaches


def plain_cloth(name, color, trim):
    """cotton: a dyed colour, uneven, with a weave and soft folds (in the object's space, so seamless)"""
    m, nt, bsdf = node_mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 7.0
    nz.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    c0 = [c * 0.75 for c in color] + [1.0]
    c1 = [min(1.0, c * 1.35) for c in color] + [1.0]
    ramp.color_ramp.elements[0].color = c0
    ramp.color_ramp.elements[1].color = c1
    nt.links.new(nz.outputs["Fac"], ramp.inputs[0])
    # the trim: the neck slit down the breast with a band each side, and a band round the cuffs
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])

    def mth(op, a, b):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        for i, x in enumerate((a, b)):
            if isinstance(x, (int, float)):
                n.inputs[i].default_value = x
            elif x is not None:
                nt.links.new(x, n.inputs[i])
        return n.outputs[0]

    ax = mth("ABSOLUTE", sep.outputs[0], None)
    breast = mth("MULTIPLY", mth("GREATER_THAN", sep.outputs[2], SLIT), mth("LESS_THAN", sep.outputs[1], 0.0))
    band = mth("MULTIPLY", breast, mth("LESS_THAN", ax, 0.013))
    slit = mth("MULTIPLY", breast, mth("LESS_THAN", ax, 0.0025))
    cuff = mth("MULTIPLY", mth("GREATER_THAN", ax, WRIST - 0.035), mth("LESS_THAN", ax, WRIST - 0.02))
    marks = ((mth("MAXIMUM", band, cuff), trim), (slit, (0.004, 0.004, 0.004))) if name in ("baju", "doublet") else ()
    if name == "robe":
        X, Z = sep.outputs[0], sep.outputs[2]

        def stripe(x0, z0, x1, z1, half):
            """a band on the breast from (x0, z0) at the throat to (x1, z1)"""
            at = mth("DIVIDE", mth("SUBTRACT", Z, z0), z1 - z0)
            mid = mth("ADD", x0, mth("MULTIPLY", at, x1 - x0))
            on = mth("LESS_THAN", mth("ABSOLUTE", mth("SUBTRACT", X, mid), None), half)
            span = mth("MULTIPLY", mth("GREATER_THAN", at, -0.05), mth("LESS_THAN", at, 1.0))
            return mth("MULTIPLY", mth("MULTIPLY", on, span), mth("LESS_THAN", sep.outputs[1], 0.0))

        lap = stripe(0.062, 1.535, -0.135, 1.22, 0.02)
        under = stripe(-0.062, 1.535, -0.004, 1.43, 0.017)
        side = mth("MULTIPLY", stripe(-0.135, 1.22, -0.145, 1.06, 0.012), 1.0)
        cuffs = mth("GREATER_THAN", ax, WRIST - 0.045)
        collar = mth("MAXIMUM", mth("MAXIMUM", lap, under), mth("MAXIMUM", side, cuffs))
        marks = ((collar, trim),)
    if name == "jubah":
        front = mth("LESS_THAN", sep.outputs[1], 0.0)
        Z = sep.outputs[2]
        open_ = mth("MULTIPLY", mth("MULTIPLY", front, mth("GREATER_THAN", Z, 1.24)), mth("LESS_THAN", ax, 0.0045))
        neck = mth("MULTIPLY", mth("GREATER_THAN", Z, 1.515), mth("LESS_THAN", ax, 0.075))
        cuffs = mth("GREATER_THAN", ax, WRIST - 0.016)
        marks = ((mth("MAXIMUM", mth("MAXIMUM", open_, neck), cuffs), trim),)
    if name == "coat":
        X, Y, Z = sep.outputs[0], sep.outputs[1], sep.outputs[2]
        # coat_edge in nodes: the inner baju between the edges (above the waist), a gold band along them, at the cuffs and hem
        s = mth("MINIMUM", mth("MAXIMUM", mth("DIVIDE", mth("SUBTRACT", 1.04, Z), 0.59), 0.0), 1.0)
        s = mth("MULTIPLY", mth("MULTIPLY", s, s), mth("SUBTRACT", 3.0, mth("MULTIPLY", s, 2.0)))
        v = mth("MINIMUM", mth("MAXIMUM", mth("DIVIDE", mth("SUBTRACT", Z, 1.1), 0.38), 0.0), 1.0)
        edge = mth("ADD", mth("ADD", 0.026, mth("MULTIPLY", s, 0.083)), mth("MULTIPLY", v, 0.05))
        front = mth("LESS_THAN", Y, -0.02)
        torso = mth("MULTIPLY", front, mth("MULTIPLY", mth("GREATER_THAN", Z, 1.03), mth("LESS_THAN", ax, 0.2)))
        inner = mth("MULTIPLY", torso, mth("LESS_THAN", ax, edge))
        band_ = mth("MULTIPLY", mth("MULTIPLY", front, mth("LESS_THAN", ax, mth("ADD", edge, 0.019))), mth("GREATER_THAN", ax, mth("SUBTRACT", edge, 0.004)))
        cuffs = mth("GREATER_THAN", ax, WRIST - 0.03)
        band_ = mth("MULTIPLY", band_, mth("GREATER_THAN", Z, 0.4))
        hemline = mth("MULTIPLY", mth("LESS_THAN", Z, COAT_LOW + 0.035), mth("GREATER_THAN", Z, COAT_LOW + 0.005))
        slit = mth("MULTIPLY", torso, mth("LESS_THAN", ax, 0.0028))
        marks = ((inner, F["inner"]), (mth("MAXIMUM", mth("MAXIMUM", band_, cuffs), hemline), trim), (slit, (0.05, 0.035, 0.015)))
    if name == "jama":
        X, Z = sep.outputs[0], sep.outputs[2]
        at = mth("DIVIDE", mth("SUBTRACT", Z, 1.525), 1.27 - 1.525)
        mid = mth("ADD", 0.05, mth("MULTIPLY", at, -0.19))
        lap = mth("MULTIPLY", mth("LESS_THAN", mth("ABSOLUTE", mth("SUBTRACT", X, mid), None), 0.011), mth("MULTIPLY", mth("GREATER_THAN", at, -0.05), mth("LESS_THAN", at, 1.0)))
        lap = mth("MULTIPLY", lap, mth("LESS_THAN", sep.outputs[1], 0.0))
        cuffs = mth("GREATER_THAN", ax, WRIST - 0.018)
        hemline = mth("MULTIPLY", mth("LESS_THAN", Z, 0.585), mth("GREATER_THAN", Z, 0.54))
        marks = ((mth("MAXIMUM", mth("MAXIMUM", lap, cuffs), hemline), trim),)
    last = ramp.outputs[0]
    for mask, c in marks:
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(mask, mix.inputs["Factor"])
        nt.links.new(last, mix.inputs[6])
        mix.inputs[7].default_value = (*c, 1.0)
        last = mix.outputs[2]
    if name == "doublet":
        rib = mth("LESS_THAN", mth("FRACT", mth("MULTIPLY", sep.outputs[0], 34.0), None), 0.1)
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(mth("MULTIPLY", rib, 0.65), mix.inputs["Factor"])
        nt.links.new(last, mix.inputs[6])
        mix.inputs[7].default_value = (*trim, 1.0)
        last = mix.outputs[2]
    nt.links.new(last, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.9
    weave = nt.nodes.new("ShaderNodeTexWave")
    weave.inputs["Scale"].default_value = 220.0
    weave.inputs["Distortion"].default_value = 2.0
    nt.links.new(tc.outputs["Object"], weave.inputs["Vector"])
    folds = nt.nodes.new("ShaderNodeTexNoise")
    folds.inputs["Scale"].default_value = 14.0
    folds.inputs["Detail"].default_value = 2.0
    nt.links.new(tc.outputs["Object"], folds.inputs["Vector"])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = 0.15
    nt.links.new(weave.outputs["Fac"], add.inputs[0])
    nt.links.new(folds.outputs["Fac"], add.inputs[2])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.25
    bp.inputs["Distance"].default_value = 0.004
    nt.links.new(add.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
    return m


def strands(name, color):
    """hair: fine streaks running down"""
    m, nt, bsdf = node_mat(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 1.0, 0.09)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 330.0
    nz.inputs["Detail"].default_value = 2.0
    nt.links.new(mp.outputs[0], nz.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[1].position = 0.34, 0.68
    e[0].color = [c * 0.4 for c in color] + [1.0]
    e[1].color = [min(1.0, c * 1.5) for c in color] + [1.0]
    nt.links.new(nz.outputs["Fac"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.8
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.8
    bp.inputs["Distance"].default_value = 0.004
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], bsdf.inputs["Normal"])
    return m


def tone_body():
    """the skin a warmer brown: the base texture multiplied, every image texture reading the body's UVs"""
    for ob in (BODY,):
        for m in ob.data.materials:
            nt = m.node_tree
            bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
            link = next((l for l in nt.links if l.to_socket == bsdf.inputs["Base Color"]), None)
            if link:
                mul = nt.nodes.new("ShaderNodeMix")
                mul.data_type = "RGBA"
                mul.blend_type = "MULTIPLY"
                mul.inputs["Factor"].default_value = 1.0
                mul.inputs[7].default_value = (*F["skin"], 1.0)
                nt.links.new(link.from_socket, mul.inputs[6])
                nt.links.new(mul.outputs[2], bsdf.inputs["Base Color"])


def womans_skin():
    """dark hair showing round the face under the selendang, rose lips, and the man's creases smoothed out"""
    for m in BODY.data.materials:
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        for n in nt.nodes:
            if n.type == "NORMAL_MAP":
                n.inputs["Strength"].default_value = 0.3
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        X, Y, Z = sep.outputs[0], sep.outputs[1], sep.outputs[2]

        def mth(op, a, b=None):
            n = nt.nodes.new("ShaderNodeMath")
            n.operation = op
            for i, x in enumerate((a, b)):
                if isinstance(x, (int, float)):
                    n.inputs[i].default_value = x
                elif x is not None:
                    nt.links.new(x, n.inputs[i])
            return n.outputs[0]

        def soft(value, edge, width):
            """1 where value > edge, over a soft edge"""
            return mth("MINIMUM", mth("MAXIMUM", mth("ADD", mth("DIVIDE", mth("SUBTRACT", value, edge), width), 0.5), 0.0), 1.0)

        def paint(mask, color, last):
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            nt.links.new(mask, mix.inputs["Factor"])
            nt.links.new(last, mix.inputs[6])
            mix.inputs[7].default_value = (*color, 1.0)
            return mix.outputs[2]

        link = next(l for l in nt.links if l.to_socket == bsdf.inputs["Base Color"])
        last = link.from_socket
        # lips
        lx = mth("POWER", mth("DIVIDE", X, 0.0195), 2.0)
        lz = mth("POWER", mth("DIVIDE", mth("SUBTRACT", Z, 1.6218), 0.0105), 2.0)
        lips = mth("MULTIPLY", soft(mth("SUBTRACT", 1.0, mth("ADD", lx, lz)), 0.15, 0.5), soft(mth("MULTIPLY", Y, -1.0), 0.07, 0.004))
        last = paint(mth("MULTIPLY", lips, 0.72), (0.24, 0.045, 0.045), last)
        # hair: above a rounded hairline and down beside the face, parted in the middle
        x2 = mth("POWER", X, 2.0)
        line = mth("SUBTRACT", 1.7535, mth("MULTIPLY", x2, 6.0))
        above = soft(mth("SUBTRACT", Z, line), 0.0, 0.004)
        beside = mth("MULTIPLY", soft(mth("ADD", mth("ABSOLUTE", X), mth("MULTIPLY", mth("SUBTRACT", Z, 1.68), 0.09)), 0.0655, 0.004), soft(Z, 1.612, 0.012))
        hair = mth("MAXIMUM", above, beside)
        hair = mth("MULTIPLY", hair, mth("MULTIPLY", mth("LESS_THAN", mth("ABSOLUTE", X), 0.12), mth("GREATER_THAN", Z, 1.6)))  # the head only
        parting = mth("MULTIPLY", mth("LESS_THAN", mth("ABSOLUTE", X), 0.0012), mth("LESS_THAN", Z, 1.766))
        hair = mth("MULTIPLY", hair, mth("SUBTRACT", 1.0, mth("MULTIPLY", parting, 0.6)))
        strand = nt.nodes.new("ShaderNodeTexNoise")
        strand.inputs["Scale"].default_value = 1.0
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (900.0, 120.0, 120.0)
        nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
        nt.links.new(mp.outputs[0], strand.inputs["Vector"])
        shine = soft(strand.outputs["Fac"], 0.62, 0.2)
        last = paint(hair, (0.006, 0.004, 0.003), last)
        last = paint(mth("MULTIPLY", hair, shine), (0.035, 0.022, 0.016), last)
        # a smaller-looking nose: its red tip toned to the skin round it
        nx = mth("POWER", mth("DIVIDE", X, 0.019), 2.0)
        nz = mth("POWER", mth("DIVIDE", mth("SUBTRACT", Z, 1.662), 0.019), 2.0)
        nose = mth("MULTIPLY", soft(mth("SUBTRACT", 1.0, mth("ADD", nx, nz)), 0.35, 0.9), soft(mth("MULTIPLY", Y, -1.0), 0.088, 0.006))
        last = paint(mth("MULTIPLY", nose, 0.55), (0.30, 0.125, 0.062), last)
        # thin arched brows, higher off the eyes
        u = mth("DIVIDE", mth("SUBTRACT", mth("ABSOLUTE", X), 0.010), 0.050)
        arch = mth("ADD", 1.7215, mth("MULTIPLY", mth("SINE", mth("ADD", mth("MULTIPLY", u, 2.35), 0.35)), 0.0072))
        thick = mth("MULTIPLY", 0.0028, mth("SUBTRACT", 1.0, mth("MULTIPLY", mth("POWER", u, 2.0), 0.72)))
        brow = soft(mth("SUBTRACT", thick, mth("ABSOLUTE", mth("SUBTRACT", Z, arch))), 0.0, 0.0016)
        ends = mth("MULTIPLY", soft(u, 0.04, 0.12), soft(mth("SUBTRACT", 1.0, u), 0.0, 0.14))
        brow = mth("MULTIPLY", mth("MULTIPLY", brow, ends), soft(mth("MULTIPLY", Y, -1.0), 0.06, 0.004))
        last = paint(mth("MULTIPLY", brow, 0.85), (0.012, 0.007, 0.005), last)
        nt.links.new(last, bsdf.inputs["Base Color"])


def smiths_skin():
    """
    a working man's muscles, softer than the base body's hero's, and its painted shorts gone, where a gap at his kain's
    top might show them
    """
    for m in BODY.data.materials:
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        for n in nt.nodes:
            if n.type == "NORMAL_MAP":
                n.inputs["Strength"].default_value = 0.45
        link = next((l for l in nt.links if l.to_socket == bsdf.inputs["Base Color"]), None)
        if not link:
            continue
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Object"], sep.inputs[0])
        bw = nt.nodes.new("ShaderNodeRGBToBW")
        nt.links.new(link.from_socket, bw.inputs[0])

        def mth(op, a, b):
            n = nt.nodes.new("ShaderNodeMath")
            n.operation = op
            for i, x in enumerate((a, b)):
                if isinstance(x, (int, float)):
                    n.inputs[i].default_value = x
                else:
                    nt.links.new(x, n.inputs[i])
            return n.outputs[0]

        Z = sep.outputs[2]
        shorts = mth("MULTIPLY", mth("LESS_THAN", bw.outputs[0], 0.08), mth("MULTIPLY", mth("GREATER_THAN", Z, 0.8), mth("LESS_THAN", Z, 1.13)))
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(shorts, mix.inputs["Factor"])
        nt.links.new(link.from_socket, mix.inputs[6])
        mix.inputs[7].default_value = (0.27, 0.095, 0.035, 1.0)  # the skin round it (the atlas's skin, linear)
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])


tone_body()
if SMITH:
    smiths_skin()
if WOMAN:
    womans_skin()
    lashes()
if GUJARATI or ULAMA:
    beard_and_hair(F["beard"])
if NOBLE:
    beard_and_hair(F["beard"], full=False)
if SOLDIER:
    beard_and_hair()
if MERCHANT:
    merchant_hair()
for m in BODY.data.materials:
    nt = m.node_tree
    for n in nt.nodes:
        if n.type == "NORMAL_MAP":
            n.uv_map = "UVMap"
        if n.type == "TEX_IMAGE" and not n.inputs[0].is_linked:
            uvn = nt.nodes.new("ShaderNodeUVMap")
            uvn.uv_map = "UVMap"
            nt.links.new(uvn.outputs[0], n.inputs[0])
# the brows dark, as they are
for m in BROWS.data.materials:
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    link = next((l for l in m.node_tree.links if l.to_socket == bsdf.inputs["Base Color"]), None)
    if link:
        m.node_tree.links.remove(link)
    bsdf.inputs["Base Color"].default_value = (*F["brow"], 1.0)

if ULAMA:
    white = plain_cloth("jubah", F["baju"], F["trim"])
    for ob in (baju, seluar):
        ob.data.materials.clear()
        ob.data.materials.append(white)
    samping.data.materials.append(plain_cloth("selendang", F["sash"], F["sash"]))
    beads.data.materials.append(plain_cloth("beads", F["beads"], F["beads"]))
    wound = plain_cloth("serban", F["cap"], F["cap"])
    for ob in (tengkolok, tail):
        ob.data.materials.clear()
        ob.data.materials.append(wound)
    tuft.data.materials.append(strands("tuft", F["beard"]))
elif GUJARATI:
    white = plain_cloth("jama", F["baju"], F["trim"])
    for ob in (baju, seluar):
        ob.data.materials.clear()
        ob.data.materials.append(white)
    dhoti.data.materials.clear()  # the dhoti a shade darker, so the jama's skirt reads over it
    dhoti.data.materials.append(plain_cloth("dhoti", [c * 0.72 for c in F["baju"]], F["trim"]))
    dyed = plain_cloth("sash", F["sash"], F["sash"])
    for ob in (samping, wrap, shoes):
        ob.data.materials.clear()
        ob.data.materials.append(dyed)
    tengkolok.data.materials.append(plain_cloth("turban", F["cap"], F["cap"]))
elif MERCHANT:
    robe = plain_cloth("robe", F["baju"], F["trim"])
    for ob in (baju, seluar):
        ob.data.materials.clear()
        ob.data.materials.append(robe)
    samping.data.materials.clear()
    samping.data.materials.append(plain_cloth("sash", F["sash"], F["sash"]))
    black = plain_cloth("cap", F["cap"], F["cap"])
    for ob in (tengkolok, shoes):
        ob.data.materials.clear()
        ob.data.materials.append(black)
elif SOLDIER:
    samping.data.materials.clear()
    samping.data.materials.append(plain_cloth("slops", F["slops"], F["trim"]))
    tengkolok.data.materials.append(plain_cloth("belt", F["leather"], F["leather"]))
    for ob, m in ((baju, plain_cloth("doublet", F["baju"], F["trim"])), (seluar, plain_cloth("hose", F["hose"], F["hose"])), (boots, plain_cloth("boot", F["leather"], F["leather"]))):
        ob.data.materials.clear()
        ob.data.materials.append(m)
elif SMITH:  # plain cotton all through: no songket at the forge
    kain = plain_cloth("kain", F["kain"], F["kain"])
    for ob, m in ((samping, kain), (punca, kain), (baju, plain_cloth("bengkung", F["baju"], F["trim"])), (tengkolok, plain_cloth("destar", F["cap"], F["cap"]))):
        ob.data.materials.clear()
        ob.data.materials.append(m)
else:
    sp = F["samping"]
    col, g = songket(1024, sp["base"], sp["gold"], sp["sash"], **({"tall": WAIST - KNEE} if RIDING else {}))
    samping.data.materials.append(image_cloth("samping", col, g))
    kp = F["kepala"]
    col, g = kepala_cloth(512, kp["base"], kp["gold"])
    tengkolok.data.materials.append(image_cloth("kepala", col, g, bump=0.25))
    cloth = plain_cloth("coat" if NOBLE else "baju", F["baju"], F["trim"])
    for ob in (baju, seluar, *([coat] if NOBLE else [])):
        ob.data.materials.clear()
        ob.data.materials.append(cloth)
    if NOBLE:
        seluar.data.materials.clear()
        seluar.data.materials.append(plain_cloth("celana", F["seluar"], F["seluar"]))
        band.data.materials.append(plain_cloth("band", F["band"], F["band"]))
        gold = plain_cloth("gold", [min(1.0, c * 1.9) for c in F["trim"]], F["trim"])
        wood = plain_cloth("wood", F["wood"], F["wood"])
        for ob in (buckle, *kgold):
            ob.data.materials.append(gold)
        for ob in kwood:
            ob.data.materials.append(wood)

# ---------------------------------------------------------------- the atlas


def select_only(*obs):
    bpy.ops.object.mode_set(mode="OBJECT") if bpy.context.object and bpy.context.object.mode != "OBJECT" else None
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]


def join(*obs):
    select_only(*obs)
    bpy.ops.object.join()
    return obs[0]


def atlas_quadrant(ob, qx, qy, unwrap=True):
    """the object's atlas UVs: unwrapped and packed into 0..1 (or its own UVs), then into a quarter of the atlas"""
    me = ob.data
    src = me.uv_layers["UVMap"]
    at = me.uv_layers.get("atlas") or me.uv_layers.new(name="atlas")
    if not unwrap:
        for i, d in enumerate(src.data):
            at.data[i].uv = d.uv
    me.uv_layers.active = at
    if unwrap:
        select_only(ob)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004)
        bpy.ops.uv.pack_islands(margin=0.003)
        bpy.ops.object.mode_set(mode="OBJECT")
        at = me.uv_layers["atlas"]  # edit mode rebuilt the mesh: the old reference is stale
    m = 0.004
    for d in at.data:
        d.uv = (qx * 0.5 + m + d.uv.x * (0.5 - 2 * m), qy * 0.5 + m + d.uv.y * (0.5 - 2 * m))


say("unwrapping the atlas")
if SOLDIER:
    seluar = join(seluar, boots)
if MERCHANT:
    tengkolok = join(tengkolok, shoes)
if ULAMA:
    samping = join(samping, beads)
    tengkolok = join(tengkolok, tail, tuft)
if GUJARATI:
    seluar = join(seluar, dhoti)
    samping = join(samping, wrap, shoes)
if NOBLE:
    samping = join(samping, band)
    regalia = join(buckle, *kwood, *kgold)
if SMITH:
    samping = join(samping, punca)
cloth_ob = join(*(ob for ob in (baju, seluar, *([coat] if NOBLE else [])) if ob is not None))
hat = tengkolok
atlas_quadrant(BODY, 0, 1, unwrap=False)
atlas_quadrant(cloth_ob, 1, 1)
atlas_quadrant(samping, 0, 0)
atlas_quadrant(hat, 1, 0)
if NOBLE:  # his gold and keris keep their own colours: a strip along the top of the samping's quarter that the game leaves be
    atlas_quadrant(regalia, 0, 0)
    for d in samping.data.uv_layers["atlas"].data:
        d.uv.y *= 0.875
    for d in regalia.data.uv_layers["atlas"].data:
        d.uv.y = 0.4375 + d.uv.y * 0.125
    samping = join(samping, regalia)
for ob in (samping, hat):
    # match the body's UV layer order (UVMap, atlas) so the join keeps both
    pass
fig = join(BODY, cloth_ob, samping, hat)
fig.name = fig.data.name = FIGURE
# the cloth objects were made in the body's frame and parented nowhere: the joined mesh keeps the body's modifier
for ob in (fig,):
    if not any(m.type == "ARMATURE" for m in ob.modifiers):
        mod = ob.modifiers.new("Armature", "ARMATURE")
        mod.object = ARM


def mend_weights(ob):
    """any vertex left without bones (the turned-in hems) takes its nearest weighted neighbour's"""
    from mathutils.kdtree import KDTree
    vs = ob.data.vertices
    good = [v for v in vs if sum(g.weight for g in v.groups) > 0.01]
    bad = [v for v in vs if sum(g.weight for g in v.groups) <= 0.01]
    kd = KDTree(len(good))
    for i, v in enumerate(good):
        kd.insert(v.co, i)
    kd.balance()
    for v in bad:
        _, i, _ = kd.find(v.co)
        for g in good[i].groups:
            ob.vertex_groups[g.group].add([v.index], g.weight, "REPLACE")
    say("mended weights", len(bad), "of", len(vs))


mend_weights(fig)
say("tris", sum(len(p.vertices) - 2 for p in fig.data.polygons))

# ---------------------------------------------------------------- the bake

say("baking")
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 4
sc.render.bake.margin = 6
sc.render.bake.use_clear = True
me = fig.data
me.uv_layers.active = me.uv_layers["atlas"]
# the bake writes along the render UV map; every source texture names its own map (UVMap) explicitly
me.uv_layers["atlas"].active_render = True
targets = {k: bpy.data.images.new(f"{FIGURE}_{k}", ATLAS, ATLAS, alpha=False) for k in ("col", "nrm", "rgh")}
targets["nrm"].colorspace_settings.name = "Non-Color"
targets["rgh"].colorspace_settings.name = "Non-Color"
bake_nodes = []
for m in me.materials:
    n = m.node_tree.nodes.new("ShaderNodeTexImage")
    m.node_tree.nodes.active = n
    bake_nodes.append(n)
select_only(fig)
for key, kind, kw in (("col", "DIFFUSE", {"pass_filter": {"COLOR"}}), ("rgh", "ROUGHNESS", {}), ("nrm", "NORMAL", {"normal_space": "TANGENT"})):
    for n in bake_nodes:
        n.image = targets[key]
    bpy.ops.object.bake(type=kind, uv_layer="atlas", **kw)
    say("baked", key)

# one material for the whole figure, reading the atlas
mat, nt, bsdf = node_mat(FIGURE)
uvn = nt.nodes.new("ShaderNodeUVMap")
uvn.uv_map = "atlas"
tex = {}
for key in ("col", "rgh", "nrm"):
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = targets[key]
    nt.links.new(uvn.outputs[0], n.inputs[0])
    tex[key] = n
nt.links.new(tex["col"].outputs[0], bsdf.inputs["Base Color"])
nt.links.new(tex["rgh"].outputs[0], bsdf.inputs["Roughness"])
nm = nt.nodes.new("ShaderNodeNormalMap")
nm.uv_map = "atlas"
nt.links.new(tex["nrm"].outputs[0], nm.inputs["Color"])
nt.links.new(nm.outputs[0], bsdf.inputs["Normal"])
me.materials.clear()
me.materials.append(mat)
me.uv_layers.remove(me.uv_layers["UVMap"])
me.uv_layers["atlas"].active = True
me.uv_layers["atlas"].active_render = True
for a in list(me.color_attributes):
    me.color_attributes.remove(a)

# the plain colour of each quarter's cloth (the median: the gold figures left out), for the game's recolouring of the folk
arr = np.empty(ATLAS * ATLAS * 4, np.float32)
targets["col"].pixels.foreach_get(arr)
arr = arr.reshape(ATLAS, ATLAS, 4)[..., :3]
arr = np.where(arr <= 0.04045, arr / 12.92, ((arr + 0.055) / 1.055) ** 2.4)  # the image is sRGB: to linear
h = ATLAS // 2
avg = {}
for name, (qx, qy) in (("skin", (0, 1)), ("baju", (1, 1)), ("samping", (0, 0)), ("kepala", (1, 0))):
    q = arr[qy * h:(qy + 1) * h, qx * h:(qx + 1) * h].reshape(-1, 3)
    q = q[q.sum(1) > 0.003]
    avg[name] = [round(float(x), 4) for x in np.median(q, 0)]
    say("avg", name, avg[name])
if NOBLE:
    avg["keep"] = [0.5625]  # glTF v: the samping quarter's strip from 0.5 to this is not recoloured
# glTF extras on the material: the game dresses the folk from these (src/game/cloth.ts)
if not SOLDIER:
    mat["avg"] = avg

for img in targets.values():
    img.filepath_raw = os.path.join(OUT, img.name + ".png")
    img.file_format = "PNG"
    img.save()

# ---------------------------------------------------------------- export

NAME = ("penunggang" if NOBLE else "berkuda") if RIDING else FIGURE
dest = os.path.join(REPO, "assets-src", "models", NAME, f"{NAME}.glb")
os.makedirs(os.path.dirname(dest), exist_ok=True)
if SOLDIER:  # the steel keeps its own material (the atlas has no metal), as one more skinned mesh
    armour = join(*ARMOUR)
    if not any(m.type == "ARMATURE" for m in armour.modifiers):
        armour.modifiers.new("Armature", "ARMATURE").object = ARM
    while len(armour.data.materials) > 1:
        armour.data.materials.pop()
    for p in armour.data.polygons:
        p.material_index = 0
select_only(ARM, fig, EYES, BROWS, *([armour] if SOLDIER else []))
bpy.ops.export_scene.gltf(
    filepath=dest,
    export_format="GLB",
    use_selection=True,
    export_animations=False,
    export_skins=True,
    export_morph=False,
    export_image_format="JPEG",
    export_jpeg_quality=92,
    export_extras=True,
)
say("top", round(FIG_TOP, 3), "base top", round(TOP, 3))
say("wrote", dest, os.path.getsize(dest))
