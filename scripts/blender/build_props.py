"""车内家具：用脚本在 Blender 里直接建模（参数化，按车型改尺寸），导出游戏用 GLB。

用法：
  Blender -b -P scripts/blender/build_props.py -- <物件编号[,物件编号...]> <输出根目录> ['<参数 JSON>'] [--sheet <检查图.png>]
例：
  Blender -b -P scripts/blender/build_props.py -- bunk,locker,sofa_bench,fold_table,shelf assets/models/props --sheet /tmp/sheet.png
每个物件输出到 <输出根目录>/<编号>/model.glb 和 size.json（宽 x、高 y、深 z，米；正面朝 +x）。
材质贴图在 assets/textures/props/ 下，按“米”平铺（盒形投影），所以同一张贴图在大小不同的家具上密度一致。
"""
import bpy
import bmesh
import json
import math
import os
import sys
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEX = os.path.join(ROOT, 'assets', 'textures', 'props')

argv = sys.argv[sys.argv.index('--') + 1:]
SHEET = None
if '--sheet' in argv:
    i = argv.index('--sheet'); SHEET = argv[i + 1]; argv = argv[:i] + argv[i + 2:]
IDS = argv[0].split(',')
OUT = argv[1]
PARAMS = json.loads(argv[2]) if len(argv) > 2 else {}


# ---------- 材质 ----------
_mats = {}


def mat(name, tex=None, tile=1.0, color=(1, 1, 1), rough=0.6, metal=0.0):
    """tex：贴图文件名（不含扩展名）；tile：一张贴图覆盖多少米；color：乘在贴图上的颜色。"""
    key = (name,)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if tex:
        img = bpy.data.images.load(os.path.join(TEX, tex + '.jpg'), check_existing=True)
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img
        if color != (1, 1, 1):
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            nt.links.new(tn.outputs['Color'], mix.inputs[6])
            mix.inputs[7].default_value = (*color, 1)
            nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
        else:
            nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = (*color, 1)
    m['tile'] = tile
    _mats[key] = m
    return m


def M():
    """本批家具共用的材质表。"""
    return {
        'olive': mat('涂装钢·橄榄绿', 'paint_olive', 0.8, rough=0.55, metal=0.5),
        'gray': mat('涂装钢·工业灰', 'paint_gray', 0.8, color=(0.5, 0.55, 0.6), rough=0.5, metal=0.5),
        'steel': mat('钢管·深灰', None, color=(0.09, 0.09, 0.1), rough=0.38, metal=0.9),
        'dark': mat('缝隙·近黑', None, color=(0.015, 0.015, 0.017), rough=0.8, metal=0.2),
        'wood': mat('旧松木', 'wood_plank', 0.9, color=(0.5, 0.4, 0.33), rough=0.72),
        'canvas': mat('帆布', 'canvas', 0.5, color=(0.62, 0.62, 0.55), rough=0.92),
        'leather': mat('旧皮革', 'upholstery', 0.6, rough=0.48),
        'wool': mat('羊毛毯', 'fabric_wool', 0.5, rough=0.98),
        'brass': mat('黄铜', None, color=(0.55, 0.4, 0.18), rough=0.32, metal=1.0),
        'piping': mat('滚边', 'canvas', 0.5, color=(0.3, 0.3, 0.26), rough=0.9),
    }


# ---------- 基本形体 ----------
def _link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def box(size, loc, material, bevel=0.004, segs=2, name='box'):
    sx, sy, sz = size
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    bm.to_mesh(me); bm.free()
    ob = _link(bpy.data.objects.new(name, me))
    ob.location = Vector(loc)
    ob.data.materials.append(material)
    if bevel > 0:
        b = ob.modifiers.new('倒角', 'BEVEL'); b.width = min(bevel, min(size) * 0.45); b.segments = segs
        b.limit_method = 'ANGLE'; b.harden_normals = False
    return ob


def cushion(size, loc, material, r=0.035, name='cushion'):
    """软垫：大圆角、多段倒角的盒子。"""
    return box(size, loc, material, bevel=r, segs=5, name=name)


def tube(p0, p1, r, material, segs=14, name='tube'):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=d.length)
    bm.to_mesh(me); bm.free()
    ob = _link(bpy.data.objects.new(name, me))
    ob.location = (p0 + p1) / 2
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    ob.data.materials.append(material)
    b = ob.modifiers.new('倒角', 'BEVEL'); b.width = r * 0.25; b.segments = 2; b.limit_method = 'ANGLE'
    return ob


def finish(objs, name):
    """应用修改器、按米做盒形投影 UV、合并成一个物件、按角度平滑。"""
    dg = bpy.context.evaluated_depsgraph_get()
    meshes = []
    for ob in objs:
        ev = ob.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev)
        me.transform(ob.matrix_world)
        meshes.append(me)
    for ob in objs:
        bpy.data.objects.remove(ob)
    bm = bmesh.new()
    mat_list = []
    for me in meshes:
        idx_map = []
        for m in me.materials:
            if m not in mat_list:
                mat_list.append(m)
            idx_map.append(mat_list.index(m))
        tmp = bmesh.new(); tmp.from_mesh(me)
        for f in tmp.faces:
            f.material_index = idx_map[f.material_index] if idx_map else 0
        tmp.to_mesh(me); tmp.free()
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    # 盒形投影：按面法线最大的轴取另外两个轴的坐标，除以材质的平铺尺寸
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][ax]
        tile = mat_list[f.material_index].get('tile', 1.0) if mat_list else 1.0
        for l in f.loops:
            co = l.vert.co
            l[uv].uv = (co[a] / tile, co[b] / tile)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    for m in mat_list:
        me.materials.append(m)
    ob = _link(bpy.data.objects.new(name, me))
    for p in me.polygons:
        p.use_smooth = True
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.scene.objects:
        o.select_set(o == ob)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    except Exception:
        pass
    return ob


# ---------- 家具 ----------
# 坐标：x = 正面方向（玩家看过来的一侧为 +x），y = 长度方向，z 朝上；原点在底面中心

def build_bunk(p):
    """上下铺：钢管床架 + 两张帆布床垫 + 羊毛毯 + 枕头 + 床尾爬梯。"""
    m = M()
    L, W, H = p.get('L', 1.95), p.get('W', 0.82), p.get('H', 1.62)
    r = 0.022
    o = []
    hx, hy = W / 2 - r, L / 2 - r
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(tube((sx * hx, sy * hy, 0), (sx * hx, sy * hy, H), r, m['steel']))
            o.append(box((0.07, 0.07, 0.012), (sx * hx, sy * hy, 0.006), m['steel'], 0.003))  # 脚垫
    for z in (0.32, 0.32 + 0.82):
        for sx in (-1, 1):
            o.append(tube((sx * hx, -hy, z), (sx * hx, hy, z), r * 0.9, m['steel']))
        for sy in (-1, 1):
            o.append(tube((-hx, sy * hy, z), (hx, sy * hy, z), r * 0.9, m['steel']))
        # 床板：几根横撑上铺一块薄钢板
        for k in range(5):
            y = -hy + (k + 0.5) * (2 * hy / 5)
            o.append(tube((-hx, y, z - 0.01), (hx, y, z - 0.01), 0.012, m['steel'], 10))
        o.append(box((W - 0.06, L - 0.06, 0.012), (0, 0, z + 0.016), m['olive'], 0.003))
        mt = 0.13
        o.append(cushion((W - 0.1, L - 0.1, mt), (0, 0, z + 0.022 + mt / 2), m['canvas'], r=0.04))
        # 床垫上下两圈包边（深色滚边），让床垫有缝制感
        mw, ml = (W - 0.1) / 2 - 0.012, (L - 0.1) / 2 - 0.012
        for zz in (z + 0.022 + mt - 0.012, z + 0.022 + 0.012):
            for sx in (-1, 1):
                o.append(tube((sx * mw, -ml, zz), (sx * mw, ml, zz), 0.008, m['piping'], 8))
            for sy in (-1, 1):
                o.append(tube((-mw, sy * ml, zz), (mw, sy * ml, zz), 0.008, m['piping'], 8))
        # 叠好的毯子（床尾）与枕头（床头）
        o.append(cushion((W - 0.14, 0.42, 0.07), (0, hy - 0.3, z + 0.022 + mt + 0.035), m['wool'], r=0.025))
        o.append(cushion((W * 0.55, 0.3, 0.1), (0, -hy + 0.25, z + 0.022 + mt + 0.05), m['canvas'], r=0.045))
    # 上铺护栏（靠外侧）
    zt = 0.32 + 0.82
    o.append(tube((hx, -hy, zt + 0.28), (hx, hy * 0.35, zt + 0.28), r * 0.8, m['steel']))
    o.append(tube((hx, hy * 0.35, zt), (hx, hy * 0.35, zt + 0.28), r * 0.8, m['steel']))
    # 床尾爬梯（正面一侧）
    ly = hy - 0.05
    for k in range(4):
        z = 0.32 + 0.2 * (k + 1)
        o.append(tube((hx, ly - 0.32, z), (hx, ly, z), 0.014, m['steel'], 10))
    o.append(tube((hx, ly - 0.32, 0.32), (hx, ly - 0.32, zt + 0.28), r * 0.8, m['steel']))
    return finish(o, 'bunk')


def build_locker(p):
    """双门钢制储物柜：门缝、百叶通风口、把手、铭牌框、四个支脚。"""
    m = M()
    W, D, H = p.get('W', 0.62), p.get('D', 0.46), p.get('H', 1.55)
    o = []
    o.append(box((D, W, H - 0.05), (0, 0, 0.05 + (H - 0.05) / 2), m['gray'], 0.006))
    gap = 0.006
    dw = W / 2 - gap
    for sy in (-1, 1):
        cy = sy * (gap / 2 + dw / 2)
        # 门板略凸出柜体
        o.append(box((0.012, dw - 0.02, H - 0.16), (D / 2 + 0.004, cy, 0.05 + (H - 0.05) / 2), m['gray'], 0.004))
        # 百叶通风口：上、下各 5 条
        for base in (H - 0.32, 0.24):
            for k in range(5):
                o.append(box((0.008, dw * 0.55, 0.012), (D / 2 + 0.011, cy, base + k * 0.028), m['dark'], 0.002))
        # 竖把手
        hy = cy - sy * (dw / 2 - 0.05)
        o.append(tube((D / 2 + 0.03, hy, H * 0.48), (D / 2 + 0.03, hy, H * 0.62), 0.009, m['steel'], 10))
        for z in (H * 0.48, H * 0.62):
            o.append(tube((D / 2 + 0.01, hy, z), (D / 2 + 0.03, hy, z), 0.007, m['steel'], 8))
    # 中缝的暗线
    o.append(box((0.01, gap, H - 0.16), (D / 2 + 0.002, 0, 0.05 + (H - 0.05) / 2), m['dark'], 0))
    # 铭牌框（空白，不写字）
    o.append(box((0.006, 0.12, 0.05), (D / 2 + 0.012, -(gap / 2 + dw / 2), H - 0.18), m['brass'], 0.002))
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(box((0.05, 0.05, 0.05), (sx * (D / 2 - 0.05), sy * (W / 2 - 0.05), 0.025), m['steel'], 0.004))
    return finish(o, 'locker')


def build_sofa_bench(p):
    """皮面长条沙发：木框底座、坐垫两块、靠垫两块、两侧扶手。"""
    m = M()
    L, D, H = p.get('L', 1.35), p.get('D', 0.62), p.get('H', 0.82)
    o = []
    seat_z = 0.24
    o.append(box((D, L, seat_z), (0, 0, seat_z / 2), m['wood'], 0.008))
    o.append(box((0.03, L + 0.004, 0.05), (D / 2, 0, 0.025), m['dark'], 0.004))  # 底部踢脚阴影条
    arm_w = 0.12
    inner = L - 2 * arm_w
    for sy in (-1, 1):
        o.append(cushion((D, arm_w, 0.56), (0, sy * (L / 2 - arm_w / 2), 0.28), m['leather'], r=0.05))
    o.append(cushion((0.16, inner, H - seat_z), (-D / 2 + 0.08, 0, seat_z + (H - seat_z) / 2), m['leather'], r=0.05))
    for k in (-1, 1):
        cy = k * inner / 4
        o.append(cushion((D - 0.17, inner / 2 - 0.01, 0.14), (0.085, cy, seat_z + 0.07), m['leather'], r=0.05))
        o.append(cushion((0.14, inner / 2 - 0.02, 0.36), (-D / 2 + 0.22, cy, seat_z + 0.14 + 0.2), m['leather'], r=0.055))
    return finish(o, 'sofa_bench')


def build_fold_table(p):
    """折叠小桌：木板桌面、钢边框、交叉钢管腿。"""
    m = M()
    W, D, H = p.get('W', 0.8), p.get('D', 0.55), p.get('H', 0.68)
    o = []
    o.append(box((D, W, 0.03), (0, 0, H - 0.015), m['wood'], 0.006))
    for sx in (-1, 1):
        o.append(box((0.025, W, 0.04), (sx * (D / 2 - 0.0125), 0, H - 0.045), m['steel'], 0.003))
    for sy in (-1, 1):
        y = sy * (W / 2 - 0.06)
        o.append(tube((-D / 2 + 0.04, y, 0.0), (D / 2 - 0.04, y, H - 0.06), 0.013, m['steel']))
        o.append(tube((D / 2 - 0.04, y, 0.0), (-D / 2 + 0.04, y, H - 0.06), 0.013, m['steel']))
        o.append(tube((0, y - 0.015, H * 0.45), (0, y + 0.015, H * 0.45), 0.018, m['steel'], 10))
    o.append(tube((-D / 2 + 0.05, -W / 2 + 0.06, 0.12), (-D / 2 + 0.05, W / 2 - 0.06, 0.12), 0.01, m['steel']))
    return finish(o, 'fold_table')


def build_shelf(p):
    """角钢货架：四根立柱、四层木板、斜拉撑。"""
    m = M()
    W, D, H = p.get('W', 0.9), p.get('D', 0.4), p.get('H', 1.5)
    o = []
    a = 0.035
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (D / 2 - a / 2), sy * (W / 2 - a / 2)
            o.append(box((a, 0.004, H), (x, y - sy * (a / 2 - 0.002), H / 2), m['olive'], 0.0015))
            o.append(box((0.004, a, H), (x - sx * (a / 2 - 0.002), y, H / 2), m['olive'], 0.0015))
    levels = [0.08, 0.5, 0.92, H - 0.03]
    for z in levels:
        o.append(box((D - 0.01, W - 0.01, 0.02), (0, 0, z), m['wood'], 0.004))
        for sx in (-1, 1):
            o.append(box((0.004, W, 0.03), (sx * (D / 2 - 0.002), 0, z - 0.02), m['olive'], 0.0015))
    # 背面斜拉撑
    o.append(tube((-D / 2 + 0.01, -W / 2 + 0.03, 0.1), (-D / 2 + 0.01, W / 2 - 0.03, 0.9), 0.006, m['steel'], 8))
    o.append(tube((-D / 2 + 0.01, W / 2 - 0.03, 0.1), (-D / 2 + 0.01, -W / 2 + 0.03, 0.9), 0.006, m['steel'], 8))
    return finish(o, 'shelf')


BUILDERS = {
    'bunk': build_bunk, 'locker': build_locker, 'sofa_bench': build_sofa_bench,
    'fold_table': build_fold_table, 'shelf': build_shelf,
}


def export(ob, pid):
    d = os.path.join(OUT, pid)
    os.makedirs(d, exist_ok=True)
    for o in bpy.context.scene.objects:
        o.select_set(o == ob)
    bpy.ops.export_scene.gltf(filepath=os.path.join(d, 'model.glb'), export_format='GLB', use_selection=True,
                              export_yup=True, export_image_format='JPEG', export_jpeg_quality=85)
    vs = [ob.matrix_world @ v.co for v in ob.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    dd = mx - mn
    json.dump({'x': round(dd.x, 3), 'y': round(dd.z, 3), 'z': round(dd.y, 3), 'top': [0, round(mx.z, 3), 0], 'made': 'blender'},
              open(os.path.join(d, 'size.json'), 'w'))
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    print(f'完成 {pid}：{dd.x:.2f}×{dd.y:.2f}×{dd.z:.2f} 米，{tris} 三角面', flush=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
built = []
for pid in IDS:
    ob = BUILDERS[pid](PARAMS.get(pid, {}))
    export(ob, pid)
    built.append(ob)

# ---------- 检查图：所有物件排成一排，三分之四俯视，暖色主光 + 冷色补光 + 地面接投影 ----------
if SHEET:
    scn = bpy.context.scene
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    scn.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    scn.render.resolution_x, scn.render.resolution_y = 1800, 900
    scn.view_settings.view_transform = 'AgX'
    x = 0.0
    for ob in built:
        vs = [v.co for v in ob.data.vertices]
        w = max(v.y for v in vs) - min(v.y for v in vs)
        ob.location.y = x + w / 2
        x += w + 0.35
    total = x - 0.35
    for ob in built:
        ob.location.y -= total / 2
    floor = box((8, 12, 0.02), (0, 0, -0.01), mat('地面', None, color=(0.16, 0.15, 0.14), rough=0.8), 0)
    w = bpy.data.worlds.new('w'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.03, 0.035, 0.045, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    scn.world = w
    key = bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA'))
    key.data.energy = 900; key.data.size = 2.5; key.data.color = (1.0, 0.78, 0.55)
    key.location = (3.2, -2.0, 3.2)
    key.rotation_euler = (Vector((0, 0, 0.6)) - key.location).to_track_quat('-Z', 'Y').to_euler()
    _link(key)
    fill = bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'AREA'))
    fill.data.energy = 250; fill.data.size = 3; fill.data.color = (0.6, 0.72, 1.0)
    fill.location = (1.5, 3.5, 2.0)
    fill.rotation_euler = (Vector((0, 0, 0.6)) - fill.location).to_track_quat('-Z', 'Y').to_euler()
    _link(fill)
    cam = _link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam')))
    cam.data.lens = 40
    tgt = Vector((0, 0, 0.6))
    cam.location = tgt + Vector((total * 0.85 + 1.0, -total * 0.35, total * 0.4 + 0.4))
    cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scn.camera = cam
    scn.render.filepath = SHEET
    bpy.ops.render.render(write_still=True)
    print('检查图：', SHEET)
