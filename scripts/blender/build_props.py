"""车内家具库：用脚本在 Blender 里直接建模（参数化，按车型改尺寸），导出游戏用 GLB。

用法：
  Blender -b -P scripts/blender/build_props.py -- <物件编号[,...] 或 all> <输出根目录> ['<参数 JSON>'] [--sheet <检查图.png>]
例：
  Blender -b -P scripts/blender/build_props.py -- all assets/models/props --sheet /tmp/sheet.png
每个物件输出到 <输出根目录>/<编号>/model.glb 和 size.json（宽 x、高 y、深 z，米；正面朝 +x，长边沿 z）。
坐标约定（Blender 里）：x = 正面朝向（玩家看过来的一侧为 +x），y = 沿墙的长度方向，z 朝上；原点在底面中心。
材质贴图在 assets/textures/props/ 下，按“米”平铺（盒形投影），同一张贴图在大小不同的家具上密度一致。
"""
import bpy
import bmesh
import json
import math
import os
import random
import sys
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEX = os.path.join(ROOT, 'assets', 'textures', 'props')

argv = sys.argv[sys.argv.index('--') + 1:]
SHEET = None
if '--sheet' in argv:
    i = argv.index('--sheet'); SHEET = argv[i + 1]; argv = argv[:i] + argv[i + 2:]
IDS_ARG = argv[0]
OUT = argv[1]
PARAMS = json.loads(argv[2]) if len(argv) > 2 else {}


# =====================================================================
# 材质
# =====================================================================
_mats = {}


def mat(name, tex=None, tile=1.0, color=(1, 1, 1), rough=0.6, metal=0.0, emit=None, emit_strength=0.0):
    """tex：贴图文件名（不含扩展名）；tile：一张贴图覆盖多少米；color：乘在贴图上的颜色；emit：自发光颜色。"""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if tex:
        img = bpy.data.images.load(os.path.join(TEX, tex + '.jpg'), check_existing=True)
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img
        if tuple(color) != (1, 1, 1):
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            nt.links.new(tn.outputs['Color'], mix.inputs[6])
            mix.inputs[7].default_value = (*color, 1)
            nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
        else:
            nt.links.new(tn.outputs['Color'], bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value = (*color, 1)
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*emit, 1)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    m['tile'] = tile
    _mats[name] = m
    return m


def MT():
    """家具共用材质表。"""
    return {
        'olive': mat('涂装钢·橄榄绿', 'paint_olive', 0.8, rough=0.55, metal=0.5),
        'gray': mat('涂装钢·工业灰', 'paint_gray', 0.8, color=(0.5, 0.55, 0.6), rough=0.5, metal=0.5),
        'darkgray': mat('涂装钢·深灰', 'paint_gray', 0.8, color=(0.22, 0.23, 0.25), rough=0.5, metal=0.55),
        'white': mat('白搪瓷', 'paint_white', 0.8, rough=0.35, metal=0.2),
        'red': mat('涂装钢·消防红', 'paint_white', 0.8, color=(0.55, 0.08, 0.06), rough=0.42, metal=0.3),
        'steel': mat('钢管·深灰', None, color=(0.09, 0.09, 0.1), rough=0.38, metal=0.9),
        'chrome': mat('镀铬', None, color=(0.55, 0.56, 0.58), rough=0.15, metal=1.0),
        'iron': mat('铸铁', None, color=(0.05, 0.045, 0.04), rough=0.7, metal=0.6),
        'dark': mat('缝隙·近黑', None, color=(0.015, 0.015, 0.017), rough=0.8, metal=0.2),
        'rubber': mat('橡胶', None, color=(0.02, 0.02, 0.02), rough=0.9),
        'wood': mat('旧松木', 'wood_plank', 0.9, color=(0.5, 0.4, 0.33), rough=0.72),
        'wood_dark': mat('深色木', 'wood_plank', 0.9, color=(0.26, 0.17, 0.12), rough=0.6),
        'canvas': mat('帆布', 'canvas', 0.5, color=(0.62, 0.62, 0.55), rough=0.92),
        'piping': mat('滚边', 'canvas', 0.5, color=(0.3, 0.3, 0.26), rough=0.9),
        'leather': mat('旧皮革', 'upholstery', 0.6, rough=0.48),
        'leather_black': mat('黑皮革', 'upholstery', 0.6, color=(0.25, 0.22, 0.2), rough=0.45),
        'wool': mat('羊毛毯', 'fabric_wool', 0.5, rough=0.98),
        'quilt': mat('拼布被', 'quilt', 0.7, rough=0.95),
        'mattress': mat('床垫布', 'mattress', 0.6, rough=0.9),
        'linen': mat('白床单', 'mattress', 0.6, color=(1.0, 0.98, 0.94), rough=0.92),
        'seat_blue': mat('座椅绒布', 'fabric_wool', 0.4, color=(0.35, 0.5, 0.85), rough=0.95),
        'brass': mat('黄铜', None, color=(0.55, 0.4, 0.18), rough=0.32, metal=1.0),
        'copper': mat('紫铜线圈', None, color=(0.62, 0.3, 0.16), rough=0.3, metal=1.0),
        'gold': mat('金条', None, color=(0.85, 0.62, 0.2), rough=0.22, metal=1.0),
        'plastic_blue': mat('蓝塑料', None, color=(0.035, 0.1, 0.2), rough=0.55),
        'plastic_black': mat('黑塑料', None, color=(0.03, 0.03, 0.035), rough=0.55),
        'soil': mat('土壤', 'canvas', 0.3, color=(0.16, 0.1, 0.06), rough=1.0),
        'leaf': mat('叶子', None, color=(0.12, 0.32, 0.08), rough=0.55),
        'leaf2': mat('叶子·嫩', None, color=(0.25, 0.45, 0.1), rough=0.55),
        'glass_amber': mat('玻璃瓶·琥珀', None, color=(0.32, 0.15, 0.03), rough=0.08),
        'glass_green': mat('玻璃瓶·绿', None, color=(0.05, 0.2, 0.08), rough=0.08),
        'glass_clear': mat('玻璃瓶·透', None, color=(0.5, 0.55, 0.52), rough=0.05, metal=0.2),
        'iv_bag': mat('输液袋', None, color=(0.75, 0.85, 0.95), rough=0.3),
        'cross_red': mat('红十字', None, color=(0.6, 0.04, 0.04), rough=0.5),
        'screen': mat('屏幕', None, color=(0.02, 0.05, 0.04), rough=0.2, emit=(0.15, 0.75, 0.5), emit_strength=2.5),
        'screen_blue': mat('屏幕·蓝', None, color=(0.02, 0.03, 0.06), rough=0.2, emit=(0.2, 0.5, 1.0), emit_strength=2.5),
        'led_green': mat('指示灯·绿', None, color=(0.02, 0.1, 0.02), emit=(0.2, 1.0, 0.3), emit_strength=6),
        'led_amber': mat('指示灯·琥珀', None, color=(0.1, 0.06, 0.0), emit=(1.0, 0.55, 0.1), emit_strength=6),
        'grow_led': mat('植物灯', None, color=(0.1, 0.02, 0.08), emit=(1.0, 0.3, 0.85), emit_strength=5),
        'glow_orange': mat('炉膛火光', None, color=(0.2, 0.05, 0.0), emit=(1.0, 0.42, 0.08), emit_strength=8),
        'glow_cyan': mat('核心辉光', None, color=(0.0, 0.1, 0.12), emit=(0.25, 0.95, 1.0), emit_strength=6),
        'glow_blue': mat('电弧辉光', None, color=(0.0, 0.03, 0.12), emit=(0.35, 0.55, 1.0), emit_strength=6),
    }


# =====================================================================
# 基本形体
# =====================================================================
def _link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _mesh_ob(name, bm, material):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    ob = _link(bpy.data.objects.new(name, me))
    ob.data.materials.append(material)
    return ob


def box(size, loc, material, bevel=0.004, segs=2, name='box', rot=None):
    sx, sy, sz = size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    ob = _mesh_ob(name, bm, material)
    ob.location = Vector(loc)
    if rot:
        ob.rotation_euler = rot
    if bevel > 0:
        b = ob.modifiers.new('倒角', 'BEVEL'); b.width = min(bevel, min(size) * 0.45); b.segments = segs
        b.limit_method = 'ANGLE'
    return ob


def soft(size, loc, material, puff=0.25, crease=0.0, r=0.035, name='soft', rot=None):
    """软物件（床垫、枕头、坐垫）：圆角盒子 + 细分，导出前顶面鼓起、加压痕。"""
    ob = box(size, loc, material, bevel=r, segs=3, name=name, rot=rot)
    sub = ob.modifiers.new('细分', 'SUBSURF'); sub.levels = 1; sub.render_levels = 1
    ob['puff'] = puff
    ob['crease'] = crease
    ob['dims'] = list(size)
    return ob


cushion = soft


def tube(p0, p1, r, material, segs=14, name='tube'):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r, depth=max(d.length, 1e-4))
    ob = _mesh_ob(name, bm, material)
    ob.location = (p0 + p1) / 2
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    b = ob.modifiers.new('倒角', 'BEVEL'); b.width = r * 0.25; b.segments = 2; b.limit_method = 'ANGLE'
    return ob


def cyl(r, h, loc, material, segs=24, r2=None, bevel=0.004, name='cyl', rot=None):
    """竖直圆柱（底面在 loc.z），r2 给定时为圆台。"""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h)
    bmesh.ops.translate(bm, vec=Vector((0, 0, h / 2)), verts=bm.verts)
    ob = _mesh_ob(name, bm, material)
    ob.location = Vector(loc)
    if rot:
        ob.rotation_euler = rot
    if bevel > 0:
        b = ob.modifiers.new('倒角', 'BEVEL'); b.width = min(bevel, r * 0.3, h * 0.3); b.segments = 2; b.limit_method = 'ANGLE'
    return ob


def ring(R, r, loc, material, rot=(0, 0, 0), segs=40, name='ring'):
    bm = bmesh.new()
    # 自己生成圆环：major 方向 segs 段，截面 10 段
    verts = []
    m_seg = 10
    for i in range(segs):
        a = 2 * math.pi * i / segs
        c = Vector((math.cos(a), math.sin(a), 0))
        row = []
        for j in range(m_seg):
            b = 2 * math.pi * j / m_seg
            p = c * (R + r * math.cos(b)) + Vector((0, 0, r * math.sin(b)))
            row.append(bm.verts.new(p))
        verts.append(row)
    for i in range(segs):
        for j in range(m_seg):
            a, b = verts[i][j], verts[(i + 1) % segs][j]
            c, d = verts[(i + 1) % segs][(j + 1) % m_seg], verts[i][(j + 1) % m_seg]
            bm.faces.new((a, b, c, d))
    ob = _mesh_ob(name, bm, material)
    ob.location = Vector(loc)
    ob.rotation_euler = rot
    return ob


def ellipsoid(size, loc, material, rot=(0, 0, 0), name='ell'):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=0.5)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    ob = _mesh_ob(name, bm, material)
    ob.location = Vector(loc)
    ob.rotation_euler = rot
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def drape(mw, y0, y1, top, drop, material, thick=0.022, wave=0.012, name='drape', bulge=0.02):
    """搭在床垫上的被子：中间平铺（宽 2*mw），两侧顺着床垫边缘垂下 drop 米，下摆带波浪。"""
    nx, ny = 30, 18
    r = 0.035
    arc = r * math.pi / 2
    smax = mw + arc + drop
    bm = bmesh.new()
    grid = []
    rnd = random.Random(7)
    for j in range(ny + 1):
        y = y0 + (y1 - y0) * j / ny
        row = []
        for i in range(nx + 1):
            s = -smax + 2 * smax * i / nx
            a = abs(s); sg = 1 if s >= 0 else -1
            if a <= mw:
                u = s / mw
                v = max(-1.0, min(1.0, (y - (y0 + y1) / 2) / ((y1 - y0) / 2 + 0.2)))
                x, z = s, top + bulge * (1 - u * u) * (1 - v * v) + 0.005 * math.sin(y * 9 + s * 5) * math.sin(s * 3)
            elif a <= mw + arc:
                t = (a - mw) / r
                x, z = sg * (mw + r * math.sin(t)), top - r * (1 - math.cos(t))
            else:
                h = a - mw - arc
                k = h / drop
                x = sg * (mw + r + wave * k * math.sin(y * 17 + sg) + 0.01 * k)
                z = top - r - h
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    ob = _mesh_ob(name, bm, material)
    so = ob.modifiers.new('厚度', 'SOLIDIFY'); so.thickness = thick; so.offset = 1.0
    sub = ob.modifiers.new('细分', 'SUBSURF'); sub.levels = 1
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def place(objs, M):
    """把一组物件整体变换（平移/旋转），用于组合件（例如转角沙发的第二段）。"""
    for ob in objs:
        ob.matrix_world = M @ ob.matrix_basis
    return objs


def finish(objs, name, cutters=()):
    """应用修改器、软物件变形、按米做盒形投影 UV、合并成一个物件、按角度平滑。"""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    meshes = []
    for ob in objs:
        ev = ob.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev)
        if 'puff' in ob:
            hx, hy, hz = [d / 2 for d in ob['dims']]
            puff, crease = ob['puff'], ob['crease']
            for v in me.vertices:
                u = max(-1, min(1, v.co.x / hx)); w = max(-1, min(1, v.co.y / hy)); t = max(0, min(1, v.co.z / hz))
                bulge = (1 - u * u) * (1 - w * w)
                v.co.z += puff * hz * bulge * t
                v.co.x *= 1 + puff * 0.12 * (1 - w * w) * (1 - (v.co.z / hz) ** 2 if abs(v.co.z) < hz else 0)
                v.co.y *= 1 + puff * 0.06 * (1 - u * u)
                if crease:
                    v.co.z += crease * hz * t * math.sin(v.co.x * 23 + v.co.y * 7) * math.sin(v.co.y * 11 - v.co.x * 4)
        me.transform(ob.matrix_world)
        meshes.append(me)
    for ob in list(objs) + list(cutters):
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


def angle_frame(W, D, H, levels, m, o, color='olive'):
    """角钢货架骨架：四根 L 形立柱 + 每层两根横梁。"""
    a = 0.035
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (D / 2 - a / 2), sy * (W / 2 - a / 2)
            o.append(box((a, 0.004, H), (x, y - sy * (a / 2 - 0.002), H / 2), m[color], 0.0015))
            o.append(box((0.004, a, H), (x - sx * (a / 2 - 0.002), y, H / 2), m[color], 0.0015))
    for z in levels:
        for sx in (-1, 1):
            o.append(box((0.004, W, 0.03), (sx * (D / 2 - 0.002), 0, z - 0.02), m[color], 0.0015))


# =====================================================================
# 睡
# =====================================================================
def bed_bedding(m, o, W, L, top, quilt='quilt', pillows=1, blanket=True):
    """床垫上的被褥：被子垂边、翻折的床单、枕头、床尾叠好的毛毯。"""
    mw = W / 2 - 0.02
    o.append(drape(mw, -L / 2 + 0.42, L / 2 - 0.02, top + 0.014, 0.2, m[quilt]))
    o.append(drape(mw + 0.004, -L / 2 + 0.4, -L / 2 + 0.6, top + 0.042, 0.06, m['linen'], thick=0.012, wave=0.004))
    for k in range(pillows):
        px = 0 if pillows == 1 else (-1 + 2 * k) * W / 4
        o.append(soft((W / pillows * 0.78, 0.32, 0.11), (px, -L / 2 + 0.22, top + 0.06), m['linen'], puff=0.45, crease=0.04, r=0.05))
    if blanket:
        o.append(soft((W * 0.8, 0.36, 0.07), (0, L / 2 - 0.3, top + 0.06), m['wool'], puff=0.2, crease=0.05, r=0.03))


def build_bunk(p):
    """上下铺：钢管床架 + 两层床垫被褥 + 床尾爬梯 + 上铺护栏。"""
    m = MT()
    L, W, H = p.get('L', 1.95), p.get('W', 0.82), p.get('H', 1.62)
    r = 0.022
    o = []
    hx, hy = W / 2 - r, L / 2 - r
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(tube((sx * hx, sy * hy, 0), (sx * hx, sy * hy, H), r, m['steel']))
            o.append(box((0.07, 0.07, 0.012), (sx * hx, sy * hy, 0.006), m['steel'], 0.003))
    zs = (0.32, 0.32 + 0.8)
    for z in zs:
        for sx in (-1, 1):
            o.append(tube((sx * hx, -hy, z), (sx * hx, hy, z), r * 0.9, m['steel']))
        for sy in (-1, 1):
            o.append(tube((-hx, sy * hy, z), (hx, sy * hy, z), r * 0.9, m['steel']))
        o.append(box((W - 0.06, L - 0.06, 0.012), (0, 0, z + 0.016), m['olive'], 0.003))
        mt = 0.13
        o.append(soft((W - 0.1, L - 0.1, mt), (0, 0, z + 0.022 + mt / 2), m['mattress'], puff=0.08, crease=0.01, r=0.035))
        bed_bedding(m, o, W - 0.1, L - 0.1, z + 0.022 + mt, quilt='wool' if z < 1 else 'quilt', blanket=z < 1)
    zt = zs[1]
    o.append(tube((hx, -hy, zt + 0.3), (hx, hy * 0.35, zt + 0.3), r * 0.8, m['steel']))
    o.append(tube((hx, hy * 0.35, zt), (hx, hy * 0.35, zt + 0.3), r * 0.8, m['steel']))
    ly = hy - 0.05
    for k in range(4):
        z = 0.32 + 0.2 * (k + 1)
        o.append(tube((hx + 0.02, ly - 0.32, z), (hx + 0.02, ly, z), 0.014, m['steel'], 10))
    o.append(tube((hx + 0.02, ly - 0.32, 0.32), (hx + 0.02, ly - 0.32, zt + 0.3), r * 0.8, m['steel']))
    return finish(o, 'bunk')


def build_bed(p):
    """木床（单人 / 双人）：木框、床头板、床垫、被褥；双人床床头是皮面软包。"""
    m = MT()
    W, L = p.get('W', 0.95), p.get('L', 2.0)
    double = W > 1.2
    o = []
    leg = 0.07
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(box((leg, leg, 0.3), (sx * (W / 2 - leg / 2), sy * (L / 2 - leg / 2), 0.15), m['wood_dark'], 0.006))
        o.append(box((0.04, L, 0.16), (sx * (W / 2 - 0.02), 0, 0.26), m['wood_dark'], 0.006))
    o.append(box((W, 0.04, 0.16), (0, L / 2 - 0.02, 0.26), m['wood_dark'], 0.006))
    for k in range(5):
        o.append(box((W - 0.08, 0.08, 0.02), (0, -L / 2 + 0.2 + k * (L - 0.4) / 4, 0.3), m['wood'], 0.004))
    # 床头板（沿 x 展开的一块板，位于 y = -L/2 一端）
    hb_h = 1.0 if double else 0.9
    hy = -L / 2 + 0.035
    for sx in (-1, 1):
        o.append(box((0.07, 0.07, hb_h), (sx * (W / 2 - 0.035), hy, hb_h / 2), m['wood_dark'], 0.006))
    if double:
        o.append(box((W - 0.1, 0.04, hb_h - 0.38), (0, hy - 0.005, 0.3 + (hb_h - 0.38) / 2), m['wood_dark'], 0.005))
        cols, rows = 4, 2
        cw, ch = (W - 0.16) / cols, (hb_h - 0.5) / rows
        for i in range(cols):
            for j in range(rows):
                o.append(soft((cw - 0.012, 0.06, ch - 0.012),
                              (-(W - 0.16) / 2 + cw / 2 + i * cw, hy + 0.035, 0.6 + ch / 2 + j * ch),
                              m['leather'], puff=0.0, r=0.025))
    else:
        n = 5
        pw = (W - 0.14) / n
        for k in range(n):
            o.append(box((pw - 0.012, 0.03, hb_h - 0.35), (-(W - 0.14) / 2 + pw / 2 + k * pw, hy, 0.3 + (hb_h - 0.35) / 2), m['wood'], 0.004))
    o.append(box((W, 0.06, 0.06), (0, hy, hb_h + 0.03), m['wood_dark'], 0.006))
    mt = 0.22
    o.append(soft((W - 0.06, L - 0.08, mt), (0, 0.01, 0.31 + mt / 2), m['mattress'], puff=0.1, crease=0.01, r=0.04))
    bed_bedding(m, o, W - 0.06, L - 0.08, 0.31 + mt, pillows=2 if double else 1)
    return finish(o, 'bed_double' if double else 'bed')


# =====================================================================
# 坐
# =====================================================================
def sofa_parts(m, L, D, H, mat_key='leather', arms=(True, True)):
    o = []
    seat_z = 0.24
    o.append(box((D, L, seat_z), (0, 0, seat_z / 2), m['wood'], 0.008))
    o.append(box((0.03, L + 0.004, 0.05), (D / 2, 0, 0.025), m['dark'], 0.004))
    arm_w = 0.12
    left = arm_w if arms[0] else 0
    right = arm_w if arms[1] else 0
    inner = L - left - right
    c0 = (-L / 2 + left + L / 2 - right) / 2
    if arms[0]:
        o.append(soft((D, arm_w, 0.56), (0, -L / 2 + arm_w / 2, 0.28), m[mat_key], puff=0.05, r=0.05))
    if arms[1]:
        o.append(soft((D, arm_w, 0.56), (0, L / 2 - arm_w / 2, 0.28), m[mat_key], puff=0.05, r=0.05))
    o.append(soft((0.16, inner, H - seat_z), (-D / 2 + 0.08, c0, seat_z + (H - seat_z) / 2), m[mat_key], puff=0.04, r=0.05))
    n = max(1, round(inner / 0.6))
    for k in range(n):
        cy = c0 - inner / 2 + inner / n * (k + 0.5)
        o.append(soft((D - 0.17, inner / n - 0.01, 0.14), (0.085, cy, seat_z + 0.07), m[mat_key], puff=0.22, crease=0.02, r=0.05))
        o.append(soft((0.14, inner / n - 0.02, 0.36), (-D / 2 + 0.22, cy, seat_z + 0.14 + 0.2), m[mat_key], puff=0.18, crease=0.02, r=0.055))
    return o


def build_sofa_bench(p):
    """皮面长沙发。"""
    m = MT()
    return finish(sofa_parts(m, p.get('L', 1.35), p.get('D', 0.62), p.get('H', 0.82)), 'sofa_bench')


def build_sofa_corner(p):
    """转角沙发：长段沿墙，短段在右端朝前伸出（L 形），带抱枕。"""
    m = MT()
    L, S, D, H = p.get('L', 1.8), p.get('S', 1.1), p.get('D', 0.62), p.get('H', 0.82)
    o = sofa_parts(m, L, D, H, arms=(True, False))
    seg = sofa_parts(m, S, D, H, arms=(False, True))
    # 短段：转 90 度，靠在长段右端，朝 -y（朝向长段）
    place(seg, Matrix.Translation((S / 2 - D / 2, L / 2 - D / 2, 0)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    o += seg
    o.append(soft((0.12, 0.38, 0.36), (-0.06, -L / 2 + 0.38, 0.6), m['quilt'], puff=0.5, crease=0.05, r=0.06, rot=(0, -0.25, 0.15)))
    return finish(o, 'sofa_corner')


def build_stool(p):
    """圆木凳：木面、三条钢腿、脚踏圈。"""
    m = MT()
    h = p.get('H', 0.46)
    o = [cyl(0.17, 0.04, (0, 0, h - 0.04), m['wood'], 28, bevel=0.008)]
    for k in range(3):
        a = k * 2 * math.pi / 3
        o.append(tube((math.cos(a) * 0.11, math.sin(a) * 0.11, h - 0.04), (math.cos(a) * 0.17, math.sin(a) * 0.17, 0), 0.012, m['steel']))
    o.append(ring(0.135, 0.008, (0, 0, h * 0.35), m['steel']))
    return finish(o, 'stool')


def build_bar_stool(p):
    """吧台高凳：镀铬立柱、圆形皮面、脚踏圈、底盘。"""
    m = MT()
    h = p.get('H', 0.75)
    o = [cyl(0.2, 0.025, (0, 0, 0), m['chrome'], 32), cyl(0.025, h - 0.08, (0, 0, 0.025), m['chrome'], 16),
         ring(0.16, 0.01, (0, 0, h * 0.38), m['chrome'])]
    for k in range(3):
        a = k * 2 * math.pi / 3
        o.append(tube((0, 0, h * 0.38), (math.cos(a) * 0.16, math.sin(a) * 0.16, h * 0.38), 0.008, m['chrome']))
    o.append(soft((0.34, 0.34, 0.08), (0, 0, h - 0.04), m['leather_black'], puff=0.35, r=0.04))
    return finish(o, 'bar_stool')


def build_gunner_seat(p):
    """射手座椅：立柱底座、皮面座垫与靠背、两侧操纵手柄、脚踏。"""
    m = MT()
    o = [cyl(0.22, 0.03, (0, 0, 0), m['darkgray'], 32), cyl(0.04, 0.42, (0, 0, 0.03), m['steel'], 16),
         box((0.4, 0.4, 0.04), (0, 0, 0.46), m['darkgray'], 0.006)]
    o.append(soft((0.42, 0.42, 0.09), (0.02, 0, 0.53), m['leather_black'], puff=0.25, crease=0.02, r=0.04))
    o.append(soft((0.09, 0.42, 0.5), (-0.2, 0, 0.82), m['leather_black'], puff=0.15, crease=0.02, r=0.04))
    o.append(box((0.04, 0.3, 0.55), (-0.25, 0, 0.82), m['darkgray'], 0.006))
    for sy in (-1, 1):
        o.append(tube((0.0, sy * 0.24, 0.5), (0.18, sy * 0.28, 0.72), 0.015, m['steel']))
        o.append(cyl(0.022, 0.12, (0.18, sy * 0.28, 0.72), m['rubber'], 12))
        o.append(cyl(0.008, 0.03, (0.18, sy * 0.28, 0.84), m['red'], 8))
    o.append(tube((0.3, -0.18, 0.14), (0.3, 0.18, 0.14), 0.016, m['steel']))
    o.append(tube((0.0, 0, 0.2), (0.3, 0, 0.14), 0.016, m['steel']))
    return finish(o, 'gunner_seat')


def build_bus_seats(p):
    """大巴双人座：钢管框、绒布坐垫靠背、顶部扶手。"""
    m = MT()
    W = p.get('W', 0.95)
    o = []
    for sy in (-1, 1):
        o.append(tube((0, sy * (W / 2 - 0.05), 0), (0, sy * (W / 2 - 0.05), 0.42), 0.02, m['chrome']))
    o.append(box((0.46, W, 0.04), (0, 0, 0.42), m['darkgray'], 0.005))
    for k in (-1, 1):
        o.append(soft((0.44, W / 2 - 0.02, 0.1), (0.02, k * W / 4, 0.49), m['seat_blue'], puff=0.2, crease=0.02, r=0.04))
        o.append(soft((0.1, W / 2 - 0.03, 0.62), (-0.2, k * W / 4, 0.85), m['seat_blue'], puff=0.12, r=0.04, rot=(0, -0.12, 0)))
    o.append(box((0.06, W, 0.66), (-0.27, 0, 0.84), m['plastic_black'], 0.01, rot=(0, -0.12, 0)))
    o.append(tube((-0.31, -W / 2 + 0.06, 1.2), (-0.31, W / 2 - 0.06, 1.2), 0.016, m['chrome']))
    return finish(o, 'bus_seats')


# =====================================================================
# 桌、厨
# =====================================================================
def build_fold_table(p):
    m = MT()
    W, D, H = p.get('W', 0.8), p.get('D', 0.55), p.get('H', 0.68)
    o = [box((D, W, 0.03), (0, 0, H - 0.015), m['wood'], 0.006)]
    for sx in (-1, 1):
        o.append(box((0.025, W, 0.04), (sx * (D / 2 - 0.0125), 0, H - 0.045), m['steel'], 0.003))
    for sy in (-1, 1):
        y = sy * (W / 2 - 0.06)
        o.append(tube((-D / 2 + 0.04, y, 0.0), (D / 2 - 0.04, y, H - 0.06), 0.013, m['steel']))
        o.append(tube((D / 2 - 0.04, y, 0.0), (-D / 2 + 0.04, y, H - 0.06), 0.013, m['steel']))
    # 桌上：搪瓷杯与一盏小煤油灯
    o.append(cyl(0.04, 0.09, (0.05, -W / 4, H), m['white'], 20))
    o.append(cyl(0.05, 0.02, (-0.06, W / 5, H), m['brass'], 20))
    o.append(cyl(0.035, 0.1, (-0.06, W / 5, H + 0.02), m['glass_clear'], 20, r2=0.03))
    return finish(o, 'fold_table')


def build_dining(p):
    """固定餐桌：厚木桌面、钢腿；桌上一口火锅（铜锅）和两只碗。"""
    m = MT()
    W, D, H = p.get('W', 1.1), p.get('D', 0.7), p.get('H', 0.72)
    o = [box((D, W, 0.045), (0, 0, H - 0.0225), m['wood_dark'], 0.008)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(box((0.05, 0.05, H - 0.045), (sx * (D / 2 - 0.06), sy * (W / 2 - 0.06), (H - 0.045) / 2), m['steel'], 0.004))
    o.append(box((D - 0.12, 0.03, 0.05), (0, 0, 0.12), m['steel'], 0.003))
    # 火锅：铜锅、中间烟囱、锅盖
    o.append(cyl(0.16, 0.1, (0, 0, H), m['copper'], 36, bevel=0.01))
    o.append(cyl(0.05, 0.22, (0, 0, H + 0.02), m['copper'], 24))
    o.append(ring(0.16, 0.008, (0, 0, H + 0.1), m['copper']))
    for sy in (-1, 1):
        o.append(cyl(0.065, 0.05, (0.05, sy * 0.34, H), m['white'], 24, r2=0.08))
        o.append(tube((0.12, sy * 0.3, H + 0.06), (0.02, sy * 0.42, H + 0.01), 0.004, m['wood_dark'], 6))
    return finish(o, 'dining')


def build_kitchen(p):
    """灶台柜：柜门、木台面、嵌入式水槽（布尔挖洞）、龙头、双灶、锅。"""
    m = MT()
    L, D, H = p.get('L', 1.4), p.get('D', 0.6), p.get('H', 0.9)
    o = []
    o.append(box((D - 0.04, L, H - 0.1), (-0.02, 0, 0.08 + (H - 0.1) / 2), m['gray'], 0.006))
    o.append(box((D - 0.08, L - 0.02, 0.08), (-0.04, 0, 0.04), m['dark'], 0.004))
    n = 3
    for k in range(n):
        cy = -L / 2 + L / n * (k + 0.5)
        o.append(box((0.018, L / n - 0.012, H - 0.16), (D / 2 - 0.03, cy, 0.1 + (H - 0.16) / 2), m['gray'], 0.004))
        o.append(tube((D / 2 - 0.005, cy - L / n * 0.3, H - 0.16), (D / 2 - 0.005, cy - L / n * 0.3 + 0.12, H - 0.16), 0.007, m['steel'], 10))
    top = box((D, L, 0.04), (0, 0, H - 0.02), m['wood'], 0.006)
    cut = box((0.36, 0.46, 0.3), (0.02, -L / 4, H), m['dark'], 0)
    bo = top.modifiers.new('水槽', 'BOOLEAN'); bo.object = cut; bo.operation = 'DIFFERENCE'
    cut.display_type = 'WIRE'
    o.append(top)
    o.append(box((0.34, 0.44, 0.16), (0.02, -L / 4, H - 0.1), m['chrome'], 0.01))
    o.append(tube((-D / 2 + 0.06, -L / 4, H), (-D / 2 + 0.06, -L / 4, H + 0.28), 0.012, m['chrome']))
    o.append(tube((-D / 2 + 0.06, -L / 4, H + 0.28), (-D / 2 + 0.2, -L / 4, H + 0.24), 0.011, m['chrome']))
    # 双灶
    cx, cy = 0.02, L / 4
    o.append(box((0.38, 0.52, 0.025), (cx, cy, H + 0.012), m['iron'], 0.004))
    for dy in (-0.12, 0.12):
        o.append(ring(0.07, 0.008, (cx, cy + dy, H + 0.03), m['steel']))
        o.append(box((0.16, 0.01, 0.01), (cx, cy + dy, H + 0.04), m['iron'], 0))
        o.append(box((0.01, 0.16, 0.01), (cx, cy + dy, H + 0.04), m['iron'], 0))
    o.append(cyl(0.11, 0.13, (cx, cy - 0.12, H + 0.045), m['chrome'], 32, bevel=0.01))
    o.append(cyl(0.115, 0.012, (cx, cy - 0.12, H + 0.175), m['chrome'], 32))
    o.append(tube((cx, cy - 0.23, H + 0.15), (cx, cy - 0.3, H + 0.15), 0.008, m['iron'], 8))
    o.append(cyl(0.1, 0.05, (cx, cy + 0.12, H + 0.045), m['iron'], 28, r2=0.12))
    o.append(tube((cx, cy + 0.24, H + 0.08), (cx, cy + 0.42, H + 0.1), 0.01, m['wood_dark'], 8))
    return finish(o, 'kitchen', cutters=[cut])


# =====================================================================
# 储物
# =====================================================================
def build_locker(p):
    """双门钢制储物柜：门缝、百叶通风口、把手、铭牌框；white=1 时为白色医疗柜（门上红十字）。"""
    m = MT()
    W, D, H = p.get('W', 0.62), p.get('D', 0.46), p.get('H', 1.55)
    paint = m['white'] if p.get('white') else m['gray']
    o = [box((D, W, H - 0.05), (0, 0, 0.05 + (H - 0.05) / 2), paint, 0.006)]
    gap = 0.006
    dw = W / 2 - gap
    for sy in (-1, 1):
        cy = sy * (gap / 2 + dw / 2)
        o.append(box((0.012, dw - 0.02, H - 0.16), (D / 2 + 0.004, cy, 0.05 + (H - 0.05) / 2), paint, 0.004))
        for base in (H - 0.32, 0.24):
            for k in range(5):
                o.append(box((0.008, dw * 0.55, 0.012), (D / 2 + 0.011, cy, base + k * 0.028), m['dark'], 0.002))
        hy = cy - sy * (dw / 2 - 0.05)
        o.append(tube((D / 2 + 0.03, hy, H * 0.48), (D / 2 + 0.03, hy, H * 0.62), 0.009, m['steel'], 10))
        for z in (H * 0.48, H * 0.62):
            o.append(tube((D / 2 + 0.01, hy, z), (D / 2 + 0.03, hy, z), 0.007, m['steel'], 8))
    o.append(box((0.01, gap, H - 0.16), (D / 2 + 0.002, 0, 0.05 + (H - 0.05) / 2), m['dark'], 0))
    if p.get('white'):
        for sz in ((0.006, 0.16, 0.05), (0.006, 0.05, 0.16)):
            o.append(box(sz, (D / 2 + 0.013, -(gap / 2 + dw / 2), H * 0.72), m['cross_red'], 0.002))
    else:
        o.append(box((0.006, 0.12, 0.05), (D / 2 + 0.012, -(gap / 2 + dw / 2), H - 0.18), m['brass'], 0.002))
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(box((0.05, 0.05, 0.05), (sx * (D / 2 - 0.05), sy * (W / 2 - 0.05), 0.025), m['steel'], 0.004))
    return finish(o, 'locker')


def build_shelf(p):
    """角钢货架，按 fill 放物资：罐头、水桶、工具箱。"""
    m = MT()
    W, D, H = p.get('W', 0.9), p.get('D', 0.4), p.get('H', 1.5)
    o = []
    levels = [0.08, 0.5, 0.92, H - 0.03]
    angle_frame(W, D, H, levels, m, o)
    for z in levels:
        o.append(box((D - 0.01, W - 0.01, 0.02), (0, 0, z), m['wood'], 0.004))
    o.append(tube((-D / 2 + 0.01, -W / 2 + 0.03, 0.1), (-D / 2 + 0.01, W / 2 - 0.03, 0.9), 0.006, m['steel'], 8))
    o.append(tube((-D / 2 + 0.01, W / 2 - 0.03, 0.1), (-D / 2 + 0.01, -W / 2 + 0.03, 0.9), 0.006, m['steel'], 8))
    rnd = random.Random(3)
    # 下层：两只蓝色水桶
    for k in (-1, 1):
        o.append(cyl(0.11, 0.32, (0, k * W / 4, 0.09), m['plastic_blue'], 24, bevel=0.015))
        o.append(cyl(0.025, 0.03, (0.05, k * W / 4, 0.41), m['plastic_black'], 12))
    # 中层：成排罐头
    for i in range(6):
        for j in range(2):
            o.append(cyl(0.04, 0.11, (-0.06 + j * 0.1, -W / 2 + 0.1 + i * (W - 0.2) / 5, 0.51), m['chrome'] if (i + j) % 3 else m['red'], 18))
    # 上层：红色工具箱 + 帆布包
    o.append(box((0.22, 0.4, 0.18), (0, -W / 4, 0.93 + 0.09), m['red'], 0.008))
    o.append(tube((0, -W / 4 - 0.12, 1.15), (0, -W / 4 + 0.12, 1.15), 0.01, m['steel'], 8))
    o.append(soft((0.28, 0.3, 0.2), (0, W / 4, 0.93 + 0.1), m['canvas'], puff=0.35, crease=0.05, r=0.05))
    return finish(o, 'shelf')


def build_water_tank(p):
    """蓝色储水桶：圆角桶身、加强箍、底部水龙头、木垫架。"""
    m = MT()
    r, h = p.get('R', 0.27), p.get('H', 0.78)
    o = [box((0.6, 0.6, 0.12), (0, 0, 0.06), m['wood'], 0.006)]
    o.append(cyl(r, h, (0, 0, 0.12), m['plastic_blue'], 36, bevel=0.06))
    for z in (0.3, 0.55, 0.8):
        o.append(ring(r + 0.004, 0.01, (0, 0, z), m['plastic_blue']))
    o.append(cyl(0.06, 0.04, (0, 0, 0.12 + h), m['plastic_black'], 20))
    o.append(tube((r - 0.02, 0, 0.22), (r + 0.06, 0, 0.22), 0.015, m['brass'], 12))
    o.append(tube((r + 0.05, 0, 0.22), (r + 0.05, 0, 0.17), 0.012, m['brass'], 10))
    o.append(tube((r + 0.04, -0.04, 0.24), (r + 0.04, 0.04, 0.24), 0.006, m['red'], 8))
    return finish(o, 'water_tank')


def build_ammo_rack(p):
    """弹药架：角钢架三层，放军绿弹药箱。"""
    m = MT()
    W, D, H = p.get('W', 0.9), p.get('D', 0.4), p.get('H', 1.2)
    o = []
    levels = [0.08, 0.48, 0.88, H - 0.02]
    angle_frame(W, D, H, levels, m, o, 'darkgray')
    for z in levels:
        o.append(box((D - 0.01, W - 0.01, 0.015), (0, 0, z), m['darkgray'], 0.003))
    for z in levels[:3]:
        for k in range(3):
            cy = -W / 2 + W / 3 * (k + 0.5)
            o.append(box((0.3, 0.24, 0.17), (0, cy, z + 0.0075 + 0.085), m['olive'], 0.006))
            o.append(box((0.006, 0.05, 0.04), (0.152, cy, z + 0.14), m['steel'], 0.002))
            o.append(tube((0, cy - 0.05, z + 0.19), (0, cy + 0.05, z + 0.19), 0.006, m['steel'], 8))
    return finish(o, 'ammo_rack')


def build_gold_vault(p):
    """移动金库：开盖钢箱露出金条，旁边两只锁着的金属箱。"""
    m = MT()
    o = [box((0.5, 0.7, 0.32), (0, 0, 0.16), m['darkgray'], 0.01)]
    o.append(box((0.02, 0.7, 0.32), (-0.26, 0, 0.47), m['darkgray'], 0.008, rot=(0, -0.25, 0)))
    for i in range(4):
        for j in range(3):
            for k in range(2):
                o.append(box((0.08, 0.16, 0.04), (-0.15 + i * 0.1, -0.2 + j * 0.2, 0.33 + k * 0.042), m['gold'], 0.006))
    for k, (y, z) in enumerate(((0.7, 0.13), (0.7, 0.39))):
        o.append(box((0.42, 0.55, 0.26), (0, y, z), m['steel'] if k else m['gray'], 0.012))
        o.append(box((0.01, 0.08, 0.06), (0.215, y, z + 0.04), m['brass'], 0.003))
    return finish(o, 'gold_vault')


# =====================================================================
# 取暖、供电、生产
# =====================================================================
def build_diesel_heater(p):
    """驻车柴暖：圆角机身、百叶出风口、软管、控制面板（橙色读数灯）、小油箱。"""
    m = MT()
    o = [soft((0.28, 0.42, 0.26), (0, 0, 0.13 + 0.06), m['darkgray'], puff=0.0, r=0.04)]
    o.append(box((0.3, 0.46, 0.06), (0, 0, 0.03), m['steel'], 0.006))
    for k in range(6):
        o.append(box((0.01, 0.2, 0.012), (0.145, 0.08, 0.12 + k * 0.025), m['dark'], 0.002))
    o.append(box((0.012, 0.1, 0.06), (0.143, -0.12, 0.24), m['plastic_black'], 0.004))
    o.append(box((0.004, 0.06, 0.025), (0.15, -0.12, 0.245), m['led_amber'], 0))
    # 波纹软管：一串圆环沿弧线升到墙上
    for k in range(18):
        t = k / 17
        o.append(ring(0.045, 0.012, (-0.1 - 0.1 * t, -0.1, 0.3 + 0.5 * t), m['steel'], rot=(0, 0.6 * t, 0), segs=24))
    o.append(box((0.18, 0.2, 0.3), (0, 0.38, 0.15), m['red'], 0.01))
    o.append(cyl(0.025, 0.03, (0.04, 0.38, 0.3), m['plastic_black'], 12))
    return finish(o, 'diesel_heater')


def build_battery_bank(p):
    """蓄电池组：角钢架两层、六块电池（红黑接线柱）、电缆、逆变器（指示灯）。"""
    m = MT()
    W, D, H = p.get('W', 0.8), p.get('D', 0.4), p.get('H', 1.05)
    o = []
    levels = [0.06, 0.5]
    angle_frame(W, D, H, levels + [H - 0.02], m, o, 'darkgray')
    for z in levels:
        o.append(box((D - 0.01, W - 0.01, 0.015), (0, 0, z), m['darkgray'], 0.003))
        for k in range(3):
            cy = -W / 2 + W / 3 * (k + 0.5)
            o.append(box((0.3, 0.2, 0.22), (0, cy, z + 0.12), m['plastic_black'], 0.008))
            o.append(cyl(0.014, 0.025, (0.06, cy - 0.06, z + 0.23), m['red'], 12))
            o.append(cyl(0.014, 0.025, (0.06, cy + 0.06, z + 0.23), m['iron'], 12))
        o.append(tube((0.06, -W / 2 + 0.08, z + 0.27), (0.06, W / 2 - 0.08, z + 0.27), 0.01, m['red'], 8))
    o.append(box((0.3, 0.5, 0.2), (0, 0, H + 0.1), m['gray'], 0.01))
    for k, led in enumerate(('led_green', 'led_green', 'led_amber')):
        o.append(cyl(0.008, 0.006, (0.15, -0.12 + k * 0.05, H + 0.15), m[led], 10, rot=(0, math.pi / 2, 0)))
    for k in range(5):
        o.append(box((0.006, 0.18, 0.008), (0.152, 0.1, H + 0.05 + k * 0.022), m['dark'], 0))
    return finish(o, 'battery_bank')


def build_grow_rack(p):
    """水培种植架：角钢三层、黑色育苗盘、成排小苗、粉紫色植物灯。"""
    m = MT()
    W, D, H = p.get('W', 1.0), p.get('D', 0.42), p.get('H', 1.45)
    o = []
    levels = [0.1, 0.56, 1.02]
    angle_frame(W, D, H, levels + [H - 0.02], m, o, 'gray')
    rnd = random.Random(11)
    for li, z in enumerate(levels):
        o.append(box((D - 0.02, W - 0.02, 0.012), (0, 0, z), m['gray'], 0.002))
        o.append(box((D - 0.06, W - 0.06, 0.06), (0, 0, z + 0.036), m['plastic_black'], 0.006))
        o.append(box((D - 0.08, W - 0.08, 0.01), (0, 0, z + 0.066), m['soil'], 0))
        above = (levels[li + 1] if li + 1 < len(levels) else H - 0.02)
        o.append(box((0.04, W - 0.1, 0.015), (0, 0, above - 0.03), m['grow_led'], 0.003))
        for i in range(6):
            for j in range(2):
                bx = -D / 4 + j * D / 2 + rnd.uniform(-0.02, 0.02)
                by = -W / 2 + 0.1 + i * (W - 0.2) / 5 + rnd.uniform(-0.02, 0.02)
                h = rnd.uniform(0.08, 0.16)
                base = z + 0.07
                o.append(tube((bx, by, base), (bx, by, base + h), 0.004, m['leaf'], 6))
                for k in range(rnd.randint(5, 7)):
                    a = k * 2.3 + rnd.uniform(0, 0.6)
                    lz = base + h * rnd.uniform(0.5, 1.0)
                    ln = rnd.uniform(0.05, 0.08)
                    o.append(ellipsoid((ln, 0.026, 0.006), (bx + math.cos(a) * ln * 0.45, by + math.sin(a) * ln * 0.45, lz),
                                       m['leaf2'] if k % 2 else m['leaf'], rot=(0, -0.5, a)))
    return finish(o, 'grow_rack')


def build_workbench(p):
    """工作台：钢架、厚木台面、下层隔板、台钳、工具箱、焊枪罐。"""
    m = MT()
    L, D, H = p.get('L', 1.4), p.get('D', 0.62), p.get('H', 0.88)
    o = [box((D, L, 0.06), (0, 0, H - 0.03), m['wood_dark'], 0.008)]
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(box((0.05, 0.05, H - 0.06), (sx * (D / 2 - 0.04), sy * (L / 2 - 0.04), (H - 0.06) / 2), m['olive'], 0.004))
    o.append(box((D - 0.06, L - 0.06, 0.02), (0, 0, 0.18), m['wood'], 0.004))
    # 台钳
    vx, vy = D / 2 - 0.12, -L / 2 + 0.22
    o.append(box((0.2, 0.14, 0.05), (vx, vy, H + 0.025), m['olive'], 0.006))
    for dx in (-0.04, 0.05):
        o.append(box((0.04, 0.16, 0.09), (vx + dx, vy, H + 0.09), m['olive'], 0.006))
    o.append(tube((vx + 0.07, vy, H + 0.07), (vx + 0.2, vy, H + 0.07), 0.01, m['steel'], 10))
    o.append(tube((vx + 0.2, vy - 0.08, H + 0.07), (vx + 0.2, vy + 0.08, H + 0.07), 0.007, m['steel'], 8))
    o.append(box((0.24, 0.42, 0.2), (0, L / 4, H + 0.1), m['red'], 0.008))
    o.append(tube((0, L / 4 - 0.13, H + 0.24), (0, L / 4 + 0.13, H + 0.24), 0.01, m['steel'], 8))
    o.append(cyl(0.09, 0.5, (-D / 4, L / 2 - 0.2, 0.2), m['red'], 24, bevel=0.03))
    o.append(cyl(0.03, 0.06, (-D / 4, L / 2 - 0.2, 0.7), m['brass'], 12))
    return finish(o, 'workbench')


def build_furnace(p):
    """熔炉：厚钢炉体、发光的炉门观察缝、顶部烟囱接口、旁边一摞铁锭。"""
    m = MT()
    W, D, H = p.get('W', 0.8), p.get('D', 0.7), p.get('H', 1.15)
    o = [box((D, W, H), (0, 0, H / 2), m['iron'], 0.02)]
    for z in (0.2, H - 0.15):
        o.append(box((D + 0.02, W + 0.02, 0.05), (0, 0, z), m['steel'], 0.006))
    o.append(box((0.04, W * 0.6, H * 0.45), (D / 2 + 0.02, 0, H * 0.48), m['darkgray'], 0.01))
    o.append(box((0.02, W * 0.4, 0.04), (D / 2 + 0.04, 0, H * 0.5), m['glow_orange'], 0.004))
    o.append(box((0.02, W * 0.3, 0.025), (D / 2 + 0.04, 0, H * 0.38), m['glow_orange'], 0.004))
    o.append(tube((D / 2 + 0.06, W * 0.22, H * 0.4), (D / 2 + 0.06, W * 0.22, H * 0.58), 0.012, m['steel'], 10))
    o.append(cyl(0.12, 0.15, (-D / 6, 0, H), m['steel'], 24))
    for i in range(3):
        for j in range(3 - i):
            o.append(box((0.08, 0.2, 0.05), (D / 2 + 0.15, -W / 2 - 0.15 + j * 0.09 + i * 0.045, 0.025 + i * 0.05), m['steel'], 0.006, rot=(0, 0, math.pi / 2)))
    return finish(o, 'furnace')


def build_reactor_core(p):
    """微型核电舱核心：底座、钢制压力容器、中段发光观察环、顶盖、外接管道。"""
    m = MT()
    H = p.get('H', 1.6)
    o = [box((0.9, 0.9, 0.12), (0, 0, 0.06), m['darkgray'], 0.01)]
    o.append(cyl(0.34, H - 0.35, (0, 0, 0.12), m['gray'], 40, bevel=0.03))
    o.append(cyl(0.355, 0.16, (0, 0, 0.12 + (H - 0.35) * 0.45), m['glow_cyan'], 40, bevel=0.0))
    for z in (0.3, 0.12 + (H - 0.35) * 0.45 - 0.03, 0.12 + (H - 0.35) * 0.45 + 0.19, H - 0.3):
        o.append(ring(0.35, 0.02, (0, 0, z), m['steel']))
    o.append(cyl(0.3, 0.12, (0, 0, H - 0.23), m['darkgray'], 40, r2=0.16, bevel=0.02))
    o.append(cyl(0.1, 0.1, (0, 0, H - 0.11), m['steel'], 24))
    for sy in (-1, 1):
        o.append(tube((-0.2, sy * 0.25, 0.5), (-0.45, sy * 0.25, 0.5), 0.045, m['steel']))
        o.append(tube((-0.45, sy * 0.25, 0.5), (-0.45, sy * 0.25, H - 0.1), 0.045, m['steel']))
        o.append(ring(0.055, 0.012, (-0.33, sy * 0.25, 0.5), m['brass'], rot=(0, math.pi / 2, 0)))
    return finish(o, 'reactor_core')


def build_capacitor_bank(p):
    """电磁炮电容组：钢架、两排六个铜线圈电容、蓝色辉光环、汇流排。"""
    m = MT()
    W, D, H = p.get('W', 1.0), p.get('D', 0.45), p.get('H', 1.3)
    o = []
    angle_frame(W, D, H, [0.08, 0.66, H - 0.02], m, o, 'darkgray')
    for z in (0.08, 0.66):
        o.append(box((D - 0.01, W - 0.01, 0.015), (0, 0, z), m['darkgray'], 0.003))
        for k in range(3):
            cy = -W / 2 + W / 3 * (k + 0.5)
            o.append(cyl(0.11, 0.44, (0, cy, z + 0.01), m['darkgray'], 28, bevel=0.01))
            for t in range(6):
                o.append(ring(0.115, 0.009, (0, cy, z + 0.1 + t * 0.045), m['copper'], segs=28))
            o.append(ring(0.118, 0.006, (0, cy, z + 0.38), m['glow_blue'], segs=28))
            o.append(cyl(0.03, 0.05, (0, cy, z + 0.45), m['chrome'], 12))
        o.append(box((0.04, W - 0.1, 0.02), (0, 0, z + 0.5), m['copper'], 0.003))
    return finish(o, 'capacitor_bank')


def build_console(p):
    """指挥台：钢制桌体（抽屉）、三块发光屏幕、键盘、电台。"""
    m = MT()
    L, D, H = p.get('L', 1.3), p.get('D', 0.6), p.get('H', 0.76)
    o = [box((D, L, 0.04), (0, 0, H - 0.02), m['darkgray'], 0.006)]
    o.append(box((D - 0.05, 0.4, H - 0.04), (-0.02, -L / 2 + 0.22, (H - 0.04) / 2), m['gray'], 0.006))
    for k in range(3):
        o.append(box((0.012, 0.36, 0.17), (D / 2 - 0.02, -L / 2 + 0.22, 0.12 + k * 0.2), m['gray'], 0.004))
        o.append(box((0.01, 0.1, 0.015), (D / 2 - 0.01, -L / 2 + 0.22, 0.17 + k * 0.2), m['steel'], 0.002))
    o.append(box((0.05, 0.05, H - 0.04), (0, L / 2 - 0.06, (H - 0.04) / 2), m['steel'], 0.004))
    for k, dy in enumerate((-0.42, 0, 0.42)):
        ang = (-0.35 if dy < 0 else 0.35 if dy > 0 else 0)
        o.append(box((0.04, 0.4, 0.28), (-0.12, dy, H + 0.26), m['plastic_black'], 0.01, rot=(0, -0.15, -ang)))
        o.append(box((0.006, 0.36, 0.24), (-0.098 + abs(ang) * 0.02, dy - math.sin(ang) * 0.02, H + 0.26),
                     m['screen'] if k != 1 else m['screen_blue'], 0, rot=(0, -0.15, -ang)))
        o.append(box((0.08, 0.05, 0.12), (-0.14, dy, H + 0.06), m['steel'], 0.004))
    o.append(box((0.16, 0.44, 0.02), (0.12, 0, H + 0.01), m['plastic_black'], 0.004))
    o.append(box((0.18, 0.3, 0.12), (0.05, L / 2 - 0.2, H + 0.06), m['olive'], 0.006))
    for k in range(3):
        o.append(cyl(0.015, 0.02, (0.14, L / 2 - 0.3 + k * 0.08, H + 0.08), m['steel'], 12, rot=(0, math.pi / 2, 0)))
    o.append(tube((0.0, L / 2 - 0.12, H + 0.12), (0.0, L / 2 - 0.12, H + 0.5), 0.004, m['steel'], 6))
    return finish(o, 'console')


def build_drone_rack(p):
    """无人机挂架：钢板背架、两层挂杆、四架四旋翼无人机（带指示灯）。"""
    m = MT()
    W, H = p.get('W', 1.1), p.get('H', 1.3)
    o = [box((0.04, W, H - 0.2), (-0.15, 0, 0.2 + (H - 0.2) / 2), m['darkgray'], 0.006)]
    for sy in (-1, 1):
        o.append(box((0.3, 0.05, 0.2), (0, sy * (W / 2 - 0.03), 0.1), m['darkgray'], 0.006))
    for z in (0.55, 1.0):
        o.append(box((0.26, W - 0.04, 0.02), (-0.02, 0, z - 0.02), m['steel'], 0.003))
        for k in (-1, 1):
            cy = k * W / 4
            o.append(box((0.12, 0.12, 0.05), (-0.02, cy, z + 0.03), m['plastic_black'], 0.01))
            for a in (0.785, 2.356, 3.927, 5.498):
                ex, ey = math.cos(a) * 0.16, math.sin(a) * 0.16
                o.append(tube((-0.02, cy, z + 0.04), (-0.02 + ex, cy + ey, z + 0.05), 0.008, m['plastic_black'], 8))
                o.append(cyl(0.07, 0.006, (-0.02 + ex, cy + ey, z + 0.06), m['dark'], 24))
                o.append(cyl(0.012, 0.02, (-0.02 + ex, cy + ey, z + 0.045), m['steel'], 10))
            o.append(cyl(0.008, 0.004, (0.04, cy, z + 0.035), m['led_green'], 8, rot=(0, math.pi / 2, 0)))
    return finish(o, 'drone_rack')


# =====================================================================
# 医疗、酒馆
# =====================================================================
def build_med_bed(p):
    """医疗床：钢管床架、四个脚轮、白床垫床单、两侧护栏、输液架与输液袋。"""
    m = MT()
    W, L = p.get('W', 0.8), p.get('L', 1.95)
    o = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (W / 2 - 0.05), sy * (L / 2 - 0.08)
            o.append(tube((x, y, 0.1), (x, y, 0.55), 0.02, m['chrome']))
            o.append(cyl(0.045, 0.03, (x, y, 0.02), m['rubber'], 16, rot=(math.pi / 2, 0, 0)))
            o[-1].location = (x, y - 0.015, 0.045)
        o.append(tube((sx * (W / 2 - 0.05), -L / 2 + 0.08, 0.55), (sx * (W / 2 - 0.05), L / 2 - 0.08, 0.55), 0.018, m['chrome']))
        o.append(tube((sx * (W / 2 + 0.02), -L / 2 + 0.35, 0.86), (sx * (W / 2 + 0.02), L / 2 - 0.5, 0.86), 0.012, m['chrome']))
        for y in (-L / 2 + 0.35, L / 2 - 0.5):
            o.append(tube((sx * (W / 2 + 0.02), y, 0.56), (sx * (W / 2 + 0.02), y, 0.86), 0.01, m['chrome']))
    o.append(box((W - 0.06, L - 0.1, 0.03), (0, 0, 0.57), m['white'], 0.004))
    mt = 0.14
    o.append(soft((W - 0.12, L - 0.14, mt), (0, 0, 0.585 + mt / 2), m['linen'], puff=0.1, r=0.04))
    o.append(drape(W / 2 - 0.08, -L / 2 + 0.55, L / 2 - 0.1, 0.585 + mt + 0.012, 0.15, m['linen'], thick=0.014, wave=0.006))
    o.append(soft((W * 0.6, 0.3, 0.1), (0, -L / 2 + 0.25, 0.585 + mt + 0.05), m['linen'], puff=0.4, crease=0.03, r=0.05))
    # 输液架
    ix, iy = W / 2 + 0.15, -L / 2 + 0.3
    o.append(cyl(0.2, 0.02, (ix, iy, 0.02), m['chrome'], 5))
    o.append(tube((ix, iy, 0.04), (ix, iy, 1.75), 0.012, m['chrome']))
    o.append(tube((ix - 0.1, iy, 1.72), (ix + 0.1, iy, 1.72), 0.008, m['chrome']))
    o.append(soft((0.03, 0.12, 0.2), (ix - 0.09, iy, 1.55), m['iv_bag'], puff=0.3, r=0.015))
    o.append(tube((ix - 0.09, iy, 1.45), (0.1, -L / 2 + 0.45, 0.75), 0.003, m['iv_bag'], 6))
    return finish(o, 'med_bed')


def build_bar_counter(p):
    """吧台：竖木板正面、皮面包边、厚木台面、黄铜脚踏杆；台面上放几只酒瓶和杯子。"""
    m = MT()
    L, D, H = p.get('L', 1.6), p.get('D', 0.55), p.get('H', 1.05)
    o = [box((D - 0.06, L, H - 0.05), (-0.03, 0, (H - 0.05) / 2), m['wood_dark'], 0.006)]
    for k in range(int(L / 0.12)):
        o.append(box((0.02, 0.11, H - 0.25), (D / 2 - 0.05, -L / 2 + 0.06 + k * 0.12, 0.1 + (H - 0.25) / 2), m['wood'], 0.003))
    o.append(box((D + 0.04, L + 0.06, 0.05), (0, 0, H - 0.025), m['wood_dark'], 0.01))
    o.append(tube((D / 2 + 0.02, -L / 2, H - 0.06), (D / 2 + 0.02, L / 2, H - 0.06), 0.03, m['leather_black']))
    o.append(tube((D / 2 + 0.12, -L / 2 + 0.05, 0.22), (D / 2 + 0.12, L / 2 - 0.05, 0.22), 0.018, m['brass']))
    for y in (-L / 2 + 0.15, 0, L / 2 - 0.15):
        o.append(tube((D / 2 - 0.04, y, 0.22), (D / 2 + 0.12, y, 0.22), 0.012, m['brass']))
    rnd = random.Random(5)
    for k in range(5):
        g = ('glass_amber', 'glass_green', 'glass_clear')[k % 3]
        y = -L / 2 + 0.25 + k * 0.12
        o.append(cyl(0.035, 0.2, (-0.12, y, H), m[g], 20, bevel=0.01))
        o.append(cyl(0.014, 0.08, (-0.12, y, H + 0.2), m[g], 12, r2=0.012))
    for k in range(2):
        o.append(cyl(0.035, 0.09, (0.1, L / 4 + k * 0.12, H), m['glass_clear'], 20, r2=0.04))
    return finish(o, 'bar_counter')


def build_bottle_shelf(p):
    """酒柜：深色木背板与三层隔板，摆满各色酒瓶。"""
    m = MT()
    W, D, H = p.get('W', 1.1), p.get('D', 0.25), p.get('H', 1.2)
    o = [box((0.03, W, H), (-D / 2 + 0.015, 0, H / 2), m['wood_dark'], 0.004)]
    for sy in (-1, 1):
        o.append(box((D, 0.03, H), (0, sy * (W / 2 - 0.015), H / 2), m['wood_dark'], 0.004))
    rnd = random.Random(9)
    for z in (0.02, 0.42, 0.82, H - 0.02):
        o.append(box((D, W, 0.025), (0, 0, z), m['wood_dark'], 0.004))
    for z in (0.035, 0.435, 0.835):
        n = 8
        for k in range(n):
            g = rnd.choice(('glass_amber', 'glass_green', 'glass_clear'))
            y = -W / 2 + 0.08 + k * (W - 0.16) / (n - 1)
            h = rnd.uniform(0.2, 0.28)
            o.append(cyl(0.032, h, (0.01, y, z), m[g], 18, bevel=0.01))
            o.append(cyl(0.012, 0.07, (0.01, y, z + h), m[g], 10, r2=0.011))
    return finish(o, 'bottle_shelf')


# =====================================================================
BUILDERS = {
    'bunk': (build_bunk, {}), 'bed': (build_bed, {}), 'bed_double': (build_bed, {'W': 1.45}),
    'sofa_bench': (build_sofa_bench, {}), 'sofa_corner': (build_sofa_corner, {}),
    'stool': (build_stool, {}), 'bar_stool': (build_bar_stool, {}), 'gunner_seat': (build_gunner_seat, {}),
    'bus_seats': (build_bus_seats, {}),
    'fold_table': (build_fold_table, {}), 'dining': (build_dining, {}), 'kitchen': (build_kitchen, {}),
    'locker': (build_locker, {}), 'med_cabinet': (build_locker, {'white': 1}),
    'shelf': (build_shelf, {}), 'water_tank': (build_water_tank, {}), 'ammo_rack': (build_ammo_rack, {}),
    'gold_vault': (build_gold_vault, {}),
    'diesel_heater': (build_diesel_heater, {}), 'battery_bank': (build_battery_bank, {}),
    'grow_rack': (build_grow_rack, {}), 'workbench': (build_workbench, {}), 'furnace': (build_furnace, {}),
    'reactor_core': (build_reactor_core, {}), 'capacitor_bank': (build_capacitor_bank, {}),
    'console': (build_console, {}), 'drone_rack': (build_drone_rack, {}),
    'med_bed': (build_med_bed, {}), 'bar_counter': (build_bar_counter, {}), 'bottle_shelf': (build_bottle_shelf, {}),
}


# =====================================================================
# 车外改装件（装在 3D 车上）：正面朝 +x（车头方向），原点在底面中心；游戏里按车宽、车长缩放
# =====================================================================
def MM():
    m = MT()
    m['gun'] = mat('枪炮钢', None, color=(0.06, 0.065, 0.07), rough=0.35, metal=0.9)
    m['hazard'] = mat('警示黄', None, color=(0.75, 0.55, 0.05), rough=0.5, metal=0.2)
    m['lens'] = mat('灯罩', None, color=(0.75, 0.8, 0.85), rough=0.05, metal=0.0, emit=(1.0, 0.95, 0.85), emit_strength=0.6)
    m['cell'] = mat('光伏片', None, color=(0.03, 0.06, 0.14), rough=0.12, metal=0.6)
    return m


def build_mod_turret(p):
    """车顶双联机枪塔：座圈、斜面装甲炮塔、双管、弹链箱、观瞄镜。"""
    m = MM()
    o = [cyl(0.36, 0.06, (0, 0, 0), m['darkgray'], 40), ring(0.36, 0.02, (0, 0, 0.06), m['steel'])]
    o.append(box((0.7, 0.62, 0.3), (-0.05, 0, 0.21), m['darkgray'], 0.03))
    o.append(box((0.25, 0.6, 0.22), (0.36, 0, 0.2), m['darkgray'], 0.02, rot=(0, 0.6, 0)))
    for sy in (-0.12, 0.12):
        o.append(tube((0.3, sy, 0.24), (1.15, sy, 0.27), 0.03, m['gun'], 16))
        o.append(tube((0.95, sy, 0.265), (1.2, sy, 0.272), 0.04, m['gun'], 16))
        o.append(cyl(0.045, 0.06, (1.2, sy, 0.272), m['dark'], 16, rot=(0, math.pi / 2, 0)))
    o.append(box((0.22, 0.16, 0.16), (-0.1, 0.38, 0.2), m['olive'], 0.012))
    o.append(box((0.12, 0.1, 0.1), (0.05, -0.22, 0.42), m['gun'], 0.01))
    o.append(cyl(0.03, 0.03, (0.11, -0.22, 0.42), m['glass_clear'], 16, rot=(0, math.pi / 2, 0)))
    for k in range(5):
        o.append(cyl(0.012, 0.012, (-0.35, -0.24 + k * 0.12, 0.36), m['steel'], 8))
    return finish(o, 'mod_turret')


def build_mod_plow(p):
    """破冰撞角：V 形铲板、上沿倒刺、警示条纹、两根支撑臂（朝车身一侧）。"""
    m = MM()
    o = []
    for sy in (-1, 1):
        o.append(box((0.06, 0.56, 0.5), (0.0 - 0.12 * 1, sy * 0.27, 0.25), m['steel'], 0.01, rot=(0, -0.25, sy * 0.35)))
        o.append(box((0.065, 0.56, 0.06), (0.03 - 0.12, sy * 0.27, 0.06), m['hazard'], 0.006, rot=(0, -0.25, sy * 0.35)))
        for k in range(4):
            y = sy * (0.08 + k * 0.13)
            x = -0.12 + 0.05 - abs(y) * 0.36
            o.append(cyl(0.025, 0.14, (x + 0.08, y, 0.48), m['steel'], 10, r2=0.002, rot=(0, 1.2, 0)))
        o.append(tube((-0.3, sy * 0.35, 0.3), (-0.75, sy * 0.4, 0.38), 0.04, m['darkgray']))
    o.append(box((0.08, 0.12, 0.52), (-0.07, 0, 0.26), m['steel'], 0.01))
    return finish(o, 'mod_plow')


def build_mod_bumper(p):
    """加强防撞钢梁：粗钢管横梁、两根护栏、绞盘。"""
    m = MM()
    o = [tube((0, -0.5, 0.18), (0, 0.5, 0.18), 0.05, m['darkgray']), tube((0, -0.46, 0.38), (0, 0.46, 0.38), 0.04, m['darkgray'])]
    for sy in (-0.42, -0.15, 0.15, 0.42):
        o.append(tube((0, sy, 0.18), (0, sy, 0.38), 0.035, m['darkgray']))
        o.append(tube((-0.25, sy, 0.2), (0, sy, 0.2), 0.035, m['darkgray']))
    o.append(cyl(0.07, 0.24, (0.02, -0.12, 0.28), m['red'], 20, rot=(math.pi / 2, 0, 0)))
    o[-1].location = (0.02, 0.12, 0.28)
    return finish(o, 'mod_bumper')


def build_mod_lightbar(p):
    """车顶探照灯架：钢管架、五盏圆形探照灯。"""
    m = MM()
    o = [tube((0, -0.5, 0.12), (0, 0.5, 0.12), 0.025, m['darkgray'])]
    for sy in (-0.5, 0.5):
        o.append(tube((-0.15, sy, 0), (0, sy, 0.12), 0.02, m['darkgray']))
    for k in range(5):
        y = -0.4 + k * 0.2
        o.append(cyl(0.075, 0.09, (0.02, y, 0.2), m['gun'], 24, rot=(0, math.pi / 2, 0)))
        o[-1].location = (-0.03, y, 0.2)
        o.append(cyl(0.065, 0.01, (0.06, y, 0.2), m['lens'], 24, rot=(0, math.pi / 2, 0)))
        o[-1].location = (0.065, y, 0.2)
        o.append(box((0.04, 0.03, 0.06), (0, y, 0.14), m['darkgray'], 0.004))
    return finish(o, 'mod_lightbar')


def build_mod_solar(p):
    """车顶折叠光伏板：铝框、蓝黑电池片阵列、支脚。"""
    m = MM()
    L, W = 1.0, 0.8
    o = [box((L, W, 0.03), (0, 0, 0.1), m['chrome'], 0.005)]
    nx, ny = 6, 4
    for i in range(nx):
        for j in range(ny):
            o.append(box((L / nx - 0.012, W / ny - 0.012, 0.006), (-L / 2 + L / nx * (i + 0.5), -W / 2 + W / ny * (j + 0.5), 0.118), m['cell'], 0))
    for sx in (-1, 1):
        for sy in (-1, 1):
            o.append(box((0.03, 0.03, 0.1), (sx * (L / 2 - 0.05), sy * (W / 2 - 0.05), 0.05), m['steel'], 0.004))
    return finish(o, 'mod_solar')


def build_mod_rail(p):
    """微型电磁炮：底座、长导轨炮管、铜线圈与蓝色辉光环。"""
    m = MM()
    o = [cyl(0.22, 0.08, (0, 0, 0), m['darkgray'], 32), box((0.5, 0.3, 0.2), (0, 0, 0.18), m['darkgray'], 0.02)]
    for sy in (-0.06, 0.06):
        o.append(box((1.5, 0.04, 0.06), (0.75, sy, 0.24), m['gun'], 0.008))
    for k in range(6):
        x = 0.25 + k * 0.2
        o.append(ring(0.1, 0.018, (x, 0, 0.24), m['copper'], rot=(0, math.pi / 2, 0), segs=24))
        if k % 2 == 0:
            o.append(ring(0.1, 0.008, (x + 0.08, 0, 0.24), m['glow_blue'], rot=(0, math.pi / 2, 0), segs=24))
    o.append(cyl(0.06, 0.2, (-0.15, 0, 0.28), m['copper'], 16))
    return finish(o, 'mod_rail')


def build_mod_flame(p):
    """铝热喷火阵列：两只高压罐、管路、两支喷嘴。"""
    m = MM()
    o = []
    for sy in (-0.18, 0.18):
        o.append(cyl(0.09, 0.45, (-0.2, sy, 0.09), m['red'], 24, rot=(0, math.pi / 2, 0), bevel=0.03))
        o[-1].location = (-0.42, sy, 0.1)
        o.append(tube((0.03, sy, 0.1), (0.25, sy * 0.6, 0.16), 0.02, m['steel']))
        o.append(cyl(0.035, 0.22, (0.25, sy * 0.6, 0.16), m['gun'], 16, r2=0.025, rot=(0, math.pi / 2, 0)))
        o.append(ring(0.03, 0.008, (0.47, sy * 0.6, 0.16), m['glow_orange'], rot=(0, math.pi / 2, 0), segs=16))
    o.append(box((0.6, 0.5, 0.03), (-0.2, 0, 0.0), m['darkgray'], 0.005))
    return finish(o, 'mod_flame')


def build_mod_armor(p):
    """侧裙装甲板：一块长钢板（游戏里按车长拉伸），带铆钉与焊缝。"""
    m = MM()
    o = [box((0.05, 1.0, 0.4), (0, 0, 0.2), m['darkgray'], 0.008)]
    for k in range(9):
        for z in (0.04, 0.36):
            o.append(cyl(0.012, 0.01, (0.03, -0.45 + k * 0.1125, z), m['steel'], 8, rot=(0, math.pi / 2, 0)))
    o.append(box((0.055, 0.012, 0.4), (0, 0, 0.2), m['dark'], 0))
    return finish(o, 'mod_armor')


def build_mod_reactive(p):
    """爆裂反应装甲：一排排小方块砖（游戏里按车长拉伸）。"""
    m = MM()
    o = [box((0.03, 1.0, 0.42), (0, 0, 0.21), m['darkgray'], 0.005)]
    for i in range(6):
        for j in range(2):
            o.append(box((0.07, 0.15, 0.17), (0.05, -0.42 + i * 0.168, 0.11 + j * 0.2), m['olive'], 0.012))
    return finish(o, 'mod_reactive')


def build_mod_emp(p):
    """磁暴法拉第护罩：车顶线圈塔、顶部放电球、蓝色辉光环。"""
    m = MM()
    o = [cyl(0.16, 0.06, (0, 0, 0), m['darkgray'], 28), cyl(0.04, 0.5, (0, 0, 0.06), m['steel'], 16)]
    for k in range(7):
        o.append(ring(0.08 - k * 0.006, 0.012, (0, 0, 0.12 + k * 0.05), m['copper'], segs=24))
    o.append(ellipsoid((0.14, 0.14, 0.14), (0, 0, 0.62), m['chrome']))
    o.append(ring(0.1, 0.008, (0, 0, 0.62), m['glow_blue'], segs=28))
    return finish(o, 'mod_emp')


def build_mod_nitro(p):
    """涡轮氮气增压：两只蓝色氮气瓶、红色阀门、管路。"""
    m = MM()
    o = []
    for sy in (-0.12, 0.12):
        o.append(cyl(0.08, 0.5, (0, sy, 0.08), m['plastic_blue'], 24, rot=(0, math.pi / 2, 0), bevel=0.03))
        o[-1].location = (-0.25, sy, 0.09)
        o.append(cyl(0.025, 0.05, (0.27, sy, 0.09), m['red'], 12, rot=(0, math.pi / 2, 0)))
        o.append(tube((0.3, sy, 0.09), (0.4, 0, 0.12), 0.012, m['steel'], 8))
    o.append(box((0.62, 0.42, 0.02), (0, 0, 0.0), m['darkgray'], 0.004))
    for sy in (-0.2, 0.2):
        o.append(box((0.05, 0.03, 0.18), (0, sy, 0.09), m['steel'], 0.004))
    return finish(o, 'mod_nitro')


def build_mod_exhaust(p):
    """柴暖排烟管：车顶一根带防雨帽的小烟囱。"""
    m = MM()
    o = [box((0.16, 0.16, 0.03), (0, 0, 0.015), m['darkgray'], 0.004), cyl(0.04, 0.4, (0, 0, 0.03), m['iron'], 18),
         cyl(0.08, 0.03, (0, 0, 0.46), m['iron'], 18, r2=0.02), ring(0.042, 0.008, (0, 0, 0.2), m['steel'], segs=18)]
    return finish(o, 'mod_exhaust')


BUILDERS.update({
    'mod_turret': (build_mod_turret, {}), 'mod_plow': (build_mod_plow, {}), 'mod_bumper': (build_mod_bumper, {}),
    'mod_lightbar': (build_mod_lightbar, {}), 'mod_solar': (build_mod_solar, {}), 'mod_rail': (build_mod_rail, {}),
    'mod_flame': (build_mod_flame, {}), 'mod_armor': (build_mod_armor, {}), 'mod_reactive': (build_mod_reactive, {}),
    'mod_emp': (build_mod_emp, {}), 'mod_nitro': (build_mod_nitro, {}), 'mod_exhaust': (build_mod_exhaust, {}),
})

IDS = [k for k in BUILDERS if not k.startswith('mod_')] if IDS_ARG == 'all' else [k for k in BUILDERS if k.startswith('mod_')] if IDS_ARG == 'mods' else IDS_ARG.split(',')


def export(ob, pid):
    # 贴图会嵌进每个模型：家具上贴图按米重复平铺，512 像素已足够清楚，体积小四倍
    for img in bpy.data.images:
        if img.size[0] > 512:
            img.scale(512, 512)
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
    top = [0, round(mx.z, 3), 0]
    if pid == 'furnace':
        top = [round(-0.7 / 6, 3), round(mx.z, 3), 0]
    json.dump({'x': round(dd.x, 3), 'y': round(dd.z, 3), 'z': round(dd.y, 3), 'top': top, 'made': 'blender'},
              open(os.path.join(d, 'size.json'), 'w'))
    tris = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    print(f'完成 {pid}：{dd.x:.2f}×{dd.y:.2f}×{dd.z:.2f} 米，{tris} 三角面', flush=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
built = []
for pid in IDS:
    fn, defaults = BUILDERS[pid]
    prm = dict(defaults); prm.update(PARAMS.get(pid, {}))
    ob = fn(prm)
    ob.name = pid
    export(ob, pid)
    built.append(ob)

# ---------- 检查图：按行排开，三分之四俯视，暖色主光 + 冷色补光 + 地面接投影 ----------
if SHEET:
    scn = bpy.context.scene
    engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    scn.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in engines else 'BLENDER_EEVEE'
    per_row = 6
    rows = math.ceil(len(built) / per_row)
    scn.render.resolution_x, scn.render.resolution_y = 2400, 560 * rows + 240
    scn.view_settings.view_transform = 'AgX'
    gap = 0.45
    row_depth = 2.6
    widths = []
    for idx, ob in enumerate(built):
        vs = [v.co for v in ob.data.vertices]
        widths.append(max(v.y for v in vs) - min(v.y for v in vs))
    max_row_w = 0
    for r in range(rows):
        items = list(range(r * per_row, min(len(built), (r + 1) * per_row)))
        total = sum(widths[i] for i in items) + gap * (len(items) - 1)
        max_row_w = max(max_row_w, total)
        y = -total / 2
        for i in items:
            built[i].location = (-r * row_depth, y + widths[i] / 2, 0)
            y += widths[i] + gap
    floor = box((rows * row_depth + 6, max_row_w + 6, 0.02), (-(rows - 1) * row_depth / 2, 0, -0.01),
                mat('地面', None, color=(0.16, 0.15, 0.14), rough=0.8), 0)
    w = bpy.data.worlds.new('w'); w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.03, 0.035, 0.045, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.7
    scn.world = w
    cx = -(rows - 1) * row_depth / 2
    key = _link(bpy.data.objects.new('key', bpy.data.lights.new('key', 'AREA')))
    key.data.energy = 2500; key.data.size = 5; key.data.color = (1.0, 0.8, 0.6)
    key.location = (cx + 6, -4, 6)
    key.rotation_euler = (Vector((cx, 0, 0.5)) - key.location).to_track_quat('-Z', 'Y').to_euler()
    fill = _link(bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'AREA')))
    fill.data.energy = 900; fill.data.size = 6; fill.data.color = (0.6, 0.72, 1.0)
    fill.location = (cx + 4, 6, 4)
    fill.rotation_euler = (Vector((cx, 0, 0.5)) - fill.location).to_track_quat('-Z', 'Y').to_euler()
    cam = _link(bpy.data.objects.new('cam', bpy.data.cameras.new('cam')))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = max_row_w * 1.08
    tgt = Vector((cx, 0, 0.55))
    cam.location = tgt + Vector((10, -3.0, 6.5))
    cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scn.camera = cam
    scn.render.filepath = SHEET
    bpy.ops.render.render(write_still=True)
    print('检查图：', SHEET)
