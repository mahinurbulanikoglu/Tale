"""Raf yerlerini ana kameradan görünürlüğe göre sıralar.

Kullanım (repo kökünden):
  blender -b docs/room-assets/blender/room.blend -P docs/room-assets/blender/slot_order.py

Her slotta kitabın ön yüzünden üç noktaya kameradan ışın atılır; önü kapalı (kahve makinesi,
korkuluk, bölme kenarı) yerler sona kalır. Sonuç frontend/src/components/room/slotOrder.ts'e yazılır.
"""
import os

import bpy
from mathutils import Vector

MAX_SLOTS = 200
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "..", "frontend", "src", "components", "room", "slotOrder.ts"))
# Slotun yerel ekseninde (x raf boyunca, -y odaya doğru, z yukarı) kitap ön yüzündeki noktalar
SAMPLES = [Vector((-0.03, -0.15, 0.08)), Vector((0.0, -0.15, 0.17)), Vector((0.03, -0.15, 0.26))]

sc = bpy.context.scene
for layer in bpy.context.view_layer.layer_collection.children:
    if layer.name in {"PreviewBooks", "Slots", "Lights"}:
        layer.exclude = True
depsgraph = bpy.context.evaluated_depsgraph_get()
origin = sc.camera.matrix_world.translation.copy()

scores = []
for i in range(MAX_SLOTS):
    slot = bpy.data.objects[f"slot_{i:03d}"]
    visible = 0
    for local in SAMPLES:
        target = slot.matrix_world @ local
        direction = target - origin
        distance = direction.length
        hit, *_ = sc.ray_cast(depsgraph, origin, direction.normalized(), distance=distance - 0.03)
        visible += 0 if hit else 1
    scores.append(visible)

order = sorted(range(MAX_SLOTS), key=lambda i: (-scores[i], i))
counts = {n: scores.count(n) for n in range(len(SAMPLES) + 1)}
print("SLOT_VISIBILITY", counts)

rows = [", ".join(str(i) for i in order[k:k + 20]) for k in range(0, len(order), 20)]
with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write("// docs/room-assets/blender/slot_order.py üretir; elle düzenleme.\n")
    f.write("// Kitaplar bu sırayla boş yerlere konur: önce kameradan tamamen görünen raf yerleri.\n")
    f.write("export const SLOT_FILL_ORDER: readonly number[] = [\n")
    f.write("".join(f"  {row},\n" for row in rows))
    f.write("]\n")
print("WROTE", OUT)
