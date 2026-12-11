"""把 Tripo 导出的家具/小物件处理成游戏可用的 GLB（Blender 无界面运行）。

用法：
  Blender -b -P scripts/blender/prep_prop.py -- <输入.glb> <输出目录> '<配置 JSON>'

配置（只写要改的项）：
  {"size": 1.8,           按最长的水平边缩放到这么多米（或用 "height": 0.9 按高度缩放）
   "tris": 30000,         减面目标（三角面）
   "tex": 1024,           贴图边长上限
   "rot": 0}              绕竖直轴先转多少度（让物件长边沿 X）
输出：<输出目录>/model.glb（+Y 朝上，底面着地 y=0，水平居中）、size.json（宽 x、高 y、深 z，米）、check.png
"""
import bpy
import json
import math
import os
import sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
cfg = {'tris': 30000, 'tex': 1024, 'rot': 0}
if len(argv) > 2:
    cfg.update(json.loads(argv[2]))
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in bpy.context.scene.objects:
    o.select_set(o.type == 'MESH')
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH':
        bpy.data.objects.remove(o)
obj.name = 'prop'

# 焊接重合顶点，避免减面在贴图接缝处开口
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=0.0001)
bpy.ops.object.mode_set(mode='OBJECT')

if cfg['rot']:
    obj.data.transform(Matrix.Rotation(math.radians(cfg['rot']), 4, 'Z'))


def bounds():
    vs = [v.co for v in obj.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    return mn, mx


mn, mx = bounds()
d = mx - mn
if 'height' in cfg:
    s = cfg['height'] / d.z
else:
    s = cfg.get('size', 1.0) / max(d.x, d.y)
obj.data.transform(Matrix.Translation(Vector((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z))))
obj.data.transform(Matrix.Scale(s, 4))
mn, mx = bounds()
d = mx - mn
print('尺寸（米）：', round(d.x, 3), round(d.y, 3), round(d.z, 3))

tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
if tris > cfg['tris']:
    m = obj.modifiers.new('dec', 'DECIMATE')
    m.ratio = cfg['tris'] / tris
    bpy.ops.object.modifier_apply(modifier='dec')
print('三角面：', tris, '→', sum(len(p.vertices) - 2 for p in obj.data.polygons))
for img in bpy.data.images:
    if img.size[0] > cfg['tex']:
        img.scale(cfg['tex'], cfg['tex'])

# 检查图：三分之四俯视，正交
scn = bpy.context.scene
scn.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
scn.render.resolution_x, scn.render.resolution_y = 900, 600
w = bpy.data.worlds.new('w'); w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.35, 0.35, 0.37, 1)
w.node_tree.nodes['Background'].inputs[1].default_value = 1.2
scn.world = w
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
scn.collection.objects.link(cam)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = max(d.x, d.y, d.z) * 1.6
c = Vector((0, 0, d.z / 2))
cam.location = c + Vector((1.6, -2.2, 1.6)) * max(d.x, d.y, d.z)
cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
scn.camera = cam
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
sun.data.energy = 3
sun.rotation_euler = (0.6, 0.2, 0.8)
scn.collection.objects.link(sun)
scn.render.filepath = os.path.join(OUT, 'check.png')
bpy.ops.render.render(write_still=True)
bpy.data.objects.remove(cam)
bpy.data.objects.remove(sun)

for o in bpy.context.scene.objects:
    o.select_set(o == obj)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'model.glb'), export_format='GLB', use_selection=True,
                          export_yup=True, export_image_format='JPEG', export_jpeg_quality=88)
# 最高处那一小撮顶点的水平中心（例如炉子烟囱口），游戏里用来接烟囱
top = [v.co for v in obj.data.vertices if v.co.z > mx.z - 0.03]
tc = sum(top, Vector()) / max(1, len(top))
# 坐标换成游戏里的 +Y 朝上：x 不变，Blender 的 y 对应游戏的 -z
json.dump({'x': round(d.x, 3), 'y': round(d.z, 3), 'z': round(d.y, 3),
           'top': [round(tc.x, 3), round(mx.z, 3), round(-tc.y, 3)]}, open(os.path.join(OUT, 'size.json'), 'w'))
print('导出完成：', OUT)
