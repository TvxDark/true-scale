# Graveyard set + render settings. Run inside Blender.
import bpy, math, random
from mathutils import Vector
from lib import *

def world(top='#06102e', bottom='#24427e', strength=0.8):
    w = bpy.data.worlds.new('W'); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes['Background']
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = hexc(bottom); ramp.color_ramp.elements[1].color = hexc(top)
    ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[1].position = 0.45
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = strength

def render_settings(w=720, h=1280, samples=32):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
    sc.cycles.samples = samples; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.03
    sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 2; sc.cycles.volume_bounces = 0
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.render.film_transparent = False
    sc.render.use_persistent_data = True
    # mist fog via compositor
    sc.view_layers[0].use_pass_mist = True
    w_ = sc.world; w_.mist_settings.start = 6; w_.mist_settings.depth = 40; w_.mist_settings.falloff = 'QUADRATIC'
    sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear()
    rl = nt.nodes.new('CompositorNodeRLayers'); comp = nt.nodes.new('CompositorNodeComposite')
    mix = nt.nodes.new('CompositorNodeMixRGB'); mix.blend_type = 'MIX'; mix.inputs[2].default_value = (0.07, 0.13, 0.30, 1)
    mul = nt.nodes.new('CompositorNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 0.6
    nt.links.new(rl.outputs['Mist'], mul.inputs[0]); nt.links.new(mul.outputs[0], mix.inputs[0])
    nt.links.new(rl.outputs['Image'], mix.inputs[1])
    glare = nt.nodes.new('CompositorNodeGlare'); glare.glare_type = 'FOG_GLOW'; glare.quality = 'MEDIUM'; glare.threshold = 0.9; glare.size = 7
    nt.links.new(mix.outputs[0], glare.inputs[0])
    lens = nt.nodes.new('CompositorNodeLensdist'); lens.inputs['Dispersion'].default_value = 0.015; lens.use_fit = True
    nt.links.new(glare.outputs[0], lens.inputs[0]); nt.links.new(lens.outputs[0], comp.inputs[0])
    return sc

def camera(loc, target, lens=35, dof=None, fstop=2.8):
    if 'Cam' in bpy.data.objects: c = bpy.data.objects['Cam']
    else:
        cd = bpy.data.cameras.new('Cam'); c = bpy.data.objects.new('Cam', cd); bpy.context.collection.objects.link(c)
        bpy.context.scene.camera = c
    c.location = loc; c.data.lens = lens
    d = Vector(target) - Vector(loc); c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    c.data.dof.use_dof = dof is not None
    if dof: c.data.dof.focus_distance = dof; c.data.dof.aperture_fstop = fstop
    return c

def gravestone(loc, rot, kind, h=1.3):
    stone = mat('stone', '#6d7480', 0.9, noise=('#4b5560', 9), bump=0.4)
    moss = mat('moss', '#3d5a34', 0.95, noise=('#2a3d25', 14), bump=0.3)
    g = empty('gs', loc); g.rotation_euler = rot
    if kind == 0:
        box((0.9, 0.22, h), (0, 0, h / 2), stone, g, bevel=0.04)
        cyl(0.45, 0.22, (0, 0, h), stone, g, rot=(math.pi / 2, 0, 0), verts=32)
    elif kind == 1:
        box((0.22, 0.22, h * 1.3), (0, 0, h * 0.65), stone, g, bevel=0.03); box((0.8, 0.22, 0.22), (0, 0, h * 0.95), stone, g, bevel=0.03)
    else:
        box((1.0, 0.26, h * 0.8), (0, 0, h * 0.4), stone, g, bevel=0.05)
        box((1.12, 0.36, 0.14), (0, 0, 0.07), moss, g, bevel=0.03)
    return g

def dead_tree(loc, height=6, seed=1):
    bark = mat('bark', '#2a2220', 0.95, noise=('#3a2e28', 6), bump=0.5)
    r = random.Random(seed)
    def branch(p, d, l, rad, depth):
        end = p + d * l
        mid = (p + end) / 2
        c = cyl(rad, l, mid, bark, r2=rad * 0.6, verts=10)
        c.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
        if depth == 0: return
        for k in range(2 if depth < 3 else 3):
            nd = (d + Vector((r.uniform(-0.9, 0.9), r.uniform(-0.6, 0.6), r.uniform(0.0, 0.6)))).normalized()
            branch(end, nd, l * r.uniform(0.55, 0.75), rad * 0.6, depth - 1)
    branch(Vector(loc), Vector((0, 0, 1)), height * 0.45, 0.28, 4)

def safety_bell(loc):
    wood = mat('wood', '#5a3c26', 0.8, noise=('#3e2817', 20), bump=0.2)
    gold = mat('gold', '#d9a531', 0.25, metal=1.0)
    rope = mat('rope', '#bfae8a', 0.9)
    dirt = mat('dirt', '#3a2a1f', 1.0, noise=('#24180f', 8), bump=0.8)
    g = empty('bellgrp', loc)
    sphere(1.0, (0, 0, -0.35), dirt, g, scale=(1.1, 2.1, 0.55))
    box((0.12, 0.12, 2.6), (0, -1.6, 1.0), wood, g, bevel=0.02)
    box((0.7, 0.1, 0.1), (0.28, -1.6, 2.25), wood, g, bevel=0.02)
    pivot = empty('bellpivot', (0.55, -1.6, 2.18), g)
    cyl(0.012, 0.12, (0, 0, -0.06), rope, pivot)
    bell = cyl(0.2, 0.32, (0, 0, -0.28), gold, pivot, r2=0.09)
    sphere(0.05, (0, 0, -0.46), gold, pivot, seg=12)
    cyl(0.008, 2.6, (0.55, -1.6, 0.7), rope, g)
    return g, pivot

def church(loc):
    wall = mat('church', '#20242e', 0.9)
    win = mat('win', '#ffb347', 0.5, emit='#ffaa40', estr=6)
    g = empty('church', loc)
    box((8, 5, 6), (0, 0, 3), wall, g);
    roof = cyl(4.6, 5, (0, 0, 6.0), wall, g, rot=(math.pi / 2, 0, 0), verts=3); roof.scale = (1, 0.55, 1)
    box((2.4, 2.4, 11), (-5, 0, 5.5), wall, g); cyl(1.7, 4, (-5, 0, 13), wall, g, r2=0.0, verts=4)
    for x in (-2, 0, 2): box((0.7, 0.1, 1.6), (x, -2.52, 3), win, g)
    box((0.6, 0.1, 1.2), (-5, -1.22, 8), win, g)

def build_graveyard(with_digger=True):
    world()
    ground = mat('grass', '#1f3326', 0.95, noise=('#2f4a2c', 0.6), bump=0.3)
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0, 0, 0)); g = bpy.context.object; g.data.materials.append(ground)
    path = mat('path', '#4a4036', 1.0, noise=('#3a3129', 3), bump=0.5)
    box((2.2, 60, 0.04), (-3.2, 10, 0.0), path)
    r = random.Random(11)
    for row in range(6):
        for k in range(8):
            x = -14 + k * 4.0 + r.uniform(-0.6, 0.6) + (1.5 if row % 2 else 0)
            y = 3 + row * 4.2 + r.uniform(-0.5, 0.5)
            if abs(x - (-3.2)) < 1.6: continue
            if abs(x) < 2.2 and y < 5: continue
            gravestone((x, y, 0), (r.uniform(-0.12, 0.12), r.uniform(-0.15, 0.15), r.uniform(-0.25, 0.25)), r.randint(0, 2), r.uniform(0.9, 1.6))
    dead_tree((6.5, 9, 0), 8, 3); dead_tree((-10, 16, 0), 9, 5); dead_tree((12, 22, 0), 10, 9)
    iron = mat('iron', '#111216', 0.4, metal=0.6)
    for i in range(70): cyl(0.035, 2.2, (-35 + i * 1.0, 30, 1.1), iron, verts=8)
    box((70, 0.06, 0.08), (0, 30, 2.0), iron); box((70, 0.06, 0.08), (0, 30, 0.4), iron)
    church((10, 40, 0))
    # moon
    moonm = mat('moon', '#f4f0dc', 1.0, emit='#f4efd8', estr=8)
    sphere(4.5, (-22, 95, 32), moonm, seg=32)
    sun = bpy.data.lights.new('moonlight', 'SUN'); sun.energy = 1.6; sun.color = (0.6, 0.72, 1.0); sun.angle = 0.05
    so = bpy.data.objects.new('moonlight', sun); bpy.context.collection.objects.link(so); so.rotation_euler = (60 * D, 0, 200 * D)
    def area(name, e, size, col, loc, tgt):
        L = bpy.data.lights.new(name, 'AREA'); L.energy = e; L.size = size; L.color = col
        o = bpy.data.objects.new(name, L); bpy.context.collection.objects.link(o); o.location = loc
        o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    area('key', 900, 6, (0.75, 0.82, 1.0), (-6, -9, 7), (0, 2, 2.5))
    area('rim', 1400, 5, (0.35, 0.5, 1.0), (4, 12, 6), (0, 2, 2.5))
    area('warm', 250, 3, (1.0, 0.55, 0.3), (7, -4, 2), (0, 2, 2.5))

def lantern(parent, loc=(0, 0, -0.25)):
    g = empty('lantern', loc, parent)
    frame = mat('lanframe', '#1b1b1b', 0.4, metal=0.7)
    glass = mat('langlass', '#ffc86b', 0.2, emit='#ffb24a', estr=25)
    box((0.22, 0.22, 0.3), (0, 0, -0.25), glass, g)
    cyl(0.15, 0.05, (0, 0, -0.08), frame, g); cyl(0.15, 0.05, (0, 0, -0.42), frame, g)
    cyl(0.01, 0.2, (0, 0, 0.02), frame, g)
    L = bpy.data.lights.new('lanlight', 'POINT'); L.energy = 450; L.color = (1.0, 0.62, 0.28); L.shadow_soft_size = 0.15
    lo = bpy.data.objects.new('lanlight', L); bpy.context.collection.objects.link(lo); lo.parent = g; lo.location = (0, 0, -0.25)
    return g

def shovel(parent):
    wood = mat('wood', '#5a3c26', 0.8); steel = mat('steel', '#7c8088', 0.35, metal=0.9)
    g = empty('shovel', (0, 0, -0.05), parent)
    cyl(0.035, 2.1, (0, 0, -0.6), wood, g)
    box((0.34, 0.04, 0.42), (0, 0, -1.8), steel, g, bevel=0.02)
    return g
