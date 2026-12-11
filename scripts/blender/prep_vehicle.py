"""把 Tripo 导出的整车模型处理成游戏可用的 GLB（Blender 无界面运行）。

用法：
  Blender -b -P scripts/blender/prep_vehicle.py -- <输入.glb> <输出目录> <配置.json>

配置 JSON（按车型写一份，放在 art-src/vehicles/<车型>/prep.json）：
  {
    "length": 4.4,               车长（米），整车按这个缩放
    "front": "-Y" | "+Y" | "-X" | "+X",   模型车头朝向（导入 Blender 后的坐标），不填就自动猜
    "wheels": [                   轮子：沿车长方向的位置（0 = 车尾，1 = 车头）与半径（米）；不填就自动估
       {"u": 0.18, "r": 0.31}, {"u": 0.80, "r": 0.31}
    ],                            加 "center": 0.08 表示这是车身正中的单个轮子（两轮车、三轮车前轮），数值是轮胎半宽（米）
                                  加 "track": 0.5, "tw": 0.1 表示左右一对轮子，轮心离中线 0.5 米、轮胎半宽 0.1 米（车斗比轮子宽时用）
    "tire_depth": 0.24,           从车身最外侧往里切多深算轮胎（米）
    "body_tris": 90000,           车身减面目标（三角面）
    "wheel_tris": 5000,           每个轮子减面目标
    "tex": 2048                   贴图边长上限
  }
只写需要改的项，其余用默认值。第一次跑可以只给 length，看检查图再补轮子位置。

输出：
  <输出目录>/model.glb      车身 body + 四个轮子 wheel_FL/FR/RL/RR（原点在轮心），+Y 朝上，车头朝 -Z
  <输出目录>/anchors.json   轮心、半径、车长宽高（米，游戏坐标）
  <输出目录>/check_side.png、check_top.png、check_rear.png  检查图（轮子染成红色）
"""
import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT, CFG_PATH = argv[0], argv[1], argv[2]
os.makedirs(OUT, exist_ok=True)
cfg = {'length': 4.4, 'tire_depth': 0.24, 'body_tris': 90000, 'wheel_tris': 5000, 'tex': 2048}
if os.path.exists(CFG_PATH):
    cfg.update(json.load(open(CFG_PATH)))

# ---------- 1. 导入并合成一个网格 ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in bpy.context.scene.objects:
    o.select_set(o.type == 'MESH')
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
car = bpy.context.view_layer.objects.active
# 去掉父级空物体，把变换烘进顶点
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH':
        bpy.data.objects.remove(o)
car.name = 'body'
print('导入完成：顶点', len(car.data.vertices), '面', len(car.data.polygons))
# 焊接贴图接缝处断开的重合顶点（贴图坐标存在面角上，焊接不影响贴图），
# 否则平滑会把接缝扯裂，减面也会在接缝处留破口
_bm = bmesh.new()
_bm.from_mesh(car.data)
bmesh.ops.remove_doubles(_bm, verts=_bm.verts, dist=1e-5)
bmesh.ops.recalc_face_normals(_bm, faces=_bm.faces)
_bm.to_mesh(car.data)
_bm.free()
print('焊接接缝后顶点：', len(car.data.vertices))

# ---------- 2. 摆正：车头转到 -Y，车长沿 Y，着地、居中、按真实车长缩放 ----------
def bounds(obj):
    xs = [v.co.x for v in obj.data.vertices]
    ys = [v.co.y for v in obj.data.vertices]
    zs = [v.co.z for v in obj.data.vertices]
    return (min(xs), max(xs)), (min(ys), max(ys)), (min(zs), max(zs))

(bx, by, bz) = bounds(car)
front = cfg.get('front')
if not front:
    # 车长方向取水平面上较长的那根轴；车头默认按 glTF 惯例（Tripo 正面朝 +Z → Blender -Y）
    front = '-Y' if (by[1] - by[0]) >= (bx[1] - bx[0]) else '+X'
rot = {'-Y': 0, '+Y': math.pi, '+X': -math.pi / 2, '-X': math.pi / 2}[front]
car.data.transform(Matrix.Rotation(rot, 4, 'Z'))
(bx, by, bz) = bounds(car)
center = Vector(((bx[0] + bx[1]) / 2, (by[0] + by[1]) / 2, bz[0]))
car.data.transform(Matrix.Translation(-center))
scale = cfg['length'] / (by[1] - by[0])
car.data.transform(Matrix.Scale(scale, 4))
(bx, by, bz) = bounds(car)
L, W, H = by[1] - by[0], bx[1] - bx[0], bz[1] - bz[0]
print(f'摆正后尺寸：长 {L:.2f} 宽 {W:.2f} 高 {H:.2f} 米（车头朝 -Y）')

# ---------- 3. 轮子位置：配置优先，否则用最低点自动估 ----------
verts = [v.co.copy() for v in car.data.vertices]
wheels_cfg = cfg.get('wheels')
if not wheels_cfg:
    low = [v for v in verts if v.z < 0.03 * H]
    front_pts = [v.y for v in low if v.y < 0]
    rear_pts = [v.y for v in low if v.y > 0]
    yf = sum(front_pts) / max(1, len(front_pts))
    yr = sum(rear_pts) / max(1, len(rear_pts))
    r_guess = 0.155 * L ** 0.5 * 0.5 + 0.12
    # u：0 = 车尾（+Y），1 = 车头（-Y）
    wheels_cfg = [{'u': (by[1] - yr) / L, 'r': r_guess}, {'u': (by[1] - yf) / L, 'r': r_guess}]
    print('自动估计轮子：', wheels_cfg)

axles = []
for wc in wheels_cfg:
    wy = by[1] - wc['u'] * L
    axles.append({'y': wy, 'r': wc['r'], 'front': wy < 0, 'center': wc.get('center'), 'track': wc.get('track'), 'tw': wc.get('tw', 0.1)})

# ---------- 4. 切出四个轮子 ----------
tire_depth = cfg['tire_depth']
wheel_objs = []
for ax in axles:
    for side in ((0,) if ax.get('center') else (-1, 1)):  # 车头朝 -Y 时：-1 = -X = 车的右侧，+1 = +X = 车的左侧；0 = 正中单轮
        bm = bmesh.new()
        bm.from_mesh(car.data)
        if side:
            outer = max(v.co.x * side for v in bm.verts)  # 车身最外侧
            inner = outer - tire_depth
        cz = ax['r']
        sel = []
        for f in bm.faces:
            ok = True
            for v in f.verts:
                d = math.hypot(v.co.y - ax['y'], v.co.z - cz)
                if not side:
                    off_side = abs(v.co.x) > ax['center']
                elif ax.get('track'):
                    off_side = abs(v.co.x * side - ax['track']) > ax['tw']  # 指定了轮距：只认轮心两侧 tw 以内
                else:
                    off_side = v.co.x * side < inner
                if d > ax['r'] * 1.0 or off_side:
                    ok = False
                    break
            if ok:
                sel.append(f)
        name = ('wheel_F' if ax['front'] else 'wheel_R') + ('' if not side else ('R' if side < 0 else 'L'))
        if not sel:
            print('没切到轮子：', name)
            bm.free()
            continue
        # 新物体放选中的面，车身里删掉这些面
        wb = bmesh.new()
        vmap = {}
        uv_src = bm.loops.layers.uv.active
        uv_dst = wb.loops.layers.uv.new('UVMap') if uv_src else None
        for f in sel:
            nv = []
            for v in f.verts:
                if v not in vmap:
                    vmap[v] = wb.verts.new(v.co)
                nv.append(vmap[v])
            try:
                nf = wb.faces.new(nv)
            except ValueError:
                continue
            nf.material_index = f.material_index
            if uv_src:
                for l_src, l_dst in zip(f.loops, nf.loops):
                    l_dst[uv_dst].uv = l_src[uv_src].uv
        bmesh.ops.delete(bm, geom=sel, context='FACES_ONLY')
        bm.to_mesh(car.data)
        bm.free()
        me = bpy.data.meshes.new(name)
        wb.to_mesh(me)
        wb.free()
        for mat in car.data.materials:
            me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        # 原点放到轮心
        xs = [v.co.x for v in me.vertices]
        cx = (min(xs) + max(xs)) / 2
        pivot = Vector((cx, ax['y'], cz))
        me.transform(Matrix.Translation(-pivot))
        ob.location = pivot
        wheel_objs.append((ob, ax, side, cx))
        print(f'{name}：{len(me.polygons)} 面，轮心 ({cx:.2f}, {ax["y"]:.2f}, {cz:.2f})')

# ---------- 5. 减面 ----------
def decimate(obj, target_tris):
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    if tris <= target_tris:
        return tris
    m = obj.modifiers.new('dec', 'DECIMATE')
    m.ratio = target_tris / tris
    m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    for o in bpy.context.scene.objects:
        o.select_set(o == obj)
    bpy.ops.object.modifier_apply(modifier='dec')
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)

# 减面前轻度平滑：压平 Tripo 表面的细碎噪点（面板缝等细节在贴图和法线贴图里，不靠几何）
if cfg.get('smooth', 0) > 0:
    sm = car.modifiers.new('sm', 'SMOOTH')
    sm.factor = 0.5
    sm.iterations = int(cfg['smooth'])
    bpy.context.view_layer.objects.active = car
    for o in bpy.context.scene.objects:
        o.select_set(o == car)
    bpy.ops.object.modifier_apply(modifier='sm')
print('车身减面后三角面：', decimate(car, cfg['body_tris']))
for ob, *_ in wheel_objs:
    decimate(ob, cfg['wheel_tris'])

# 平滑着色（避免减面后满身折面）
for ob in [car] + [w[0] for w in wheel_objs]:
    for p in ob.data.polygons:
        p.use_smooth = True

# ---------- 6. 贴图降到上限尺寸 ----------
for img in bpy.data.images:
    if img.size[0] > cfg['tex']:
        img.scale(cfg['tex'], cfg['tex'])
        print('贴图缩小：', img.name, '→', cfg['tex'])

# ---------- 7. 检查图（轮子染红，正交相机） ----------
def render_check(name, cam_loc, cam_rot, ortho):
    scn = bpy.context.scene
    scn.render.engine = 'BLENDER_WORKBENCH'
    scn.display.shading.light = 'STUDIO'
    scn.display.shading.color_type = 'OBJECT'
    scn.render.resolution_x, scn.render.resolution_y = 1400, 700
    car.color = (0.75, 0.75, 0.78, 1)
    for ob, *_ in wheel_objs:
        ob.color = (0.9, 0.1, 0.1, 1)
    cam_data = bpy.data.cameras.new('c')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = ortho
    cam = bpy.data.objects.new('cam', cam_data)
    scn.collection.objects.link(cam)
    cam.location = cam_loc
    cam.rotation_euler = cam_rot
    scn.camera = cam
    scn.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)

render_check('check_side.png', (-20, 0, H / 2), (math.pi / 2, 0, -math.pi / 2), max(L * 1.15, H * 2.3))
render_check('check_top.png', (0, 0, 20), (0, 0, 0), L * 1.15)
render_check('check_rear.png', (0, 20, H / 2), (math.pi / 2, 0, math.pi), max(W * 1.3, H * 2.3))

# ---------- 8. 导出（+Y 朝上；Blender 的 -Y 车头导出后是 glTF 的 +Z，游戏里再转向） ----------
for o in bpy.context.scene.objects:
    o.select_set(o.type == 'MESH')
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'model.glb'),
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_image_format='JPEG',
    export_jpeg_quality=86,
    export_apply=True,
)

# 锚点：换算成游戏坐标（x 右，y 上，z 向后；车头朝 -Z）。
# 游戏里把模型绕 Y 轴转 180°，于是 游戏 x = -Blender x，游戏 z = Blender y。
anchors = {
    'length': L, 'width': W, 'height': H,
    'wheels': [
        {'name': ob.name, 'x': -cx, 'y': ax['r'], 'z': ax['y'], 'r': ax['r'], 'front': ax['front']}
        for ob, ax, side, cx in wheel_objs
    ],
}
json.dump(anchors, open(os.path.join(OUT, 'anchors.json'), 'w'), ensure_ascii=False, indent=2)
print('完成：', os.path.join(OUT, 'model.glb'), os.path.getsize(os.path.join(OUT, 'model.glb')) // 1024, 'KB')
