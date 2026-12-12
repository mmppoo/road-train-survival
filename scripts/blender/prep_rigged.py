"""把 Tripo 导出的「已绑骨骼」模型（人物 / 怪物）处理成手机能用的 GLB（Blender 无界面运行）。

用法：
  Blender -b -P scripts/blender/prep_rigged.py -- <输入.glb 或 .fbx> <输出.glb> [贴图边长=2048] [法线/粗糙度边长=1024]

做的事：
  1. 导入，保留骨骼、蒙皮权重；删掉自带的动画（动作由游戏代码驱动）
  2. 贴图缩小：颜色贴图到 2048，法线和粗糙度金属度到 1024（8K 贴图手机吃不消）
  3. 导出 GLB，贴图存成 JPEG（体积小）；不压缩网格（游戏没带 Draco 解码器）
  4. 打印骨骼名、三角面数、贴图尺寸，方便核对
"""
import bpy, sys, os

argv = sys.argv[sys.argv.index('--') + 1:]
src, dst = argv[0], argv[1]
TEX = int(argv[2]) if len(argv) > 2 else 2048
TEX_AUX = int(argv[3]) if len(argv) > 3 else 1024

bpy.ops.wm.read_factory_settings(use_empty=True)
ext = os.path.splitext(src)[1].lower()
if ext in ('.glb', '.gltf'):
    bpy.ops.import_scene.gltf(filepath=src)
elif ext == '.fbx':
    bpy.ops.import_scene.fbx(filepath=src)
else:
    raise SystemExit('只支持 glb / gltf / fbx')

# 删掉不是模型本体的东西（Tripo 骨骼显示用的小球等没有面的辅助物体）
for o in list(bpy.data.objects):
    if o.type == 'MESH' and (o.name.lower().startswith('icosphere') or len(o.data.polygons) < 50):
        bpy.data.objects.remove(o, do_unlink=True)

# 删动画
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
for o in bpy.data.objects:
    if o.animation_data:
        o.animation_data_clear()

# 贴图缩小：看它接在材质的哪个输入上
aux = set()
for m in bpy.data.materials:
    if not m.use_nodes:
        continue
    for n in m.node_tree.nodes:
        if n.type != 'TEX_IMAGE' or not n.image:
            continue
        for l in n.outputs['Color'].links:
            name = l.to_socket.name.lower()
            if 'base color' not in name:
                aux.add(n.image.name)
for img in bpy.data.images:
    if img.size[0] == 0:
        continue
    lim = TEX_AUX if img.name in aux else TEX
    w, h = img.size
    if max(w, h) > lim:
        k = lim / max(w, h)
        img.scale(max(1, int(w * k)), max(1, int(h * k)))
        img.pack()
    print(f'贴图 {img.name}: {w}x{h} -> {img.size[0]}x{img.size[1]}')

arm_obj = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)

def geo_split(dup, arm_obj):
    """沿网格表面的距离把顶点分成「左臂 / 右臂 / 身体」：
    袖口、手套和大腿、腰包在 A 字站姿下靠得近，但沿表面走要绕过肩膀，所以分得开。
    手臂上的顶点去掉腿和髋的权重，身体上的顶点去掉手臂的权重（交界处渐变）。"""
    import heapq
    from mathutils import Vector
    bones = arm_obj.data.bones
    mw = arm_obj.matrix_world
    def find(short):
        for b in bones:
            if b.name.split(':')[-1] == short:
                return b
        return None
    L, R = find('LeftArm'), find('RightArm')
    if not (L and R):
        return
    la, ra = mw @ L.head_local, mw @ R.head_local
    width = (la - ra).length
    axis = (la - ra).normalized(); mid = (la + ra) / 2
    def seg_dist(p, a, b):
        ab = b - a
        t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab))))
        return (p - (a + ab * t)).length
    me = dup.data
    W = dup.matrix_world
    pos = [W @ v.co for v in me.vertices]
    n = len(pos)
    adj = [[] for _ in range(n)]
    for e in me.edges:
        a, b = e.vertices
        d = (pos[a] - pos[b]).length
        adj[a].append((b, d)); adj[b].append((a, d))
    # 种子：上臂（肩到肘）附近的袖子 → 手臂；身体正中一条（两肩之间 35% 以内）→ 身体
    seeds = {}
    for side, bb in (('L', L), ('R', R)):
        a, b = mw @ bb.head_local, mw @ bb.tail_local
        # 只取上臂中段到肘，避开腋下
        a2 = a + (b - a) * 0.35
        for i, p in enumerate(pos):
            # 离上臂骨近、且在肩关节外侧（不是躯干侧面的衣服）
            if seg_dist(p, a2, b) < 0.26 * width and abs((p - mid).dot(axis)) > 0.98 * (width / 2):
                seeds[i] = side
    # 人物面朝 -Y（glTF 的 +Z 导入后），背后是 +Y：背包整块算身体
    back = Vector((0, 1, 0))
    for i, p in enumerate(pos):
        lat = abs((p - mid).dot(axis))
        if lat < 0.6 * (width / 2) or (p - mid).dot(back) > 0.22 * width:
            seeds[i] = 'B'      # 身体种子优先：背包、躯干中线
    dist = [float('inf')] * n
    lab = [None] * n
    h = []
    for i, l in seeds.items():
        dist[i] = 0.0; lab[i] = l
        heapq.heappush(h, (0.0, i))
    while h:
        d, i = heapq.heappop(h)
        if d > dist[i]:
            continue
        for j, w in adj[i]:
            nd = d + w
            if nd < dist[j]:
                dist[j] = nd; lab[j] = lab[i]
                heapq.heappush(h, (nd, j))
    vg = {g.index: g.name.split(':')[-1] for g in dup.vertex_groups}
    def is_arm(short, side):
        pre = 'Left' if side == 'L' else 'Right'
        return short.startswith(pre) and ('Arm' in short or 'Hand' in short or short == pre + 'Shoulder')
    def is_low(short):
        return short in ('Hips',) or 'UpLeg' in short or short.endswith('Leg')
    fixed = 0
    for v in me.vertices:
        l = lab[v.index]
        if l in ('L', 'R'):
            # 手臂上的顶点：不跟腿、髋走（袖口不会被大腿拽住）
            moved = 0.0
            for g in v.groups:
                sh = vg.get(g.group, '')
                if is_low(sh) and g.weight > 0:
                    moved += g.weight; g.weight = 0.0
            if moved > 0:
                fixed += 1
                # 加给本侧前臂
                tgt = dup.vertex_groups.get(('mixamorig:' if 'mixamorig:LeftForeArm' in dup.vertex_groups else '') + ('Left' if l == 'L' else 'Right') + 'ForeArm')
                if tgt:
                    tgt.add([v.index], moved, 'ADD')
        elif l == 'B':
            moved = 0.0
            for g in v.groups:
                sh = vg.get(g.group, '')
                if (is_arm(sh, 'L') or is_arm(sh, 'R')) and 'Shoulder' not in sh and g.weight > 0:
                    moved += g.weight; g.weight = 0.0
            if moved > 0:
                fixed += 1
                tgt = dup.vertex_groups.get(('mixamorig:' if 'mixamorig:Spine2' in dup.vertex_groups else '') + 'Spine2')
                if tgt:
                    tgt.add([v.index], moved, 'ADD')
    cnt = {k: lab.count(k) for k in ('L', 'R', 'B', None)}
    print('表面分区：', cnt, '修正顶点', fixed)


# 重新蒙皮（REWEIGHT=1）：用 Blender 的「骨骼热度」自动权重重算，再抄回原网格（原网格的骨骼绑定结构不动）
if os.environ.get('REWEIGHT') == '1' and arm_obj:
    for b in arm_obj.data.bones:
        short = b.name.split(':')[-1]
        b.use_deform = not (short.endswith('_End') or (short.endswith('4') and 'Hand' in short))
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        dup = o.copy(); dup.data = o.data.copy()
        bpy.context.scene.collection.objects.link(dup)
        dup.vertex_groups.clear()
        for m in list(dup.modifiers):
            dup.modifiers.remove(m)
        mw0 = dup.matrix_world.copy(); dup.parent = None; dup.matrix_world = mw0
        # 贴图接缝处顶点是分开的，热度权重会失败：副本先把重合顶点焊起来
        import bmesh
        bm = bmesh.new(); bm.from_mesh(dup.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bm.to_mesh(dup.data); bm.free()
        bpy.ops.object.select_all(action='DESELECT')
        dup.select_set(True); arm_obj.select_set(True)
        bpy.context.view_layer.objects.active = arm_obj
        bpy.ops.object.parent_set(type='ARMATURE_AUTO')
        if os.environ.get('GEO_SPLIT', '1') == '1':
            geo_split(dup, arm_obj)
        # 抄回：先清空原网格所有权重，再按顶点序号逐组写入
        for g in o.vertex_groups:
            g.remove(range(len(o.data.vertices)))
        # 按位置找最近的副本顶点，抄它的权重
        from mathutils import kdtree
        kd = kdtree.KDTree(len(dup.data.vertices))
        for v in dup.data.vertices:
            kd.insert(dup.matrix_world @ v.co, v.index)
        kd.balance()
        tgs = {}
        for g in dup.vertex_groups:
            tgs[g.index] = o.vertex_groups.get(g.name) or o.vertex_groups.new(name=g.name)
        for v in o.data.vertices:
            _, j, _ = kd.find(o.matrix_world @ v.co)
            for e in dup.data.vertices[j].groups:
                if e.weight > 1e-4 and e.group in tgs:
                    tgs[e.group].add([v.index], e.weight, 'REPLACE')
        empty = sum(1 for v in o.data.vertices if not any(e.weight > 1e-4 for e in v.groups))
        print('重新蒙皮：', o.name, '顶点组', len(dup.vertex_groups), '没分到骨骼的顶点', empty)
        bpy.data.objects.remove(dup, do_unlink=True)
    for b in arm_obj.data.bones:
        b.use_deform = True

# 权重修正（人物）：躯干上、肩关节内侧的顶点不该跟着手臂走，否则抬手时衣服侧面会被拉成一大片
FIX_ARMS = os.environ.get('FIX_ARMS', '1') == '1'
if FIX_ARMS and arm_obj:
    from mathutils import Vector
    bones = arm_obj.data.bones
    def bname(short):
        for b in bones:
            if b.name.split(':')[-1] == short:
                return b.name
        return None
    names = {k: bname(k) for k in ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand', 'LeftShoulder', 'RightShoulder', 'Spine2', 'Spine1']}
    if names['LeftArm'] and names['RightArm'] and names['Spine2']:
        mw = arm_obj.matrix_world
        la = mw @ bones[names['LeftArm']].head_local
        ra = mw @ bones[names['RightArm']].head_local
        sp = mw @ bones[names['Spine2']].head_local
        width = (la - ra).length            # 两肩距离，用来把阈值换算成模型自己的尺度
        axis = (la - ra).normalized()
        mid = (la + ra) / 2
        half = width / 2
        up = Vector((0, 0, 1))
        def seg_dist(p, a, b):
            ab = b - a
            t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab))))
            return (p - (a + ab * t)).length
        chains = {}
        side_bone_names = {}
        for side in ['Left', 'Right']:
            segs = []
            nm = []
            for bb in bones:
                short = bb.name.split(':')[-1]
                if short.startswith(side) and ('Arm' in short or 'Hand' in short):
                    nm.append(bb.name)
                    is_hand = 'Hand' in short
                    segs.append((mw @ bb.head_local, mw @ bb.tail_local, is_hand))
            chains[side] = segs
            side_bone_names[side] = nm
        moved = 0
        lo, hi = 0.24 * width, 0.40 * width   # 离手臂骨头 24% 肩宽以内算手臂；40% 以外完全不跟手臂；中间渐变
        for o in bpy.data.objects:
            if o.type != 'MESH':
                continue
            vg = {g.name: g.index for g in o.vertex_groups}
            side_groups = {}
            for side in ['Left', 'Right']:
                side_groups[side] = [vg[n] for n in side_bone_names[side] if n in vg]   # 上臂、前臂、手、所有手指
            if names['Spine2'] not in vg:
                continue
            spine_g = o.vertex_groups[names['Spine2']]
            # 下半身骨骼：顶点只要带一点这些骨头的权重，就是身体上的（腰包、大腿），手和前臂不能拽它
            body_low = set()
            for bb in bones:
                sh = bb.name.split(':')[-1]
                if sh in ('Hips', 'Spine', 'Spine1') or 'UpLeg' in sh or sh.endswith('Leg'):
                    if bb.name in vg:
                        body_low.add(vg[bb.name])
            hand_like = {}
            for side in ['Left', 'Right']:
                hand_like[side] = set(vg[n] for n in side_bone_names[side] if n in vg and ('Hand' in n.split(':')[-1] or 'ForeArm' in n.split(':')[-1]))
            for v in o.data.vertices:
                p = o.matrix_world @ v.co
                take = 0.0
                low_w = sum(g.weight for g in v.groups if g.group in body_low)
                if low_w > 0.02:
                    for side in ['Left', 'Right']:
                        for g in v.groups:
                            if g.group in hand_like[side] and g.weight > 0:
                                take += g.weight
                                g.weight = 0.0
                # 躯干判定：在两肩之间（横向）且低于肩膀 —— 这里的衣服属于身体，不跟手臂走
                lat = abs((p - mid).dot(axis))
                hgt = (p - mid).dot(up)
                k_lat = 1.0 - min(1.0, max(0.0, (lat - 0.78 * half) / (0.30 * half)))   # 0.78 肩宽内全算躯干，1.08 外全不算
                k_hgt = min(1.0, max(0.0, (-hgt - 0.02 * width) / (0.18 * width)))       # 肩下方渐进
                k_torso = k_lat * k_hgt
                for side in ['Left', 'Right']:
                    gs = side_groups[side]
                    if not gs or not chains[side]:
                        continue
                    # 最近的那段骨头：手和手指用更紧的阈值（A 字站姿下手垂在大腿、腰包旁边）
                    best = None
                    for a_, b_, is_hand in chains[side]:
                        dd = seg_dist(p, a_, b_)
                        if best is None or dd < best[0]:
                            best = (dd, is_hand)
                    d, near_hand = best
                    l_, h_ = (0.15 * width, 0.27 * width) if near_hand else (lo, hi)
                    k_far = 0.0 if d <= l_ else min(1.0, (d - l_) / (h_ - l_))
                    k = max(k_far, k_torso)
                    if k <= 0:
                        continue
                    for g in v.groups:
                        if g.group in gs and g.weight > 0:
                            cut = g.weight * k
                            g.weight -= cut
                            take += cut
                if take > 1e-4:
                    spine_g.add([v.index], take, 'ADD')
                    moved += 1
        print(f'权重修正：{moved} 个躯干顶点不再跟手臂走')

tris = 0
for o in bpy.data.objects:
    if o.type == 'MESH':
        o.data.calc_loop_triangles()
        tris += len(o.data.loop_triangles)
print(f'三角面 {tris}')
for o in bpy.data.objects:
    if o.type == 'ARMATURE':
        print('骨架', o.name, '骨骼数', len(o.data.bones))
        print('骨骼', ','.join(b.name for b in o.data.bones))

os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=dst, export_format='GLB',
    export_image_format='JPEG', export_jpeg_quality=86,
    export_skins=True, export_animations=False, export_morph=False,
    export_yup=True, export_apply=False,
)
print('导出', dst, os.path.getsize(dst) // 1024, 'KB')
