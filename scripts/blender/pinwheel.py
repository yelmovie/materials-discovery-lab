"""S08 주문 제작 바람개비 모형을 빚어 GLB로 내보낸다(2026-12-07).

내보내기: Blender -b --factory-startup -P scripts/blender/pinwheel.py -- <glb 경로> [<blend 경로> [<미리보기 png>]]
열린 블렌더에서 보기: 이 파일을 그대로 실행하면(-- 인자 없음) COL_Pinwheel 컬렉션만 다시 빚는다.
노드: Pinwheel > Stand(막대·받침·축), Rotor(날개, 원점=축) > Pin. 게임은 Rotor만 돌린다.
단위는 미터, 바람개비 앞면은 -Y(내보내면 +Z)를 본다.
"""
import bpy, bmesh, math, sys
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None
R, HUB_Z, FRONT = 0.15, 0.27, 0.024  # 날개 반지름, 축 높이(게임 장치 그림의 비율), 막대에서 날개까지 앞으로 나온 거리
FORWARD = Matrix.Rotation(math.pi / 2, 4, 'X')  # 회전체의 +Z를 앞(-Y)으로 눕힌다

if args is not None: bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = bpy.data.collections.get('COL_Pinwheel')
if col:  # 열린 블렌더에서 다시 돌릴 때: 이 스크립트가 만든 것만 지운다
    for o in list(col.objects):
        me = o.data; bpy.data.objects.remove(o)
        if me: bpy.data.meshes.remove(me)
else:
    col = bpy.data.collections.new('COL_Pinwheel'); scene.collection.children.link(col)

def material(name, rgb, rough=0.8, metal=0.0, shaded=False):
    old = bpy.data.materials.get(name)
    if old: bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; color = (*[((c / 255) ** 2.2) for c in rgb], 1)
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if shaded:  # 정점 색(Col)을 바탕색에 곱한다. glTF로는 baseColorFactor × COLOR_0으로 나간다
        mix = m.node_tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs[0].default_value = 1; mix.inputs[7].default_value = color
        attr = m.node_tree.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'Col'
        m.node_tree.links.new(attr.outputs['Color'], mix.inputs[6]); m.node_tree.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m

PAPER_FRONT = material('MAT_Paper_Teal', (112, 178, 166), 0.9, shaded=True)
PAPER_BACK = material('MAT_Paper_Cream', (246, 238, 218), 0.9, shaded=True)
BRASS = material('MAT_Metal_Brass', (206, 164, 62), 0.35, 0.5)  # 게임에는 환경맵이 없어 금속성을 낮춘다
WOOD = material('MAT_Wood_Dowel', (216, 180, 130), 0.7)
BASE = material('MAT_Paint_Teal_Dark', (72, 110, 105), 0.55)

def obj(name, bm, mats, parent=None, loc=(0, 0, 0), sharp=math.radians(40)):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=sharp)
    o = bpy.data.objects.new(name, me); col.objects.link(o); o.parent = parent; o.location = loc
    return o

# 회전체: (반지름, 높이) 옆선을 Z축 둘레로 돌린다. 옆선은 반지름 0에서 시작해 0으로 끝나야 닫힌다.
def lathe(bm, profile, segs, mat, matrix=Matrix.Identity(4)):
    rings = []
    for r, z in profile:
        n = 1 if r == 0 else segs
        rings.append([bm.verts.new(matrix @ Vector((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z))) for k in range(n)])
    for a, b in zip(rings, rings[1:]):
        for k in range(segs):
            quad = [a[k % len(a)], a[(k + 1) % len(a)], b[(k + 1) % len(b)], b[k % len(b)]]
            quad = [v for i, v in enumerate(quad) if v not in quad[:i]]
            if len(quad) > 2: bm.faces.new(quad).material_index = mat

def bez(q, a, b, c, d):
    m = 1 - q
    return m * m * m * a + 3 * m * m * q * b + 3 * m * q * q * c + q * q * q * d

def smooth(a, b, x):
    x = min(1.0, max(0.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)

# 종이 날개: 정사각 종이를 대각선으로 자른 삼각형(축·모서리 A·모서리 B)에서 B 쪽 끝을 앞으로 말아 축에 꽂는다.
def sails():
    bm = bmesh.new(); N, M, flat = 4, 26, 0.28; shade = bm.verts.layers.float_color.new('Col')
    lift = flat + (1 - flat) / 3  # 평평한 곳에서 말리는 곳으로 꺾임 없이 이어지게 하는 조절점
    for k in range(4):
        turn = Matrix.Rotation(k * math.pi / 2, 4, 'Y')
        grid = []
        # 줄(w)은 종이가 말리는 방향, 칸(j)은 접는 선 방향이다. 접는 선은 곧은 직선이라 말린 가장자리가 매끈하다.
        for i in range(M + 1):
            w = i / M; q = max(0.0, (w - flat) / (1 - flat))
            v = (w if w <= flat else bez(q, flat, lift, 0.9, 0.05)) * R
            d = (0.0 if w <= flat else bez(q, 0, 0, 0.46, 0.12)) * R
            row = []
            for j in range(N + 1 if i < M else 1):  # 마지막 줄은 모서리 B 한 점
                u = (1 - w) * R * j / N
                p = bm.verts.new(turn @ Vector((u, -d, v))); row.append(p)
                # 축 가까이와 말려 들어간 안쪽은 빛이 덜 든다: 가볍게 어둡게 칠해 종이 겹침이 읽히게 한다
                c = (0.62 + 0.38 * smooth(0.05, 0.75, math.hypot(u, v) / R)) * (1 - 0.18 * smooth(0.55, 1.0, q))
                p[shade] = (c, c, c, 1)
            grid.append(row)
        for i in range(M):
            for j in range(N):
                a, b = grid[i], grid[i + 1]
                bm.faces.new([a[j], a[j + 1], b[j + 1], b[j]] if len(b) > 1 else [a[j], a[j + 1], b[0]])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return bm

root = bpy.data.objects.new('Pinwheel', None); col.objects.link(root)

rotor = obj('Rotor', sails(), [PAPER_FRONT, PAPER_BACK], root, (0, -FRONT, HUB_Z), math.radians(60))
paper = rotor.modifiers.new('Paper', 'SOLIDIFY')  # 앞면은 청록, 뒷면과 옆면은 미색
paper.thickness = 0.0022; paper.offset = -1; paper.material_offset = 1; paper.material_offset_rim = 1

bm = bmesh.new()  # 날개 끝을 눌러 주는 놋쇠 핀: 받침 고리 위에 둥근 머리
lathe(bm, [(0, 0), (0.0165, 0), (0.0165, 0.0012), (0.0125, 0.002), (0.011, 0.005), (0.0085, 0.0085), (0.0045, 0.0108), (0, 0.0115)], 24, 0,
      Matrix.Translation((0, -0.0195, 0)) @ FORWARD)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
obj('Pin', bm, [BRASS], rotor)

bm = bmesh.new()  # 받침(선반으로 깎은 모양), 막대(윗끝을 둥글림), 축, 날개 뒤 구슬
lathe(bm, [(0, 0), (0.060, 0), (0.064, 0.003), (0.064, 0.007), (0.058, 0.012), (0.034, 0.016), (0.019, 0.019),
           (0.0135, 0.026), (0.0135, 0.034), (0.0105, 0.037), (0, 0.037)], 40, 1)
top = HUB_Z + 0.016
lathe(bm, [(0, 0.02), (0.0075, 0.02), (0.0075, top), (0.0062, top + 0.0045), (0.003, top + 0.0065), (0, top + 0.007)], 16, 0)
lathe(bm, [(0, -0.004), (0.0028, -0.004), (0.0028, 0.0215), (0, 0.0215)], 10, 2, Matrix.Translation((0, 0, HUB_Z)) @ FORWARD)
lathe(bm, [(0, 0.0072), (0.0045, 0.0075), (0.0078, 0.0105), (0.0085, 0.0145), (0.0078, 0.0185), (0.0045, 0.0212), (0, 0.0215)], 16, 0,
      Matrix.Translation((0, 0, HUB_Z)) @ FORWARD)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
obj('Stand', bm, [WOOD, BASE, BRASS], root)

# 검증: 이름, 삼각형 수, 재질, 크기
deps = bpy.context.evaluated_depsgraph_get(); total = 0
for o in col.objects:
    if o.type != 'MESH': continue
    me = o.evaluated_get(deps).to_mesh(); me.calc_loop_triangles(); n = len(me.loop_triangles); total += n
    print(f'{o.name}: {n} tris, materials {[m.name for m in o.data.materials]}, loc {tuple(round(c, 3) for c in o.location)}')
print('TOTAL tris', total)
assert total <= 6000, 'over the tablet web budget'

if args:
    for o in col.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=args[0], export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_animations=False, export_cameras=False, export_lights=False)

if args and len(args) > 2:  # 눈으로 볼 미리보기 한 장
    cam = bpy.data.objects.new('CAM_Preview', bpy.data.cameras.new('CAM_Preview')); scene.collection.objects.link(cam)
    cam.location = (-0.36, -0.85, 0.4); cam.rotation_euler = (Vector((0, 0, 0.19)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam
    sun = bpy.data.objects.new('LGT_Key', bpy.data.lights.new('LGT_Key', 'SUN')); scene.collection.objects.link(sun)
    sun.data.energy = 3; sun.rotation_euler = (math.radians(55), 0, math.radians(-30))
    world = bpy.data.worlds.new('World'); world.use_nodes = True; scene.world = world
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.6, 0.62, 1)
    scene.render.resolution_x = scene.render.resolution_y = 720; scene.render.filepath = args[2]
    for engine in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'BLENDER_WORKBENCH'):
        try:
            scene.render.engine = engine; bpy.ops.render.render(write_still=True); print('rendered with', engine); break
        except Exception as e: print('render failed', engine, e)
if args and len(args) > 1: bpy.ops.wm.save_as_mainfile(filepath=args[1])
