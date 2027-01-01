# LIMIT BREAK · 1화 「최초의 각성」 — 장면 10 「솟구치는 바다 · 첫 번째 워터 샷」 Blender 제작 스크립트
#
# 실행:  blender -b -P limitbreak_ep01.py -- [--out 폴더] [--res 1280x720] [--samples 16] [--frames 1-350] [--save scene.blend]
#   (창을 띄워서 보려면:  blender -P limitbreak_ep01.py -- --no-render)
#
# 이 스크립트 하나가 전부 만들어요: 마인크래프트 블록형 준치 · 크랙 하운드 · 밤바다 부두 · 등대 · 하늘의 균열 ·
# 물기둥 · 워터 샷(모으기 → 슬로모션 → 발사 → 관통 → 충격파) · 하운드 붕괴 · 카메라 컷 7개 · 조명.
# 색 규칙(README): 준치의 물 = 중심 #3FC8FF, 가장자리 #0A6FD6, 거품 #E8FBFF / 균열·적 = #A050FF
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default
OUT = arg('--out', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'frames'))
RES = [int(v) for v in arg('--res', '1280x720').split('x')]
SAMPLES = int(arg('--samples', '16'))
F0, F1 = [int(v) for v in arg('--frames', '1-350').split('-')]
random.seed(7)

# ━━━━━━━━━━ 초기화 ━━━━━━━━━━
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.fps = 24; S.frame_start = 1; S.frame_end = 350
COL = S.collection

def hexc(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c] + [a]  # sRGB → linear

# ━━━━━━━━━━ 재질 ━━━━━━━━━━
def node_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    return m, nt, nt.nodes, nt.links

def P(bsdf, *names):  # 4.x 이름 차이 흡수
    for n in names:
        if n in bsdf.inputs: return bsdf.inputs[n]
    raise KeyError(names)

# 블록 재질: 메시의 색 속성(Col)·발광 속성(Emit) + 16×16 픽셀 노이즈(마인크래프트 텍스처 느낌)
VOX, nt, N, L = node_mat('Voxel')
out = N.new('ShaderNodeOutputMaterial'); bs = N.new('ShaderNodeBsdfPrincipled')
ac = N.new('ShaderNodeAttribute'); ac.attribute_name = 'Col'
ae = N.new('ShaderNodeAttribute'); ae.attribute_name = 'Emit'
tc = N.new('ShaderNodeTexCoord')
nrm = N.new('ShaderNodeVectorMath'); nrm.operation = 'SCALE'; nrm.inputs[3].default_value = -0.01
L.new(tc.outputs['Normal'], nrm.inputs[0])
add = N.new('ShaderNodeVectorMath'); add.operation = 'ADD'; L.new(tc.outputs['Object'], add.inputs[0]); L.new(nrm.outputs[0], add.inputs[1])
mul = N.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'; mul.inputs[3].default_value = 8.0; L.new(add.outputs[0], mul.inputs[0])
flo = N.new('ShaderNodeVectorMath'); flo.operation = 'FLOOR'; L.new(mul.outputs[0], flo.inputs[0])
wn = N.new('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '3D'; L.new(flo.outputs[0], wn.inputs['Vector'])
mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = 0.82; mr.inputs['To Max'].default_value = 1.08; L.new(wn.outputs['Value'], mr.inputs['Value'])
mix = N.new('ShaderNodeVectorMath'); mix.operation = 'SCALE'; L.new(ac.outputs['Color'], mix.inputs[0]); L.new(mr.outputs['Result'], mix.inputs[3])
L.new(mix.outputs[0], P(bs, 'Base Color'))
L.new(ac.outputs['Color'], P(bs, 'Emission Color', 'Emission'))
L.new(ae.outputs['Fac'], P(bs, 'Emission Strength'))
P(bs, 'Roughness').default_value = 0.85
L.new(bs.outputs[0], out.inputs[0])

def water_mat(name, color, strength, alpha):
    m, nt, N, L = node_mat(name)
    o = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = hexc(color); e.inputs[1].default_value = strength
    g = N.new('ShaderNodeBsdfGlossy'); g.inputs[0].default_value = hexc('#E8FBFF'); g.inputs[1].default_value = 0.05
    t = N.new('ShaderNodeBsdfTransparent'); ad = N.new('ShaderNodeAddShader'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = alpha
    L.new(e.outputs[0], ad.inputs[0]); L.new(g.outputs[0], ad.inputs[1]); L.new(t.outputs[0], mx.inputs[1]); L.new(ad.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], o.inputs[0])
    m.blend_method = 'BLEND'; m.shadow_method = 'NONE'; m.use_backface_culling = False
    m['strength_node'] = e.name
    return m
WATER = water_mat('JunchiWater', '#3FC8FF', 1.1, 0.7)       # 준치의 물(밝은 시안, 빛남)
WATER_DEEP = water_mat('JunchiWaterDeep', '#0A6FD6', 0.9, 0.6)  # 가장자리 깊은 파랑
FOAM = water_mat('Foam', '#E8FBFF', 1.4, 0.8)                  # 흰 거품 · 충격파
STEAM = water_mat('Steam', '#CFEFFF', 0.6, 0.35)

# 바다 표면: 남색 + 움직이는 파도(4D 노이즈 범프) + 반사
SEA, nt, N, L = node_mat('Sea')
o = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled')
P(b, 'Base Color').default_value = hexc('#06182E'); P(b, 'Roughness').default_value = 0.08
tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 0.9; nz.inputs['Detail'].default_value = 3
L.new(tc.outputs['Object'], nz.inputs['Vector'])
bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.35; L.new(nz.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs[0], P(b, 'Normal'))
L.new(b.outputs[0], o.inputs[0])
nz.inputs['W'].default_value = 0; nz.inputs['W'].keyframe_insert('default_value', frame=1)
nz.inputs['W'].default_value = 6; nz.inputs['W'].keyframe_insert('default_value', frame=350)
SEA_W = nz.inputs['W']

# ━━━━━━━━━━ 블록 메시 만들기 ━━━━━━━━━━
def vox(name, cubes, parent=None, loc=(0, 0, 0)):
    """cubes: (x0,y0,z0,x1,y1,z1, '#색', 발광세기) 목록 → 한 개의 메시 오브젝트"""
    me = bpy.data.meshes.new(name); V = []; F = []; cols = []; ems = []
    for c in cubes:
        x0, y0, z0, x1, y1, z1, hx, em = c
        i = len(V)
        V += [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        F += [(i, i + 3, i + 2, i + 1), (i + 4, i + 5, i + 6, i + 7), (i, i + 1, i + 5, i + 4), (i + 1, i + 2, i + 6, i + 5), (i + 2, i + 3, i + 7, i + 6), (i + 3, i, i + 4, i + 7)]
        cols += [hexc(hx)] * 6; ems += [em] * 6
    me.from_pydata(V, [], F); me.update()
    ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); ea = me.attributes.new('Emit', 'FLOAT', 'FACE')
    for p in me.polygons:
        for li in p.loop_indices: ca.data[li].color = cols[p.index]
        ea.data[p.index].value = ems[p.index]
    me.materials.append(VOX)
    ob = bpy.data.objects.new(name, me); COL.objects.link(ob); ob.location = loc
    if parent: ob.parent = parent
    return ob

def box(cx, cy, cz, sx, sy, sz, col, em=0.0):  # 중심·크기로 정육면체
    return (cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, col, em)

def empty(name, loc=(0, 0, 0), parent=None):
    e = bpy.data.objects.new(name, None); COL.objects.link(e); e.location = loc
    if parent: e.parent = parent
    e.empty_display_size = 0.3
    return e

def key(ob, f, loc=None, rot=None, scale=None, interp=None):
    if loc is not None: ob.location = loc; ob.keyframe_insert('location', frame=f)
    if rot is not None: ob.rotation_euler = [math.radians(a) for a in rot]; ob.keyframe_insert('rotation_euler', frame=f)
    if scale is not None:
        ob.scale = (scale, scale, scale) if isinstance(scale, (int, float)) else scale; ob.keyframe_insert('scale', frame=f)
    if interp and ob.animation_data and ob.animation_data.action:
        for fc in ob.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                if abs(kp.co.x - f) < 0.01: kp.interpolation = interp

def show_between(ob, f_on, f_off, s=1.0):
    """f_on 전에는 크기 0(안 보임), f_on~f_off 보임, 이후 다시 0"""
    key(ob, 1, scale=0, interp='CONSTANT')
    key(ob, f_on, scale=s, interp='CONSTANT')
    if f_off: key(ob, f_off, scale=0, interp='CONSTANT')

def ease_all(ob, kind='BEZIER'):
    if ob.animation_data and ob.animation_data.action:
        for fc in ob.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                if kp.interpolation != 'CONSTANT': kp.interpolation = kind

# ━━━━━━━━━━ 준치 — 「건우는 거주자」(resident/js/voxel.js buildJunchi)의 물고기 모델을 그대로 옮김 ━━━━━━━━━━
# 원작 건우대전쟁 도트(FISH)를 옆모습으로 두고, 몸통 모양으로 감싸 3D 복셀로 만든 것. 정면(머리) = 로컬 -Y
PAL = {'K': '#1b2430', 'B': '#5f7f99', 'S': '#c5d3de', 'L': '#eef3f7', 'E': '#ffffff', 'P': '#101010'}
FISH = ["......KKKKKKKK", "....KKBBBBBBBBKK", "K..KBBBBBBBBBBBBKK", "KK.KBBBBBBBBBBBBBBKK", "KKKKSSSSSSSSSSSSSSEPKK", "KKKKSSSSSSSSSSSSSSSSSK", ".KKKLLLLLLLLLLLLLLLLKK", "..K.KLLLLLLLLLLLLLLKK", "....KKLLLLLLLLLLKK", "......KKKKKKKKKK"]
def strip(grid):
    n = len(grid); w = max(len(r) for r in grid)
    at = lambda i, j: (grid[j][i] if i < len(grid[j]) else '.') if (0 <= j < n and 0 <= i < w) else '.'
    out = [list(r.ljust(w, '.')) for r in grid]
    edge = lambda i, j: at(i, j) == 'K' and any(at(i + a, j + b) == '.' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    q = [(i, j) for j in range(n) for i in range(w) if at(i, j) not in '.KEP']; seen = set(q)
    while q:
        i, j = q.pop(0)
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            x, y = i + a, j + b
            if (x, y) in seen or at(x, y) != 'K': continue
            seen.add((x, y))
            if edge(x, y): out[y][x] = out[j][i]
            else: continue
            q.append((x, y))
    return n, w, (lambda i, j: out[j][i] if (0 <= j < n and 0 <= i < w) else '.'), at
FN, FW, FGET, FRAW = strip(FISH); FIN = '#43617c'; JPX = 0.1
FEXT = []
for i in range(FW):
    rows = [j for j in range(FN) if FRAW(i, j) != '.']; FEXT.append((rows[0], rows[-1]) if rows else (-1, -1))
def fish_fill(x, y, z):
    i = z + 11; j = FN - 1 - y
    if i < 0 or i >= FW: return None
    c = FGET(i, j)
    if c == '.': return None
    t, b = FEXT[i]; yc = (t + b) / 2; hh = (b - t) / 2 + 0.5
    Wd = 0.5 if i <= 3 else min(3.4, hh * 0.78); r = abs(j - yc) / (hh + 0.4)
    half = max(0.5, Wd * math.sqrt(max(0, 1 - r * r)))
    if abs(x + 0.5) > half: return None
    if i <= 3: return FIN
    if c in 'EP' and abs(x + 0.5) < half - 1.2: return PAL['S']
    if c == 'K': return PAL['S']
    return PAL.get(c, FIN)
J = empty('Junchi')                                    # 배 밑 기준점
Jt = empty('J_body', (0, 0, 0.5), J)                   # 몸 중심(기울이기 · 숨쉬기)
TAILP = (0, 0.7, 0.0)                                  # 원작 꼬리 관절 [0,5,-7] → Blender
Jtail = empty('J_tail', TAILP, Jt)
bodyc, tailc, eyec = [], [], []
for x in range(-4, 4):
    for y in range(0, FN):
        for z in range(-11, 11):
            c = fish_fill(x, y, z)
            if not c: continue
            bx0, bx1 = x * JPX, (x + 1) * JPX; by0, by1 = -(z + 1) * JPX, -z * JPX; bz0, bz1 = y * JPX - 0.5, (y + 1) * JPX - 0.5
            if z + 11 <= 3:
                tailc.append((bx0 - TAILP[0], by0 - TAILP[1], bz0 - TAILP[2], bx1 - TAILP[0], by1 - TAILP[1], bz1 - TAILP[2], c, 0))
            elif c == PAL['E']: eyec.append((bx0, by0, bz0, bx1, by1, bz1, c, 0))
            else: bodyc.append((bx0, by0, bz0, bx1, by1, bz1, c, 0))
OUTL = bpy.data.materials.new('Outline'); OUTL.use_backface_culling = True; OUTL.diffuse_color = (0.01, 0.015, 0.02, 1)
OUTL.use_nodes = True; OUTL.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = hexc(PAL['K']); OUTL.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1
def hull_only(ob):           # 블록끼리 맞닿은 안쪽 면을 지우고 꼭짓점을 합쳐 한 덩어리 겉면으로
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    seen = {}
    for f in bm.faces: seen.setdefault(frozenset(v.index for v in f.verts), []).append(f)
    bmesh.ops.delete(bm, geom=[f for fs in seen.values() if len(fs) > 1 for f in fs], context='FACES_ONLY')
    bm.to_mesh(ob.data); bm.free(); ob.data.update()
def outline(ob, t=0.035):   # 원작처럼 검은 외곽선(뒤집힌 껍질)
    hull_only(ob)
    ob.data.materials.append(OUTL); m = ob.modifiers.new('Outline', 'SOLIDIFY'); m.thickness = t; m.offset = 1; m.use_flip_normals = True; m.material_offset = len(ob.data.materials) - 1; m.use_rim = False
JB = vox('J_body_mesh', bodyc, Jt); outline(JB)
JT = vox('J_tail_mesh', tailc, Jtail); outline(JT)
EYE_L = vox('J_eyes', eyec, Jt)
for o in [J, Jt, Jtail]: o.rotation_mode = 'XYZ'

# ━━━━━━━━━━ 크랙 하운드 (검은 블록 늑대, 눈 없음, 보라색 금) ━━━━━━━━━━
BLK, BLK2, CRK = '#15121C', '#221C2E', '#A050FF'
H = empty('Hound')   # 정면 = 로컬 +X
def hound_parts():
    c = [box(0, 0, 1.0, 2.6, 0.95, 0.85, BLK), box(0.9, 0, 1.12, 0.9, 1.05, 1.0, BLK2), box(-1.2, 0, 1.05, 0.4, 0.8, 0.7, BLK)]
    c += [box(1.6, 0, 1.35, 0.8, 0.8, 0.75, BLK), box(2.15, 0, 1.2, 0.55, 0.5, 0.4, BLK2), box(2.43, 0, 1.22, 0.04, 0.14, 0.12, '#05030A')]
    c += [box(1.45, -0.28, 1.85, 0.18, 0.14, 0.3, BLK), box(1.45, 0.28, 1.85, 0.18, 0.14, 0.3, BLK)]       # 귀
    c += [box(2.2, 0, 1.0, 0.45, 0.44, 0.06, CRK, 3.0)]                                                     # 벌어진 입 안의 빛
    c += [box(-1.6, 0, 1.2, 0.7, 0.2, 0.2, BLK)]                                                           # 꼬리
    # 몸의 보라색 금(빛남) — 약점
    for (x, y, z, sx, sy, sz) in [(0.6, -0.48, 1.1, 0.7, 0.02, 0.06), (0.25, -0.48, 1.0, 0.06, 0.02, 0.3), (-0.3, -0.48, 1.2, 0.5, 0.02, 0.05),
                                  (0.6, 0.48, 1.0, 0.6, 0.02, 0.06), (-0.5, 0.48, 1.1, 0.06, 0.02, 0.4), (0.9, 0, 1.63, 0.06, 0.7, 0.02),
                                  (0.1, 0, 1.43, 1.2, 0.06, 0.02), (1.6, -0.41, 1.45, 0.35, 0.02, 0.05), (1.6, 0.41, 1.3, 0.05, 0.02, 0.35),
                                  (2.0, 0, 1.73, 0.05, 0.3, 0.02), (1.37, 0, 1.0, 0.02, 0.6, 0.06)]:
        c.append(box(x, y, z, sx, sy, sz, CRK, 6.0))
    return c
vox('Hound_body', hound_parts(), H)
HL = []
for i, (x, y) in enumerate([(0.9, -0.3), (0.9, 0.3), (-0.9, -0.3), (-0.9, 0.3)]):
    p = empty(f'H_leg{i}', (x, y, 0.75), H); p.rotation_mode = 'XYZ'
    vox(f'H_leg{i}_mesh', [box(0, 0, -0.37, 0.28, 0.28, 0.75, BLK), box(0.04, 0, -0.72, 0.36, 0.3, 0.06, BLK2), box(0, -0.145, -0.3, 0.02, 0.02, 0.3, CRK, 5.0)], p); HL.append(p)
H.rotation_mode = 'XYZ'

# ━━━━━━━━━━ 배경: 밤바다 · 부두 · 해안 · 창고 · 등대 · 도시 · 균열 · 별 ━━━━━━━━━━
bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, 0.35)); sea = bpy.context.object; sea.name = 'Sea'; sea.data.materials.append(SEA)
PLANK = ['#7A5A36', '#84623C', '#6E5030', '#8A6A42']
pier = []
for x in range(-14, 0):                      # 부두: x -14 ~ 0, 폭 3블록, 윗면 z=1
    for y in (-1, 0, 1):
        pier.append((x, y - 0.5, 0.75, x + 1, y + 0.5, 1.0, random.choice(PLANK), 0))
    if x % 3 == 0:
        for y in (-1.5, 1.2):
            pier.append((x + 0.35, y, -2, x + 0.65, y + 0.3, 0.75, '#4A3520', 0))          # 통나무 기둥
        pier.append((x + 0.4, -1.55, 1.0, x + 0.6, -1.35, 1.6, '#5A4028', 0)); pier.append((x + 0.4, 1.35, 1.0, x + 0.6, 1.55, 1.6, '#5A4028', 0))
pier += [(-14, -1.55, 1.5, 0, -1.35, 1.62, '#5A4028', 0), (-14, 1.35, 1.5, -2, 1.55, 1.62, '#5A4028', 0)]   # 난간(끝부분은 부서짐)
pier += [(-1, -1.5, 0.55, 0, -0.5, 0.78, '#6E5030', 0)]
vox('Pier', pier)
land = []
for x in range(-40, -13):
    for y in range(-30, 31):
        top = 1 + (1 if x < -24 and (x * 7 + y * 3) % 5 == 0 else 0)
        sand = x > -18
        land.append((x, y, -1, x + 1, y + 1, top, ('#C8B27A' if sand else random.choice(['#4E7A3A', '#58843F', '#4A7236'])), 0))
vox('Shore', land)
bld = []
def house(x0, y0, w, d, h, wall, roof):
    bld.append((x0, y0, 1, x0 + w, y0 + d, 1 + h, wall, 0)); bld.append((x0 - 0.3, y0 - 0.3, 1 + h, x0 + w + 0.3, y0 + d + 0.3, 1.6 + h, roof, 0))
    for wx in range(1, int(w) - 1, 2):        # 정전으로 꺼진 창(아주 약한 빛 몇 개만)
        for wz in range(2, int(h), 2):
            lit = random.random() < 0.12
            bld.append((x0 + wx, y0 + d, wz + 0.2, x0 + wx + 0.8, y0 + d + 0.05, wz + 1.0, '#FFD27A' if lit else '#1A2230', 1.5 if lit else 0))
house(-24, -12, 6, 5, 4, '#8E3B2E', '#3A2A22'); house(-23, -4, 5, 6, 5, '#9A4434', '#3A2A22'); house(-25, 5, 7, 5, 3, '#7A6A58', '#3A3A3A')
house(-32, -14, 5, 6, 8, '#5A5E68', '#2A2C30'); house(-33, -3, 6, 5, 11, '#6A6E78', '#2A2C30'); house(-31, 7, 5, 5, 7, '#585C66', '#2A2C30')
for k in range(22):                           # 먼 도시 실루엣
    x0 = -60 - random.random() * 20; y0 = -60 + k * 6; h = 6 + random.random() * 18
    house(x0, y0, 4, 4, int(h), '#2A3040', '#1A1E28')
vox('Town', bld)
lh = []                                       # 등대 (흰·빨강 줄무늬)
for z in range(1, 15):
    lh.append(box(-8, 12, z + 0.5, 2.2 - z * 0.03, 2.2 - z * 0.03, 1, '#F2F2F2' if (z // 2) % 2 == 0 else '#C8362E'))
lh += [box(-8, 12, 15.5, 2.6, 2.6, 0.3, '#333333'), box(-8, 12, 16.3, 1.6, 1.6, 1.4, '#FFF3C0', 2.5), box(-8, 12, 17.3, 2.2, 2.2, 0.6, '#C8362E')]
for x in range(-11, -5):
    for y in range(9, 16): lh.append((x, y, 0, x + 1, y + 1, 1, random.choice(['#6A6A6A', '#777777', '#5E5E5E']), 0))
vox('Lighthouse', lh)
# 하늘의 보라색 균열(블록 지그재그) — 바다 위
rift = []; px, pz = 0.0, 0.0
for i in range(46):
    nx = px + random.uniform(-1.6, 1.6); nz = pz + 1.2
    w = 9.0 * math.sin(math.pi * i / 45) ** 1.5 + 0.4
    for t in range(4):
        cx = px + (nx - px) * t / 4; cz = pz + (nz - pz) * t / 4
        rift.append(box(0, cx, cz, 0.8, w + 1.0, 0.5, '#C070FF', 9.0))
        rift.append(box(-0.3, cx, cz, 0.6, w, 0.5, '#12062A', 0.4))
        if w > 2 and random.random() < 0.5: rift.append(box(-0.5, cx + random.uniform(-w / 2.5, w / 2.5), cz, 0.3, 0.35, 0.35, '#7A30D0', 4.0))
    px, pz = nx, nz
R = vox('Rift', rift, loc=(85, -8, 10)); R.scale = (1.4, 1.4, 1.4); R.rotation_euler = (0, math.radians(-8), math.radians(15))
stars = []
for i in range(420):
    th = random.uniform(0, math.tau); ph = random.uniform(0.08, 1.35); r = 250
    stars.append(box(r * math.cos(th) * math.cos(ph), r * math.sin(th) * math.cos(ph), r * math.sin(ph), 0.7, 0.7, 0.7, '#FFFFFF', random.uniform(2, 8)))
vox('Stars', stars)
# 공중에 떠 있는 블록들(블록 승천) — 충격파에 흩어짐
floaters = []
for i in range(38):
    x = random.uniform(-14, 6); y = random.uniform(-7, 7)
    if abs(y) < 2.2 and -14 < x < 1: y += 3.5 * (1 if y >= 0 else -1)
    z = random.uniform(2, 9)
    fb = vox(f'Float{i}', [box(0, 0, 0, 0.5, 0.5, 0.5, random.choice(PLANK + ['#6A6A6A', '#C8B27A'])), box(0, 0, 0, 0.52, 0.52, 0.06, CRK, 2.0)], loc=(x, y, z))
    fb.rotation_mode = 'XYZ'; rv = [random.uniform(-40, 40) for _ in range(3)]
    key(fb, 1, loc=(x, y, z), rot=rv)
    key(fb, 250, loc=(x, y, z + 1.2), rot=[a + 60 for a in rv])
    d = Vector((x + 3.5, y, 0)).normalized() * random.uniform(6, 14)
    key(fb, 268, loc=(x + d.x, y + d.y, z + 2.5 + random.uniform(0, 3)), rot=[a + 260 for a in rv])
    key(fb, 350, loc=(x + d.x * 1.3, y + d.y * 1.3, z + 3 + random.uniform(0, 3)), rot=[a + 330 for a in rv])
    for fc in fb.animation_data.action.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR' if kp.co.x < 250 else 'BEZIER'

# ━━━━━━━━━━ 조명 ━━━━━━━━━━
def light(name, kind, loc, energy, color, **kw):
    ld = bpy.data.lights.new(name, kind); ld.energy = energy; ld.color = hexc(color)[:3]
    for k, v in kw.items(): setattr(ld, k, v)
    ob = bpy.data.objects.new(name, ld); COL.objects.link(ob); ob.location = loc; return ob
moon = light('Moon', 'SUN', (0, 0, 50), 1.6, '#9DB4FF', angle=0.05); moon.rotation_euler = (math.radians(50), 0, math.radians(-130))
rim = light('RiftGlow', 'AREA', (40, 0, 18), 9000, '#A050FF', size=30); rim.rotation_euler = (0, math.radians(-75), 0)
fill = light('CityFill', 'AREA', (-30, -10, 20), 6000, '#3A5A9A', size=30); fill.rotation_euler = (0, math.radians(60), 0)
beam = light('LighthouseBeam', 'SPOT', (-8, 12, 16.3), 60000, '#FFF1C8', spot_size=math.radians(14), spot_blend=0.4)
beam.rotation_mode = 'XYZ'
for f in range(1, 351, 30): key(beam, f, rot=(90, 0, (f - 1) * 4))
for fc in beam.animation_data.action.fcurves:
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
hglow = light('HoundGlow', 'POINT', (0, 0, 1.6), 400, '#A050FF', shadow_soft_size=0.5); hglow.parent = H
jkey = light('JunchiRim', 'AREA', (2.5, -2.5, 4.0), 260, '#8FD8FF', size=2.5); jkey.parent = J
jfill = light('JunchiFill', 'POINT', (-2.5, -1.5, 2.5), 60, '#5A7ACF', shadow_soft_size=1.0); jfill.parent = J

# ━━━━━━━━━━ 월드(밤하늘) ━━━━━━━━━━
W = bpy.data.worlds.new('Night'); S.world = W; W.use_nodes = True
bg = W.node_tree.nodes['Background']; bg.inputs[0].default_value = hexc('#0B1733'); bg.inputs[1].default_value = 1.0

# ━━━━━━━━━━ 타임라인 (24fps) ━━━━━━━━━━
# 1   ~ 64  컷1 바다가 부풀고 물기둥이 솟구친다 (카메라 크레인 업)
# 65  ~ 100 컷2 물기둥 붕괴 · 준치 부두 착지
# 101 ~ 150 컷3 손바닥 클로즈업 — 물이 나선으로 빨려 들어 구체가 된다 ("……모여.")
# 151 ~ 185 컷4 하운드 돌진 (하운드 뒤에서 트래킹)
# 186 ~ 245 컷5 슬로모션 정점 (측면 와이드, 시간이 거의 멈춤)
# 246 ~ 270 컷6 "워터 샷!!" 발사 → 관통 → 충격파 · 화면 흔들림
# 271 ~ 350 컷7 하운드 붕괴 · 무릎 꿇은 준치 (로우 앵글)
LAND = (-1.0, 0.0, 1.0)
# 준치: 물속 → 물기둥 꼭대기 → 포물선 착지
key(J, 1, loc=(4, 0, -2.5), rot=(0, 0, -90)); key(J, 10, loc=(4, 0, -2.5))
key(J, 44, loc=(4, 0, 8.6)); key(J, 64, loc=(4, 0, 8.8))
for i, f in enumerate(range(66, 85)):
    k = i / 18; x = 4 + (LAND[0] - 4) * k; z = 8.8 + (LAND[2] - 8.8) * k + math.sin(k * math.pi) * 2.5
    key(J, f, loc=(x, 0, z))
key(J, 86, loc=(LAND[0], 0, 0.82)); key(J, 92, loc=LAND)          # 착지 반동
key(J, 100, loc=LAND, rot=(0, 0, -90)); key(J, 250, loc=LAND, rot=(0, 0, -90))
key(J, 252, loc=LAND); key(J, 262, loc=(-0.35, 0, 1.0))             # 발사 반동으로 두 걸음 밀림
key(J, 272, loc=(-0.35, 0, 1.0)); key(J, 290, loc=(-0.35, 0, 0.6)); key(J, 350, loc=(-0.35, 0, 0.6))
# 몸 기울기(코 들기/숙이기 · 옆으로 눕기) · 꼬리 흔들기
key(Jt, 1, rot=(0, 0, 0)); key(Jt, 20, rot=(-10, 0, 0)); key(Jt, 44, rot=(-28, 0, 0)); key(Jt, 64, rot=(-22, 0, 0)); key(Jt, 84, rot=(22, 0, 0)); key(Jt, 92, rot=(6, 0, 0)); key(Jt, 100, rot=(0, 0, 0))
key(Jt, 150, rot=(-4, 0, 0)); key(Jt, 186, rot=(-8, 0, 0)); key(Jt, 250, rot=(-8, 0, 0)); key(Jt, 253, rot=(-30, 0, 0)); key(Jt, 262, rot=(-4, 0, 0)); key(Jt, 272, rot=(0, 0, 0))
key(Jt, 292, rot=(8, 30, 0), loc=(0, 0, 0.45)); key(Jt, 350, rot=(10, 34, 0), loc=(0, 0, 0.44))
TAIL_SPEED = [(1, 100, 6, 35), (100, 150, 10, 18), (150, 186, 4, 40), (186, 246, 14, 22), (246, 272, 3, 45), (272, 351, 16, 10)]  # (시작, 끝, 주기, 각도)
for (f0, f1, per, amp) in TAIL_SPEED:
    for f in range(f0, f1, max(1, per // 2)):
        key(Jtail, f, rot=(0, 0, amp * (1 if (f // max(1, per // 2)) % 2 else -1)))
# 눈이 시안색으로 빛남(각성)
EYEM, _nt, _N, _L = node_mat('JunchiEyes')   # 원작 흰 눈 + 각성하면 시안 빛
_o = _N.new('ShaderNodeOutputMaterial'); _bs = _N.new('ShaderNodeBsdfPrincipled'); P(_bs, 'Base Color').default_value = hexc('#ffffff')
P(_bs, 'Emission Color', 'Emission').default_value = hexc('#3FC8FF'); _e = _bs; _L.new(_bs.outputs[0], _o.inputs[0])
EYE_L.data.materials[0] = EYEM
def eye_glow(f, v):
    P(_e, 'Emission Strength').default_value = v; P(_e, 'Emission Strength').keyframe_insert('default_value', frame=f)
eye_glow(1, 0.0); eye_glow(20, 0.0); eye_glow(40, 6.0); eye_glow(250, 6.0); eye_glow(300, 1.5); eye_glow(350, 0.8)

# 하운드: 부두 입구에서 킁킁 → 돌진 → 도약(슬로모션) → 관통
key(H, 1, loc=(-13, 0, 1), rot=(0, 0, 0))
for f in range(1, 100, 12): key(H, f, rot=(0, 6 if (f // 12) % 2 else -4, 0))
key(H, 100, loc=(-13, 0, 1), rot=(0, 0, 0)); key(H, 150, loc=(-12.6, 0, 1), rot=(0, -5, 0))
key(H, 178, loc=(-7.6, 0, 1.0), rot=(0, 0, 0)); key(H, 186, loc=(-7.0, 0, 1.45), rot=(0, -12, 0))
key(H, 245, loc=(-6.2, 0, 1.75), rot=(0, -8, 0))                   # 슬로모션: 60프레임 동안 0.8블록만 이동
key(H, 252, loc=(-5.5, 0, 1.55), rot=(0, 4, 0))
for i, lg in enumerate(HL):
    ph = 1 if i in (0, 3) else -1
    key(lg, 1, rot=(0, 0, 0)); key(lg, 150, rot=(0, 0, 0))
    for f in range(151, 186, 3): key(lg, f, rot=(0, 45 * ph * (1 if (f // 3) % 2 else -1), 0))
    key(lg, 186, rot=(0, -60 * ph if i < 2 else 0, 0)); key(lg, 252, rot=(0, (-70 if i < 2 else 50), 0))
show_between(H, 1, 253)
ease_all(H)

# 물기둥(정육면체 물방울이 나선으로 쌓인 기둥)
PIL = empty('Pillar', (4, 0, 0)); PIL.rotation_mode = 'XYZ'
pil = []
for i in range(520):
    a = i * 0.47; r = 1.0 + 0.35 * math.sin(i * 0.9) + random.uniform(-0.15, 0.15); z = i / 520 * 8.6
    s = random.uniform(0.22, 0.42)
    pil.append(box(math.cos(a) * r, math.sin(a) * r, z, s, s, s, '#3FC8FF' if i % 3 else '#0A6FD6', 0))
po = vox('PillarMesh', pil, PIL); po.data.materials[0] = WATER
pc = vox('PillarCore', [box(0, 0, 4.3, 1.3, 1.3, 8.6, '#3FC8FF')], PIL); pc.data.materials[0] = WATER_DEEP
key(PIL, 1, scale=(1, 1, 0.0)); key(PIL, 10, scale=(0.6, 0.6, 0.02)); key(PIL, 44, scale=(1, 1, 1)); key(PIL, 64, scale=(1.05, 1.05, 1.02))
key(PIL, 66, scale=(1, 1, 1), interp='CONSTANT'); key(PIL, 67, scale=(0, 0, 0), interp='CONSTANT')
PIL.rotation_euler = (0, 0, 0); PIL.keyframe_insert('rotation_euler', frame=1); PIL.rotation_euler = (0, 0, math.radians(300)); PIL.keyframe_insert('rotation_euler', frame=66)
# 바다가 부푸는 수면 돔
dome = vox('SeaSwell', [box(0, 0, 0, 7, 7, 1.0, '#0A6FD6')], loc=(4, 0, 0)); dome.data.materials[0] = WATER_DEEP
key(dome, 1, scale=(0.2, 0.2, 0.0)); key(dome, 12, scale=(1, 1, 1)); key(dome, 40, scale=(0.9, 0.9, 0.6)); key(dome, 66, scale=(0.5, 0.5, 0.2)); key(dome, 80, scale=(0, 0, 0))

# 물기둥 붕괴 물방울 + 착지 물보라
def droplet(name, mat, s):
    o = vox(name, [box(0, 0, 0, s, s, s, '#3FC8FF')]); o.data.materials[0] = mat; o.rotation_mode = 'XYZ'; return o
for i in range(110):
    a = random.uniform(0, math.tau); r = random.uniform(0.6, 1.5); z = random.uniform(0.5, 8.6)
    d = droplet(f'Fall{i}', WATER if i % 3 else FOAM, random.uniform(0.18, 0.36))
    p0 = (4 + math.cos(a) * r, math.sin(a) * r, z); out_ = random.uniform(1.5, 5)
    key(d, 1, loc=p0, scale=0, interp='CONSTANT'); key(d, 66, loc=p0, scale=1)
    key(d, 66 + int(8 + z * 2.2), loc=(p0[0] + math.cos(a) * out_, p0[1] + math.sin(a) * out_, 0.3), rot=(random.uniform(0, 360), random.uniform(0, 360), 0), scale=0.6)
    key(d, 67 + int(8 + z * 2.2), scale=0, interp='CONSTANT')
for i in range(36):
    a = random.uniform(0, math.tau); sp = random.uniform(1, 2.6)
    d = droplet(f'Land{i}', WATER if i % 2 else FOAM, random.uniform(0.12, 0.22))
    key(d, 1, loc=(LAND[0], 0, 1.05), scale=0, interp='CONSTANT'); key(d, 85, loc=(LAND[0], 0, 1.05), scale=1)
    key(d, 93, loc=(LAND[0] + math.cos(a) * sp, math.sin(a) * sp, 1.6 + random.uniform(0, 0.8)), scale=0.8)
    key(d, 100, loc=(LAND[0] + math.cos(a) * sp * 1.4, math.sin(a) * sp * 1.4, 1.0), scale=0)

# ━━━━━━━━━━ 워터 샷 ━━━━━━━━━━
SPH = Vector((-2.55, 0.0, 1.5))           # 준치 입 앞(지느러미로 물을 끌어모음)
# ① 모으기: 반경 3블록의 물방울이 나선으로 손바닥에 빨려 든다
SP = empty('Spiral', tuple(SPH)); SP.rotation_mode = 'XYZ'
key(SP, 101, rot=(0, 0, 0)); key(SP, 150, rot=(0, 0, 900)); key(SP, 185, rot=(0, 0, 1500))
for fc in SP.animation_data.action.fcurves:
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
for i in range(64):
    a = i / 64 * math.tau * 3; r = 1.5 + random.uniform(-0.3, 0.5); z = random.uniform(-0.5, 0.9)
    d = droplet(f'Gather{i}', [WATER, WATER_DEEP, FOAM][i % 3], random.uniform(0.1, 0.22)); d.parent = SP
    f_in = 104 + (i % 16) * 2
    key(d, 1, loc=(math.cos(a) * r, math.sin(a) * r, z), scale=0, interp='CONSTANT')
    key(d, f_in, loc=(math.cos(a) * r, math.sin(a) * r, z), scale=1)
    key(d, f_in + 26, loc=(math.cos(a) * 0.25, math.sin(a) * 0.25, 0), rot=(0, 0, 0), scale=0.25)
    key(d, f_in + 27, scale=0, interp='CONSTANT')
# ② 구체: 시안 중심 + 깊은 파랑 껍질 + 흰 거품 고리 2개
BALL = empty('WaterShot', tuple(SPH)); BALL.rotation_mode = 'XYZ'
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.26, location=(0, 0, 0)); core = bpy.context.object; core.name = 'ShotCore'; core.data.materials.append(WATER); core.parent = BALL
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.4, location=(0, 0, 0)); shell = bpy.context.object; shell.name = 'ShotShell'; shell.data.materials.append(WATER_DEEP); shell.parent = BALL
rings = []
for i, rr in enumerate([(90, 0, 0), (0, 90, 0)]):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.55, minor_radius=0.035, location=(0, 0, 0)); t = bpy.context.object; t.name = f'ShotRing{i}'; t.data.materials.append(FOAM); t.parent = BALL
    t.rotation_mode = 'XYZ'; key(t, 101, rot=rr); key(t, 250, rot=(rr[0] + 1400 * (1 if i else -1), rr[1], rr[2] + 900))
    for fc in t.animation_data.action.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    rings.append(t)
ballL = light('ShotLight', 'POINT', (0, 0, 0), 0, '#3FC8FF', shadow_soft_size=0.3); ballL.parent = BALL
key(BALL, 1, loc=tuple(SPH), scale=0, interp='CONSTANT'); key(BALL, 108, loc=tuple(SPH), scale=0.05)
key(BALL, 150, scale=1.0); key(BALL, 186, scale=1.12)
for f in range(190, 246, 8): key(BALL, f, scale=1.12 + (0.08 if (f // 8) % 2 else -0.03))   # 심장 박동처럼 맥동
key(BALL, 246, loc=tuple(SPH), scale=1.15)
TARGET = Vector((-3.8, 0.0, 2.35))      # 하운드 얼굴 · 가슴의 금
key(BALL, 248, loc=tuple(SPH + (TARGET - SPH) * 0.15), scale=(1.8, 0.8, 0.8))
key(BALL, 251, loc=tuple(TARGET), scale=(1.6, 0.7, 0.7))
key(BALL, 252, scale=0, interp='CONSTANT')
ballL.data.energy = 0; ballL.data.keyframe_insert('energy', frame=104)
ballL.data.energy = 120; ballL.data.keyframe_insert('energy', frame=150)
ballL.data.energy = 200; ballL.data.keyframe_insert('energy', frame=246)
ballL.data.energy = 0; ballL.data.keyframe_insert('energy', frame=253)
# 발사 꼬리(물방울 + 수증기 잔상)
for i in range(14):
    k = i / 14; p = SPH + (TARGET - SPH) * k
    d = droplet(f'Trail{i}', FOAM if i % 2 else WATER, 0.16 - k * 0.06)
    f_on = 247 + int(k * 4)
    key(d, 1, loc=tuple(p), scale=0, interp='CONSTANT'); key(d, f_on, loc=tuple(p), scale=1.0)
    key(d, f_on + 10, loc=tuple(p + Vector((random.uniform(-.2, .2), random.uniform(-.4, .4), random.uniform(0, .5)))), scale=0)
# 발밑 원형 물결(발사 반동)
bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.05, location=(LAND[0], 0, 1.05)); fr = bpy.context.object; fr.name = 'FootRipple'; fr.data.materials.append(FOAM)
key(fr, 1, scale=0, interp='CONSTANT'); key(fr, 247, scale=0.2); key(fr, 260, scale=(3.0, 3.0, 0.5)); key(fr, 261, scale=0, interp='CONSTANT')
# ③ 관통: 원뿔형 물보라 + 수평 충격파 링 2개 + 섬광
for i, (rot, s_end, f_end) in enumerate([((0, 90, 0), 9, 266), ((0, 0, 0), 12, 270), ((0, 90, 0), 5, 262)]):
    bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.08 if i != 2 else 0.14, location=tuple(TARGET)); sw = bpy.context.object; sw.name = f'Shockwave{i}'
    sw.data.materials.append(FOAM if i != 1 else WATER); sw.rotation_euler = [math.radians(a) for a in rot]
    key(sw, 1, scale=0, interp='CONSTANT'); key(sw, 252, scale=0.2); key(sw, f_end, scale=(s_end, s_end, 0.6)); key(sw, f_end + 1, scale=0, interp='CONSTANT')
for i in range(60):
    a = random.uniform(0, math.tau); spread = random.uniform(0.2, 1.4)
    d = droplet(f'Burst{i}', [WATER, FOAM, WATER_DEEP][i % 3], random.uniform(0.1, 0.26))
    dirv = Vector((-random.uniform(2.5, 6), math.cos(a) * spread * 2.5, math.sin(a) * spread * 2.0 + 0.6))
    key(d, 1, loc=tuple(TARGET), scale=0, interp='CONSTANT'); key(d, 252, loc=tuple(TARGET), scale=1.0)
    key(d, 266, loc=tuple(TARGET + dirv), rot=(random.uniform(0, 400), random.uniform(0, 400), 0), scale=0.7)
    key(d, 285, loc=tuple(TARGET + dirv * 1.3 + Vector((0, 0, -2.5))), scale=0)
flash = light('ImpactFlash', 'POINT', tuple(TARGET + Vector((1.2, 0, 0.5))), 0, '#BFF4FF', shadow_soft_size=1.5)
for f, e in [(1, 0), (251, 0), (252, 9000), (254, 3000), (260, 0)]:
    flash.data.energy = e; flash.data.keyframe_insert('energy', frame=f)
for f, e in [(1, 250), (252, 250), (253, 0)]:
    hglow.data.energy = e; hglow.data.keyframe_insert('energy', frame=f)
# 세계가 잠깐 시안으로 물든다(0.2초)
for f, c in [(1, '#0B1733'), (251, '#0B1733'), (252, '#2A8AC0'), (257, '#0B1733')]:
    bg.inputs[0].default_value = hexc(c); bg.inputs[0].keyframe_insert('default_value', frame=f)
# ④ 하운드 붕괴: 금을 따라 갈라져 수백 개의 검은 블록 → 보라 먼지로 증발
HP = Vector((-5.5, 0, 1.55))
for i in range(170):
    lx = random.uniform(-1.4, 2.3); ly = random.uniform(-0.5, 0.5); lz = random.uniform(0.5, 1.75) if lx < 1.2 else random.uniform(0.95, 1.75)
    p0 = HP + Vector((lx, ly, lz - 1.0))
    cr = random.random() < 0.22
    d = vox(f'Debris{i}', [box(0, 0, 0, 0.24, 0.24, 0.24, CRK if cr else random.choice([BLK, BLK2]), 6.0 if cr else 0)]); d.rotation_mode = 'XYZ'
    v = (p0 - TARGET).normalized() * random.uniform(1.5, 5) + Vector((0, 0, random.uniform(0.5, 3)))
    key(d, 1, loc=tuple(p0), scale=0, interp='CONSTANT'); key(d, 252, loc=tuple(p0), rot=(0, 0, 0), scale=1)
    key(d, 262, loc=tuple(p0 + v * 0.55), rot=(random.uniform(-200, 200), random.uniform(-200, 200), 0), scale=1)
    key(d, 300 + random.randint(0, 35), loc=tuple(p0 + v * 1.2 + Vector((0, 0, 2.5))), rot=(random.uniform(-500, 500), random.uniform(-500, 500), 0), scale=0)
# 입가에서 오르는 김(첫 기술의 대가)
for i in range(22):
    d = droplet(f'Steam{i}', STEAM, random.uniform(0.05, 0.09)); f0 = 262 + i * 3
    p = Vector((-2.15, 0.0, 1.55)) + Vector((random.uniform(-.1, .1), random.uniform(-.1, .1), 0))
    key(d, 1, loc=tuple(p), scale=0, interp='CONSTANT'); key(d, f0, loc=tuple(p), scale=1)
    key(d, f0 + 30, loc=tuple(p + Vector((random.uniform(-.2, .2), random.uniform(-.2, .2), 1.3))), scale=0)

# ━━━━━━━━━━ 카메라 (컷 7개) ━━━━━━━━━━
cam_d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cam_d); COL.objects.link(cam); S.camera = cam
aim = empty('Aim'); tr = cam.constraints.new('TRACK_TO'); tr.target = aim; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cam_d.dof.use_dof = True; cam_d.dof.focus_object = aim; cam_d.sensor_width = 36
SHOTS = [  # (시작, 끝, 카메라 시작, 카메라 끝, 조준 시작, 조준 끝, 렌즈, 조리개)
    (1, 64, (-6, -10, 1.4), (-6.5, -13, 10.5), (3, 0, 1.5), (3.5, 0, 8.2), 24, 8),
    (65, 100, (-3, -9.5, 3.4), (-2.6, -8.2, 2.4), (1.2, 0, 4.5), (-1, 0, 1.5), 32, 6),
    (101, 150, (-5.9, 3.0, 2.2), (-5.8, -2.8, 2.0), (-2.2, 0, 1.5), (-2.25, 0, 1.5), 50, 3.2),
    (151, 185, (-16.5, 1.2, 2.0), (-11.0, 1.0, 2.2), (-1, 0, 2.0), (-1, 0, 2.2), 35, 5),
    (186, 245, (-3.8, -6.4, 1.9), (-3.4, -5.8, 2.0), (-3.8, 0, 1.8), (-3.4, 0, 1.9), 28, 6),
    (246, 270, (0.7, 1.2, 2.0), (0.5, 1.0, 1.95), (-4.0, 0, 2.1), (-4.2, 0, 2.2), 30, 7),
    (271, 350, (-4.4, 1.7, 1.3), (-3.3, 1.1, 1.2), (-1.4, 0, 1.6), (-0.5, 0, 1.3), 32, 4),
]
for (a, b, c0, c1, t0, t1, lens, fs) in SHOTS:
    key(cam, a, loc=c0); key(cam, b, loc=c1); key(aim, a, loc=t0); key(aim, b, loc=t1)
    cam_d.lens = lens; cam_d.keyframe_insert('lens', frame=a); cam_d.keyframe_insert('lens', frame=b)
    cam_d.dof.aperture_fstop = fs; cam_d.dof.keyframe_insert('aperture_fstop', frame=a); cam_d.dof.keyframe_insert('aperture_fstop', frame=b)
for ob in (cam, aim):
    for fc in ob.animation_data.action.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'BEZIER'; kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'
# 화면 흔들림(관통 ~ 충격파)
sh = empty('Shake'); cam.parent = None
base = {f: Vector(cam.location) for f in range(252, 266)}
for f in range(252, 266):
    S.frame_set(f); p = Vector(cam.location); amp = 0.28 * (1 - (f - 252) / 14)
    cam.location = p + Vector((random.uniform(-amp, amp), random.uniform(-amp, amp), random.uniform(-amp, amp))); cam.keyframe_insert('location', frame=f)
key(cam, 266, loc=tuple(Vector((0.5, 1.0, 1.95))))
S.frame_set(1)

# ━━━━━━━━━━ 렌더 설정 (EEVEE) ━━━━━━━━━━
S.render.engine = 'BLENDER_EEVEE'
E = S.eevee
for k, v in dict(taa_render_samples=SAMPLES, use_bloom=True, bloom_intensity=0.05, bloom_threshold=0.9, bloom_radius=6.5, use_ssr=True, use_ssr_refraction=False,
                 use_gtao=True, gtao_distance=1.2, use_soft_shadows=True, shadow_cube_size='1024', shadow_cascade_size='2048', use_motion_blur=True, motion_blur_shutter=0.4).items():
    if hasattr(E, k): setattr(E, k, v)
try:
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    S.view_settings.view_transform = 'Filmic'
S.view_settings.exposure = 0.7
S.render.resolution_x, S.render.resolution_y = RES; S.render.resolution_percentage = 100
S.render.image_settings.file_format = 'PNG'; S.render.filepath = os.path.join(OUT, '')
S.frame_start, S.frame_end = F0, F1

if '--save' in argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(arg('--save', 'limitbreak_ep01.blend')), compress=True)
if '--portrait' in argv:   # 캐릭터 시트용: 착지 후 서 있는 준치를 정면·3/4·옆에서
    cam.animation_data_clear(); aim.animation_data_clear(); cam_d.animation_data_clear()
    cam_d.lens = 50; cam_d.dof.aperture_fstop = 2.8; S.frame_set(100)
    for i, pos in enumerate([(-4.4, 0.0, 1.8), (-3.6, -2.8, 2.1), (-1.0, -4.6, 2.7)]):
        cam.location = pos; aim.location = (-1.0, 0, 1.5)
        S.render.filepath = os.path.join(OUT, f'portrait_{i}.png'); bpy.ops.render.render(write_still=True)
elif '--no-render' not in argv:
    if '--stills' in argv:
        for f in [int(v) for v in arg('--stills', '40').split(',')]:
            S.frame_set(f); S.render.filepath = os.path.join(OUT, f'still_{f:04d}.png'); bpy.ops.render.render(write_still=True)
    else:
        bpy.ops.render.render(animation=True)
