# Renders PLY files of the animals (written by a throwaway test from src/game/fauna.ts) from the side and three-quarters.
#   PREVIEW=<dir> NAMES=gajah,buaya blender -b -P scripts/blender/fauna_sheet.py
# Colours are as the file has them (the game's materials light them differently), so judge shape, not tone.
import math
import os

import bpy
from mathutils import Vector

D = os.environ["PREVIEW"]
SIZE = {"gajah": (1.4, 11), "gajah_raja": (1.8, 12), "buaya": (0.2, 6), "kerbau": (0.8, 5), "kambing": (0.5, 3), "kera": (0.5, 2.4), "kancil": (0.4, 2.2), "ayam": (0.2, 0.9)}
for name in os.environ.get("NAMES", "gajah,buaya").split(","):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.ply_import(filepath=os.path.join(D, name + ".ply"))
    ob = bpy.context.selected_objects[0]
    mat = bpy.data.materials.new("m")
    mat.use_nodes = True
    n = mat.node_tree.nodes
    n.clear()
    a = n.new("ShaderNodeVertexColor")
    a.layer_name = ob.data.color_attributes[0].name
    e = n.new("ShaderNodeEmission")
    o = n.new("ShaderNodeOutputMaterial")
    mat.node_tree.links.new(a.outputs[0], e.inputs[0])
    mat.node_tree.links.new(e.outputs[0], o.inputs[0])
    ob.data.materials.append(mat)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.display.shading.light = "STUDIO"
    sc.display.shading.color_type = "VERTEX"
    sc.render.resolution_x, sc.render.resolution_y = 800, 520
    sc.world = bpy.data.worlds.new("w")
    sc.world.color = (0.7, 0.75, 0.8)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    h, R = SIZE.get(name, (0.5, 3))
    mid = Vector((0, 0, h))
    for tag, ang in (("side", 90), ("three", 35)):
        t = math.radians(ang)
        cam.location = mid + Vector((math.sin(t) * R, -math.cos(t) * R, R * 0.28))
        cam.rotation_euler = (mid - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(D, f"{name}_{tag}.png")
        bpy.ops.render.render(write_still=True)
