"""room.blend -> room.glb + woman.glb (ışık bake edilmiş, tarayıcı için).

Önce build_room.py çalışmış olmalı (room.blend). Çalıştırma (repo kökünde):
  "D:/Blender Foundation/Blender5.3/blender.exe" -b docs/room-assets/blender/room.blend -P docs/room-assets/blender/export_room.py -- [samples] [shell_px] [props_px]

Çıktı: docs/room-assets/export/
  room.glb        bake edilmiş oda (unlit), alevler, pencere manzarası, pikap tablası, slot/hotspot boşlukları, kamera
  woman.glb       iskeletli karakter + Sitting_Idle_Loop
  view_night.png  pencere manzarası (frontend başka manzaralarla değiştirir)
"""
import math
import os
import sys
import time

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "export"))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SAMPLES = int(argv[0]) if len(argv) > 0 else 64
SHELL_PX = int(argv[1]) if len(argv) > 1 else 2048
PROPS_PX = int(argv[2]) if len(argv) > 2 else 1024
FLAME_MATS = {"M_Flame", "M_Fire", "M_FireCore"}

sc = bpy.context.scene
vl = bpy.context.view_layer
os.makedirs(OUT, exist_ok=True)


def log(*a):
    print("[export]", *a, flush=True)


def coll_objects(name):
    c = bpy.data.collections.get(name)
    return list(c.all_objects) if c else []


def select(objs, active=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.hide_set(False)
        o.select_set(True)
    vl.objects.active = active or (objs[0] if objs else None)


def is_flame(o):
    return o.type == "MESH" and any(s.material and s.material.name in FLAME_MATS for s in o.material_slots)


def is_woman(o):
    return o.name.startswith("Woman") or (o.parent is not None and is_woman(o.parent))


def under(o, name):
    p = o.parent
    while p:
        if p.name == name:
            return True
        p = p.parent
    return False


# ---------------------------------------------------------------- 1. temizlik
def cleanup():
    for o in coll_objects("PreviewBooks"):
        bpy.data.objects.remove(o, do_unlink=True)
    for o in list(bpy.data.objects):
        if o.type == "FONT":
            bpy.data.objects.remove(o, do_unlink=True)
    for m in bpy.data.materials:
        if m.node_tree is None:
            continue
        for n in list(m.node_tree.nodes):
            if n.type == "TEX_IMAGE" and n.name != "BakeTarget" and (n.image is None or not n.image.has_data):
                log("missing image removed", m.name, n.image.name if n.image else None)
                m.node_tree.nodes.remove(n)
    meshes = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.startswith("Cut_") and not is_woman(o)]
    for o in meshes:
        if o.data.users > 1:
            o.data = o.data.copy()
        vl.objects.active = o
        for m in list(o.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=m.name)
            except RuntimeError as e:
                log("modifier skip", o.name, m.name, e)
                o.modifiers.remove(m)
    for o in list(bpy.data.objects):
        if o.name.startswith("Cut_"):
            bpy.data.objects.remove(o, do_unlink=True)
    for o in meshes:
        if o.name in bpy.data.objects and tuple(o.scale) != (1.0, 1.0, 1.0) and not o.name.startswith("WindowView"):
            select([o])
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


# ---------------------------------------------------------------- 2. pencere manzarası
def render_window_view():
    view = bpy.data.objects["WindowView"]
    cam_d = bpy.data.cameras.new("ViewCam")
    cam_d.type = "ORTHO"
    cam_d.ortho_scale = view.dimensions.y
    cam = bpy.data.objects.new("ViewCam", cam_d)
    sc.collection.objects.link(cam)
    cam.location = (view.location.x - 1.2, view.location.y, view.location.z)
    cam.rotation_euler = (math.radians(90), 0, math.radians(-90))
    old_cam, old = sc.camera, (sc.render.resolution_x, sc.render.resolution_y, sc.render.engine)
    sc.camera = cam
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 2048
    sc.render.resolution_y = round(2048 * view.dimensions.z / view.dimensions.y)
    path = os.path.join(OUT, "view_night.png")
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    sc.camera = old_cam
    sc.render.resolution_x, sc.render.resolution_y, sc.render.engine = old
    bpy.data.objects.remove(cam, do_unlink=True)

    w, h = view.dimensions.y, view.dimensions.z
    loc = view.location.copy()
    for o in list(bpy.data.objects):
        if o.name.startswith("WindowView"):
            bpy.data.objects.remove(o, do_unlink=True)
    me = bpy.data.meshes.new("WindowView")
    me.from_pydata([(0, -w / 2, -h / 2), (0, w / 2, -h / 2), (0, w / 2, h / 2), (0, -w / 2, h / 2)], [], [(0, 3, 2, 1)])
    uv = me.uv_layers.new(name="UVMap")
    for i, co in enumerate(((1, 0), (1, 1), (0, 1), (0, 0))):
        uv.data[i].uv = co
    me.materials.append(unlit_image("M_WindowView", bpy.data.images.load(path)))
    plane = bpy.data.objects.new("WindowView", me)
    plane.location = loc
    bpy.data.collections["Room"].objects.link(plane)
    log("window view", path)


# ---------------------------------------------------------------- malzeme yardımcıları
def unlit_image(name, image, uv_name="UVMap"):
    m = bpy.data.materials.new(name)
    nt = m.node_tree if m.node_tree else (setattr(m, "use_nodes", True) or m.node_tree)
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bg = nt.nodes.new("ShaderNodeBackground")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    uvn = nt.nodes.new("ShaderNodeUVMap")
    uvn.uv_map = uv_name
    nt.links.new(uvn.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    return m


def unlit_color(name, rgba):
    m = bpy.data.materials.new(name)
    nt = m.node_tree if m.node_tree else (setattr(m, "use_nodes", True) or m.node_tree)
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = rgba
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])
    return m


# ---------------------------------------------------------------- 3. bake
def setup_cycles():
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == kind]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == kind
                sc.cycles.device = "GPU"
                log("device", kind, gpus[0].name)
                break
        except TypeError:
            continue
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.render.bake.margin = 8
    sc.render.bake.use_clear = True


def lightmap_uv(objs):
    for o in objs:
        if "Lightmap" not in o.data.uv_layers:
            o.data.uv_layers.new(name="Lightmap")
        o.data.uv_layers.active = o.data.uv_layers["Lightmap"]
    select(objs)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin=0.0015)
    bpy.ops.object.mode_set(mode="OBJECT")


def denoise_and_save(img, path):
    """Bake görüntüsünü compositor'daki Denoise (OIDN) düğümünden geçirip görünüm dönüşümüyle kaydeder."""
    tree = bpy.data.node_groups.new("BakeDenoise", "CompositorNodeTree")
    tree.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    src = tree.nodes.new("CompositorNodeImage")
    src.image = img
    dn = tree.nodes.new("CompositorNodeDenoise")
    out = tree.nodes.new("NodeGroupOutput")
    tree.links.new(src.outputs["Image"], dn.inputs["Image"])
    tree.links.new(dn.outputs["Image"], out.inputs[0])
    old = (sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage,
           sc.compositing_node_group, sc.render.use_compositing)
    sc.render.engine = "BLENDER_WORKBENCH"
    sc.render.resolution_x = sc.render.resolution_y = img.size[0]
    sc.render.resolution_percentage = 100
    sc.compositing_node_group = tree
    sc.render.use_compositing = True
    hidden = [c for c in vl.layer_collection.children if not c.exclude]
    for c in hidden:
        c.exclude = True
    bpy.ops.render.render()
    for c in hidden:
        c.exclude = False
    bpy.data.images["Render Result"].save_render(path, scene=sc)
    (sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage,
     sc.compositing_node_group, sc.render.use_compositing) = old
    bpy.data.node_groups.remove(tree)


def bake_group(name, objs, px):
    t0 = time.time()
    lightmap_uv(objs)
    img = bpy.data.images.new(f"LM_{name}", px, px, alpha=False, float_buffer=True)
    nodes = []
    for o in objs:
        for s in o.material_slots:
            m = s.material
            if m is None:
                continue
            nt = m.node_tree
            n = nt.nodes.get("BakeTarget") or nt.nodes.new("ShaderNodeTexImage")
            n.name = "BakeTarget"
            n.image = img
            nt.nodes.active = n
            nodes.append(n)
    select(objs)
    t1 = time.time()
    bpy.ops.object.bake(type="COMBINED", pass_filter={"DIRECT", "INDIRECT", "DIFFUSE", "TRANSMISSION", "EMIT"},
                        uv_layer="Lightmap", margin=8, use_clear=True)
    t2 = time.time()
    path = os.path.join(OUT, f"lightmap_{name.lower()}.png")
    sc.render.image_settings.file_format = "PNG"
    denoise_and_save(img, path)
    log(f"baked {name}: {len(objs)} objects, {px}px, uv {t1 - t0:.0f}s, bake {t2 - t1:.0f}s, denoise {time.time() - t2:.0f}s")
    return bpy.data.images.load(path)


def finalize_group(name, objs, image, parent=None):
    mat = unlit_image(f"M_Baked_{name}", image, "UVMap")
    for o in objs:
        uvs = o.data.uv_layers
        for layer in [l for l in uvs if l.name != "Lightmap"]:
            uvs.remove(layer)
        uvs["Lightmap"].name = "UVMap"
        o.data.materials.clear()
        o.data.materials.append(mat)
    select(objs)
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.join()
    joined = vl.objects.active
    joined.name = joined.data.name = name
    if parent is not None:
        mw = joined.matrix_world.copy()
        joined.parent = parent
        joined.matrix_world = mw
    return joined


# ---------------------------------------------------------------- 4. kadın
def bake_woman():
    body = next((o for o in bpy.data.objects if o.name.startswith("Woman_Superhero")), None)
    if body is None:
        return
    img = bpy.data.images.new("Woman_Outfit", 1024, 1024, alpha=False)
    m = body.material_slots[0].material
    n = m.node_tree.nodes.new("ShaderNodeTexImage")
    n.image = img
    m.node_tree.nodes.active = n
    select([body])
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"COLOR"}, margin=8, use_clear=True)
    path = os.path.join(OUT, "woman_outfit.png")
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    new = bpy.data.materials.new("M_WomanOutfitBaked")
    nt = new.node_tree if new.node_tree else (setattr(new, "use_nodes", True) or new.node_tree)
    bsdf = next(x for x in nt.nodes if x.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(path)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.85
    body.data.materials.clear()
    body.data.materials.append(new)
    log("woman outfit baked")


# ---------------------------------------------------------------- 5. dışa aktarım
def export(path, objs, animations=False, cameras=False):
    select(objs)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_extras=True,
                              export_cameras=cameras, export_lights=False, export_apply=True,
                              export_image_format="WEBP", export_image_quality=90,
                              export_animations=animations, export_animation_mode="ACTIONS")
    log(f"exported {path} {os.path.getsize(path) / 1e6:.1f} MB")


def main():
    t0 = time.time()
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    cleanup()
    render_window_view()
    setup_cycles()

    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    flames = [o for o in meshes if is_flame(o)]
    keep = set(flames) | {o for o in meshes if is_woman(o) or o.name == "WindowView"}
    shell = [o for o in coll_objects("Room") + coll_objects("Library") if o.type == "MESH" and o not in keep]
    props = [o for o in coll_objects("Props") if o.type == "MESH" and o not in keep]
    platter = [o for o in props if under(o, "Turntable_Platter")]

    bake_woman()
    shell_img = bake_group("Shell", shell, SHELL_PX)
    props_img = bake_group("Props", props, PROPS_PX)

    for l in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(l, do_unlink=True)
    finalize_group("Room_Shell", shell, shell_img)
    plat = finalize_group("Turntable_PlatterMesh", platter, props_img, bpy.data.objects["Turntable_Platter"]) if platter else None
    finalize_group("Room_Props", [o for o in props if o not in platter], props_img)

    for i, f in enumerate(flames):
        col = f.material_slots[0].material.node_tree.nodes.get("Principled BSDF").inputs["Emission Color"].default_value
        f.data.materials.clear()
        f.data.materials.append(unlit_color(f"M_FlameUnlit{i}", tuple(col)))
        f.name = "flame_" + f.name.replace("_Flame", "").lower()

    slots_root = bpy.data.objects.new("Slots", None)
    sc.collection.objects.link(slots_root)
    for e in coll_objects("Slots"):
        mw = e.matrix_world.copy()
        e.parent = slots_root
        e.matrix_world = mw

    woman = [o for o in bpy.data.objects if is_woman(o)] + [o for o in bpy.data.objects if o.name == "WomanRig"]
    room = [o for o in bpy.data.objects if o not in woman and o.type in {"MESH", "EMPTY", "CAMERA"}
            and not o.name.startswith(("Bay_", "Armchair"))]
    room = [o for o in room if not (o.type == "EMPTY" and o.name == "WomanRig")]
    export(os.path.join(OUT, "room.glb"), room, cameras=True)
    export(os.path.join(OUT, "woman.glb"), woman, animations=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, "room_baked.blend"))
    log(f"done in {time.time() - t0:.0f}s; slots={len(coll_objects('Slots'))}")


main()
