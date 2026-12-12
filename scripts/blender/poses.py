# Our own held poses on the cast's skeleton (docs/CAST.md): the postures of prayer, sitting cross-legged, silat
# and two ways of talking, which the shared library has no clips for.
#
#   blender -b -P scripts/blender/poses.py
#
# Writes assets-src/models/shared/poses.glb: the armature with one looping clip per pose, no mesh. Each pose is set by
# where the joints go (metres, Blender Z up; the figure faces -Y, its left is +X, standing on the origin), the limbs
# solved from the hips and shoulders to the ankles and wrists. A slow breath keeps the held ones alive; the talking
# ones move their hands through a few beats.
import math
import os

import bpy
from mathutils import Matrix, Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
LIB = os.path.join(REPO, "assets-src", "models", "shared", "animations.glb")
DEST = os.path.join(REPO, "assets-src", "models", "shared", "poses.glb")
FPS, FRAMES = 24, 96

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=LIB)
ARM = next(o for o in bpy.data.objects if o.type == "ARMATURE")
for o in list(bpy.data.objects):
    if o != ARM and o != ARM.parent:
        bpy.data.objects.remove(o)
SC = bpy.context.scene
SC.render.fps = FPS


def use(act):
    ARM.animation_data_create()
    ARM.animation_data.action = act
    if act and act.slots:
        ARM.animation_data.action_slot = act.slots[0]


# the idle's first frame, for the loose fingers
use(next(a for a in bpy.data.actions if a.name.startswith("Idle_Loop")))
SC.frame_set(1)
bpy.context.view_layer.update()
LOOSE = {p.name: p.matrix_basis.copy() for p in ARM.pose.bones if any(k in p.name for k in ("index_", "middle_", "ring_", "pinky_", "thumb_"))}
ARM.animation_data_clear()
# and the punch's, for fists
punch = next(a for a in bpy.data.actions if a.name.startswith("Punch_Cross"))
use(punch)
SC.frame_set(int(sum(punch.frame_range) / 2))
bpy.context.view_layer.update()
FIST = {n: ARM.pose.bones[n].matrix_basis.copy() for n in LOOSE}
ARM.animation_data_clear()
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)


def update():
    bpy.context.view_layer.update()


def reset(curl=0.3):
    for p in ARM.pose.bones:
        p.rotation_mode = "QUATERNION"
        p.matrix_basis = Matrix().to_quaternion().slerp(LOOSE[p.name].to_quaternion(), curl).to_matrix().to_4x4() if p.name in LOOSE else Matrix()
    update()


def at(name):
    return ARM.matrix_world @ ARM.pose.bones[name].head


def turn(name, rot):
    """turn a bone (and all it carries) about its own head by a rotation given in the world"""
    pb = ARM.pose.bones[name]
    mw = ARM.matrix_world
    w = mw @ pb.matrix
    h = w.translation.copy()
    pb.matrix = mw.inverted() @ (Matrix.Translation(h) @ rot.to_matrix().to_4x4() @ Matrix.Translation(-h) @ w)
    update()


def aim(name, child, way):
    turn(name, (at(child) - at(name)).rotation_difference(Vector(way)))


def pitch(name, angle):
    """lean forward (toward -Y) by angle"""
    turn(name, Matrix.Rotation(angle, 4, "X").to_quaternion())


def pelvis_to(p):
    pb = ARM.pose.bones["pelvis"]
    mw = ARM.matrix_world
    w = mw @ pb.matrix
    w.translation = Vector(p)
    pb.matrix = mw.inverted() @ w
    update()


def limb(upper, lower, end, target, pole):
    """two bones from the upper's head to the target, the middle joint bent toward pole"""
    root = at(upper)
    a = (at(lower) - root).length
    b = (at(end) - at(lower)).length
    to = Vector(target) - root
    d = max(abs(a - b) + 1e-4, min(a + b - 1e-4, to.length))
    u = to.normalized()
    side = Vector(pole) - u * Vector(pole).dot(u)
    side.normalize()
    along = (a * a - b * b + d * d) / (2 * d)
    mid = root + u * along + side * math.sqrt(max(0.0, a * a - along * along))
    aim(upper, lower, mid - root)
    aim(lower, end, root + u * d - at(lower))


# a hand's palm faces down in the rest pose: its normal in the bone's own frame
reset()
PALM = {s: (ARM.matrix_world @ ARM.data.bones["hand" + s].matrix_local).to_3x3().inverted() @ Vector((0, 0, -1)) for s in ("_l", "_r")}


def hand(s, fingers, palm):
    """point the hand's fingers one way and turn its palm toward another"""
    name = "hand" + s
    aim(name, "middle_01" + s, fingers)
    axis = (at("middle_01" + s) - at(name)).normalized()
    now = (ARM.matrix_world @ ARM.pose.bones[name].matrix).to_3x3() @ PALM[s]
    now = now - axis * now.dot(axis)
    want = Vector(palm) - axis * Vector(palm).dot(axis)
    q = now.rotation_difference(want)
    # half the roll in the forearm, so the wrist doesn't wring
    turn("lowerarm" + s, Matrix.Rotation(now.angle(want) * 0.5 * (1 if now.cross(want).dot(axis) > 0 else -1), 4, axis).to_quaternion())
    aim(name, "middle_01" + s, fingers)
    now = (ARM.matrix_world @ ARM.pose.bones[name].matrix).to_3x3() @ PALM[s]
    now = now - axis * now.dot(axis)
    turn(name, Matrix.Rotation(now.angle(want) * (1 if now.cross(want).dot(axis) > 0 else -1), 4, axis).to_quaternion())


def both(fn):
    for s, g in (("_l", 1.0), ("_r", -1.0)):
        fn(s, g)


def leg(s, ankle, knee_to, toes):
    limb("thigh" + s, "calf" + s, "foot" + s, ankle, knee_to)
    aim("foot" + s, "ball" + s, toes)


def arm(s, wrist, elbow_to, fingers, palm):
    limb("upperarm" + s, "lowerarm" + s, "hand" + s, wrist, elbow_to)
    hand(s, fingers, palm)


def twist(name, angle):
    """turn about the upright: a positive angle brings the right shoulder forward"""
    turn(name, Matrix.Rotation(angle, 4, "Z").to_quaternion())


def fingers(s, shape):
    """a hand's fingers: FIST, or open (curl 0..1 of the idle's loose ones)"""
    for n in LOOSE:
        if n.endswith(s) or n.endswith(s + "_leaf") or (s + "_") in n[-8:]:
            ARM.pose.bones[n].matrix_basis = FIST[n].copy() if shape == "fist" else Matrix().to_quaternion().slerp(LOOSE[n].to_quaternion(), shape).to_matrix().to_4x4()
    update()


def back(lean, breath):
    """the spine leaning forward from upright, a little more in each joint"""
    for n, k in (("spine_01", 0.5), ("spine_02", 0.3), ("spine_03", 0.2)):
        pitch(n, lean * k)
    pitch("spine_02", -breath * 0.016)


def head(angle):
    pitch("neck_01", angle * 0.45)
    pitch("Head", angle * 0.55)


def qiyam(b):
    """standing, the right hand over the left below the breast, eyes down"""
    pelvis_to((0, 0.012, REST_Z - 0.012))
    both(lambda s, g: leg(s, (g * 0.105, 0.02, ANKLE), (g * 0.06, -1, 0), (g * 0.12, -1, -0.55)))
    back(0.03, b)
    head(0.3)
    arm("_l", (0.035, -0.17, 1.15), (1, 0.35, -0.5), (-1, -0.18, 0.1), (0, 1, 0))
    arm("_r", (-0.05, -0.205, 1.165), (-1, 0.35, -0.5), (1, -0.1, -0.08), (0, 1, 0))


def rukuk(b):
    """bowed from the hips, the back level, the hands on the knees"""
    pelvis_to((0, 0.17, REST_Z - 0.055))
    pitch("pelvis", 0.85)
    both(lambda s, g: leg(s, (g * 0.12, 0.05, ANKLE), (0, -1, 0), (g * 0.12, -1, -0.55)))
    back(0.68, b)
    head(-0.35)
    both(lambda s, g: arm(s, (g * 0.165, -0.125, 0.6), (g * 1, 0.5, 0), (-g * 0.12, -0.25, -1), (-g * 0.2, 1, 0)))


def sujud(b):
    """prostrate: knees, toes, palms and forehead on the floor"""
    pelvis_to((0, 0.04, 0.47 + b * 0.004))
    pitch("pelvis", 1.55)
    both(lambda s, g: leg(s, (g * 0.1, 0.24, 0.15), (g * 0.08, -1, -0.8), (0, -0.35, -1)))
    back(0.55, b)
    head(-0.35)
    both(lambda s, g: arm(s, (g * 0.2, -0.6, 0.055), (g * 1, 0.1, 0.75), (-g * 0.08, -1, -0.03), (0, 0, -1)))


def tahiyat(b):
    """kneeling back on the heels, the hands on the thighs by the knees"""
    pelvis_to((0, 0.1, 0.27))
    both(lambda s, g: leg(s, (g * 0.085, 0.12, 0.085), (g * 0.1, -1, -0.5), (-g * 0.1, 1, -0.2)))
    back(0.06, b)
    head(0.28)
    both(lambda s, g: arm(s, (g * 0.135, -0.17, 0.27), (g * 0.8, 0.6, -0.2), (-g * 0.1, -1, -0.3), (0, 0, -1)))


def bersila(b):
    """sitting cross-legged on the floor, the wrists resting on the knees"""
    pelvis_to((0, 0.06, 0.15))
    pitch("pelvis", -0.12)
    leg("_l", (-0.12, -0.22, 0.075), (1, -0.35, -0.12), (-1, -0.1, -0.15))
    leg("_r", (0.12, -0.31, 0.065), (-1, -0.35, -0.12), (1, -0.1, -0.15))
    back(0.2, b)
    head(0.02)
    both(lambda s, g: arm(s, (g * 0.27, -0.2, 0.27), (g * 1, 0.5, -0.1), (g * 0.05, -1, -0.45), (-g * 0.25, 0, -1)))


def kuda(b):
    """the horse stance: low and wide, the left foot ahead, the open left hand reaching, the right guarding the breast"""
    pelvis_to((0, 0.02, REST_Z - 0.2 + b * 0.012))
    twist("pelvis", -0.35)
    leg("_l", (0.17, -0.32, ANKLE), (0.35, -1, 0), (0.15, -1, -0.5))
    leg("_r", (-0.27, 0.24, ANKLE), (-1, -0.35, 0), (-1, -0.45, -0.5))
    back(0.16, b)
    head(0.0)
    twist("Head", 0.25)
    arm("_l", (0.07, -0.47, 1.14 + b * 0.025), (1, 0.3, -0.8), (0.05, -0.5, 1), (-0.5, -1, 0.1))
    arm("_r", (-0.07, -0.21, 1.02 - b * 0.015), (-1, 0.4, -0.5), (0.7, -0.5, 0.5), (0.2, -1, -0.2))


def tangkis(b):
    """the block: weight back, the left forearm raised across in front of the face, the right hand low"""
    pelvis_to((0, 0.11, REST_Z - 0.17 + b * 0.006))
    twist("pelvis", -0.3)
    leg("_l", (0.14, -0.28, ANKLE), (0.3, -1, 0), (0.12, -1, -0.5))
    leg("_r", (-0.24, 0.3, ANKLE), (-1, -0.3, 0), (-1, -0.5, -0.5))
    back(0.06, b)
    head(0.08)
    twist("Head", 0.2)
    arm("_l", (-0.03, -0.5, 1.24), (1, -0.2, -0.9), (-0.45, -0.15, 1), (-0.2, -1, 0))
    arm("_r", (-0.17, -0.2, 0.94), (-1, 0.5, -0.2), (0.4, -1, 0), (0, 0, -1))


def tumbuk(b):
    """the strike: lunging off the back foot, the right fist driven out"""
    pelvis_to((0, -0.1, REST_Z - 0.17))
    twist("pelvis", 0.3)
    leg("_l", (0.15, -0.5, ANKLE), (0.15, -1, 0), (0.1, -1, -0.5))
    leg("_r", (-0.17, 0.35, ANKLE + 0.03), (-0.2, -1, -0.2), (-0.35, -1, -0.8))
    back(0.24, b)
    twist("spine_02", 0.28)
    head(-0.12)
    twist("Head", -0.5)
    arm("_r", (-0.04, -0.7, 1.18), (-1, 0.3, -0.5), (0.05, -1, 0), (0, 0, -1))
    fingers("_r", "fist")
    arm("_l", (0.17, -0.12, 1.07), (1, 0.8, -0.2), (-0.4, -1, 0.4), (-1, 0, 0))


def kunci(b):
    """the lock: stepped in low, the striking wrist held in the left hand, the right forearm bearing on the arm"""
    pelvis_to((0, -0.03, REST_Z - 0.22 - b * 0.012))
    twist("pelvis", -0.15)
    leg("_l", (0.2, -0.38, ANKLE), (0.4, -1, 0), (0.2, -1, -0.5))
    leg("_r", (-0.23, 0.25, ANKLE), (-1, -0.5, 0), (-1, -0.6, -0.5))
    back(0.3, b)
    head(0.12)
    arm("_l", (0.1, -0.56, 1.0 - b * 0.015), (1, 0.2, -0.5), (-0.7, -0.7, 0), (0, 0, -1))
    fingers("_l", "fist")
    arm("_r", (0.0, -0.45, 1.13 - b * 0.025), (-1, 0, 0.4), (1, -0.35, -0.15), (0, 0, -1))
    fingers("_r", 0.6)


def kena(b):
    """caught in the lock: dragged forward and down by the right arm, the other flung back"""
    pelvis_to((0, 0.07, REST_Z - 0.18 - b * 0.012))
    pitch("pelvis", 0.25)
    leg("_l", (0.2, 0.18, ANKLE), (0.1, -1, 0), (0.2, -1, -0.5))
    leg("_r", (-0.14, -0.27, ANKLE), (-0.15, -1, 0), (-0.1, -1, -0.5))
    back(0.58 + b * 0.025, b)
    twist("spine_02", 0.25)
    head(-0.2 + b * 0.1)
    arm("_r", (-0.05, -0.64, 0.98 - b * 0.015), (-0.6, 0.2, 1), (0.1, -1, -0.2), (-1, 0, 0.2))
    fingers("_r", "fist")
    arm("_l", (0.42, 0.2, 0.98), (0.4, 1, 0.3), (0.5, 0.3, -0.8), (0, -1, 0))


def standing(nod):
    """at ease on both feet, as for talk"""
    pelvis_to((0.012, 0.02, REST_Z - 0.014))
    leg("_l", (0.115, 0.02, ANKLE), (0.15, -1, 0), (0.2, -1, -0.55))
    leg("_r", (-0.13, -0.03, ANKLE), (-0.3, -1, 0), (-0.35, -1, -0.55))
    back(0.04, nod * 0.5)
    head(0.02 + nod * 0.13)


def explain(b):
    """telling something: the right hand goes out, palm up, and comes back with the nods; the left hangs"""
    standing(b)
    twist("spine_02", b * 0.08)
    arm("_r", (-0.2 - b * 0.1, -0.2 - b * 0.18, 1.02 + b * 0.13), (-1, 0.7, -0.4), (-0.2 - b * 0.25, -1, 0.15 - b * 0.1), (0.55 - b * 0.45, -0.1, 0.85 + b * 0.1))
    arm("_l", (0.29, 0.0, 0.9), (0.6, 1, 0), (0.05, -0.15, -1), (-1, 0, 0))


def wonder(b):
    """what is one to do: both hands before him, palms up, opening apart, the head to one side"""
    standing(b * 0.4)
    back(-0.03 * b, 0)
    turn("Head", Matrix.Rotation(0.17 * b, 4, "Y").to_quaternion())
    both(lambda s, g: arm(s, (g * (0.12 + 0.17 * b), -0.27 - 0.02 * b, 1.02 + 0.08 * b), (g * 1, 0.5, -0.6), (g * (0.1 + 0.45 * b), -1, 0.12), (-g * (0.35 - 0.35 * b), 0, 1)))


def stand_wide(drop, lean=0.0):
    """feet apart and knees a little bent, for work done standing: the pelvis lowered by `drop`"""
    pelvis_to((0, 0.02 - lean * 0.1, REST_Z - 0.02 - drop))
    both(lambda s, g: leg(s, (g * 0.16, 0.0, ANKLE), (g * 0.2, -1, 0), (g * 0.3, -1, -0.55)))


def pound(b):
    """pounding rice: both hands on the tall pestle (alu), lifted high overhead and driven down into the mortar"""
    stand_wide(0.1 * (1 - b) + 0.03, 0.5 * (1 - b))
    back(0.3 * (1 - b) - 0.06 * b, 0)
    head(0.25 * (1 - b))
    top = 0.95 + 0.7 * b
    arm("_l", (0.12, -0.3 - 0.05 * b, top), (1, 0.5, -0.4), (0, -0.2, 1), (-1, 0, 0))
    arm("_r", (-0.12, -0.3 - 0.05 * b, top - 0.38), (-1, 0.5, -0.4), (0, -0.2, 1), (1, 0, 0))
    fingers("_l", "fist")
    fingers("_r", "fist")


def sweep(b):
    """sweeping with a short broom: bent a little forward, the hands on the handle, the broom drawn from side to side"""
    k = 2 * b - 1
    stand_wide(0.03, 0.4)
    back(0.5, 0)
    twist("spine_02", 0.3 * k)
    head(0.4)
    arm("_l", (0.1 + 0.2 * k, -0.5, 0.78), (1, 0.4, -0.5), (-0.4 * k, -1, 0), (-1, 0, 0))
    arm("_r", (-0.08 + 0.2 * k, -0.42, 0.95), (-1, 0.5, -0.3), (-0.4 * k, -1, 0), (1, 0, 0))
    fingers("_l", "fist")
    fingers("_r", "fist")


def weave(b):
    """weaving, sitting cross-legged: the hands work before the knees, one passing the thread across as the other draws it"""
    k = 2 * b - 1
    pelvis_to((0, 0.06, 0.15))
    pitch("pelvis", -0.12)
    leg("_l", (-0.12, -0.22, 0.075), (1, -0.35, -0.12), (-1, -0.1, -0.15))
    leg("_r", (0.12, -0.31, 0.065), (-1, -0.35, -0.12), (1, -0.1, -0.15))
    back(0.3, 0)
    head(0.4)
    arm("_l", (0.14 - 0.1 * k, -0.4 - 0.16 * k, 0.4), (1, 0.4, -0.2), (-0.2, -1, -0.3), (0, 0, -1))
    arm("_r", (-0.14 - 0.1 * k, -0.4 + 0.16 * k, 0.38), (-1, 0.4, -0.2), (0.2, -1, -0.3), (0, 0, -1))
    fingers("_l", 0.5)
    fingers("_r", 0.5)


def salam(b):
    """a greeting: the right hand out to the other, then drawn back to the breast with a small bow"""
    standing(b * 0.5)
    back(0.14 * b, 0)
    head(0.18 * b)
    arm("_r", (-0.2 + 0.14 * b, -0.5 + 0.34 * b, 1.0 + 0.2 * b), (-1, 0.5, -0.3), (-0.2 * (1 - b), -1 + b, 0.2 + 0.5 * b), (1, 0, 0.2 + 0.3 * b))
    arm("_l", (0.3, 0.0, 0.9), (0.6, 1, 0), (0.05, -0.15, -1), (-1, 0, 0))


def tawar(b):
    """haggling: one hand out flat and then turned down as the price is beaten down, the other opened wide, the shoulders shrugging"""
    standing(b * 0.6)
    twist("spine_02", -0.06 + b * 0.12)
    turn("Head", Matrix.Rotation(0.1 - 0.2 * b, 4, "Y").to_quaternion())
    arm("_r", (-0.24 - 0.08 * b, -0.42, 1.14 - 0.3 * b), (-1, 0.6, -0.4), (-0.25, -1, 0.25 - 0.6 * b), (0.3, 0, 0.9 - 1.6 * b))
    arm("_l", (0.32 + 0.22 * b, -0.3, 0.98 + 0.1 * b), (1, 0.5, -0.4), (0.3 + 0.3 * b, -1, 0.1), (-0.2, 0, 1))


def light(b):
    """lighting a lamp: the right hand rises to the wick with the taper, the head tilted up to it, the left hand cupped below against the draught"""
    standing(0.0)
    back(0.02 - 0.05 * b, 0)
    head(-0.28 * b)
    arm("_r", (-0.16, -0.4 - 0.1 * b, 1.0 + 0.62 * b), (-1, 0.5, -0.2), (-0.1, -1, 0.3), (0.5, 0, 1))
    arm("_l", (0.18, -0.34, 1.02 + 0.16 * b), (1, 0.5, -0.3), (-0.1, -1, 0.1), (-0.4, 0, 1))
    fingers("_r", 0.3)
    fingers("_l", 0.5)


def tempa(b):
    """at the anvil (scripts/blender/pandai.py): sitting low on a block, knees wide either side of the anvil 0.6 m ahead,
    the tongs in the left fist holding the iron on it, the hammer in the right cocked up by the ear (b = 1) and brought
    down on the iron (b = 0)"""
    pelvis_to((0, 0.0, 0.36))
    both(lambda s, g: leg(s, (g * 0.26, -0.42, ANKLE), (g * 1, -0.6, 0.5), (g * 0.3, -1, -0.4)))
    back(0.46 - 0.1 * b, 0)
    twist("spine_02", -0.12 * b)
    head(0.4 - 0.08 * b)
    arm("_l", (0.1, -0.4, 0.5), (1, 0.4, -0.5), (-0.35, -1, -0.35), (0, 0, -1))
    fingers("_l", "fist")
    arm("_r", (-0.12 - 0.06 * b, -0.4 + 0.12 * b, 0.62 + 0.36 * b), (-1, 0.5 * (1 - b), -0.5 + 0.9 * b), (0.2 - 0.1 * b, -1 + 0.4 * b, -0.6 + 1.4 * b), (1, 0, 0))
    fingers("_r", "fist")


def embus(b):
    """at the bellows: standing over the two upright logs, a piston rod in each fist, one driven down as the other is
    drawn up (b = 0: the left down; b = 1: the right down)"""
    k = 2 * b - 1
    stand_wide(0.06, 0.3)
    back(0.25, 0)
    head(0.3)
    twist("spine_02", 0.05 * k)
    arm("_l", (0.15, -0.32, 1.15 + 0.2 * k), (1, 0.5, -0.4), (0, -0.3, -1), (-1, 0, 0))
    arm("_r", (-0.15, -0.32, 1.15 - 0.2 * k), (-1, 0.5, -0.4), (0, -0.3, -1), (1, 0, 0))
    fingers("_l", "fist")
    fingers("_r", "fist")


reset()
REST_Z = at("pelvis").z
ANKLE = at("foot_l").z

POSES = {"Pray_Qiyam": qiyam, "Pray_Rukuk": rukuk, "Pray_Sujud": sujud, "Pray_Tahiyat": tahiyat, "Bersila": bersila, "Silat_Kuda": kuda, "Silat_Tangkis": tangkis, "Silat_Tumbuk": tumbuk, "Silat_Kunci": kunci, "Silat_Kena": kena, "Talk_Explain": explain, "Talk_Wonder": wonder, "Work_Pound": pound, "Work_Sweep": sweep, "Work_Weave": weave, "Greet_Salam": salam, "Talk_Tawar": tawar, "Work_Light": light, "Work_Tempa": tempa, "Work_Embus": embus}
# (frame, how far into the movement): a breath for the held poses; the beats of the talking ones
BREATH = ((1, 0.0), (FRAMES // 2, 1.0))
BEATS = {
    "Talk_Explain": ((1, 0.0), (14, 1.0), (26, 0.6), (36, 0.95), (50, 0.35), (68, 0.8), (84, 0.1)),
    "Talk_Wonder": ((1, 0.0), (20, 0.9), (34, 0.75), (46, 1.0), (62, 0.85), (82, 0.1)),
    # up slowly, held a moment, then dropped
    "Work_Pound": ((1, 0.0), (22, 0.55), (34, 1.0), (40, 1.0), (46, 0.1), (50, 0.0), (60, 0.0), (72, 0.5), (80, 0.95), (84, 0.9), (89, 0.05)),
    "Work_Sweep": ((1, 0.0), (24, 1.0), (48, 0.0), (72, 1.0)),
    "Work_Weave": ((1, 0.0), (12, 1.0), (24, 0.0), (36, 1.0), (48, 0.0), (60, 1.0), (72, 0.0), (84, 1.0)),
    "Greet_Salam": ((1, 0.0), (18, 0.1), (30, 1.0), (60, 1.0), (78, 0.4)),
    "Work_Light": ((1, 0.0), (26, 1.0), (40, 0.92), (56, 1.0), (68, 0.95), (90, 0.1)),
    "Talk_Tawar": ((1, 0.0), (16, 1.0), (28, 0.3), (44, 1.0), (58, 0.5), (74, 0.9), (86, 0.1)),
    # the hammer up over a third of a second and down in an eighth, five blows, then a look at the work
    "Work_Tempa": ((1, 0.0), (8, 0.9), (12, 1.0), (15, 0.0), (24, 0.85), (28, 1.0), (31, 0.0), (40, 0.9), (44, 1.0), (47, 0.0),
                   (56, 0.85), (60, 1.0), (63, 0.0), (72, 0.9), (76, 1.0), (79, 0.0), (88, 0.15)),
    # the pistons in turn, a stroke a hand every second
    "Work_Embus": ((1, 0.0), (12, 1.0), (24, 0.0), (36, 1.0), (48, 0.0), (60, 1.0), (72, 0.0), (84, 1.0)),
}
for name, pose in POSES.items():
    keys = []
    for frame, breath in BEATS.get(name, BREATH):
        reset(0.8 if name == "Bersila" else 0.25)
        pose(breath)
        keys.append((frame, {p.name: (p.location.copy(), p.rotation_quaternion.copy()) for p in ARM.pose.bones}))
    keys.append((FRAMES, keys[0][1]))
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    ARM.animation_data_create()
    ARM.animation_data.action = act
    for frame, bones in keys:
        for p in ARM.pose.bones:
            p.location, p.rotation_quaternion = bones[p.name]
            p.keyframe_insert("rotation_quaternion", frame=frame)
            if p.name in ("root", "pelvis"):
                p.keyframe_insert("location", frame=frame)
    ARM.animation_data.action = None
    print("[poses]", name)

for o in bpy.context.view_layer.objects:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=DEST, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_skins=True, export_morph=False)
print("[poses] wrote", DEST, os.path.getsize(DEST))
