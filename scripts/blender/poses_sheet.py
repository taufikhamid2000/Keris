# A contact sheet of poses: each pose at a few of its beats, from the front and the side, drawn as bones.
#
#   PREVIEW=<dir> POSES=Work_Pound,Work_Sweep blender -b -P scripts/blender/poses_sheet.py
#
# Loads the poses file the game uses (assets-src/models/shared/poses.glb) and writes <dir>/<pose>.png, one row of
# front views over one row of side views, so a pose can be judged without the mesh.
import os

import bpy
import numpy as np
from mathutils import Vector

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SRC = os.path.join(REPO, "assets-src", "models", "shared", "poses.glb")
OUT = os.environ.get("PREVIEW", os.path.join(REPO, "assets-src", "preview"))
WANT = [p for p in os.environ.get("POSES", "").split(",") if p]
BEATS = int(os.environ.get("BEATS", "5"))
W, H = 240, 330

os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
ARM = next(o for o in bpy.data.objects if o.type == "ARMATURE")
ARM.hide_render = True
BONES = [b.name for b in ARM.pose.bones if not any(k in b.name for k in ("index_", "middle_", "ring_", "pinky_", "thumb_"))]
# the bones are drawn as a stick figure of thin tubes (a render shows no armature)
curve = bpy.data.curves.new("sticks", "CURVE")
curve.dimensions = "3D"
curve.bevel_depth = 0.014
for _ in BONES:
    curve.splines.new("POLY").points.add(1)
sticks = bpy.data.objects.new("sticks", curve)
bpy.context.scene.collection.objects.link(sticks)
mat = bpy.data.materials.new("m")
mat.diffuse_color = (0.95, 0.9, 0.6, 1)
curve.materials.append(mat)


def draw():
    mw = ARM.matrix_world
    for sp, n in zip(curve.splines, BONES):
        pb = ARM.pose.bones[n]
        for pt, v in zip(sp.points, (mw @ pb.head, mw @ pb.tail)):
            pt.co = (v.x, v.y, v.z, 1)
sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.image_settings.file_format = "PNG"
sc.display.shading.light = "FLAT"
sc.display.shading.color_type = "MATERIAL"
sc.world = bpy.data.worlds.new("w")
sc.world.color = (0.18, 0.18, 0.2)
cam_data = bpy.data.cameras.new("c")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 2.3
cam = bpy.data.objects.new("c", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam


def look(front):
    cam.location = Vector((0, -5, 0.9)) if front else Vector((5, 0, 0.9))
    cam.rotation_euler = (1.5708, 0, 0 if front else 1.5708)


def shot():
    path = os.path.join(OUT, "_one.png")
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)
    bpy.data.images.remove(img)
    return px


for act in sorted(bpy.data.actions, key=lambda a: a.name):
    if WANT and act.name not in WANT:
        continue
    ARM.animation_data_create()
    ARM.animation_data.action = act
    if act.slots:
        ARM.animation_data.action_slot = act.slots[0]
    lo, hi = act.frame_range
    frames = [int(lo + (hi - lo) * i / BEATS) for i in range(BEATS)]
    rows = []
    for front in (True, False):
        look(front)
        row = []
        for f in frames:
            sc.frame_set(f)
            bpy.context.view_layer.update()
            draw()
            row.append(shot())
        rows.append(np.concatenate(row, axis=1))
    sheet = np.concatenate(rows, axis=0)
    out = bpy.data.images.new(act.name, sheet.shape[1], sheet.shape[0], alpha=True)
    out.pixels = sheet.flatten().tolist()
    out.filepath_raw = os.path.join(OUT, act.name + ".png")
    out.file_format = "PNG"
    out.save()
    print("[sheet]", act.name, frames)
