"""My Library taslak odası.

Çalıştırma (repo kökünde):
  "D:/Blender Foundation/Blender5.3/blender.exe" -b --factory-startup -P docs/room-assets/blender/build_room.py

Ölçüler metre. x sağa, y derinliğe (arka duvar y=3), z yukarı. Oda 8 x 6 x 3.5 m, önü açık.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, ".."))
MEGAKIT = os.path.join(ASSETS, "packs", "Fantasy Props MegaKit[Standard]", "Exports", "glTF")
RENDERS = os.path.join(ASSETS, "renders")
PACKS = os.path.join(ASSETS, "packs")
UBC = os.path.join(PACKS, "Universal Base Characters[Standard]", "Universal Base Characters[Standard]")
FEMALE = os.path.join(UBC, "Base Characters", "Godot - UE", "Superhero_Female_FullBody.gltf")
HAIR = os.path.join(UBC, "Hairstyles", "Rigged to Head Bone", "glTF (Godot -Unreal)", "Hair_Long.gltf")
UAL = os.path.join(PACKS, "Universal Animation Library[Standard]", "Universal Animation Library[Standard]", "Unreal-Godot", "UAL1_Standard.glb")
TURNTABLE = os.path.join(PACKS, "low_poly_vintage_turntable.glb")

ROOM_W, ROOM_D, ROOM_H = 8.0, 6.0, 3.5
BACK_Y = ROOM_D / 2
SLOTS_PER_COMPARTMENT, ROWS, COLS = 8, 4, 3
WINDOW_Y = 1.2
CAMERAS = {
    "main": ((0, -7.2, 1.9), (0, 1.5, 1.35), 30),
    "left": ((-0.6, -2.6, 1.6), (-3.4, 0.6, 0.85), 32),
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
    """Object koordinatlarından istenen iki ekseni (u, v) alır."""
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
    br.inputs["Bias"].default_value = 0.0
    nt.links.new(coords(nt, axes), br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    return m


def mat_gradient_sky(name):
    m = bpy.data.materials.new(name)
    nt = ensure_nodes(m)
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1.6
    mr.inputs["From Max"].default_value = 1.6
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


def mesh_obj(name, bm, material, coll, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material)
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
    o = mesh_obj(name, bm, material, coll, center, rot, parent)
    return bevel(o, bev) if bev else o


def box_span(name, x0, x1, y0, y1, z0, z1, material, coll, bev=0.0, parent=None):
    return box(name, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), material, coll, bev, parent=parent)


def cyl(name, center, r, depth, material, coll, seg=24, r2=None, rot=(0, 0, 0), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=depth)
    return mesh_obj(name, bm, material, coll, center, rot, parent)


def sphere(name, center, r, material, coll, scale=(1, 1, 1), seg=16, parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    o = mesh_obj(name, bm, material, coll, center, parent=parent)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def limb(name, p1, p2, thick, material, coll, parent=None):
    p1, p2 = Vector(p1), Vector(p2)
    d = p2 - p1
    o = box(name, (p1 + p2) / 2, (thick, thick, d.length), material, coll, bev=thick * 0.3, parent=parent)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return o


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


def cutter(o, target, op="DIFFERENCE"):
    o.display_type = "WIRE"
    o.hide_render = True
    mod = target.modifiers.new("Cut_" + o.name, "BOOLEAN")
    mod.object = o
    mod.operation = op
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
    top = [o for o in new if o.parent is None]
    for o in top:
        o.location = loc
        o.rotation_euler = (0, 0, math.radians(rot_z))
        o.scale = (scale, scale, scale)
    return top[0]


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
    o = cyl(name, loc, 0.012 * s, 0.045 * s, mat("M_Flame", "#ffcf7a", 1.0, "#ffb347", 25.0), coll, seg=8, r2=0.0)
    return o


# ---------------------------------------------------------------- sahne
def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)


def build_room(c):
    wall = mat_noise("M_Wall", "#3a5560", "#314a54", 0.9, 1.5, "yz")
    wall_back = mat_noise("M_WallBack", "#3a5560", "#314a54", 0.9, 1.5, "xz")
    floor = mat_bricks("M_Floor", "#7a5434", "#68472c", "#2a1a10", 1.8, 0.2, 0.006, 0.6, "xy")
    ceiling = mat_bricks("M_Ceiling", "#3f2b1c", "#382518", "#1c120b", 2.0, 0.24, 0.008, 0.8, "xy")
    beam = mat_noise("M_Beam", "#4a3020", "#3b2618", 0.8, 3.0, "xy")
    panel = mat_noise("M_Wainscot", "#5e3f27", "#54371f", 0.6, 4.0, "yz")

    hw = ROOM_W / 2
    box_span("Floor", -hw - 0.25, hw + 0.25, -BACK_Y - 1.0, BACK_Y + 0.25, -0.1, 0, floor, c)
    box_span("Ceiling", -hw - 0.25, hw + 0.25, -BACK_Y - 1.0, BACK_Y + 0.25, ROOM_H, ROOM_H + 0.1, ceiling, c)
    box_span("Wall_Back", -hw - 0.25, hw + 0.25, BACK_Y, BACK_Y + 0.25, 0, ROOM_H, wall_back, c)
    box_span("Wall_Left", -hw - 0.25, -hw, -BACK_Y - 1.0, BACK_Y, 0, ROOM_H, wall, c)
    right = box_span("Wall_Right", hw, hw + 0.25, -BACK_Y - 1.0, BACK_Y, 0, ROOM_H, wall, c)

    for x in (-3.0, -1.5, 0.0, 1.5, 3.0):
        box_span(f"Beam_{x:+.1f}", x - 0.09, x + 0.09, -BACK_Y - 1.0, BACK_Y, ROOM_H - 0.2, ROOM_H, beam, c, 0.01)
    box_span("Beam_Back", -hw, hw, BACK_Y - 0.2, BACK_Y, ROOM_H - 0.22, ROOM_H, beam, c, 0.01)

    for side, x0, x1 in (("L", -hw, -hw + 0.03), ("R", hw - 0.03, hw)):
        box_span(f"Wainscot_{side}", x0, x1, -BACK_Y - 1.0, BACK_Y, 0, 1.0, panel, c)
        rail_x0, rail_x1 = (x0, x1 + 0.03) if side == "L" else (x0 - 0.03, x1)
        box_span(f"Wainscot_Rail_{side}", rail_x0, rail_x1, -BACK_Y - 1.0, BACK_Y, 0.98, 1.05, beam, c, 0.008)
        box_span(f"Skirting_{side}", rail_x0, rail_x1, -BACK_Y - 1.0, BACK_Y, 0, 0.1, beam, c)
    return right


def build_window(c, right_wall):
    frame = mat_noise("M_WindowFrame", "#4a3020", "#3e2818", 0.6, 4.0)
    y0, y1, z0, zs = WINDOW_Y - 0.75, WINDOW_Y + 0.75, 0.95, 2.25
    yc, r = (y0 + y1) / 2, (y1 - y0) / 2
    hw = ROOM_W / 2
    cutter(box_span("Cut_WindowRect", hw - 0.1, hw + 0.4, y0, y1, z0, zs, frame, c), right_wall)
    cutter(cyl("Cut_WindowArch", (hw + 0.15, yc, zs), r, 0.5, frame, c, seg=32, rot=(0, math.radians(90), 0)), right_wall)

    t = 0.07
    box_span("Window_Sill", hw - 0.14, hw + 0.25, y0 - 0.1, y1 + 0.1, z0 - 0.06, z0, frame, c, 0.01)
    box_span("Window_Jamb_A", hw - 0.02, hw + 0.25, y0, y0 + t, z0, zs, frame, c)
    box_span("Window_Jamb_B", hw - 0.02, hw + 0.25, y1 - t, y1, z0, zs, frame, c)
    box_span("Window_Mullion", hw + 0.08, hw + 0.13, yc - 0.025, yc + 0.025, z0, zs + r - t, frame, c)
    box_span("Window_Transom", hw + 0.08, hw + 0.13, y0, y1, zs - 0.025, zs + 0.025, frame, c)
    bm = bmesh.new()
    seg = 24
    rows = []
    for i in range(seg + 1):
        a = math.pi * i / seg
        rows.append([bm.verts.new((x, yc + rr * math.cos(a), zs + rr * math.sin(a))) for rr in (r - t, r) for x in (hw - 0.02, hw + 0.25)])
    for i in range(seg):
        a, b = rows[i], rows[i + 1]
        for q in ((0, 1), (2, 3), (0, 2), (1, 3)):
            bm.faces.new((a[q[0]], a[q[1]], b[q[1]], b[q[0]]))
    for row in (rows[0], rows[-1]):
        bm.faces.new((row[0], row[1], row[3], row[2]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh_obj("Window_Arch", bm, frame, c)

    # Manzara katmanı: ileride resim dokusuyla değişecek
    view = box("WindowView", (hw + 0.9, yc, 2.0), (0.01, 3.2, 3.4), mat_gradient_sky("M_WindowView"), c)
    moon = mat("M_Moon", "#f3e3b0", 1.0, "#f3e3b0", 4.0)
    sphere("WindowView_Moon", (hw + 0.85, yc + 0.35, 2.8), 0.12, moon, c, scale=(0.2, 1, 1))
    hills = mat("M_Hills", "#0b1222", 1.0)
    for i, (yy, h, rr) in enumerate(((-0.6, 0.9, 0.8), (0.3, 1.2, 0.9), (1.2, 0.8, 0.7))):
        cyl(f"WindowView_Hill{i}", (hw + 0.86, yc + yy, 0.6 + h / 2), rr, h, hills, c, seg=6, r2=0.0).scale = (0.05, 1, 1)
    star = mat("M_Star", "#ffffff", 1.0, "#ffffff", 6.0)
    rnd = random.Random(3)
    for i in range(18):
        sphere(f"WindowView_Star{i}", (hw + 0.86, yc + rnd.uniform(-0.8, 0.8), rnd.uniform(1.9, 3.1)), 0.012, star, c, seg=6)
    return view


def build_bookcase(c, slots_c, idx, x0, x1):
    wood = mat_noise("M_ShelfWood", "#6e4a2e", "#61412a", 0.65, 5.0)
    back = mat_noise("M_ShelfBack", "#3f2a1b", "#372417", 0.8, 5.0, "xz")
    y_front, y_back = BACK_Y - 0.42, BACK_Y
    side, top_z, plinth, board, div = 0.05, 2.9, 0.1, 0.035, 0.04
    p = f"Bookcase{idx}"
    box_span(f"{p}_Back", x0, x1, y_back - 0.02, y_back, 0, top_z, back, c)
    box_span(f"{p}_SideL", x0, x0 + side, y_front, y_back, 0, top_z, wood, c, 0.006)
    box_span(f"{p}_SideR", x1 - side, x1, y_front, y_back, 0, top_z, wood, c, 0.006)
    box_span(f"{p}_Top", x0 - 0.03, x1 + 0.03, y_front - 0.03, y_back, top_z, top_z + 0.06, wood, c, 0.008)
    box_span(f"{p}_Plinth", x0, x1, y_front + 0.02, y_back, 0, plinth, wood, c)
    box_span(f"{p}_Bottom", x0 + side, x1 - side, y_front, y_back, plinth, plinth + board, wood, c, 0.004)

    inner_x0, inner_x1 = x0 + side, x1 - side
    col_w = (inner_x1 - inner_x0 - (COLS - 1) * div) / COLS
    inner_z0, inner_z1 = plinth + board, top_z
    row_h = (inner_z1 - inner_z0 - (ROWS - 1) * board) / ROWS
    for ci in range(1, COLS):
        xd = inner_x0 + ci * col_w + (ci - 1) * div
        box_span(f"{p}_Div{ci}", xd, xd + div, y_front, y_back, inner_z0, inner_z1, wood, c, 0.004)
    shelf_tops = []
    for ri in range(ROWS):  # ri=0 en üst raf sırası
        z_bottom = inner_z1 - (ri + 1) * row_h - ri * board
        shelf_tops.append(z_bottom)
        if ri < ROWS - 1:
            box_span(f"{p}_Shelf{ri}", inner_x0, inner_x1, y_front, y_back, z_bottom - board, z_bottom, wood, c, 0.004)

    slots = []
    for ri in range(ROWS):
        for ci in range(COLS):
            cx0 = inner_x0 + ci * (col_w + div)
            sw = col_w / SLOTS_PER_COMPARTMENT
            for si in range(SLOTS_PER_COMPARTMENT):
                n = ((idx * ROWS + ri) * COLS + ci) * SLOTS_PER_COMPARTMENT + si
                loc = (cx0 + (si + 0.5) * sw, (y_front + y_back) / 2, shelf_tops[ri])
                e = empty(f"slot_{n:03d}", loc, slots_c, 0.03)
                e["slot_width"] = sw
                e["row_height"] = row_h
                slots.append(e)
    return slots


def build_fireplace(c, lights):
    stone = mat_bricks("M_Stone", "#7a7166", "#6c645a", "#3f3a34", 0.42, 0.17, 0.012, 0.85, "xz")
    hearth = mat_noise("M_Hearth", "#5c5750", "#4e4a44", 0.8, 6.0)
    soot = mat("M_Soot", "#120d0b", 1.0)
    wood = mat_noise("M_Mantel", "#5a3a24", "#4a2f1d", 0.55, 5.0)
    breast = box_span("Fireplace_Breast", -0.95, 0.95, BACK_Y - 0.55, BACK_Y, 0, ROOM_H, stone, c)
    yb = BACK_Y - 0.55
    cutter(box_span("Cut_Firebox", -0.45, 0.45, yb - 0.1, yb + 0.4, -0.1, 0.6, soot, c), breast)
    cutter(cyl("Cut_FireArch", (0, yb + 0.15, 0.6), 0.45, 0.5, soot, c, seg=32, rot=(math.radians(90), 0, 0)), breast)
    box_span("Firebox_Back", -0.45, 0.45, yb + 0.37, yb + 0.39, 0, 1.06, soot, c)
    box_span("Firebox_SideL", -0.45, -0.43, yb, yb + 0.39, 0, 0.6, soot, c)
    box_span("Firebox_SideR", 0.43, 0.45, yb, yb + 0.39, 0, 0.6, soot, c)
    box_span("Firebox_Floor", -0.45, 0.45, yb, yb + 0.39, 0, 0.01, soot, c)
    box_span("Hearth", -1.1, 1.1, yb - 0.45, yb + 0.02, 0, 0.06, hearth, c, 0.01)
    box_span("Mantel", -1.08, 1.08, yb - 0.17, yb + 0.02, 1.3, 1.38, wood, c, 0.01)

    log = mat_noise("M_Log", "#3a2416", "#2a190f", 0.9, 10.0)
    for i, (x, a) in enumerate(((-0.12, 20), (0.1, -25), (0.0, 90))):
        cyl(f"Fire_Log{i}", (x, yb + 0.2, 0.08 + (0.07 if i == 2 else 0)), 0.05, 0.42, log, c, seg=10,
            rot=(0, math.radians(90), math.radians(a)))
    fire = mat("M_Fire", "#ff7a2a", 1.0, "#ff6a1a", 18.0)
    core = mat("M_FireCore", "#ffd27a", 1.0, "#ffc35a", 25.0)
    for i, (x, h, r, m) in enumerate(((-0.1, 0.32, 0.09, fire), (0.09, 0.26, 0.08, fire), (0.0, 0.4, 0.07, core), (0.16, 0.18, 0.05, core))):
        cyl(f"Fire_Flame{i}", (x, yb + 0.2, 0.14 + h / 2), r, h, m, c, seg=8, r2=0.0)
    point_light("L_Fire", (0, yb + 0.05, 0.45), lights, 260, "#ff8a3a", 0.25)
    point_light("L_FireGlow", (0, yb - 0.6, 0.35), lights, 60, "#ff9a50", 0.6)

    plaque = mat_noise("M_Plaque", "#4a3020", "#3e2818", 0.5, 6.0)
    box("Goal_Plaque", (0, yb - 0.02, 1.95), (0.74, 0.04, 0.32), plaque, c, 0.01)
    gold = mat("M_GoalText", "#e8c48c", 0.4, "#e8c48c", 0.6)
    for name, body, size, z in (("Goal_Year", "2026", 0.075, 2.02), ("Goal_Count", "12 / 50", 0.11, 1.87)):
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

    for i, x in enumerate((-0.75, 0.75)):
        for j, (dx, s) in enumerate(((-0.1, 1.0), (0.0, 1.5), (0.09, 0.8))):
            megakit("Candle_1", (x + dx, yb - 0.08 + j * 0.02, 1.38), c, j * 40, s)
            flame(f"Mantel_Flame{i}{j}", (x + dx, yb - 0.08 + j * 0.02, 1.38 + 0.132 * s + 0.02), c)
        point_light(f"L_Mantel{i}", (x, yb - 0.2, 1.7), lights, 10, "#ffb066", 0.05, shadow=False)


def build_preview_books(c, slots):
    """Yalnızca görselleştirme: kullanıcının yerleştirdiği kitapları temsil eder (dışa aktarılmaz)."""
    palette = ["#7a2e2e", "#2f4a3a", "#24344d", "#7e5f24", "#5a3a24", "#245b61", "#5b3f6e", "#8a5a2a"]
    filled = list(range(0, 7)) + list(range(24, 32)) + list(range(40, 45)) + list(range(104, 110)) + list(range(136, 143)) + list(range(160, 163))
    rnd = random.Random(11)
    for n in filled:
        e = slots[n]
        sw = e["slot_width"]
        t = rnd.uniform(0.62, 0.85) * sw
        h = rnd.uniform(0.30, 0.42)
        d = rnd.uniform(0.22, 0.27)
        m = mat(f"M_Book{n % len(palette)}", palette[n % len(palette)], 0.6)
        x, y, z = e.location
        box(f"PreviewBook_{n:03d}", (x, y - 0.02, z + h / 2), (t, d, h), m, c, 0.004)


def build_rug(c):
    red = mat_noise("M_RugRed", "#7a2630", "#6a1f29", 0.95, 12.0)
    gold = mat("M_RugGold", "#b88a3e", 0.9)
    box_span("Rug_Center_Border", -1.6, 1.6, -0.7, 1.5, 0, 0.012, gold, c)
    box_span("Rug_Center", -1.5, 1.5, -0.6, 1.4, 0, 0.016, red, c)


def build_chess_corner(c, lights, chair_rot):
    wood = mat_noise("M_Table", "#5a3a24", "#4a2f1d", 0.55, 5.0)
    cx, cy = -2.75, -0.85
    cyl("ChessTable_Top", (cx, cy, 0.72), 0.42, 0.04, wood, c, seg=32)
    cyl("ChessTable_Leg", (cx, cy, 0.37), 0.05, 0.68, wood, c, seg=12)
    cyl("ChessTable_Foot", (cx, cy, 0.03), 0.22, 0.06, wood, c, seg=24)
    light = mat("M_ChessLight", "#e8dcc4", 0.5)
    dark = mat("M_ChessDark", "#3a2618", 0.5)
    tile = 0.04
    z = 0.745
    box("Chess_Board", (cx, cy, z - 0.008), (tile * 8 + 0.04, tile * 8 + 0.04, 0.016), wood, c, 0.004)
    for i in range(8):
        for j in range(8):
            box(f"Chess_Tile{i}{j}", (cx + (i - 3.5) * tile, cy + (j - 3.5) * tile, z + 0.001), (tile, tile, 0.004),
                light if (i + j) % 2 else dark, c)
    white = mat("M_PieceWhite", "#efe6d6", 0.4)
    black = mat("M_PieceBlack", "#1d1410", 0.4)
    heights = {"p": 0.034, "r": 0.044, "n": 0.048, "b": 0.052, "q": 0.06, "k": 0.066}
    pieces = [("k", 4, 0, white), ("q", 3, 2, white), ("r", 0, 0, white), ("n", 5, 2, white), ("b", 2, 3, white),
              ("p", 0, 1, white), ("p", 1, 1, white), ("p", 3, 3, white), ("p", 4, 3, white), ("p", 6, 1, white), ("p", 7, 2, white),
              ("k", 4, 7, black), ("q", 2, 5, black), ("r", 7, 7, black), ("n", 5, 5, black), ("b", 3, 6, black),
              ("p", 0, 6, black), ("p", 1, 5, black), ("p", 3, 4, black), ("p", 5, 4, black), ("p", 6, 6, black), ("p", 7, 6, black)]
    for k, (kind, i, j, m) in enumerate(pieces):
        px, py, h = cx + (i - 3.5) * tile, cy + (j - 3.5) * tile, heights[kind]
        base = z + 0.003
        cyl(f"Piece{k}_Base", (px, py, base + 0.004), 0.013, 0.008, m, c, seg=12)
        cyl(f"Piece{k}_Body", (px, py, base + 0.008 + h * 0.3), 0.009, h * 0.6, m, c, seg=12, r2=0.006)
        sphere(f"Piece{k}_Head", (px, py, base + h * 0.85), 0.008 if kind == "p" else 0.009, m, c, seg=10)
        if kind == "k":
            box(f"Piece{k}_Cross", (px, py, base + h + 0.008), (0.004, 0.004, 0.016), m, c)
    megakit("Candle_1", (cx + 0.3, cy - 0.26, 0.74), c, 0, 0.6)
    flame("Chess_Flame", (cx + 0.3, cy - 0.26, 0.74 + 0.132 * 0.6 + 0.015), c, 0.8)
    point_light("L_ChessCandle", (cx + 0.3, cy - 0.26, 0.95), lights, 10, "#ffb066", 0.04, shadow=False)

    megakit("Chair_1", (cx - 0.62, cy, 0), c, chair_rot[0])
    megakit("Chair_1", (cx + 0.62, cy, 0), c, chair_rot[1])
    if os.path.exists(FEMALE) and os.path.exists(UAL):
        build_woman(c, (cx - 0.66, cy), Vector((1, 0)))
    else:
        build_placeholder_woman(c, (cx - 0.62, cy))


def build_woman(c, seat, facing, action_name="Sitting_Idle_Loop"):
    """Quaternius kadın karakteri, Universal Animation Library'deki oturma animasyonuyla."""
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
    sc = bpy.context.scene
    sc.frame_set(1)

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
    print(f"WOMAN pelvis_z={pelvis.z:.3f} head_z={bone_world('Head').z:.3f} fwd={tuple(round(v, 2) for v in fwd)}")
    rig.location.x += seat[0] - pelvis.x
    rig.location.y += seat[1] - pelvis.y

    body = next((o for o in arm.children if o.name.startswith("Woman_Superhero")), None)
    if body:
        body.data.materials.clear()
        body.data.materials.append(outfit_material())
    hair = next((o for o in arm.children if o.name.startswith("Woman_Hair")), None)
    if hair:
        hair.data.materials.clear()
        hair.data.materials.append(mat("M_WomanHair", "#3a2418", 0.6))
    return arm


def outfit_material():
    """Geçici kıyafet: dinlenme pozundaki (Generated) yüksekliğe göre ten / hırka / tayt / ayakkabı."""
    m = bpy.data.materials.new("M_WomanOutfit")
    nt, b = principled(m)
    b.inputs["Roughness"].default_value = 0.85
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])

    def step(src, edge):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = "GREATER_THAN"
        nt.links.new(src, n.inputs[0])
        n.inputs[1].default_value = edge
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

    side = nt.nodes.new("ShaderNodeMath")
    side.operation = "SUBTRACT"
    nt.links.new(sep.outputs[0], side.inputs[0])
    side.inputs[1].default_value = 0.5
    absx = nt.nodes.new("ShaderNodeMath")
    absx.operation = "ABSOLUTE"
    nt.links.new(side.outputs[0], absx.inputs[0])

    z, ax = sep.outputs[2], absx.outputs[0]
    narrow = nt.nodes.new("ShaderNodeMath")
    narrow.operation = "LESS_THAN"
    nt.links.new(ax, narrow.inputs[0])
    narrow.inputs[1].default_value = 0.07
    head = nt.nodes.new("ShaderNodeMath")
    head.operation = "MULTIPLY"
    nt.links.new(step(z, 0.85), head.inputs[0])
    nt.links.new(narrow.outputs[0], head.inputs[1])
    skin = lin("#e2c0a0")
    color = mix(step(z, 0.05), lin("#2a1c14"), lin("#262630"))   # ayakkabı -> tayt
    color = mix(step(z, 0.47), color, lin("#6e2d3a"))             # tayt -> kazak
    color = mix(head.outputs[0], color, skin)                     # boyun ve baş
    color = mix(step(ax, 0.42), color, skin)                      # eller
    nt.links.new(color, b.inputs["Base Color"])
    return m


def build_placeholder_woman(c, seat):
    """Geçici: Quaternius karakteri gelene kadar oturan figür."""
    sx, sy = seat
    knit = mat("M_Cardigan", "#b8a58a", 0.9)
    skin = mat("M_Skin", "#e2c0a0", 0.6)
    hair = mat("M_Hair", "#3a2418", 0.7)
    legs = mat("M_Leggings", "#2a2a36", 0.8)
    seat_z = 0.5
    hip = Vector((sx + 0.02, sy, seat_z + 0.06))
    for side in (-1, 1):
        knee = Vector((sx + 0.4, sy + side * 0.09, seat_z + 0.08))
        limb(f"Woman_Thigh{side}", hip + Vector((0, side * 0.09, 0)), knee, 0.12, legs, c)
        limb(f"Woman_Shin{side}", knee, (knee.x + 0.04, knee.y, 0.05), 0.1, legs, c)
        box(f"Woman_Foot{side}", (knee.x + 0.08, knee.y, 0.03), (0.16, 0.08, 0.06), legs, c, 0.02)
    neck = Vector((sx + 0.1, sy, seat_z + 0.62))
    limb("Woman_Torso", hip, neck, 0.3, knit, c)
    sphere("Woman_Head", (neck.x + 0.04, sy, neck.z + 0.14), 0.1, skin, c, scale=(1, 0.9, 1.1))
    sphere("Woman_Hair", (neck.x + 0.01, sy, neck.z + 0.17), 0.11, hair, c, scale=(1, 0.95, 1.05))
    box("Woman_HairBack", (neck.x - 0.06, sy, neck.z - 0.02), (0.06, 0.2, 0.32), hair, c, 0.02)
    sh_l, sh_r = neck + Vector((0, 0.16, -0.05)), neck + Vector((0, -0.16, -0.05))
    elbow_r = Vector((sx + 0.32, sy - 0.17, seat_z + 0.32))
    limb("Woman_UpperArmR", sh_r, elbow_r, 0.08, knit, c)
    limb("Woman_ForearmR", elbow_r, (sx + 0.6, sy - 0.06, 0.78), 0.07, knit, c)
    elbow_l = Vector((sx + 0.28, sy + 0.2, seat_z + 0.3))
    limb("Woman_UpperArmL", sh_l, elbow_l, 0.08, knit, c)
    limb("Woman_ForearmL", elbow_l, (sx + 0.22, sy + 0.08, neck.z + 0.1), 0.07, knit, c)


def build_reading_corner(c, lights):
    leather = mat_noise("M_Leather", "#7a4526", "#6a3a1f", 0.45, 4.0)
    dark = mat("M_ChairLegs", "#2a190f", 0.6)
    chair = empty("Armchair", (3.0, 0.45, 0), c, 0.3)
    for i, (x, y) in enumerate(((-0.33, -0.3), (0.33, -0.3), (-0.33, 0.3), (0.33, 0.3))):
        cyl(f"Armchair_Leg{i}", (x, y, 0.06), 0.03, 0.12, dark, c, seg=10, r2=0.02, parent=chair)
    box("Armchair_Base", (0, 0, 0.27), (0.82, 0.76, 0.3), leather, c, 0.04, parent=chair)
    box("Armchair_Cushion", (0, -0.06, 0.47), (0.6, 0.6, 0.12), leather, c, 0.05, parent=chair)
    box("Armchair_Back", (0, 0.3, 0.8), (0.8, 0.18, 0.78), leather, c, 0.05, parent=chair)
    for s in (-1, 1):
        box(f"Armchair_Arm{s}", (s * 0.37, -0.03, 0.56), (0.13, 0.7, 0.26), leather, c, 0.04, parent=chair)
        cyl(f"Armchair_ArmRoll{s}", (s * 0.37, -0.03, 0.69), 0.075, 0.7, leather, c, seg=14, rot=(math.radians(90), 0, 0), parent=chair)
        box(f"Armchair_Wing{s}", (s * 0.36, 0.2, 1.0), (0.1, 0.26, 0.42), leather, c, 0.04, parent=chair)
    chair.rotation_euler = (0, 0, math.radians(-50))

    wood = mat_noise("M_Table", "#5a3a24", "#4a2f1d", 0.55, 5.0)
    tx, ty = 3.5, -0.45
    cyl("SideTable_Top", (tx, ty, 0.6), 0.24, 0.03, wood, c, seg=24)
    cyl("SideTable_Leg", (tx, ty, 0.3), 0.03, 0.58, wood, c, seg=10)
    cyl("SideTable_Foot", (tx, ty, 0.015), 0.15, 0.03, wood, c, seg=20)
    megakit("CandleStick", (tx + 0.05, ty + 0.05, 0.615), c, 30)
    flame("SideTable_Flame", (tx + 0.03, ty + 0.05, 0.615 + 0.17), c)
    point_light("L_SideCandle", (tx, ty, 0.95), lights, 14, "#ffb066", 0.05, shadow=False)
    megakit("Book_7", (tx - 0.1, ty - 0.05, 0.615), c, 15, 0.7)

    red = mat_noise("M_RugRed", "#7a2630", "#6a1f29", 0.95, 12.0)
    gold = mat("M_RugGold", "#b88a3e", 0.9)
    cyl("Rug_Round_Border", (2.7, -0.05, 0.006), 1.15, 0.012, gold, c, seg=48)
    cyl("Rug_Round", (2.7, -0.05, 0.009), 1.05, 0.016, red, c, seg=48)

    fur = mat("M_Cat", "#8f8f88", 0.9)
    cat_x, cat_y = 2.2, -0.6
    sphere("Cat_Body", (cat_x, cat_y, 0.1), 0.1, fur, c, scale=(2.0, 1.3, 0.85))
    sphere("Cat_Head", (cat_x + 0.2, cat_y - 0.05, 0.12), 0.07, fur, c)
    for s in (-1, 1):
        cyl(f"Cat_Ear{s}", (cat_x + 0.21, cat_y - 0.05 + s * 0.04, 0.2), 0.025, 0.05, fur, c, seg=4, r2=0.0)
    limb("Cat_Tail", (cat_x - 0.18, cat_y, 0.06), (cat_x + 0.05, cat_y - 0.17, 0.04), 0.035, fur, c)


def build_music_corner(c, lights):
    """Sol duvarda alçak dolap ve üstünde pikap."""
    y = 1.95
    megakit("Cabinet", (-ROOM_W / 2 + 0.2, y, 0), c, -90, 0.85)
    point_light("L_MusicFill", (-ROOM_W / 2 + 0.9, y, 1.6), lights, 18, "#ffb066", 0.3, shadow=False)
    if os.path.exists(TURNTABLE):
        new = import_gltf(TURNTABLE, c)
        top = next(o for o in new if o.parent is None)
        top.name = "Turntable"
        top.location = (-ROOM_W / 2 + 0.2, y + 0.15, 0.85 + 0.09 * 0.12)
        top.rotation_euler = (0, 0, math.radians(-90))
        top.scale = (0.12, 0.12, 0.12)
    sleeve = [mat("M_Sleeve0", "#24344d", 0.7), mat("M_Sleeve1", "#7a2e2e", 0.7), mat("M_Sleeve2", "#c9a27a", 0.7)]
    for i, m in enumerate(sleeve):
        box(f"Record_Sleeve{i}", (-ROOM_W / 2 + 0.12 + i * 0.03, y - 0.33, 0.85 + 0.152), (0.012, 0.31, 0.31), m, c,
            rot=(0, math.radians(-14), 0))


def build_lamps(c, lights):
    brass = mat("M_Brass", "#b08a4a", 0.35, metal=0.9)
    bulb = mat("M_Bulb", "#fff1d6", 1.0, "#ffcf8a", 12.0)
    cord = mat("M_Cord", "#1a1410", 0.8)
    for side, (x, y, sgn) in (("L", (-ROOM_W / 2, 1.95, 1)), ("R", (ROOM_W / 2, 2.35, -1))):
        box(f"Sconce{side}_Plate", (x + sgn * 0.015, y, 1.75), (0.03, 0.1, 0.18), brass, c, 0.01)
        limb(f"Sconce{side}_Arm", (x + sgn * 0.02, y, 1.72), (x + sgn * 0.2, y, 1.78), 0.02, brass, c)
        cyl(f"Sconce{side}_Cup", (x + sgn * 0.22, y, 1.8), 0.035, 0.04, brass, c, seg=12, r2=0.05)
        cyl(f"Sconce{side}_Shade", (x + sgn * 0.22, y, 1.9), 0.07, 0.16, bulb, c, seg=16, r2=0.055)
        point_light(f"L_Sconce{side}", (x + sgn * 0.3, y, 1.9), lights, 40, "#ffb066", 0.08)

    px, py = 0.0, -1.0
    cyl("Pendant_Cord", (px, py, 3.12), 0.008, 0.36, cord, c, seg=6)
    cyl("Pendant_Shade", (px, py, 2.86), 0.24, 0.18, brass, c, seg=24, r2=0.06)
    sphere("Pendant_Bulb", (px, py, 2.78), 0.06, bulb, c)
    point_light("L_Pendant", (px, py, 2.68), lights, 140, "#ffb870", 0.2)


def setup_world_and_camera():
    sc = bpy.context.scene
    world = bpy.data.worlds.new("Night")
    sc.world = world
    nt = ensure_nodes(world)
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lin("#0b1020")
    bg.inputs["Strength"].default_value = 1.0

    cam_d = bpy.data.cameras.new("Camera")
    cam_d.lens = 30
    cam = bpy.data.objects.new("Camera", cam_d)
    loc, target, lens = CAMERAS[CAMERA]
    cam_d.lens = lens
    cam.location = loc
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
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
    try:
        sc.view_settings.view_transform = "AgX"
        sc.view_settings.exposure = -0.2
    except TypeError:
        pass


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    global CAMERA
    out_name = argv[0] if argv else "graybox_v1"
    CAMERA = argv[1] if len(argv) > 1 else "main"
    chair_rot = (-90.0, 90.0)

    reset()
    room = collection("Room")
    shelves = collection("Bookcases")
    slots = collection("Slots")
    books = collection("PreviewBooks")
    props = collection("Props")
    temp = collection("Placeholders")
    lights = collection("Lights")

    right_wall = build_room(room)
    build_window(room, right_wall)
    all_slots = build_bookcase(shelves, slots, 0, -3.85, -1.0)
    all_slots += build_bookcase(shelves, slots, 1, 1.0, 3.85)
    build_fireplace(room, lights)
    build_preview_books(books, all_slots)
    build_rug(props)
    build_chess_corner(props, lights, chair_rot)
    for o in list(props.objects):
        if o.name.startswith("Woman_") and o.parent is None and o.type == "MESH" and not os.path.exists(FEMALE):
            props.objects.unlink(o)
            temp.objects.link(o)
    build_reading_corner(props, lights)
    for o in list(props.objects):
        if o.name.startswith("Cat_"):
            props.objects.unlink(o)
            temp.objects.link(o)
    build_lamps(props, lights)
    build_music_corner(props, lights)
    area_light("L_Moon", (ROOM_W / 2 + 1.2, WINDOW_Y, 3.3), (2.0, 0.6, 0.0), lights, 260, "#9fb4ff", 1.4)
    area_light("L_Fill", (0, -5.5, 3.2), (0, 1.5, 1.0), lights, 50, "#9fb0e0", 4.0)
    setup_world_and_camera()

    print(f"SLOTS {len(all_slots)}")
    os.makedirs(RENDERS, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "room_graybox.blend"))
    bpy.context.scene.render.filepath = os.path.join(RENDERS, out_name + ".png")
    bpy.ops.render.render(write_still=True)
    print("DONE", bpy.context.scene.render.filepath)


main()
