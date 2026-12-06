# Blender scene library: stickman characters + spooky graveyard set. Run inside Blender.
import bpy, math, random, os
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
R = random.Random(7)
D = math.pi / 180

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def hexc(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x ** 2.2 for x in c) + (a,)

_mats = {}
def mat(name, color, rough=0.5, metal=0.0, emit=None, estr=0.0, noise=None, bump=0.0, coat=0.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = hexc(color); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if emit:
        b.inputs['Emission Color'].default_value = hexc(emit); b.inputs['Emission Strength'].default_value = estr
    if noise:  # (color2, scale)
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = noise[1]; nz.inputs['Detail'].default_value = 6
        ramp = nt.nodes.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].color = hexc(color); ramp.color_ramp.elements[1].color = hexc(noise[0])
        ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[1].position = 0.65
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector']); nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
        if bump:
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
            nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    _mats[name] = m
    return m

def obj_add(o, m=None, parent=None, smooth=True):
    if m: o.data.materials.append(m)
    if parent: o.parent = parent
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
    return o

def sphere(r, loc=(0, 0, 0), m=None, parent=None, scale=(1, 1, 1), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=seg // 2)
    o = bpy.context.object; o.scale = scale; return obj_add(o, m, parent)

def cyl(r, h, loc=(0, 0, 0), m=None, parent=None, rot=(0, 0, 0), r2=None, verts=32):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=verts)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.object; return obj_add(o, m, parent, smooth=True)

def box(size, loc=(0, 0, 0), m=None, parent=None, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size
    if bevel:
        bpy.ops.object.transform_apply(scale=True)
        mod = o.modifiers.new('b', 'BEVEL'); mod.width = bevel; mod.segments = 3
    return obj_add(o, m, parent, smooth=False)

def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o)
    o.location = loc; o.parent = parent; return o

def capsule(r, length, m, parent, z0=0):
    """vertical capsule hanging down from parent origin (top at z0)"""
    c = cyl(r, length, (0, 0, z0 - length / 2), m, parent, verts=16)
    sphere(r, (0, 0, z0 - length), m, parent, seg=16)
    return c

# ------------------------------------------------------------------ characters
FACES = os.path.join(HERE, 'faces')

def face_material(name, skin, prefix):
    m = bpy.data.materials.new('face_' + name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.55
    b.inputs['Subsurface Weight'].default_value = 0.15; b.inputs['Subsurface Radius'].default_value = (1.0, 0.5, 0.3)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    u = nt.nodes.new('ShaderNodeMath'); u.operation = 'MULTIPLY_ADD'; u.inputs[1].default_value = 0.36; u.inputs[2].default_value = 0.5
    v = nt.nodes.new('ShaderNodeMath'); v.operation = 'MULTIPLY_ADD'; v.inputs[1].default_value = 0.36; v.inputs[2].default_value = 0.5
    nt.links.new(sep.outputs['X'], u.inputs[0]); nt.links.new(sep.outputs['Z'], v.inputs[0])
    comb = nt.nodes.new('ShaderNodeCombineXYZ'); nt.links.new(u.outputs[0], comb.inputs['X']); nt.links.new(v.outputs[0], comb.inputs['Y'])
    img = nt.nodes.new('ShaderNodeTexImage'); img.extension = 'CLIP'; img.interpolation = 'Cubic'
    img.image = bpy.data.images.load(os.path.join(FACES, f'{prefix}_deadpan.png'), check_existing=True)
    nt.links.new(comb.outputs[0], img.inputs['Vector'])
    front = nt.nodes.new('ShaderNodeMath'); front.operation = 'LESS_THAN'; front.inputs[1].default_value = 0.0
    nt.links.new(sep.outputs['Y'], front.inputs[0])
    fa = nt.nodes.new('ShaderNodeMath'); fa.operation = 'MULTIPLY'
    nt.links.new(img.outputs['Alpha'], fa.inputs[0]); nt.links.new(front.outputs[0], fa.inputs[1])
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs[6].default_value = hexc(skin)
    nt.links.new(fa.outputs[0], mix.inputs[0]); nt.links.new(img.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m, img

OUTFITS = {
    'dex': dict(skin='#f6f1e8', coat='#f2b21b', coat_rough=0.32, coat_coat=0.6, hair='spiky', hair_col='#1b1a1f', prefix='dex', shoes='#2a2622', pants='#1a1a1c'),
    'digger': dict(skin='#f2e9da', coat='#6b4a33', coat_rough=0.8, hair='flatcap', hair_col='#4a4f45', prefix='mus', shoes='#2b1f17', pants='#2c2a28', scarf='#8c2b2b'),
    'undertaker': dict(skin='#e6e6ea', coat='#16161a', coat_rough=0.6, hair='tophat', hair_col='#0e0e10', prefix='mus', shoes='#0b0b0b', pants='#111111'),
}

class Char:
    def __init__(self, key, loc=(0, 0, 0), rot_z=0.0, scale=1.0):
        o = OUTFITS[key]; self.o = o; self.key = key
        self.root = empty(key + '_root', loc); self.root.rotation_euler = (0, 0, rot_z); self.root.scale = (scale,) * 3
        limb = mat('limb', '#121214', 0.45)
        coat = mat(key + '_coat', o['coat'], o['coat_rough'], coat=o.get('coat_coat', 0), noise=(o['coat'], 30) if False else None)
        self.hips = empty(key + '_hips', (0, 0, 1.08), self.root)
        self.torso = empty(key + '_torso', (0, 0, 0), self.hips)
        # torso: tapered rounded body
        t = sphere(0.5, (0, 0, 0.52), coat, self.torso, scale=(1.0, 0.74, 1.15))
        cyl(0.5, 0.75, (0, 0, 0.12), coat, self.torso, r2=0.46).scale = (1, 0.76, 1)
        if key == 'dex':  # raincoat details: collar + buttons + hem
            hood = bpy.ops.mesh.primitive_torus_add(major_radius=0.42, minor_radius=0.15, location=(0, 0.12, 1.0), rotation=(70 * D, 0, 0))
            obj_add(bpy.context.object, coat, self.torso)
            for z in (0.8, 0.55, 0.3, 0.05): sphere(0.04, (0.03, -0.385, z), mat('btn', '#2b2b2b', 0.3), self.torso, seg=12)
            box((0.03, 0.02, 1.0), (-0.02, -0.38, 0.4), mat('seam', '#c98d0e', 0.4), self.torso)
            for s_ in (-1, 1): box((0.2, 0.03, 0.14), (s_ * 0.25, -0.36, 0.12), mat('pocket', '#d99a10', 0.35, coat=0.5), self.torso, rot=(0, 0, s_ * 0.25))
        if key == 'digger':
            cyl(0.47, 0.5, (0, 0, -0.05), coat, self.torso, r2=0.43)
            cyl(0.3, 0.16, (0, 0, 1.0), mat('scarf', o['scarf'], 0.9), self.torso, r2=0.34)
        if key == 'undertaker':
            cyl(0.5, 0.7, (0, 0, -0.15), coat, self.torso, r2=0.42)
            box((0.14, 0.04, 0.4), (0, -0.37, 0.75), mat('shirt', '#f0eee8', 0.5), self.torso, rot=(0.2, 0, 0))
        self.neck = empty(key + '_neck', (0, 0, 1.0), self.torso)
        self.head = empty(key + '_head', (0, 0, 0.95), self.neck)
        fm, self.face_img = face_material(key, o['skin'], o['prefix'])
        h = sphere(1.0, (0, 0, 0), fm, self.head, scale=(0.9, 0.86, 0.88), seg=96)
        hair = mat(key + '_hair', o['hair_col'], 0.75)
        if o['hair'] == 'spiky':
            for i, (az, el, ln) in enumerate([(0, 30, 0.75), (-35, 34, 0.6), (35, 34, 0.6), (-18, 8, 0.6), (20, 6, 0.6), (0, -12, 0.55), (-50, 2, 0.5), (50, 0, 0.5), (-25, -30, 0.45), (25, -30, 0.45), (0, 52, 0.55)]):
                g = empty(f'{key}_sp{i}', (0, 0, 0), self.head); g.rotation_euler = ((el - 20) * D, 0, az * D)
                g.rotation_mode = 'ZXY'
                c = cyl(0.24, ln, (0, 0, 0.86 + ln / 2 - 0.12), hair, g, r2=0.0, verts=10)
                c.rotation_euler = (0.25, 0, 0)
        elif o['hair'] == 'flatcap':
            cap = sphere(1.0, (0, 0.06, 0.74), hair, self.head, scale=(1, 1.05, 0.34));
            cyl(0.48, 0.05, (0, -0.62, 0.66), hair, self.head, rot=(-0.28, 0, 0))
        elif o['hair'] == 'tophat':
            cyl(0.62, 1.0, (0, 0, 1.25), hair, self.head); cyl(1.0, 0.05, (0, 0, 0.8), hair, self.head)
            cyl(0.63, 0.14, (0, 0, 0.88), mat('band', '#5a1414', 0.5), self.head)
        self.sh, self.el, self.hand = {}, {}, {}
        for s in (-1, 1):
            sh = empty(f'{key}_sh{s}', (s * 0.47, 0, 0.88), self.torso)
            sphere(0.16, (0, 0, 0), coat, sh, seg=24)
            capsule(0.055, 0.46, limb, sh)
            el = empty(f'{key}_el{s}', (0, 0, -0.48), sh)
            capsule(0.05, 0.42, limb, el)
            hd = empty(f'{key}_hd{s}', (0, 0, -0.48), el)
            sphere(0.105, (0, 0, 0), limb, hd, seg=20)
            self.sh[s], self.el[s], self.hand[s] = sh, el, hd
        self.hip, self.kn = {}, {}
        pants = mat(key + '_pants', o['pants'], 0.6)
        shoe = mat(key + '_shoe', o['shoes'], 0.4)
        for s in (-1, 1):
            hp = empty(f'{key}_hip{s}', (s * 0.17, 0, 0.02), self.hips)
            capsule(0.065, 0.5, limb, hp)
            kn = empty(f'{key}_kn{s}', (0, 0, -0.52), hp)
            capsule(0.06, 0.44, limb, kn)
            ft = empty(f'{key}_ft{s}', (0, 0, -0.5), kn)
            sh_ = sphere(0.14, (0, -0.07, -0.02), shoe, ft, scale=(0.85, 1.5, 0.6), seg=20)
            self.hip[s], self.kn[s] = hp, kn
        self.pose('idle')

    def face(self, expr):
        p = os.path.join(FACES, f"{self.o['prefix']}_{expr}.png")
        self.face_img.image = bpy.data.images.load(p, check_existing=True)

    def pose(self, p):
        if isinstance(p, str): p = POSES[p]
        # arm/leg tuples: (forward, out, twist) degrees. forward>0 swings toward the face side (-Y)
        def limb_rot(o, a, s):
            a = tuple(a) + (0,) * (3 - len(a)) if a else (0, 0, 0)
            o.rotation_euler = (-a[0] * D, -s * a[1] * D, a[2] * D)
        for s, k in ((-1, 'r'), (1, 'l')):
            limb_rot(self.sh[s], p.get(k + 'a'), s); limb_rot(self.el[s], p.get(k + 'e'), s)
            limb_rot(self.hip[s], p.get(k + 'l'), s)
            self.kn[s].rotation_euler = (p.get(k + 'k', 0) * D, 0, 0)
        t = p.get('torso', (0, 0, 0)); self.torso.rotation_euler = tuple(x * D for x in t)
        h = p.get('head', (0, 0, 0)); self.head.rotation_euler = tuple(x * D for x in h)
        self.hips.location.z = 1.08 - p.get('drop', 0)

def lerp_pose(a, b, t):
    A = POSES[a] if isinstance(a, str) else a; B = POSES[b] if isinstance(b, str) else b; out = {}
    for k in set(A) | set(B):
        va, vb = A.get(k), B.get(k)
        if isinstance(va, (int, float)) or isinstance(vb, (int, float)):
            va = va or 0; vb = vb or 0; out[k] = va + (vb - va) * t
        else:
            va = tuple(va or (0, 0, 0)) + (0,) * 3; vb = tuple(vb or (0, 0, 0)) + (0,) * 3
            out[k] = tuple(va[i] + (vb[i] - va[i]) * t for i in range(3))
    return out

# rotations in degrees (x = forward/back swing, y = twist, z = sideways). Character faces -Y.
POSES = {
    'idle':     dict(ra=(0, 8), la=(0, 8), re=(12, 0), le=(12, 0)),
    'nervous':  dict(ra=(35, 12), la=(35, 12), re=(95, -30), le=(95, -30), torso=(4, 0, 0)),
    'terror':   dict(ra=(70, 40), la=(70, 40), re=(80, -10), le=(80, -10), torso=(-6, 0, 0), head=(-6, 0, 0), rl=(0, 6), ll=(0, 6)),
    'lantern':  dict(ra=(55, 10), re=(25, 0), la=(0, 8), le=(12, 0)),
    'lantern_up': dict(ra=(95, 15), re=(20, 0), la=(10, 20), le=(40, 0), head=(-8, 0, 0)),
    'lie':      dict(ra=(10, 6), la=(10, 6), re=(30, 0), le=(30, 0)),
    'reach':    dict(ra=(100, 10), re=(10, 0), la=(10, 6), le=(30, 0)),
    'pull':     dict(ra=(70, 10), re=(80, 0), la=(10, 6), le=(30, 0)),
    'sit_sleep':dict(rl=(90, 10), ll=(90, 10), rk=10, lk=10, ra=(15, 12), la=(15, 12), re=(30, 0), le=(30, 0), head=(26, 0, 12), torso=(-14, 0, 0), drop=0.62),
}
