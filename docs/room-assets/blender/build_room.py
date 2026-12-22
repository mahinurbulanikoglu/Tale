"""My Library odası: iki katlı gece kütüphanesi.

Çalıştırma (repo kökünde):
  "D:/Blender Foundation/Blender5.3/blender.exe" -b --factory-startup -P docs/room-assets/blender/build_room.py -- <çıktı_adı> [main|left] [norender]

Ölçüler metre. x sağa, y derinliğe (arka duvar y=3.5), z yukarı. Oda 10 x 7 x 5.8 m, önü açık.
Sahnedeki her model CC0 (Quaternius) ya da bu script'te üretiliyor.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, ".."))
PACKS = os.path.join(ASSETS, "packs")
MEGAKIT = os.path.join(PACKS, "Fantasy Props MegaKit[Standard]", "Exports", "glTF")
UBC = os.path.join(PACKS, "Universal Base Characters[Standard]", "Universal Base Characters[Standard]")
FEMALE = os.path.join(UBC, "Base Characters", "Godot - UE", "Superhero_Female_FullBody.gltf")
HAIR = os.path.join(UBC, "Hairstyles", "Rigged to Head Bone", "glTF (Godot -Unreal)", "Hair_Long.gltf")
UAL = os.path.join(PACKS, "Universal Animation Library[Standard]", "Universal Animation Library[Standard]", "Unreal-Godot", "UAL1_Standard.glb")
RENDERS = os.path.join(ASSETS, "renders")

ROOM_W, ROOM_D, ROOM_H = 10.0, 7.0, 5.8
HW, BACK_Y = ROOM_W / 2, ROOM_D / 2
FRONT_Y = -BACK_Y - 1.0
GALLERY_Z, GALLERY_T = 2.9, 0.2
GALLERY_EDGE_Y, GALLERY_EDGE_X = BACK_Y - 1.08, -HW + 1.12
BAY_DEPTH = 0.42
SLOT_W = 0.135

CAMERAS = {
    "main": ((0, -9.6, 2.55), (0, BACK_Y, 2.45), 24),
    "left": ((-0.4, -3.6, 1.75), (-3.9, 2.2, 1.0), 28),
}
CAMERA = "main"


# ---------------------------------------------------------------- yardımcılar
def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def ensure_nodes(idblock):
    if getattr(idblock, "node_tree", None) is None:
        idblock.use_nodes = True
    return idblock.node_tree


def collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def principled(m):
    nt = ensure_nodes(m)
    for n in nt.nodes:
        if n.type == "BSDF_PRINCIPLED":
            return nt, n
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None) or nt.nodes.new("ShaderNodeOutputMaterial")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(b.outputs["BSDF"], out.inputs["Surface"])
    return nt, b


MATS = {}


def mat(name, color, rough=0.7, emit=None, strength=0.0, metal=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    _, b = principled(m)
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = lin(emit)
        b.inputs["Emission Strength"].default_value = strength
    m.diffuse_color = lin(color)
    MATS[name] = m
    return m


def coords(nt, axes="xy"):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    com = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    idx = {"x": 0, "y": 1, "z": 2}
    nt.links.new(sep.outputs[idx[axes[0]]], com.inputs[0])
    nt.links.new(sep.outputs[idx[axes[1]]], com.inputs[1])
    return com.outputs[0]


def mat_noise(name, c1, c2, rough=0.7, scale=6.0, axes="xy"):
    if name in MATS:
        return MATS[name]
    m = mat(name, c1, rough)
    nt, b = principled(m)
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 3
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = lin(c1)
    ramp.color_ramp.elements[1].color = lin(c2)
    nt.links.new(coords(nt, axes), nz.inputs["Vector"])
    nt.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def mat_bricks(name, c1, c2, mortar, width, height, mortar_size, rough=0.75, axes="xy"):
    if name in MATS:
        return MATS[name]
    m = mat(name, c1, rough)
    nt, b = principled(m)
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.inputs["Color1"].default_value = lin(c1)
    br.inputs["Color2"].default_value = lin(c2)
    br.inputs["Mortar"].default_value = lin(mortar)
    br.inputs["Scale"].default_value = 1.0
    br.inputs["Mortar Size"].default_value = mortar_size
    br.inputs["Brick Width"].default_value = width
    br.inputs["Row Height"].default_value = height
    nt.links.new(coords(nt, axes), br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    return m


def mat_sky(name):
    m = bpy.data.materials.new(name)
    nt = ensure_nodes(m)
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -3.0
    mr.inputs["From Max"].default_value = 3.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = lin("#3c5a8c")
    ramp.color_ramp.elements[1].color = lin("#0a1230")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    nt.links.new(sep.outputs[2], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    em.inputs["Strength"].default_value = 1.2
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m


def to_object(name, bm, material, coll, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if isinstance(material, (list, tuple)):
        for m in material:
            me.materials.append(m)
    else:
        me.materials.append(material)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    o.location = loc
    o.rotation_euler = rot
    coll.objects.link(o)
    if parent:
        o.parent = parent
    return o


def bevel(o, width, segments=2):
    mod = o.modifiers.new("Bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    return o


def box(name, center, size, material, coll, bev=0.0, rot=(0, 0, 0), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = to_object(name, bm, material, coll, center, rot, parent)
    return bevel(o, bev) if bev else o


def span(name, x0, x1, y0, y1, z0, z1, material, coll, bev=0.0, parent=None):
    return box(name, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), material, coll, bev, parent=parent)


def cyl(name, center, r, depth, material, coll, seg=24, r2=None, rot=(0, 0, 0), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    return to_object(name, bm, material, coll, center, rot, parent)


def sphere(name, center, r, material, coll, scale=(1, 1, 1), seg=16, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return to_object(name, bm, material, coll, center, parent=parent, smooth=True)


def limb(name, p1, p2, thick, material, coll, parent=None, bev=True):
    p1, p2 = Vector(p1), Vector(p2)
    d = p2 - p1
    o = box(name, (p1 + p2) / 2, (thick, thick, d.length), material, coll, bev=thick * 0.3 if bev else 0, parent=parent)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return o


class Builder:
    """Çok sayıda küçük parçayı tek mesh'te toplar (korkuluk, oyma, raf parçaları)."""

    def __init__(self):
        self.bm = bmesh.new()

    def cube(self, center, size, rot=None):
        m = Matrix.Translation(center)
        if rot is not None:
            m = m @ rot.to_matrix().to_4x4()
        m = m @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
        bmesh.ops.create_cube(self.bm, size=1.0, matrix=m)

    def span(self, x0, x1, y0, y1, z0, z1):
        self.cube(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0))

    def cyl(self, center, r, depth, seg=10, r2=None, rot=None):
        m = Matrix.Translation(center)
        if rot is not None:
            m = m @ rot.to_matrix().to_4x4()
        bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                              radius2=r if r2 is None else r2, depth=depth, matrix=m)

    def segment(self, p1, p2, thick, depth):
        """İki nokta arasında (y,z düzleminde) çubuk; depth x yönünde."""
        p1, p2 = Vector(p1), Vector(p2)
        d = p2 - p1
        if d.length < 1e-6:
            return
        ang = math.atan2(d.z, d.y)
        self.cube(((p1.x + p2.x) / 2, (p1.y + p2.y) / 2, (p1.z + p2.z) / 2), (depth, d.length + thick * 0.6, thick),
                  Euler((ang, 0, 0)))

    def stroke(self, pts, thick, depth, closed=False):
        for a, b in zip(pts, pts[1:] + (pts[:1] if closed else [])):
            self.segment(a, b, thick, depth)

    def done(self, name, material, coll, parent=None, bev=0.0):
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        o = to_object(name, self.bm, material, coll, parent=parent)
        return bevel(o, bev) if bev else o


def prism(name, outline, axis, a0, a1, material, coll, parent=None):
    """2B dış hattı (u, v) verilen eksende a0..a1 arası kalınlıkla katı yapar."""
    bm = bmesh.new()

    def p(a, u, v):
        return (a, u, v) if axis == "x" else (u, a, v)

    f0 = [bm.verts.new(p(a0, u, v)) for u, v in outline]
    f1 = [bm.verts.new(p(a1, u, v)) for u, v in outline]
    bm.faces.new(f0)
    bm.faces.new(list(reversed(f1)))
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((f0[i], f0[j], f1[j], f1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return to_object(name, bm, material, coll, parent=parent)


def empty(name, loc, coll, size=0.05, rot=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "PLAIN_AXES"
    e.empty_display_size = size
    e.location = loc
    e.rotation_euler = rot
    coll.objects.link(e)
    if parent:
        e.parent = parent
    return e


def cutter(o, target):
    o.display_type = "WIRE"
    o.hide_render = True
    o.name = "Cut_" + o.name
    mod = target.modifiers.new(o.name, "BOOLEAN")
    mod.object = o
    mod.operation = "DIFFERENCE"
    return o


def import_gltf(path, coll):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    for o in list(new):
        if o.name.startswith("Icosphere"):
            new.remove(o)
            bpy.data.objects.remove(o, do_unlink=True)
            continue
        for c in list(o.users_collection):
            c.objects.unlink(o)
        coll.objects.link(o)
    return new


def megakit(name, loc, coll, rot_z=0.0, scale=1.0):
    new = import_gltf(os.path.join(MEGAKIT, name + ".gltf"), coll)
    top = [o for o in new if o.parent is None][0]
    top.location = loc
    top.rotation_euler = (0, 0, math.radians(rot_z))
    top.scale = (scale, scale, scale)
    return top


def point_light(name, loc, coll, energy, color="#ffb066", radius=0.1, shadow=True):
    ld = bpy.data.lights.new(name, "POINT")
    ld.energy = energy
    ld.color = lin(color)[:3]
    ld.shadow_soft_size = radius
    ld.use_shadow = shadow
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    coll.objects.link(o)
    return o


def area_light(name, loc, target, coll, energy, color="#ffffff", size=1.0):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = energy
    ld.color = lin(color)[:3]
    ld.size = size
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    coll.objects.link(o)
    return o


def flame(name, loc, coll, s=1.0):
    return cyl(name, loc, 0.012 * s, 0.045 * s, mat("M_Flame", "#ffcf7a", 1.0, "#ffb347", 25.0), coll, seg=8, r2=0.0)


def taper_candle(prefix, x, y, z, coll, h=0.2):
    brass = mat("M_Brass", "#b08a4a", 0.35, metal=0.9)
    wax = mat("M_Wax", "#efe6d6", 0.6)
    cyl(prefix + "_Holder", (x, y, z + 0.015), 0.045, 0.03, brass, coll, seg=14)
    cyl(prefix + "_Stem", (x, y, z + 0.06), 0.012, 0.07, brass, coll, seg=8)
    cyl(prefix + "_Cup", (x, y, z + 0.1), 0.025, 0.015, brass, coll, seg=12)
    cyl(prefix + "_Candle", (x, y, z + 0.11 + h / 2), 0.012, h, wax, coll, seg=10)
    flame(prefix + "_Flame", (x, y, z + 0.11 + h + 0.022), coll)


# ---------------------------------------------------------------- oda kabuğu
def build_shell(c):
    wall = mat_noise("M_Wall", "#273248", "#222b40", 0.9, 1.2, "yz")
    wall_back = mat_noise("M_WallBack", "#273248", "#222b40", 0.9, 1.2, "xz")
    floor = mat_bricks("M_Floor", "#5a3c26", "#4e3420", "#1e140c", 2.2, 0.22, 0.006, 0.6, "xy")
    ceiling = mat_bricks("M_Ceiling", "#33241a", "#2d2016", "#160e09", 2.4, 0.26, 0.008, 0.8, "xy")
    beam = mat_noise("M_Beam", "#3e2a1c", "#33231a", 0.8, 3.0, "xy")

    span("Floor", -HW - 0.3, HW + 0.4, FRONT_Y, BACK_Y + 0.3, -0.1, 0, floor, c)
    span("Ceiling", -HW - 0.3, HW + 0.4, FRONT_Y, BACK_Y + 0.3, ROOM_H, ROOM_H + 0.1, ceiling, c)
    span("Wall_Back", -HW - 0.3, HW + 0.4, BACK_Y, BACK_Y + 0.3, 0, ROOM_H, wall_back, c)
    span("Wall_Left", -HW - 0.3, -HW, FRONT_Y, BACK_Y, 0, ROOM_H, wall, c)
    right = span("Wall_Right", HW, HW + 0.4, FRONT_Y, BACK_Y, 0, ROOM_H, wall, c)

    b = Builder()
    for x in (-4.0, -2.0, 0.0, 2.0, 4.0):
        b.span(x - 0.11, x + 0.11, FRONT_Y, BACK_Y, ROOM_H - 0.26, ROOM_H)
    for y in (-2.5, 0.0, 2.5):
        b.span(-HW, HW, y - 0.08, y + 0.08, ROOM_H - 0.2, ROOM_H)
    b.done("Ceiling_Beams", beam, c, bev=0.01)
    span("Skirting_Left", -HW, -HW + 0.03, FRONT_Y, BACK_Y, 0, 0.12, beam, c)
    return right


# ---------------------------------------------------------------- kitaplık bölmeleri
def build_bay(name, loc, rot_z, width, height, rows, base_h, arch_h, coll, slot_coll, first_slot, wood, inner, door):
    """Tek kemerli kitaplık bölmesi. Yerel eksen: x genişlik, y duvara doğru (ön yüz y=0), z yukarı."""
    root = empty(name, loc, coll, 0.2, (0, 0, rot_z))
    w2, d = width / 2, BAY_DEPTH
    t = 0.035
    span(name + "_Back", -w2, w2, d - 0.02, d, 0, height, inner, coll, parent=root)
    span(name + "_SideL", -w2, -w2 + 0.04, 0, d, 0, height, wood, coll, 0.005, parent=root)
    span(name + "_SideR", w2 - 0.04, w2, 0, d, 0, height, wood, coll, 0.005, parent=root)
    z = 0.0
    if base_h > 0:
        span(name + "_Cabinet", -w2 + 0.04, w2 - 0.04, 0.02, d, 0, base_h, wood, coll, parent=root)
        b = Builder()
        for sx in (-1, 1):
            cx = sx * (w2 - 0.04) / 2
            b.span(cx - (w2 - 0.12) / 2, cx + (w2 - 0.12) / 2, -0.012, 0.02, 0.08, base_h - 0.06)
        b.done(name + "_Doors", door, coll, parent=root, bev=0.006)
        knob = mat("M_Brass", "#b08a4a", 0.35, metal=0.9)
        for sx in (-1, 1):
            sphere(f"{name}_Knob{sx}", (sx * 0.06, -0.02, base_h * 0.55), 0.015, knob, coll, seg=8, parent=root)
        span(name + "_Counter", -w2, w2, -0.03, d, base_h, base_h + 0.045, wood, coll, 0.008, parent=root)
        z = base_h + 0.045
    else:
        span(name + "_Bottom", -w2 + 0.04, w2 - 0.04, 0, d, 0, t, wood, coll, parent=root)
        z = t

    slots = []
    n = first_slot
    per_row = max(1, int((width - 0.12) / SLOT_W))
    sw = (width - 0.12) / per_row
    row_bottoms = []
    for rh in rows:
        row_bottoms.append(z)
        z += rh
        span(f"{name}_Shelf{len(row_bottoms)}", -w2 + 0.04, w2 - 0.04, 0, d, z, z + t, wood, coll, 0.004, parent=root)
        z += t
    spring = height - arch_h
    a, steps = w2 - 0.04, 14
    for sx in (-1, 1):
        pts = [(sx * a, spring), (sx * a, height), (0, height)]
        pts += [(sx * a * math.cos(math.pi / 2 * (1 - i / steps)), spring + arch_h * math.sin(math.pi / 2 * (1 - i / steps)))
                for i in range(steps + 1)]
        pts = pts[:3] + pts[4:]
        outline = pts if sx < 0 else list(reversed(pts))
        prism(f"{name}_Arch{sx}", outline, "y", -0.01, 0.03, wood, coll, parent=root)
    span(name + "_Top", -w2 - 0.03, w2 + 0.03, -0.04, d, height, height + 0.06, wood, coll, 0.008, parent=root)

    for ri, zb in enumerate(reversed(row_bottoms)):
        for si in range(per_row):
            e = empty(f"slot_{n:03d}", (-w2 + 0.06 + (si + 0.5) * sw, d / 2, zb), slot_coll, 0.03, parent=root)
            e["slot_width"] = round(sw, 4)
            e["row_height"] = round(rows[len(rows) - 1 - ri], 4)
            slots.append(e)
            n += 1
    return root, slots


def pilaster(name, x, y, z0, z1, coll, wood, axis="x"):
    b = Builder()
    if axis == "x":
        b.span(x - 0.1, x + 0.1, y, y + BAY_DEPTH + 0.02, z0, z1)
        b.span(x - 0.13, x + 0.13, y - 0.03, y + BAY_DEPTH, z1 - 0.12, z1)
        b.span(x - 0.13, x + 0.13, y - 0.03, y + BAY_DEPTH, z0, z0 + 0.14)
    else:
        b.span(x - BAY_DEPTH - 0.02, x, y - 0.1, y + 0.1, z0, z1)
        b.span(x - BAY_DEPTH, x + 0.03, y - 0.13, y + 0.13, z1 - 0.12, z1)
        b.span(x - BAY_DEPTH, x + 0.03, y - 0.13, y + 0.13, z0, z0 + 0.14)
    return b.done(name, wood, coll, bev=0.006)


def lantern(name, wall_pt, normal, z, coll, lights, energy=22, shadow=False):
    iron = mat("M_Iron", "#1e1a18", 0.5, metal=0.6)
    glass = mat("M_LanternGlass", "#ffe2a8", 0.3, "#ffbf66", 9.0)
    nx, ny = normal
    base = Vector((wall_pt[0], wall_pt[1], z))
    out = base + Vector((nx, ny, 0)) * 0.24
    b = Builder()
    b.cube(base + Vector((nx, ny, 0)) * 0.015, (0.03 if nx else 0.1, 0.1 if nx else 0.03, 0.16))
    b.cube((base + out) / 2 + Vector((0, 0, 0.06)), (abs(nx) * 0.24 + 0.02, abs(ny) * 0.24 + 0.02, 0.02))
    b.cube(out + Vector((0, 0, 0.0)), (0.13, 0.13, 0.015))
    b.cube(out + Vector((0, 0, 0.2)), (0.14, 0.14, 0.015))
    for dx in (-0.055, 0.055):
        for dy in (-0.055, 0.055):
            b.cube(out + Vector((dx, dy, 0.1)), (0.012, 0.012, 0.2))
    b.cyl(out + Vector((0, 0, 0.25)), 0.1, 0.09, seg=4, r2=0.0, rot=Euler((0, 0, math.pi / 4)))
    b.done(name, iron, coll)
    box(name + "_Glass", out + Vector((0, 0, 0.1)), (0.1, 0.1, 0.18), glass, coll)
    point_light("L_" + name, out + Vector((nx, ny, 0)) * 0.12 + Vector((0, 0, 0.1)), lights, energy, "#ffb066", 0.06, shadow)


def build_library(c, slots_c, lights):
    wood = mat_noise("M_ShelfWood", "#4a3222", "#3f2a1c", 0.65, 5.0)
    inner = mat_noise("M_ShelfBack", "#2a1d14", "#241810", 0.85, 5.0, "xz")
    door = mat_noise("M_Door", "#543a27", "#4a3222", 0.55, 5.0, "xz")
    slots = []
    lower_rows = [0.42, 0.42, 0.42]
    upper_rows = [0.42, 0.42, 0.42, 0.42]
    front = BACK_Y - BAY_DEPTH

    # Alt kat, arka duvar: şöminenin iki yanında ikişer bölme
    for i, (x0, x1) in enumerate(((-4.9, -3.15), (-2.95, -1.3), (1.3, 2.95), (3.15, 4.9))):
        _, s = build_bay(f"Bay_Lower{i}", ((x0 + x1) / 2, front, 0), 0, x1 - x0, 2.62, lower_rows, 0.86, 0.38, c, slots_c,
                         len(slots), wood, inner, door)
        slots += s
    for x in (-5.0, -3.05, -1.2, 1.2, 3.05, 5.0):
        pilaster(f"Pilaster_Lower{x:+.2f}", x, front - 0.03, 0, GALLERY_Z - GALLERY_T, c, wood)
    for x in (-3.05, 3.05):
        lantern(f"Lantern_Lower{x:+.1f}", (x, front - 0.04), (0, -1), 2.05, c, lights)

    # Alt kat, sol duvar
    left_front = -HW + BAY_DEPTH
    for i, (y0, y1) in enumerate(((0.55, 2.3), (-1.4, 0.35))):
        _, s = build_bay(f"Bay_LeftLower{i}", (left_front, (y0 + y1) / 2, 0), math.radians(90), y1 - y0, 2.62, lower_rows, 0.86,
                         0.38, c, slots_c, len(slots), wood, inner, door)
        slots += s
    for y in (2.45, 0.45, -1.5):
        pilaster(f"Pilaster_LeftLower{y:+.2f}", left_front + 0.03, y, 0, GALLERY_Z - GALLERY_T, c, wood, axis="y")
    lantern("Lantern_LeftLower", (left_front + 0.04, 0.45), (1, 0), 2.05, c, lights)

    # Galeri katı, arka duvar: beş bölme
    gz = GALLERY_Z
    xs = [-4.95 + i * 1.98 for i in range(6)]
    for i in range(5):
        x0, x1 = xs[i] + 0.11, xs[i + 1] - 0.11
        _, s = build_bay(f"Bay_Upper{i}", ((x0 + x1) / 2, front, gz), 0, x1 - x0, 2.3, upper_rows, 0, 0.5, c, slots_c,
                         len(slots), wood, inner, door)
        slots += s
    for i, x in enumerate(xs):
        pilaster(f"Pilaster_Upper{i}", max(-4.9, min(4.9, x)), front - 0.03, gz, gz + 2.42, c, wood)
        if 0 < i < 5:
            lantern(f"Lantern_Upper{i}", (x, front - 0.04), (0, -1), gz + 1.6, c, lights, 14)

    # Galeri katı, sol duvar
    for i, (y0, y1) in enumerate(((0.55, 2.3), (-1.4, 0.35))):
        _, s = build_bay(f"Bay_LeftUpper{i}", (left_front, (y0 + y1) / 2, gz), math.radians(90), y1 - y0, 2.3, upper_rows, 0, 0.5,
                         c, slots_c, len(slots), wood, inner, door)
        slots += s
    for y in (2.45, 0.45, -1.5):
        pilaster(f"Pilaster_LeftUpper{y:+.2f}", left_front + 0.03, y, gz, gz + 2.42, c, wood, axis="y")
    lantern("Lantern_LeftUpper", (left_front + 0.04, 0.45), (1, 0), gz + 1.6, c, lights, 14)
    return slots


def build_gallery(c):
    wood = mat_noise("M_GalleryWood", "#46301f", "#3b281a", 0.65, 4.0)
    floor = mat_bricks("M_GalleryFloor", "#4e3422", "#45301f", "#1e140c", 2.2, 0.2, 0.006, 0.6, "xy")
    ey, ex = GALLERY_EDGE_Y, GALLERY_EDGE_X
    z0, z1 = GALLERY_Z - GALLERY_T, GALLERY_Z
    span("Gallery_FloorBack", -HW, HW, ey, BACK_Y, z0, z1, floor, c)
    span("Gallery_FloorLeft", -HW, ex, FRONT_Y, ey, z0, z1, floor, c)
    b = Builder()
    b.span(ex - 0.05, HW, ey - 0.06, ey, z0 - 0.12, z1 + 0.04)
    b.span(ex - 0.06, ex, FRONT_Y, ey, z0 - 0.12, z1 + 0.04)
    for x in [ex + 0.4 + i * 0.75 for i in range(13)]:
        if x < HW - 0.2:
            b.span(x - 0.05, x + 0.05, ey, BACK_Y - BAY_DEPTH - 0.05, z0 - 0.35, z0)
    rail_h, top = 0.95, z1 + 0.95
    b.span(ex - 0.04, HW, ey - 0.05, ey + 0.05, top - 0.06, top)
    b.span(ex - 0.05, ex + 0.05, FRONT_Y, ey + 0.05, top - 0.06, top)
    b.span(ex - 0.03, HW, ey - 0.03, ey + 0.03, z1 + 0.05, z1 + 0.1)
    b.span(ex - 0.03, ex + 0.03, FRONT_Y, ey, z1 + 0.05, z1 + 0.1)
    x = ex + 0.18
    while x < HW - 0.05:
        b.cyl((x, ey, z1 + 0.05 + (rail_h - 0.11) / 2), 0.022, rail_h - 0.11, seg=8)
        x += 0.19
    y = ey - 0.18
    while y > FRONT_Y + 0.1:
        b.cyl((ex, y, z1 + 0.05 + (rail_h - 0.11) / 2), 0.022, rail_h - 0.11, seg=8)
        y -= 0.19
    for px, py in ((ex, ey), (ex + 3.95, ey), (ex + 7.9, ey), (ex, ey - 3.0)):
        b.span(px - 0.07, px + 0.07, py - 0.07, py + 0.07, z1, top + 0.08)
    b.done("Gallery_Railing", wood, c, bev=0.004)
    span("Gallery_Post", ex - 0.09, ex + 0.09, ey - 0.09, ey + 0.09, 0, z1, wood, c, 0.01)


# ---------------------------------------------------------------- şömine
def build_fireplace(c, lights):
    stone = mat_bricks("M_Stone", "#6c6762", "#5f5a55", "#34312d", 0.36, 0.16, 0.012, 0.85, "xz")
    arch_stone = mat_noise("M_ArchStone", "#77716a", "#6a645e", 0.85, 6.0)
    soot = mat("M_Soot", "#120d0b", 1.0)
    wood = mat_noise("M_Surround", "#5a3d28", "#4d3322", 0.55, 5.0)
    yb = BACK_Y - 0.6
    breast = span("Fireplace_Breast", -1.1, 1.1, yb, BACK_Y, 0, GALLERY_Z - GALLERY_T, stone, c)
    cutter(span("Firebox", -0.5, 0.5, yb - 0.1, yb + 0.42, -0.1, 0.55, soot, c), breast)
    cutter(cyl("FireArch", (0, yb + 0.16, 0.55), 0.5, 0.52, soot, c, seg=32, rot=(math.radians(90), 0, 0)), breast)
    span("Firebox_Back", -0.5, 0.5, yb + 0.4, yb + 0.42, 0, 1.06, soot, c)
    span("Firebox_SideL", -0.5, -0.48, yb, yb + 0.42, 0, 0.55, soot, c)
    span("Firebox_SideR", 0.48, 0.5, yb, yb + 0.42, 0, 0.55, soot, c)
    span("Firebox_Floor", -0.5, 0.5, yb, yb + 0.42, 0, 0.01, soot, c)

    b = Builder()
    seg = 13
    for i in range(seg):
        a0, a1 = math.pi * i / seg, math.pi * (i + 1) / seg
        am = (a0 + a1) / 2
        p = Vector((0, yb - 0.04, 0.55)) + Vector((0.6 * math.cos(am), 0, 0.6 * math.sin(am)))
        b.cube(p, (0.2, 0.08, 0.13), Euler((0, -(am - math.pi / 2), 0)))
    for sx in (-1, 1):
        for zz in (0.08, 0.26, 0.44):
            b.cube((sx * 0.6, yb - 0.04, zz), (0.2, 0.08, 0.17))
    b.done("Fireplace_ArchStones", arch_stone, c, bev=0.01)

    s = Builder()
    for sx in (-1, 1):
        s.span(sx * 0.82 - 0.12, sx * 0.82 + 0.12, yb - 0.12, yb, 0, 1.3)
        s.span(sx * 0.82 - 0.15, sx * 0.82 + 0.15, yb - 0.15, yb, 0, 0.12)
    s.span(-1.0, 1.0, yb - 0.12, yb, 1.06, 1.36)
    s.span(-1.18, 1.18, yb - 0.24, yb, 1.36, 1.43)
    s.span(-1.1, 1.1, yb - 0.17, yb, 1.43, 1.47)
    s.done("Fireplace_Surround", wood, c, bev=0.008)
    carve = mat_noise("M_Carving", "#6a4a30", "#5a3d28", 0.5, 8.0)
    k = Builder()
    for i in range(9):
        k.cube((-0.72 + i * 0.18, yb - 0.13, 1.21), (0.1, 0.02, 0.12), Euler((0, math.pi / 4, 0)))
    k.done("Fireplace_Carving", carve, c)
    span("Hearth", -1.2, 1.2, yb - 0.5, yb + 0.02, 0, 0.05, arch_stone, c, 0.01)

    log = mat_noise("M_Log", "#3a2416", "#2a190f", 0.9, 10.0)
    for i, (x, a) in enumerate(((-0.14, 20), (0.12, -25), (0.0, 90))):
        cyl(f"Fire_Log{i}", (x, yb + 0.2, 0.08 + (0.07 if i == 2 else 0)), 0.055, 0.48, log, c, seg=10,
            rot=(0, math.radians(90), math.radians(a)))
    fire = mat("M_Fire", "#ff7a2a", 1.0, "#ff6a1a", 18.0)
    core = mat("M_FireCore", "#ffd27a", 1.0, "#ffc35a", 25.0)
    for i, (x, h, r, m) in enumerate(((-0.12, 0.34, 0.1, fire), (0.1, 0.28, 0.09, fire), (0.0, 0.42, 0.08, core), (0.18, 0.2, 0.05, core))):
        cyl(f"Fire_Flame{i}", (x, yb + 0.2, 0.14 + h / 2), r, h, m, c, seg=8, r2=0.0)
    point_light("L_Fire", (0, yb + 0.02, 0.45), lights, 320, "#ff8a3a", 0.25)
    point_light("L_FireGlow", (0, yb - 0.8, 0.4), lights, 90, "#ff9a50", 0.6, shadow=False)

    for i, x in enumerate((-0.35, 0.0, 0.35)):
        taper_candle(f"Mantel_Candle{i}", x, yb - 0.12, 1.47, c, 0.2 if i != 1 else 0.26)
    point_light("L_Mantel", (0, yb - 0.35, 1.95), lights, 18, "#ffb066", 0.1, shadow=False)

    plaque = mat_noise("M_Plaque", "#3e2818", "#34221a", 0.5, 6.0)
    box("Goal_Plaque", (0, yb - 0.02, 2.05), (0.74, 0.04, 0.3), plaque, c, 0.01)
    gold = mat("M_GoalText", "#e8c48c", 0.4, "#e8c48c", 0.6)
    for name, body, size, z in (("Goal_Year", "2026", 0.07, 2.12), ("Goal_Count", "12 / 50", 0.1, 1.98)):
        cu = bpy.data.curves.new(name, "FONT")
        cu.body = body
        cu.size = size
        cu.align_x = "CENTER"
        cu.extrude = 0.004
        o = bpy.data.objects.new(name, cu)
        o.data.materials.append(gold)
        o.location = (0, yb - 0.045, z)
        o.rotation_euler = (math.radians(90), 0, 0)
        c.objects.link(o)
    empty("goal_text", (0, yb - 0.05, 2.05), c, 0.1)

    wicker = mat_noise("M_Wicker", "#8a6a40", "#6e5230", 0.9, 30.0, "xz")
    cyl("LogBasket", (1.55, yb - 0.25, 0.16), 0.22, 0.32, wicker, c, seg=16, r2=0.25)
    for i, (dx, dy, a) in enumerate(((-0.06, 0.02, 10), (0.06, -0.03, -8), (0.0, 0.07, 4))):
        cyl(f"LogBasket_Log{i}", (1.55 + dx, yb - 0.25 + dy, 0.36), 0.04, 0.38, log, c, seg=8, rot=(math.radians(a), math.radians(70), 0))


# ---------------------------------------------------------------- pencere duvarı
def lancet_outline(yc, w, z0, zs, steps=12):
    r = w
    pts = [(yc - w / 2, z0), (yc + w / 2, z0)]
    for i in range(steps + 1):
        a = math.radians(0 + 60 * i / steps)
        pts.append((yc - w / 2 + r * math.cos(a), zs + r * math.sin(a)))
    for i in range(1, steps + 1):
        a = math.radians(120 + 60 * i / steps)
        pts.append((yc + w / 2 + r * math.cos(a), zs + r * math.sin(a)))
    return pts


def build_windows(c, right_wall, lights):
    stone = mat_noise("M_Tracery", "#5f6470", "#545966", 0.8, 6.0, "yz")
    sill = mat_noise("M_GalleryWood", "#46301f", "#3b281a", 0.65, 4.0)
    z0, zs = 0.75, 3.95
    lancets = []
    y0, y1, gap = -2.95, 3.25, 0.28
    w = (y1 - y0 - 4 * gap) / 3
    for i in range(3):
        yc = y0 + gap + w / 2 + i * (w + gap)
        lancets.append(yc)
        cutter(prism(f"Lancet{i}", lancet_outline(yc, w, z0, zs), "x", HW - 0.1, HW + 0.5, stone, c), right_wall)
        b = Builder()
        x0, x1 = HW + 0.12, HW + 0.24
        to3 = lambda pts: [(HW + 0.18, y, z) for y, z in pts]
        outline = to3(lancet_outline(yc, w, z0, zs, 10))
        b.stroke(outline[1:] + outline[:1], 0.08, 0.14)
        b.segment((HW + 0.18, yc, z0), (HW + 0.18, yc, zs + 0.15), 0.07, 0.12)
        for sy in (-1, 1):
            sub = lancet_outline(yc + sy * w / 4, w / 2, zs - 0.2, zs - 0.2, 8)
            b.stroke(to3(sub[2:]), 0.06, 0.12)
        rc = Vector((HW + 0.18, yc, zs + 0.62))
        for k in range(4):
            a = math.pi / 2 * k
            cc = rc + Vector((0, math.cos(a) * 0.15, math.sin(a) * 0.15))
            ring = [(HW + 0.18, cc.y + 0.13 * math.cos(t * math.pi / 6), cc.z + 0.13 * math.sin(t * math.pi / 6)) for t in range(12)]
            b.stroke(ring, 0.045, 0.1, closed=True)
        for zz in (1.95, 3.0):
            b.segment((HW + 0.18, yc - w / 2, zz), (HW + 0.18, yc + w / 2, zz), 0.04, 0.08)
        b.done(f"Window_Tracery{i}", stone, c)
        span(f"Window_Sill{i}", HW - 0.12, HW + 0.3, yc - w / 2 - 0.05, yc + w / 2 + 0.05, z0 - 0.06, z0, stone, c, 0.01)
        area_light(f"L_Moon{i}", (HW + 1.6, yc, 3.6), (HW - 2.0, yc - 0.6, 0.0), lights, 160, "#9fb4ff", 1.2)
    for i, yy in enumerate([y0 + gap / 2] + [y0 + gap + w + gap / 2 + j * (w + gap) for j in range(2)] + [y1 - gap / 2]):
        cyl(f"Window_Column{i}", (HW - 0.06, yy, (z0 + zs + 0.6) / 2), 0.08, zs + 0.6 - z0, stone, c, seg=12)

    rail = Builder()
    rx, top = HW - 0.32, 1.0
    rail.span(rx - 0.05, rx + 0.05, FRONT_Y, BACK_Y - BAY_DEPTH, top - 0.06, top)
    rail.span(rx - 0.03, rx + 0.03, FRONT_Y, BACK_Y - BAY_DEPTH, 0.06, 0.12)
    y = FRONT_Y + 0.1
    while y < BACK_Y - BAY_DEPTH - 0.05:
        rail.cyl((rx, y, 0.12 + (top - 0.18) / 2), 0.022, top - 0.18, seg=8)
        y += 0.19
    rail.done("Window_Railing", sill, c, bev=0.004)

    view = box("WindowView", (HW + 2.2, 0.15, 3.0), (0.01, 9.0, 6.2), mat_sky("M_WindowView"), c)
    moon = mat("M_Moon", "#f3e3b0", 1.0, "#f3e3b0", 4.0)
    sphere("WindowView_Moon", (HW + 2.15, 1.3, 4.3), 0.22, moon, c, scale=(0.2, 1, 1))
    hills = mat("M_Hills", "#0b1222", 1.0)
    for i, (yy, h, rr) in enumerate(((-2.0, 1.4, 1.4), (-0.4, 2.0, 1.6), (1.4, 1.5, 1.3), (2.9, 1.9, 1.5))):
        cyl(f"WindowView_Hill{i}", (HW + 2.15, yy, 0.6 + h / 2), rr, h, hills, c, seg=6, r2=0.0).scale = (0.05, 1, 1)
    star = mat("M_Star", "#ffffff", 1.0, "#ffffff", 6.0)
    rnd = random.Random(3)
    for i in range(40):
        sphere(f"WindowView_Star{i}", (HW + 2.15, rnd.uniform(-3, 3.3), rnd.uniform(3.0, 5.6)), 0.02, star, c, seg=6)
    return view


# ---------------------------------------------------------------- kahve ve pikap dolabı
def build_sideboard(c, lights):
    wood = mat_noise("M_Sideboard", "#5a3d28", "#4d3322", 0.55, 5.0)
    door = mat_noise("M_Door", "#543a27", "#4a3222", 0.55, 5.0, "xz")
    x0, x1, y0, y1, h = -4.55, -1.4, BACK_Y - BAY_DEPTH - 0.58, BACK_Y - BAY_DEPTH - 0.02, 0.9
    span("Sideboard_Body", x0 + 0.03, x1 - 0.03, y0 + 0.02, y1, 0.08, h - 0.04, wood, c)
    span("Sideboard_Top", x0 - 0.03, x1 + 0.03, y0 - 0.03, y1, h - 0.045, h, wood, c, 0.01)
    span("Sideboard_Plinth", x0 + 0.06, x1 - 0.06, y0 + 0.04, y1, 0, 0.08, wood, c)
    shelf_x = -2.9
    b = Builder()
    for xa, xb in ((x0 + 0.06, -3.75), (-3.7, shelf_x - 0.04)):
        b.span(xa, xb, y0 - 0.012, y0 + 0.02, 0.6, h - 0.08)
        b.span(xa, xb, y0 - 0.012, y0 + 0.02, 0.12, 0.56)
    b.done("Sideboard_Doors", door, c, bev=0.005)
    soot = mat("M_ShelfBack", "#2a1d14", 0.85)
    span("Sideboard_Open", shelf_x, x1 - 0.06, y0 - 0.005, y0 + 0.02, 0.1, h - 0.07, soot, c)
    span("Sideboard_OpenShelf", shelf_x, x1 - 0.06, y0 - 0.01, y1, 0.47, 0.5, wood, c)
    brass = mat("M_Brass", "#b08a4a", 0.35, metal=0.9)
    for i, xx in enumerate((-4.15, -3.35)):
        for zz in (0.75, 0.34):
            box(f"Sideboard_Pull{i}{zz}", (xx, y0 - 0.025, zz), (0.1, 0.015, 0.02), brass, c)
    sleeves = ["#24344d", "#7a2e2e", "#c9a27a", "#2f4a3a", "#5b3f6e", "#8a5a2a", "#1d1d22", "#a8793f"]
    for i in range(16):
        m = mat(f"M_Sleeve{i % len(sleeves)}", sleeves[i % len(sleeves)], 0.7)
        box(f"Record_{i:02d}", (shelf_x + 0.06 + i * 0.026, y0 + 0.2, 0.1 + 0.155 + (0.37 if i >= 8 else 0) - (0.0 if i < 8 else 0)),
            (0.012, 0.31, 0.31), m, c, rot=(0, math.radians(-6 if i % 3 == 0 else 0), 0))
    crate = mat_noise("M_Crate", "#7a5a38", "#6a4c2e", 0.8, 8.0)
    box("Record_Crate", (-1.85, y0 + 0.2, 0.67), (0.36, 0.33, 0.2), crate, c, 0.01)

    top = h
    build_espresso(c, (-4.2, y0 + 0.25, top))
    build_pourover(c, (-3.6, y0 + 0.2, top))
    cup = mat("M_Cup", "#efe6d6", 0.4)
    coffee = mat("M_Coffee", "#2a160c", 0.3)
    for i, (xx, yy) in enumerate(((-3.3, y0 + 0.15), (-3.15, y0 + 0.3))):
        cyl(f"Mug{i}", (xx, yy, top + 0.05), 0.04, 0.1, cup, c, seg=16)
        cyl(f"Mug{i}_Coffee", (xx, yy, top + 0.098), 0.035, 0.005, coffee, c, seg=16)
        limb(f"Mug{i}_Handle", (xx + 0.04, yy, top + 0.075), (xx + 0.06, yy, top + 0.03), 0.015, cup, c)
    vase = mat("M_Vase", "#c8bfae", 0.5)
    cyl("Vase", (-2.85, y0 + 0.25, top + 0.1), 0.05, 0.2, vase, c, seg=14, r2=0.03)
    stem = mat("M_DryFlower", "#9a7a4a", 0.9)
    for i, a in enumerate((-20, -5, 10, 25)):
        p2 = (-2.85 + math.sin(math.radians(a)) * 0.18, y0 + 0.25, top + 0.42)
        limb(f"Vase_Stem{i}", (-2.85, y0 + 0.25, top + 0.18), p2, 0.006, stem, c, bev=False)
        sphere(f"Vase_Bloom{i}", p2, 0.025, stem, c, seg=8)
    build_turntable(c, (-2.15, y0 + 0.28, top))
    point_light("L_Sideboard", (-3.2, y0 - 0.5, 1.9), lights, 20, "#ffb066", 0.3, shadow=False)


def build_espresso(c, base):
    x, y, z = base
    steel = mat("M_Steel", "#b9bcc0", 0.25, metal=0.9)
    dark = mat("M_EspressoDark", "#26221f", 0.4)
    box("Espresso_Body", (x, y, z + 0.2), (0.3, 0.3, 0.32), steel, c, 0.015)
    box("Espresso_Top", (x, y, z + 0.37), (0.3, 0.3, 0.02), dark, c, 0.005)
    box("Espresso_Tray", (x, y - 0.12, z + 0.025), (0.28, 0.14, 0.03), dark, c, 0.004)
    cyl("Espresso_Group", (x, y - 0.17, z + 0.27), 0.045, 0.05, steel, c, seg=16)
    limb("Espresso_Handle", (x, y - 0.2, z + 0.24), (x - 0.02, y - 0.34, z + 0.24), 0.025, dark, c)
    limb("Espresso_Wand", (x + 0.12, y - 0.16, z + 0.3), (x + 0.13, y - 0.18, z + 0.12), 0.012, steel, c)
    cup = mat("M_Cup", "#efe6d6", 0.4)
    cyl("Espresso_Cup", (x, y - 0.17, z + 0.075), 0.03, 0.06, cup, c, seg=14)
    for i, dx in enumerate((-0.06, 0.06)):
        cyl(f"Espresso_TopCup{i}", (x + dx, y, z + 0.41), 0.03, 0.06, cup, c, seg=14)
    gauge = mat("M_Gauge", "#f3e9d0", 0.3, "#f3e9d0", 0.3)
    cyl("Espresso_Gauge", (x + 0.08, y - 0.152, z + 0.29), 0.025, 0.01, gauge, c, seg=14, rot=(math.radians(90), 0, 0))


def build_pourover(c, base):
    x, y, z = base
    glass = mat("M_GlassCarafe", "#3a2418", 0.15)
    cone = mat("M_Dripper", "#d9d2c4", 0.4)
    cyl("Pourover_Carafe", (x, y, z + 0.09), 0.07, 0.18, glass, c, seg=16, r2=0.04)
    cyl("Pourover_Neck", (x, y, z + 0.2), 0.04, 0.04, cone, c, seg=16)
    cyl("Pourover_Dripper", (x, y, z + 0.28), 0.04, 0.12, cone, c, seg=16, r2=0.08)


def build_turntable(c, base):
    """Kendi pikap modelimiz (lisans sorunu yok). Plak ve tabla ayrı nesne: dönebilsin diye."""
    x, y, z = base
    veneer = mat_noise("M_TurntableWood", "#7a5232", "#6a4628", 0.5, 6.0)
    plate = mat("M_TurntablePlate", "#2b2724", 0.4)
    steel = mat("M_Steel", "#b9bcc0", 0.25, metal=0.9)
    vinyl = mat("M_Vinyl", "#121212", 0.25)
    label = mat("M_RecordLabel", "#c9a27a", 0.6)
    box("Turntable_Base", (x, y, z + 0.045), (0.46, 0.36, 0.09), veneer, c, 0.01)
    box("Turntable_Plate", (x, y, z + 0.092), (0.44, 0.34, 0.006), plate, c)
    for dx in (-0.2, 0.2):
        for dy in (-0.15, 0.15):
            cyl("Turntable_Foot", (x + dx, y + dy, z + 0.004), 0.02, 0.008, plate, c, seg=10)
    platter = empty("Turntable_Platter", (x - 0.05, y, z + 0.1), c, 0.1)
    cyl("Turntable_Disc", (0, 0, 0.006), 0.15, 0.012, steel, c, seg=32, parent=platter)
    cyl("Turntable_Record", (0, 0, 0.014), 0.148, 0.004, vinyl, c, seg=32, parent=platter)
    cyl("Turntable_Label", (0, 0, 0.0165), 0.045, 0.001, label, c, seg=20, parent=platter)
    cyl("Turntable_Spindle", (0, 0, 0.022), 0.004, 0.012, steel, c, seg=8, parent=platter)
    cyl("Turntable_ArmBase", (x + 0.16, y + 0.11, z + 0.11), 0.025, 0.03, steel, c, seg=14)
    limb("Turntable_Arm", (x + 0.16, y + 0.11, z + 0.13), (x + 0.03, y - 0.06, z + 0.125), 0.008, steel, c, bev=False)
    box("Turntable_Head", (x + 0.025, y - 0.07, z + 0.12), (0.025, 0.04, 0.012), plate, c)
    for i, dx in enumerate((-0.17, -0.12)):
        cyl(f"Turntable_Knob{i}", (x + dx, y - 0.14, z + 0.1), 0.012, 0.012, steel, c, seg=12)
    empty("hotspot_turntable", (x, y, z + 0.15), c, 0.1)


# ---------------------------------------------------------------- satranç köşesi
def build_chess_corner(c, lights):
    wood = mat_noise("M_Table", "#5a3a24", "#4a2f1d", 0.55, 5.0)
    cx, cy = -3.35, -1.05
    span("ChessTable_Top", cx - 0.45, cx + 0.45, cy - 0.45, cy + 0.45, 0.72, 0.76, wood, c, 0.01)
    span("ChessTable_Apron", cx - 0.4, cx + 0.4, cy - 0.4, cy + 0.4, 0.64, 0.72, wood, c)
    for dx in (-0.37, 0.37):
        for dy in (-0.37, 0.37):
            span("ChessTable_Leg", cx + dx - 0.03, cx + dx + 0.03, cy + dy - 0.03, cy + dy + 0.03, 0, 0.72, wood, c, 0.005)
    light = mat("M_ChessLight", "#e8dcc4", 0.5)
    dark = mat("M_ChessDark", "#3a2618", 0.5)
    tile, z = 0.065, 0.765
    box("Chess_Board", (cx, cy, z - 0.008), (tile * 8 + 0.05, tile * 8 + 0.05, 0.016), wood, c, 0.004)
    b_light, b_dark = Builder(), Builder()
    for i in range(8):
        for j in range(8):
            (b_light if (i + j) % 2 else b_dark).cube((cx + (i - 3.5) * tile, cy + (j - 3.5) * tile, z + 0.001), (tile, tile, 0.004))
    b_light.done("Chess_TilesLight", light, c)
    b_dark.done("Chess_TilesDark", dark, c)
    white = mat("M_PieceWhite", "#efe6d6", 0.4)
    black = mat("M_PieceBlack", "#1d1410", 0.4)
    hgt = {"p": 0.05, "r": 0.062, "n": 0.068, "b": 0.074, "q": 0.084, "k": 0.092}
    pieces = [("k", 4, 0, 0), ("q", 3, 2, 0), ("r", 0, 0, 0), ("n", 5, 2, 0), ("b", 2, 3, 0),
              ("p", 0, 1, 0), ("p", 1, 1, 0), ("p", 3, 3, 0), ("p", 4, 3, 0), ("p", 6, 1, 0), ("p", 7, 2, 0),
              ("k", 4, 7, 1), ("q", 2, 5, 1), ("r", 7, 7, 1), ("n", 5, 5, 1), ("b", 3, 6, 1),
              ("p", 0, 6, 1), ("p", 1, 5, 1), ("p", 3, 4, 1), ("p", 5, 4, 1), ("p", 6, 6, 1), ("p", 7, 6, 1)]
    builders = (Builder(), Builder())
    for kind, i, j, side in pieces:
        b = builders[side]
        px, py, h = cx + (i - 3.5) * tile, cy + (j - 3.5) * tile, hgt[kind]
        base = z + 0.003
        b.cyl((px, py, base + 0.006), 0.02, 0.012, seg=12)
        b.cyl((px, py, base + 0.012 + h * 0.3), 0.013, h * 0.6, seg=12, r2=0.009)
        b.cyl((px, py, base + h * 0.85), 0.012, 0.024, seg=10, r2=0.006)
        if kind == "k":
            b.cube((px, py, base + h + 0.01), (0.006, 0.006, 0.022))
    builders[0].done("Chess_White", white, c)
    builders[1].done("Chess_Black", black, c)
    taper_candle("Chess_Candle", cx + 0.33, cy - 0.33, 0.76, c, 0.14)
    point_light("L_ChessCandle", (cx + 0.33, cy - 0.33, 1.05), lights, 10, "#ffb066", 0.04, shadow=False)
    megakit("Chair_1", (cx - 0.68, cy, 0), c, -90)
    megakit("Chair_1", (cx + 0.68, cy, 0), c, 90)
    if os.path.exists(FEMALE) and os.path.exists(UAL):
        build_woman(c, (cx - 0.72, cy), Vector((1, 0)))
    empty("hotspot_chess", (cx - 0.7, cy, 1.2), c, 0.1)


def build_woman(c, seat, facing, action_name="Sitting_Idle_Loop"):
    new = import_gltf(FEMALE, c)
    arm = next(o for o in new if o.type == "ARMATURE")
    arm.name = "Woman"
    if os.path.exists(HAIR):
        for o in import_gltf(HAIR, c):
            if o.type == "MESH":
                o.parent = arm
                o.matrix_parent_inverse.identity()
                for mod in o.modifiers:
                    if mod.type == "ARMATURE":
                        mod.object = arm
                o.name = "Woman_Hair"
            elif o.type == "ARMATURE":
                bpy.data.objects.remove(o, do_unlink=True)
    for o in new:
        if o.type == "MESH":
            o.name = "Woman_" + o.name

    actions_before = set(bpy.data.actions)
    tmp = collection("_ual_tmp")
    for o in import_gltf(UAL, tmp):
        bpy.data.objects.remove(o, do_unlink=True)
    bpy.data.collections.remove(tmp)
    act = None
    for a in set(bpy.data.actions) - actions_before:
        if a.name.startswith(action_name) and act is None:
            act = a
        else:
            bpy.data.actions.remove(a)
    act.use_fake_user = True
    ad = arm.animation_data_create()
    ad.action = act
    if hasattr(ad, "action_slot") and ad.action_slot is None and len(getattr(act, "slots", [])):
        ad.action_slot = act.slots[0]
    bpy.context.scene.frame_set(1)

    def bone_world(name):
        bpy.context.view_layer.update()
        return arm.matrix_world @ arm.pose.bones[name].head

    rig = empty("WomanRig", (0, 0, 0), c, 0.3)
    arm.parent = rig
    pelvis = bone_world("pelvis")
    knees = (bone_world("calf_l") + bone_world("calf_r")) / 2
    fwd = (knees - pelvis).xy
    rig.rotation_euler.z = math.atan2(facing.y, facing.x) - math.atan2(fwd.y, fwd.x)
    pelvis = bone_world("pelvis")
    rig.location.x += seat[0] - pelvis.x
    rig.location.y += seat[1] - pelvis.y

    body = next((o for o in arm.children if o.name.startswith("Woman_Superhero")), None)
    if body:
        soften_torso(body)
        body.data.materials.clear()
        body.data.materials.append(outfit_material())
    hair = next((o for o in arm.children if o.name.startswith("Woman_Hair")), None)
    if hair:
        hair.data.materials.clear()
        hair.data.materials.append(mat("M_WomanHair", "#3a2418", 0.6))
    return arm


def soften_torso(body):
    """Kazak bölgesini dinlenme pozunda yumuşatıp hafifçe şişirir; iskelet ağırlıkları korunur."""
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    lo = Vector([min(v.co[i] for v in bm.verts) for i in range(3)])
    hi = Vector([max(v.co[i] for v in bm.verts) for i in range(3)])
    size = hi - lo

    def step(a, b, x):
        t = max(0.0, min(1.0, (x - a) / (b - a)))
        return t * t * (3 - 2 * t)

    def weight(v):
        gx, gz = (v.co.x - lo.x) / size.x, (v.co.z - lo.z) / size.z
        return step(0.52, 0.58, gz) * (1 - step(0.76, 0.81, gz)) * (1 - step(0.1, 0.15, abs(gx - 0.5)))

    w = {v: weight(v) for v in bm.verts}
    region = [v for v in bm.verts if w[v] > 0 and v.link_edges]
    for _ in range(30):
        new = {}
        for v in region:
            avg = sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges)
            new[v] = v.co.lerp(avg, 0.6 * w[v])
        for v, co in new.items():
            v.co = co
    bm.normal_update()
    for v in region:
        v.co += v.normal * 0.012 * w[v]
    bm.to_mesh(body.data)
    bm.free()


def outfit_material():
    """Geçici kıyafet: dinlenme pozundaki (Generated) konuma göre ten / kazak / tayt / ayakkabı."""
    m = bpy.data.materials.new("M_WomanOutfit")
    nt, b = principled(m)
    b.inputs["Roughness"].default_value = 0.85
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])

    def math_node(op, a, bval):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        nt.links.new(a, n.inputs[0])
        if isinstance(bval, float):
            n.inputs[1].default_value = bval
        else:
            nt.links.new(bval, n.inputs[1])
        return n.outputs[0]

    def mix(fac, a, b_):
        n = nt.nodes.new("ShaderNodeMix")
        n.data_type = "RGBA"
        nt.links.new(fac, n.inputs["Factor"])
        if isinstance(a, tuple):
            n.inputs["A"].default_value = a
        else:
            nt.links.new(a, n.inputs["A"])
        n.inputs["B"].default_value = b_
        return n.outputs["Result"]

    z = sep.outputs[2]
    ax = math_node("ABSOLUTE", math_node("SUBTRACT", sep.outputs[0], 0.5), 0.0)
    head = math_node("MULTIPLY", math_node("GREATER_THAN", z, 0.85), math_node("LESS_THAN", ax, 0.07))
    skin = lin("#e2c0a0")
    color = mix(math_node("GREATER_THAN", z, 0.075), lin("#2a1c14"), lin("#2c3a52"))
    color = mix(math_node("GREATER_THAN", z, 0.47), color, lin("#5a2e33"))
    color = mix(head, color, skin)
    color = mix(math_node("GREATER_THAN", ax, 0.42), color, skin)
    nt.links.new(color, b.inputs["Base Color"])
    return m


# ---------------------------------------------------------------- okuma köşesi
def build_reading_corner(c, lights):
    leather = mat_noise("M_Leather", "#7a4526", "#6a3a1f", 0.45, 4.0)
    dark = mat("M_ChairLegs", "#2a190f", 0.6)
    chair = empty("Armchair", (3.75, 1.0, 0), c, 0.3)
    for i, (x, y) in enumerate(((-0.33, -0.3), (0.33, -0.3), (-0.33, 0.3), (0.33, 0.3))):
        cyl(f"Armchair_Leg{i}", (x, y, 0.06), 0.03, 0.12, dark, c, seg=10, r2=0.02, parent=chair)
    box("Armchair_Base", (0, 0, 0.27), (0.84, 0.78, 0.3), leather, c, 0.04, parent=chair)
    box("Armchair_Cushion", (0, -0.06, 0.47), (0.62, 0.62, 0.12), leather, c, 0.05, parent=chair)
    box("Armchair_Back", (0, 0.31, 0.82), (0.82, 0.18, 0.82), leather, c, 0.05, parent=chair)
    btn = mat("M_LeatherButton", "#4a2614", 0.4)
    for bx in (-0.22, 0.0, 0.22):
        for bz in (0.7, 0.92):
            sphere("Armchair_Tuft", (bx + (0.11 if bz > 0.8 else 0), 0.215, bz), 0.012, btn, c, seg=6, parent=chair)
    for s in (-1, 1):
        box(f"Armchair_Arm{s}", (s * 0.38, -0.03, 0.56), (0.13, 0.72, 0.26), leather, c, 0.04, parent=chair)
        cyl(f"Armchair_ArmRoll{s}", (s * 0.38, -0.03, 0.69), 0.078, 0.72, leather, c, seg=14, rot=(math.radians(90), 0, 0), parent=chair)
        box(f"Armchair_Wing{s}", (s * 0.37, 0.2, 1.02), (0.1, 0.26, 0.44), leather, c, 0.04, parent=chair)
    pillow = mat_noise("M_Pillow", "#d8ccb4", "#cbbfa6", 0.95, 10.0)
    box("Armchair_Pillow", (0.05, 0.12, 0.68), (0.38, 0.12, 0.3), pillow, c, 0.05, rot=(math.radians(-15), 0, math.radians(8)), parent=chair)
    throw = mat_noise("M_Throw", "#bfb39c", "#a89c86", 0.95, 14.0)
    box("Armchair_Throw", (-0.38, -0.02, 0.62), (0.2, 0.5, 0.36), throw, c, 0.03, rot=(0, math.radians(12), 0), parent=chair)
    chair.rotation_euler = (0, 0, math.radians(-55))
    empty("hotspot_armchair", (3.75, 1.0, 1.0), c, 0.1)

    wood = mat_noise("M_Table", "#5a3a24", "#4a2f1d", 0.55, 5.0)
    tx, ty = 4.2, 0.0
    span("SideTable_Top", tx - 0.25, tx + 0.25, ty - 0.25, ty + 0.25, 0.6, 0.64, wood, c, 0.008)
    span("SideTable_Drawer", tx - 0.22, tx + 0.22, ty - 0.22, ty + 0.22, 0.48, 0.6, wood, c)
    span("SideTable_Shelf", tx - 0.22, tx + 0.22, ty - 0.22, ty + 0.22, 0.12, 0.15, wood, c)
    for dx in (-0.21, 0.21):
        for dy in (-0.21, 0.21):
            span("SideTable_Leg", tx + dx - 0.02, tx + dx + 0.02, ty + dy - 0.02, ty + dy + 0.02, 0, 0.6, wood, c)
    brass = mat("M_Brass", "#b08a4a", 0.35, metal=0.9)
    shade = mat("M_LampShade", "#f5dcae", 0.8, "#ffc777", 3.0)
    cyl("Lamp_Base", (tx + 0.08, ty + 0.08, 0.66), 0.07, 0.04, brass, c, seg=16)
    cyl("Lamp_Stem", (tx + 0.08, ty + 0.08, 0.82), 0.012, 0.3, brass, c, seg=8)
    cyl("Lamp_Shade", (tx + 0.08, ty + 0.08, 1.0), 0.15, 0.18, shade, c, seg=20, r2=0.08)
    point_light("L_Lamp", (tx + 0.08, ty + 0.08, 0.95), lights, 45, "#ffc777", 0.1)
    cup = mat("M_Cup", "#efe6d6", 0.4)
    coffee = mat("M_Coffee", "#2a160c", 0.3)
    cyl("SideCup_Saucer", (tx - 0.1, ty - 0.1, 0.645), 0.06, 0.008, cup, c, seg=16)
    cyl("SideCup", (tx - 0.1, ty - 0.1, 0.68), 0.035, 0.065, cup, c, seg=16, r2=0.04)
    cyl("SideCup_Coffee", (tx - 0.1, ty - 0.1, 0.711), 0.036, 0.004, coffee, c, seg=16)
    book = mat("M_Book2", "#24344d", 0.6)
    box("SideTable_Book", (tx, ty, 0.165), (0.24, 0.17, 0.03), book, c, 0.003, rot=(0, 0, math.radians(12)))

    cushion = mat_noise("M_CatCushion", "#c8b89a", "#b8a888", 0.95, 10.0)
    cyl("CatCushion", (2.45, 0.25, 0.05), 0.38, 0.1, cushion, c, seg=24)
    empty("hotspot_cat", (2.45, 0.25, 0.25), c, 0.1)


def build_rug(c):
    navy = mat_noise("M_RugNavy", "#27304a", "#212a42", 0.95, 12.0)
    red = mat_noise("M_RugRed", "#7a2630", "#6a1f29", 0.95, 12.0)
    cream = mat("M_RugCream", "#cdbb98", 0.95)
    rx, ry = 0.3, 0.55
    span("Rug_Fringe", rx - 2.0, rx + 2.0, ry - 1.3, ry + 1.3, 0, 0.008, cream, c)
    span("Rug_Border", rx - 1.92, rx + 1.92, ry - 1.22, ry + 1.22, 0, 0.012, red, c)
    span("Rug_Field", rx - 1.7, rx + 1.7, ry - 1.0, ry + 1.0, 0, 0.016, navy, c)
    sphere("Rug_Medallion", (rx, ry, 0.012), 0.6, red, c, scale=(1.4, 0.9, 0.01), seg=24)
    sphere("Rug_MedallionInner", (rx, ry, 0.015), 0.3, cream, c, scale=(1.4, 0.9, 0.01), seg=20)


def build_preview_books(c, slots, count=300):
    """Yalnızca görselleştirme (dışa aktarılmaz)."""
    palette = ["#7a2e2e", "#2f4a3a", "#24344d", "#7e5f24", "#5a3a24", "#245b61", "#5b3f6e", "#8a5a2a"]
    rnd = random.Random(11)
    bpy.context.view_layer.update()
    chosen = []
    for start in range(0, len(slots), 11):
        n = rnd.randint(3, 8)
        chosen += list(range(start, min(start + n, len(slots))))
    for n in chosen[:count]:
        e = slots[n]
        sw = e["slot_width"]
        t, h, d = rnd.uniform(0.6, 0.85) * sw, rnd.uniform(0.27, 0.36), rnd.uniform(0.22, 0.27)
        m = mat(f"M_Book{n % len(palette)}", palette[n % len(palette)], 0.6)
        mw = e.matrix_world
        rot = mw.to_euler()
        center = mw @ Vector((0, -0.02, h / 2))
        box(f"PreviewBook_{n:03d}", center, (t, d, h), m, c, 0.004, rot=rot)


def setup_world_and_camera():
    sc = bpy.context.scene
    world = bpy.data.worlds.new("Night")
    sc.world = world
    nt = ensure_nodes(world)
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lin("#0b1020")
    bg.inputs["Strength"].default_value = 1.0

    loc, target, lens = CAMERAS[CAMERA]
    cam_d = bpy.data.cameras.new("Camera")
    cam_d.lens = lens
    cam = bpy.data.objects.new("Camera", cam_d)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam

    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1600, 900
    sc.render.image_settings.file_format = "PNG"
    for attr, val in (("taa_render_samples", 64), ("use_raytracing", True), ("use_shadows", True)):
        try:
            setattr(sc.eevee, attr, val)
        except (AttributeError, TypeError):
            pass
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.exposure = 0.35


def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)


def main():
    global CAMERA
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out_name = argv[0] if argv else "room"
    CAMERA = argv[1] if len(argv) > 1 else "main"
    render = "norender" not in argv

    reset()
    room = collection("Room")
    library = collection("Library")
    slots_c = collection("Slots")
    books = collection("PreviewBooks")
    props = collection("Props")
    lights = collection("Lights")

    right_wall = build_shell(room)
    build_windows(room, right_wall, lights)
    build_gallery(library)
    all_slots = build_library(library, slots_c, lights)
    build_fireplace(room, lights)
    build_sideboard(props, lights)
    build_rug(props)
    build_chess_corner(props, lights)
    build_reading_corner(props, lights)
    area_light("L_Fill", (0, -6.5, 4.0), (0, 2.0, 1.5), lights, 70, "#9fb0e0", 5.0)
    build_preview_books(books, all_slots)
    setup_world_and_camera()

    print(f"SLOTS {len(all_slots)}")
    os.makedirs(RENDERS, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "room.blend"))
    if render:
        bpy.context.scene.render.filepath = os.path.join(RENDERS, out_name + ".png")
        bpy.ops.render.render(write_still=True)
        print("DONE", bpy.context.scene.render.filepath)


main()
