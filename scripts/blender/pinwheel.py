"""S08 주문 제작 바람개비 모형을 빚어 GLB로 내보낸다(2026-12-07).

실행: Blender -b --factory-startup -P scripts/blender/pinwheel.py -- <glb 경로> [<blend 경로> [<미리보기 png>]]
노드: Pinwheel > Stand(막대·받침), Rotor(날개, 원점=축) > Pin. 게임은 Rotor만 돌린다.
단위는 미터, 바람개비 앞면은 -Y(내보내면 +Z)를 본다.
"""
import bpy, bmesh, math, sys
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
R, HUB_Z, FRONT = 0.15, 0.27, 0.024  # 날개 반지름, 축 높이(게임 장치 그림의 비율), 막대에서 날개까지 앞으로 나온 거리

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = bpy.data.collections.new('COL_Export'); scene.collection.children.link(col)

def material(name, rgb, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*[((c / 255) ** 2.2) for c in rgb], 1)
    b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m

PAPER_FRONT = material('MAT_Paper_Teal', (127, 185, 173), 0.9)
PAPER_BACK = material('MAT_Paper_Cream', (243, 234, 212), 0.9)
BRASS = material('MAT_Metal_Brass', (201, 161, 58), 0.35, 0.5)  # 게임에는 환경맵이 없어 금속성을 낮춘다
WOOD = material('MAT_Wood_Dowel', (214, 180, 132), 0.7)
BASE = material('MAT_Paint_Teal_Dark', (78, 114, 109), 0.6)

def obj(name, bm, mats, parent=None, loc=(0, 0, 0), sharp=math.radians(40)):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=sharp)
    o = bpy.data.objects.new(name, me); col.objects.link(o); o.parent = parent; o.location = loc
    return o

def bez(q, a, b, c, d):
    m = 1 - q
    return m * m * m * a + 3 * m * m * q * b + 3 * m * q * q * c + q * q * q * d

# 종이 날개: 정사각 종이를 대각선으로 자른 삼각형(축·모서리 A·모서리 B)에서 B 쪽 끝을 앞으로 말아 축에 꽂는다.
def sails():
    bm = bmesh.new(); N, M, flat = 9, 16, 0.28
    for k in range(4):
        turn = Matrix.Rotation(k * math.pi / 2, 4, 'Y')
        grid = []
        for i in range(N + 1):
            row = []
            for j in range(M + 1):
                s, t = i / N, j / M; w = s * t; q = max(0.0, (w - flat) / (1 - flat))
                u = s * (1 - t) * R
                v = (w if w <= flat else bez(q, flat, 0.78, 0.72, 0.05)) * R
                d = (0.0 if w <= flat else bez(q, 0, 0, 0.42, 0.12)) * R
                row.append(bm.verts.new(turn @ Vector((u, -d, v))))
            grid.append(row)
        for i in range(N):
            for j in range(M):
                quad = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
                if i == 0: quad = quad[1:3] + [quad[0]]  # 축 쪽 줄은 한 점으로 모인다
                bm.faces.new(quad)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    return bm

root = bpy.data.objects.new('Pinwheel', None); col.objects.link(root)

rotor = obj('Rotor', sails(), [PAPER_FRONT, PAPER_BACK], root, (0, -FRONT, HUB_Z), math.radians(60))
paper = rotor.modifiers.new('Paper', 'SOLIDIFY')  # 앞면은 청록, 뒷면과 옆면은 미색
paper.thickness = 0.0022; paper.offset = -1; paper.material_offset = 1; paper.material_offset_rim = 1

bm = bmesh.new()  # 날개 끝을 눌러 주는 놋쇠 핀
bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=0.012,
                          matrix=Matrix.Diagonal((1, 0.55, 1, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
obj('Pin', bm, [BRASS], rotor, (0, -0.021, 0))

bm = bmesh.new()  # 막대, 축, 받침
bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=0.0075, radius2=0.0075, depth=HUB_Z + 0.008,
                      matrix=Matrix.Translation((0, 0, 0.012 + (HUB_Z + 0.008) / 2)))
bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.003, radius2=0.003, depth=FRONT + 0.006,
                      matrix=Matrix.Translation((0, -(FRONT + 0.006) / 2 + 0.004, HUB_Z)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
for f in bm.faces: f.material_index = 0
made = bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=0.062, radius2=0.056, depth=0.016,
                             matrix=Matrix.Translation((0, 0, 0.008)))
base_faces = {f for v in made['verts'] for f in v.link_faces}
for f in base_faces: f.material_index = 1
edges = [e for e in bm.edges if all(f in base_faces for f in e.link_faces) and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and e.verts[0].co.z > 0.01]
bmesh.ops.bevel(bm, geom=edges, offset=0.004, segments=2, affect='EDGES')
obj('Stand', bm, [WOOD, BASE], root)

# 검증: 이름, 삼각형 수, 재질, 크기
deps = bpy.context.evaluated_depsgraph_get(); total = 0
for o in col.objects:
    if o.type != 'MESH': continue
    me = o.evaluated_get(deps).to_mesh(); me.calc_loop_triangles(); n = len(me.loop_triangles); total += n
    print(f'{o.name}: {n} tris, materials {[m.name for m in o.data.materials]}, loc {tuple(round(c, 3) for c in o.location)}')
print('TOTAL tris', total)
assert total <= 6000, 'over the tablet web budget'

for o in col.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=args[0], export_format='GLB', use_selection=True, export_apply=True,
                          export_yup=True, export_animations=False, export_cameras=False, export_lights=False)

if len(args) > 2:  # 눈으로 볼 미리보기 한 장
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
if len(args) > 1: bpy.ops.wm.save_as_mainfile(filepath=args[1])
