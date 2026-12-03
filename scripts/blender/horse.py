# The horse: one smooth skinned body (lofted parts voxel-remeshed together), bay coat with black points,
# mane, tail, and Malay-red saddle cloth, leather saddle, girth, bridle and reins. Vertex coloured, no textures.
# Blender faces -Y (the game's +z), feet on z = 0, saddle seat about 1.43.
#   blender -b -P scripts/blender/horse.py
import bpy, bmesh, math, os
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

bpy.ops.wm.read_factory_settings(use_empty=True)
OUT = "assets-src/models/props/kuda.glb"
X = Vector((1, 0, 0))

COAT = (0.175, 0.062, 0.020)
BELLY = (0.230, 0.098, 0.040)
POINTS = (0.014, 0.009, 0.007)
HAIR = (0.011, 0.008, 0.007)
MUZZLE = (0.032, 0.019, 0.015)
HOOF = (0.030, 0.022, 0.016)
EYE = (0.004, 0.003, 0.003)
CLOTH = (0.230, 0.013, 0.008)
GOLD = (0.620, 0.370, 0.065)
LEATHER = (0.085, 0.031, 0.012)
STRAP = (0.036, 0.016, 0.008)


def mix(a, b, t):
    t = min(1.0, max(0.0, t))
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))


def obj(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def loft(name, rings, x=0.0, n=20):
    """rings: (y, z, half width, half depth), each ring square to the path"""
    pts = [Vector((x, r[0], r[1])) for r in rings]
    verts, faces = [], []
    for i, r in enumerate(rings):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        v = t.cross(X).normalized()
        for k in range(n):
            a = math.tau * k / n
            verts.append(pts[i] + X * (r[2] * math.cos(a)) + v * (r[3] * math.sin(a)))
    for i in range(len(rings) - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    faces.append(tuple(range(n))[::-1])
    faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return obj(name, verts, faces)


def blob(name, p, s, sub=3):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2])) + Vector(p)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def tube(name, path, radii, n=7):
    """a round tube along any path"""
    path = [Vector(p) for p in path]
    verts, faces = [], []
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        u = t.cross(Vector((0, 0, 1)) if abs(t.z) < 0.9 else X).normalized()
        v = t.cross(u)
        r = radii[i] if isinstance(radii, (list, tuple)) else radii
        for k in range(n):
            a = math.tau * k / n
            verts.append(p + (u * math.cos(a) + v * math.sin(a)) * r)
    for i in range(len(path) - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    faces.append(tuple(range(n))[::-1])
    faces.append(tuple(range((len(path) - 1) * n, len(path) * n)))
    return obj(name, verts, faces)


def activate(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def modify(o, kind, **kw):
    activate(o)
    m = o.modifiers.new(kind, kind)
    for k, v in kw.items():
        setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=m.name)


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


# ---------------------------------------------------------------- the body
parts = [loft("torso", [(-0.66, 1.08, .12, .16), (-0.55, 1.10, .215, .27), (-0.38, 1.09, .245, .30), (-0.10, 1.045, .255, .285),
                        (0.20, 1.06, .265, .275), (0.45, 1.12, .255, .275), (0.62, 1.14, .215, .245), (0.74, 1.14, .11, .15)])]
parts.append(blob("withers", (0, -0.40, 1.32), (0.085, 0.20, 0.095)))
parts.append(loft("neck", [(-0.46, 1.14, .165, .255), (-0.63, 1.37, .112, .215), (-0.79, 1.58, .082, .150), (-0.89, 1.70, .074, .115)]))
parts.append(loft("head", [(-0.845, 1.745, .070, .080), (-0.935, 1.695, .096, .122), (-1.035, 1.590, .072, .100),
                           (-1.125, 1.495, .052, .066), (-1.195, 1.420, .058, .064), (-1.232, 1.385, .034, .036)]))
parts.append(blob("jaw", (0, -0.945, 1.600), (0.078, 0.105, 0.115)))
for s in (-1, 1):
    parts.append(blob("brow", (s * 0.062, -0.965, 1.715), (0.032, 0.045, 0.030), 2))
    parts.append(blob("nostril", (s * 0.036, -1.215, 1.412), (0.028, 0.032, 0.030), 2))
    parts.append(blob("shoulder", (s * 0.125, -0.44, 1.08), (0.130, 0.185, 0.270)))
    parts.append(blob("quarter", (s * 0.130, 0.47, 1.12), (0.140, 0.245, 0.255)))
    x = s * 0.145
    parts.append(loft("fore", [(-0.43, 1.10, .098, .135), (-0.43, 0.86, .073, .095), (-0.435, 0.68, .052, .062),
                               (-0.44, 0.53, .042, .048), (-0.447, 0.49, .052, .060), (-0.445, 0.44, .038, .043),
                               (-0.45, 0.27, .033, .037), (-0.452, 0.165, .046, .052), (-0.475, 0.105, .037, .040),
                               (-0.49, 0.060, .044, .048)], x, 14))
    parts.append(loft("hind", [(0.46, 1.14, .120, .190), (0.43, 0.90, .088, .150), (0.52, 0.74, .060, .095),
                               (0.625, 0.595, .043, .062), (0.665, 0.545, .047, .066), (0.655, 0.49, .038, .047),
                               (0.625, 0.28, .034, .039), (0.615, 0.170, .047, .053), (0.592, 0.108, .037, .040),
                               (0.575, 0.060, .045, .049)], x, 14))

body = join(parts, "body")
modify(body, "REMESH", mode="VOXEL", voxel_size=0.014)
modify(body, "SMOOTH", factor=0.6, iterations=7)
tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
modify(body, "DECIMATE", ratio=min(1.0, 9000 / tris))
surface = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())


def coat_colour(p):
    c = mix(COAT, BELLY, (0.98 - p.z) / 0.16) if p.z > 0.72 and -0.6 < p.y < 0.6 else COAT
    # darker along the back, black below the knees and hocks
    c = mix(c, POINTS, (p.z - 1.30) / 0.16 * 0.35) if p.y > -0.5 else c
    c = mix(c, POINTS, (0.64 - p.z) / 0.20)
    # the soft dark muzzle
    d = (p - Vector((0, -1.225, 1.40))).length
    c = mix(c, MUZZLE, (0.175 - d) / 0.07)
    # inside the nostrils
    for s in (-1, 1):
        if (p - Vector((s * 0.052, -1.232, 1.425))).length < 0.024:
            c = EYE
    k = 1 + 0.16 * noise.noise(p * 9.0) + 0.07 * noise.noise(p * 31.0)
    return tuple(v * k for v in c)


def paint(o, colour, mat):
    me = o.data
    attr = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
    for v in me.vertices:
        c = colour(v.co) if callable(colour) else colour
        attr.data[v.index].color = (*c, 1)
    me.color_attributes.active_color = attr
    me.materials.clear()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True


def material(name, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    a = m.node_tree.nodes.new("ShaderNodeVertexColor")
    a.layer_name = "Col"
    m.node_tree.links.new(a.outputs["Color"], b.inputs["Base Color"])
    return m


coat = material("coat", 0.72)
tack = material("tack", 0.55)
paint(body, coat_colour, coat)

pieces = []  # (object, bone or None to move with the skin under it)

BONES = {  # name: (head, tail, radius, parent); the neck is in two so it curves rather than hinges
    "body": ((0, 0.30, 1.12), (0, -0.30, 1.12), 0.28, None),
    "neck": ((0, -0.50, 1.18), (0, -0.69, 1.44), 0.18, "body"),
    "neck2": ((0, -0.69, 1.44), (0, -0.88, 1.68), 0.14, "neck"),
    "head": ((0, -0.89, 1.70), (0, -1.20, 1.42), 0.09, "neck2"),
    "tail": ((0, 0.72, 1.30), (0, 0.98, 0.80), 0.07, "body"),
}
# where the reins lie against the side of the neck, and where they are looped over the horn
for s, side in ((1, "l"), (-1, "r")):
    BONES["cheek_" + side] = ((s * 0.135, -0.86, 1.52), (s * 0.135, -0.86, 1.56), 0.01, "neck2")
    BONES["guide_" + side] = ((s * 0.165, -0.61, 1.45), (s * 0.165, -0.61, 1.49), 0.01, "neck")
    BONES["lie_" + side] = ((s * 0.180, -0.37, 1.43), (s * 0.180, -0.37, 1.47), 0.01, "body")
BONES["horn"] = ((0, -0.205, 1.535), (0, -0.205, 1.575), 0.01, "body")


def piece(o, colour, mat, bone):
    paint(o, colour, mat)
    pieces.append((o, bone))
    return o


# ---------------------------------------------------------------- ears, eyes, hooves
for s in (-1, 1):
    base = Vector((s * 0.052, -0.872, 1.785))
    tip = base + Vector((s * 0.028, -0.012, 0.120))
    ear = tube("ear", [base - Vector((0, 0, 0.025)), base.lerp(tip, 0.3), base.lerp(tip, 0.68), tip], [0.030, 0.034, 0.022, 0.002], 8)
    for v in ear.data.vertices:
        v.co.y = base.y + (v.co.y - base.y) * 0.62
    piece(ear, lambda p, b=base: mix(COAT, POINTS, (p.z - b.z - 0.055) / 0.07), coat, "ear_" + ("l" if s > 0 else "r"))
    hit = surface.ray_cast(Vector((s * 0.4, -0.975, 1.680)), Vector((-s, 0, 0)))[0]
    piece(blob("eye", (hit.x - s * 0.004, hit.y, hit.z), (0.014, 0.024, 0.017), 2), EYE, tack, "head")
    for y, tag in ((-0.492, "f"), (0.573, "b")):
        side = "l" if s > 0 else "r"
        hoof = loft("hoof", [(y - 0.016, 0.001, .060, .072), (y - 0.008, 0.030, .055, .064), (y + 0.006, 0.078, .044, .048)], s * 0.145, 16)
        piece(hoof, HOOF, tack, "foot_" + tag + side)

# ---------------------------------------------------------------- mane, forelock, tail
def locks(name, roots, ends, width, bone, seed):
    """flat tapering locks of hair, each from a root to an end, bowed a little outward"""
    for i, (a, b) in enumerate(zip(roots, ends)):
        mid = a.lerp(b, 0.5) + Vector((b.x - a.x, 0, 0.035)) * 0.6
        path = [a, a.lerp(mid, 0.6) + Vector((0, 0, 0.012)), mid, mid.lerp(b, 0.55), b]
        w = width * (1 + 0.25 * noise.noise(Vector((i * 1.7, seed, 0))))
        verts, faces = [], []
        for j, p in enumerate(path):
            f = (1.0, 1.05, 0.85, 0.5, 0.06)[j]
            along = Vector((1, 0, 0))
            verts += [p - along * w * f, p + Vector((0.006 if a.x >= 0 else -0.006, 0, 0.006)), p + along * w * f]
        for j in range(len(path) - 1):
            k = j * 3
            faces += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
        piece(obj(name, verts, faces), lambda p, i=i: tuple(v * (1 + 0.5 * noise.noise(p * 40 + Vector((i, 0, 0)))) for v in HAIR), coat, bone)


def crest(y):
    """the top of the neck at y"""
    return surface.ray_cast(Vector((0, y, 2.3)), Vector((0, 0, -1)))[0]


def mane(side, n, y0, y1, drop0, lay, width, seed):
    """locks from the crest lying down one side of the neck, following its surface"""
    for i in range(n):
        f = i / (n - 1)
        y = y0 + (y1 - y0) * f
        drop = drop0 * (0.75 + 0.35 * math.sin(f * math.pi) + 0.22 * noise.noise(Vector((i * 0.9, seed, 0))))
        top = crest(y)
        path = [top + Vector((0, 0, 0.004))]
        for k, t in enumerate((0.12, 0.35, 0.65, 1.0)):
            yy, zz = y + lay * drop * t, top.z - drop * t
            hit = surface.ray_cast(Vector((side * 0.6, yy, zz)), Vector((-side, 0, 0)))[0]
            x = hit.x if hit else path[-1].x
            path.append(Vector((x + side * (0.016 - 0.004 * k + 0.004 * noise.noise(Vector((i * 3.1, k, seed)))), yy, zz)))
        w = width * (1 + 0.3 * noise.noise(Vector((i * 1.7, seed, 5))))
        along = Vector((0, 0.80, 0.60))
        verts, faces = [], []
        for j, p in enumerate(path):
            g = (0.9, 1.05, 0.95, 0.6, 0.05)[j]
            verts += [p - along * w * g, p + Vector((side * 0.005, 0, 0.003)), p + along * w * g]
        for j in range(len(path) - 1):
            k = j * 3
            faces += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
        piece(obj("mane", verts, faces), lambda p, i=i: tuple(v * (1 + 0.6 * noise.noise(p * 45 + Vector((i, 0, 0)))) for v in HAIR), coat, None)


mane(-1, 30, -0.43, -0.865, 0.21, 0.40, 0.020, 1)
mane(1, 26, -0.45, -0.860, 0.125, 0.55, 0.019, 4)
ridge = [crest(-0.40 - 0.47 * i / 11) for i in range(12)]
piece(tube("ridge", ridge, [0.008, 0.016, 0.021, 0.022, 0.022, 0.021, 0.020, 0.019, 0.018, 0.017, 0.015, 0.008], 8), HAIR, coat, None)
roots, ends = [], []
for i in range(11):
    x = (i - 5) * 0.0085
    roots.append(Vector((x * 0.6, -0.875, 1.822)))
    hit = surface.ray_cast(Vector((x * 1.5, -1.5, 1.655 + 0.008 * abs(i - 5) + 0.018 * (i % 2))), Vector((0, 1, 0)))[0]
    ends.append(hit + Vector((0, -0.014, 0)))
locks("forelock", roots, ends, 0.015, "head", 2)

for i in range(22):
    a = math.tau * i / 22 * 3.0
    r = 0.012 + 0.05 * (i / 22)
    spread = noise.noise(Vector((i * 2.3, 7, 0)))
    end = Vector((math.cos(a) * r * 1.5, 0.93 + math.sin(a) * r + 0.06 * spread, 0.42 + 0.12 * noise.noise(Vector((i * 1.1, 9, 0)))))
    path = [(math.cos(a) * 0.016, 0.715, 1.30 + math.sin(a) * 0.016),
            (math.cos(a) * 0.030, 0.855 + math.sin(a) * 0.02, 1.285),
            (math.cos(a) * r, 0.945 + math.sin(a) * r * 0.8, 1.10),
            (end.x * 1.1, end.y + 0.02, (1.10 + end.z) / 2),
            tuple(end)]
    piece(tube("tail", path, [0.030, 0.036, 0.031, 0.019, 0.002], 5), lambda p, i=i: tuple(v * (1 + 0.5 * noise.noise(p * 30 + Vector((i, 0, 0)))) for v in HAIR), coat, "tail")


# ---------------------------------------------------------------- tack
def wrap(name, ys, angles, centre, lift, colour, mat, bone, thick=0.0):
    """a sheet laid on the body: rays outward from the spine line, `angles` measured from straight up"""
    verts, faces = [], []
    for y in ys:
        c = Vector(centre(y))
        for a in angles:
            d = Vector((math.sin(a), 0, math.cos(a)))
            hit = surface.ray_cast(c + d * 0.8, -d)[0]
            verts.append((hit if hit else c) + d * lift)
    n = len(angles)
    for i in range(len(ys) - 1):
        for k in range(n - 1):
            a = i * n + k
            faces.append((a, a + 1, a + n + 1, a + n))
    o = obj(name, verts, faces)
    if thick:
        modify(o, "SOLIDIFY", thickness=thick, offset=0)
    return piece(o, colour, mat, bone)


def span(a, b, n):
    return [a + (b - a) * i / (n - 1) for i in range(n)]


spine = lambda y: (0, y, 1.08)
CY0, CY1, CA = -0.31, 0.33, 2.02
wrap("cloth", span(CY0, CY1, 17), span(-CA, CA, 29), spine, 0.014, CLOTH, tack, "body")
for ys in (span(CY0 - 0.004, CY0 + 0.034, 3), span(CY1 - 0.034, CY1 + 0.004, 3)):
    wrap("hem", ys, span(-CA, CA, 29), spine, 0.019, GOLD, tack, "body")
for a, b in ((-CA - 0.012, -CA + 0.11), (CA - 0.11, CA + 0.012)):
    wrap("hem", span(CY0, CY1, 17), span(a, b, 3), spine, 0.019, GOLD, tack, "body")
for a, b in ((-1.70, -1.63), (1.63, 1.70)):
    wrap("line", span(CY0 + 0.07, CY1 - 0.07, 13), span(a, b, 2), spine, 0.019, GOLD, tack, "body")
wrap("girth", span(-0.205, -0.140, 3), span(-math.pi, math.pi, 49), spine, 0.017, STRAP, tack, "body")
for s in (-1, 1):
    path = []
    for y, z in ((-0.30, 1.16), (-0.42, 1.09), (-0.54, 1.02), (-0.63, 0.99)):
        hit = surface.ray_cast(Vector((s * 0.8, y, z)), Vector((-s, 0, 0)))[0]
        path.append(hit + Vector((s * 0.012, 0, 0)) if hit else Vector((s * 0.12, y, z)))
    front = surface.ray_cast(Vector((0, -1.5, 0.975)), Vector((0, 1, 0)))[0]
    path.append(front + Vector((0, -0.012, 0)))
    piece(tube("breast", path, 0.012, 6), STRAP, tack, None)
piece(blob("boss", tuple(surface.ray_cast(Vector((0, -1.5, 0.975)), Vector((0, 1, 0)))[0] + Vector((0, -0.016, 0))), (0.030, 0.016, 0.030), 2), GOLD, tack, None)

# the saddle: a deep seat between a raised pommel and cantle
def saddle():
    prof = [(-0.215, 1.455, .070), (-0.185, 1.500, .085), (-0.145, 1.462, .125), (-0.07, 1.425, .150), (0.05, 1.418, .162),
            (0.14, 1.440, .160), (0.195, 1.505, .140), (0.225, 1.495, .105)]
    n = 17
    verts, faces = [], []
    for y, z, w in prof:
        for k in range(n):
            u = k / (n - 1) * 2 - 1
            d = Vector((math.sin(u * 0.85), 0, math.cos(u * 0.85)))
            under = surface.ray_cast(Vector((0, y, 1.08)) + d * 0.8, -d)[0] + d * 0.022
            x = u * w
            top = z - (abs(u) ** 2.2) * (z - 1.335)
            hit = surface.ray_cast(Vector((x, y, 2.0)), Vector((0, 0, -1)))[0]
            floor = (hit.z if hit else under.z) + 0.026
            verts.append(Vector((x, y, max(top, floor))))
    for i in range(len(prof) - 1):
        for k in range(n - 1):
            a = i * n + k
            faces.append((a, a + 1, a + n + 1, a + n))
    o = obj("saddle", verts, faces)
    modify(o, "SOLIDIFY", thickness=0.028, offset=0)
    piece(o, LEATHER, tack, "body")
    for i in (0, len(prof) - 1):
        piece(tube("saddle_edge", verts[i * n:(i + 1) * n], 0.017, 7), GOLD if i == 0 else LEATHER, tack, "body")
    piece(blob("horn", (0, -0.19, 1.528), (0.024, 0.024, 0.026), 2), GOLD, tack, "body")


saddle()


# stirrups: a leather down each side to an iron the rider's ball of the foot stands in (src/game/rider.ts)
for s in (-1, 1):
    tread = Vector((s * 0.305, -0.195, 0.815))
    top = surface.ray_cast(Vector((s * 0.8, -0.10, 1.25)), Vector((-s, 0, 0)))[0] + Vector((s * 0.028, 0, 0))
    eye = tread + Vector((0, 0, 0.115))
    mid = surface.ray_cast(Vector((s * 0.8, -0.145, 1.10)), Vector((-s, 0, 0)))[0] + Vector((s * 0.030, 0, 0))
    piece(tube("leather", [top, top.lerp(mid, 0.5) + Vector((s * 0.012, 0, 0)), mid, mid.lerp(eye, 0.5), eye], 0.010, 5), STRAP, tack, "body")
    loop = [eye, tread + Vector((-0.062, 0, 0.012)), tread + Vector((-0.060, 0, -0.012)), tread + Vector((0.060, 0, -0.012)), tread + Vector((0.062, 0, 0.012)), eye]
    piece(tube("iron", loop, 0.0085, 6), GOLD, tack, "body")

# bridle: noseband, browband, cheek straps and the reins back to the saddle
def band(name, c, axis, lift, r, colour, bone, a0=-math.pi, a1=math.pi, n=33):
    c, axis = Vector(c), Vector(axis).normalized()
    v = axis.cross(X).normalized()
    if v.z < 0:
        v = -v
    path = []
    for i in range(n):
        a = a0 + (a1 - a0) * i / (n - 1)
        d = v * math.cos(a) + X * math.sin(a)
        hit = surface.ray_cast(c + d * 0.3, -d)[0]
        path.append((hit if hit else c) + d * lift)
    piece(tube(name, path, r, 6), colour, tack, bone)


band("nose", (0, -1.135, 1.482), (0, -0.67, -0.74), 0.007, 0.009, STRAP, "head")
band("brow", (0, -0.915, 1.725), (0, -0.67, -0.74), 0.007, 0.008, CLOTH, "head", -1.75, 1.75, 19)
for s in (-1, 1):
    path = []
    for y, z in ((-0.875, 1.755), (-0.935, 1.685), (-1.02, 1.590), (-1.095, 1.515), (-1.17, 1.440)):
        hit = surface.ray_cast(Vector((s * 0.5, y, z)), Vector((-s, 0, 0)))[0]
        path.append(hit + Vector((s * 0.008, 0, 0)))
    piece(tube("cheek", path, 0.008, 6), STRAP, tack, "head")
    ring = path[-1] + Vector((s * 0.006, 0, -0.004))
    loop = [ring + Vector((0, math.cos(a) * 0.021, math.sin(a) * 0.021)) for a in span(0, math.tau, 15)]
    piece(tube("bit", loop, 0.0055, 6), GOLD, tack, "head")
    # the reins are drawn by the game (horse.ts), from here to the saddle horn or the rider's hands
    BONES["bit_" + ("l" if s > 0 else "r")] = (tuple(ring + Vector((s * 0.004, 0.018, 0))), tuple(ring + Vector((s * 0.004, 0.018, 0.04))), 0.01, "head")

# ---------------------------------------------------------------- skeleton
for s, side in ((1, "l"), (-1, "r")):
    BONES["ear_" + side] = ((s * 0.052, -0.872, 1.775), (s * 0.080, -0.884, 1.900), 0.025, "head")
    x = s * 0.145
    BONES["leg_f" + side] = ((x, -0.43, 1.04), (x, -0.445, 0.50), 0.075, "body")
    BONES["low_f" + side] = ((x, -0.445, 0.50), (x, -0.452, 0.165), 0.045, "leg_f" + side)
    BONES["foot_f" + side] = ((x, -0.452, 0.165), (x, -0.495, 0.02), 0.045, "low_f" + side)
    BONES["leg_b" + side] = ((x, 0.44, 1.10), (x, 0.66, 0.55), 0.095, "body")
    BONES["low_b" + side] = ((x, 0.66, 0.55), (x, 0.615, 0.170), 0.047, "leg_b" + side)
    BONES["foot_b" + side] = ((x, 0.615, 0.170), (x, 0.575, 0.02), 0.047, "low_b" + side)

arm = bpy.data.objects.new("kuda", bpy.data.armatures.new("kuda"))
bpy.context.scene.collection.objects.link(arm)
activate(arm)
bpy.ops.object.mode_set(mode="EDIT")
for name, (h, t, _, parent) in BONES.items():
    eb = arm.data.edit_bones.new(name)
    eb.head, eb.tail = h, t
    if parent:
        eb.parent = arm.data.edit_bones[parent]
bpy.ops.object.mode_set(mode="OBJECT")


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def chain(p, tag, side):
    """down a leg: shares between the upper, lower and foot bones by height"""
    knee = 0.50 if tag == "f" else 0.55
    low = 1 - smooth(knee - 0.055, knee + 0.055, p.z)
    foot = 1 - smooth(0.13, 0.20, p.z)
    return {"leg_" + tag + side: 1 - low, "low_" + tag + side: low * (1 - foot), "foot_" + tag + side: low * foot}


def weights(p):
    w = {"body": 1.0}
    side = "l" if p.x > 0 else "r"
    # legs take over below the belly and, higher up, the muscle round the top of each
    for tag, y0, reach, top in (("f", -0.44, 0.17, 1.14), ("b", 0.52, 0.25, 1.20)):
        if abs(p.y - y0) < reach + 0.12:
            near = 1 - smooth(reach - 0.06, reach + 0.12, abs(p.y - y0))
            low = 1 - smooth(0.74, top, p.z)
            share = low * near * (smooth(0.02, 0.11, abs(p.x)) if p.z > 0.8 else 1)
            if share > 0:
                w["body"] = 1 - share
                for k, v in chain(p, tag, side).items():
                    w[k] = v * share
                return w
    # the neck from the shoulders up, the head from the poll forward
    along = (p - Vector((0, -0.50, 1.18))).dot(Vector((0, -0.605, 0.796)))
    if p.y < -0.30 and p.z > 1.0:
        n = smooth(-0.16, 0.34, along) * smooth(0.94, 1.22, p.z) * (1 - smooth(-0.44, -0.31, p.y))
        u = smooth(0.12, 0.52, along)
        h = smooth(-0.115, 0.085, (p - Vector((0, -0.89, 1.70))).dot(Vector((0, -0.74, -0.67))) + max(0, p.z - 1.74) * 0.9) if along > 0.45 else 0
        w = {"body": 1 - n, "neck": n * (1 - h) * (1 - u), "neck2": n * (1 - h) * u, "head": n * h}
    return w


def soften(me, rounds):
    """the skin's weights, evened out between neighbours so it bends without folding; the legs below the elbow stay crisp"""
    w = [weights(v.co) for v in me.vertices]
    near = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        near[a].append(b)
        near[b].append(a)
    for _ in range(rounds):
        new = []
        for i, v in enumerate(me.vertices):
            k = 0.6 * smooth(0.70, 0.86, v.co.z) * (1 - smooth(1.55, 1.68, v.co.z))
            # under the saddle cloth the skin stays with the body, or it would come through
            if v.co.z > 1.0:
                k *= smooth(0.0, 0.08, max(-0.31 - v.co.y, v.co.y - 0.34))
            if k <= 0 or not near[i]:
                new.append(w[i])
                continue
            m = {n: val * (1 - k) for n, val in w[i].items()}
            for j in near[i]:
                for n, val in w[j].items():
                    m[n] = m.get(n, 0) + val * k / len(near[i])
            new.append(m)
        w = new
    return w


skin = soften(body.data, 14)
under = KDTree(len(body.data.vertices))
for v in body.data.vertices:
    under.insert(v.co, v.index)
under.balance()


def bind(o, bone):
    groups = {n: o.vertex_groups.new(name=n) for n in BONES}
    for v in o.data.vertices:
        if bone is None:
            w = skin[v.index] if o == body else skin[under.find(v.co)[1]]
        elif bone == "tail":
            k = smooth(0.73, 0.86, v.co.y)
            w = {"tail": k, "body": 1 - k}
        else:
            w = {bone: 1.0}
        for k, val in w.items():
            if val > 0.001:
                groups[k].add([v.index], val, "REPLACE")


bind(body, None)
for o, bone in pieces:
    bind(o, bone)
mesh = join([body] + [o for o, _ in pieces], "kuda_mesh")
mesh.parent = arm
mesh.modifiers.new("arm", "ARMATURE").object = arm

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animations=False, export_yup=True)
print("TRIS", sum(len(p.vertices) - 2 for p in mesh.data.polygons))
