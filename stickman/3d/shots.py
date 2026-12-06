# Renders the demo Short frame by frame. usage: blender -b -P shots.py -- <start> <end> <outdir> [w h samples]
import sys, os, json, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; from gset import *
from mathutils import Quaternion, Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
FRAMES = [int(x) for x in argv[0].split(',')] if ',' in argv[0] else list(range(int(argv[0]), int(argv[1])))
OUT = argv[2]
W, H, SAMP = (int(argv[3]), int(argv[4]), int(argv[5])) if len(argv) > 5 else (540, 960, 20)
FPS = 24
T = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'timing.json')))
seg = T['segs']
B = [0, (seg[0]['e'] + seg[1]['s']) / 2, (seg[1]['e'] + seg[2]['s']) / 2, (seg[2]['e'] + seg[3]['s']) / 2, (seg[3]['e'] + seg[4]['s']) / 2,
     (seg[4]['e'] + seg[5]['s']) / 2, (seg[5]['e'] + seg[6]['s']) / 2, T['total']]

clear(); build_graveyard()
sc = render_settings(W, H, SAMP)

# --- graveyard actors
dexG = Char('dex', (0.6, 1.2, 0), rot_z=15 * D)
digS = Char('digger', (-1.2, 3.4, 0), rot_z=-30 * D); lantern(digS.hand[-1]); digS.face('deadpan'); digS.pose('lantern')
bellG, pivG = safety_bell((2.8, 5.0, 0))
digZ = Char('digger', (4.3, 3.6, 0), rot_z=-150 * D + 180 * D); digZ.face('sleep'); digZ.pose('sit_sleep')
gravestone((4.3, 4.35, 0), (0.08, 0, 0), 2, 1.5)
shovel_g = shovel(digZ.hand[1])

# --- underground cutaway set at x=200
CX = 200
soil = mat('soil', '#4a3121', 1.0, noise=('#2e1d12', 3), bump=0.8)
soil2 = mat('soil2', '#5b3d27', 1.0, noise=('#3a2616', 5), bump=0.6)
grass = mat('grass2', '#2f5a2c', 0.9, noise=('#3f7036', 2), bump=0.3)
box((12, 2, 6), (CX, 2.0, 2.0), soil)                          # back wall
box((12, 4, 1.2), (CX, 0.5, -1.0), soil2)                      # floor
box((12, 4, 0.9), (CX, 0.5, 5.45), soil2)                      # roof of cavity / top soil
box((12, 4, 0.25), (CX, 0.5, 6.0), grass)                      # grass layer
box((3.2, 4, 6), (CX - 4.4, 0.5, 2.5), soil); box((3.2, 4, 6), (CX + 4.4, 0.5, 2.5), soil)
for i in range(40):
    rr = random.Random(i); rx, rz = rr.uniform(-5.5, 5.5), rr.uniform(-1.4, 5.8)
    if abs(rx) < 2.8 and -0.5 < rz < 4.9: continue
    sphere(rr.uniform(0.08, 0.22), (CX + rx, -1.45, rz), mat('rock', '#6b6660', 0.9), scale=(1, 0.5, 0.8), seg=12)
wood = mat('cwood', '#6a4128', 0.7, noise=('#4a2b18', 12), bump=0.25)
satin = mat('satin', '#8e1f2a', 0.35, coat=0.3)
box((5.2, 2.2, 0.15), (CX, 0.3, 0.0), wood, bevel=0.03)        # coffin bottom
box((5.2, 0.15, 1.7), (CX, 1.35, 0.85), wood, bevel=0.03)      # coffin back
LID = box((5.2, 2.2, 0.15), (CX, 0.3, 1.75), wood, bevel=0.03) # lid (hidden for face close-ups)
box((0.15, 2.2, 1.7), (CX - 2.6, 0.3, 0.85), wood, bevel=0.03); box((0.15, 2.2, 1.7), (CX + 2.6, 0.3, 0.85), wood, bevel=0.03)
box((4.9, 0.05, 1.5), (CX, 1.26, 0.85), satin)                 # lining
box((1.0, 1.4, 0.35), (CX - 1.9, 0.4, 0.25), mat('pillow', '#e9e1d2', 0.8), bevel=0.12)
rope = mat('rope', '#bfae8a', 0.9)
ROPE_X = CX - 0.1
cyl(0.025, 4.4, (ROPE_X, 0.15, 4.0), rope)                      # rope from lid up to surface
bellC, pivC = safety_bell((ROPE_X - 0.55, 1.75, 6.1))
dexC = Char('dex', (0, 0, 0))
dexC.root.rotation_mode = 'QUATERNION'
dexC.root.rotation_quaternion = Quaternion((1, 0, 0), 30 * D) @ Quaternion((0, 0, 1), 90 * D) @ Quaternion((1, 0, 0), -90 * D)
dexC.root.location = (CX + 2.2, 0.15, 0.62)
def area(name, e, size, col, loc, tgt):
    L = bpy.data.lights.new(name, 'AREA'); L.energy = e; L.size = size; L.color = col
    o = bpy.data.objects.new(name, L); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
area('ckey', 700, 4, (1.0, 0.8, 0.6), (CX - 3, -6, 4), (CX, 0.5, 1))
CIN = area('cin', 120, 2, (1.0, 0.55, 0.3), (CX, -0.6, 1.5), (CX, 0.5, 0.5))

def headpos(c):
    bpy.context.view_layer.update(); return c.head.matrix_world.translation.copy()

def portrait(c, dist, lens, side=0.0, lift=0.0, f=2.0):
    """Camera square to the character's face, upright in frame (works when lying down)."""
    bpy.context.view_layer.update()
    M = c.head.matrix_world; R = M.to_3x3(); hp = M.translation.copy()
    fwd = (R @ Vector((0, -1, 0))).normalized(); up = (R @ Vector((0, 0, 1))).normalized(); rt = up.cross(fwd).normalized()
    tgt = hp + up * lift
    loc = tgt + fwd * dist + rt * side
    cam = camera(tuple(loc), tuple(tgt), lens, (loc - hp).length, f)
    z = (loc - tgt).normalized(); y = (up - z * up.dot(z)).normalized(); x = y.cross(z)
    cam.rotation_euler = Matrix((x, y, z)).transposed().to_euler()

def ease(x): x = min(max(x, 0), 1); return x * x * (3 - 2 * x)
def look(cam_loc, tgt, lens=35, dof=None, f=2.2): return camera(cam_loc, tgt, lens, dof, f)

DZ_HOME = tuple(digZ.root.location)
def frame(t):
    LID.hide_render = False; CIN.data.energy = 120
    digZ.root.location = DZ_HOME if not (B[2] <= t < B[3]) else (60, 60, 0)
    pivG.rotation_euler = (0, 0, 0); pivC.rotation_euler = (0, 0, 0)
    ring = lambda tt: (0, math.sin(tt * 22) * 0.45 * min(1, tt * 3), 0)
    if t < B[1]:                                       # 1: wide graveyard, nervous
        u = (t - B[0]) / (B[1] - B[0])
        dexG.face('nervous'); dexG.pose(lerp_pose('idle', 'nervous', ease(u * 3)))
        dexG.head.rotation_euler = (0, 0, math.sin(t * 2.2) * 0.35)
        digS.face('deadpan')
        look((0.2 - 1.0 * u, -10.5 + 2.5 * ease(u), 3.0), (0.4, 2.5, 2.4), 30)
    elif t < B[2]:                                     # 2: close-up terror
        u = (t - B[1]) / (B[2] - B[1])
        dexG.face('terrified'); dexG.pose('terror')
        sh = 0.04 * (1 - u)
        look((0.15 + math.sin(t * 60) * sh, -3.6 + 0.6 * ease(u * 2), 3.6 + math.cos(t * 50) * sh), (0.55, 1.2, 3.55), 45, 4.3, 2.0)
    elif t < B[3]:                                     # 3: the safety bell
        u = (t - B[2]) / (B[3] - B[2]); a = -0.55 + 0.6 * u
        c = Vector((3.35, 3.4, 0)) + Vector((math.sin(a) * 2.3, -math.cos(a) * 2.3, 1.35 + 0.25 * u))
        pivG.rotation_euler = (0, math.sin(t * 3) * 0.06, 0)
        look(tuple(c), (3.3, 3.4, 1.55), 32, 2.3, 2.4)
    elif t < B[4]:                                     # 4: cutaway, pulls the string
        u = (t - B[3]) / (B[4] - B[3])
        dexC.face('terrified' if u < 0.4 else 'grin')
        k = ease(u / 0.35); pull = abs(math.sin(max(0, u - 0.35) * 18)) if u > 0.35 else 0
        dexC.pose(lerp_pose(lerp_pose('lie', 'reach', k), 'pull', pull * 0.7))
        if u > 0.4: pivC.rotation_euler = ring(t - B[3] - 0.4 * (B[4] - B[3]))
        if u < 0.45:
            LID.hide_render = True; CIN.data.energy = 30; portrait(dexC, 4.4 - 0.6 * ease(u / 0.45), 45, 0.25, -0.35)
        else:
            look((CX - 0.6, -9.6 + 0.8 * u, 4.0), (CX - 0.3, 0.5, 2.9), 28)
    elif t < B[5]:                                     # 5: digger hears it
        u = (t - B[4]) / (B[5] - B[4])
        digS.face('shocked' if u > 0.15 else 'deadpan'); digS.pose(lerp_pose('lantern', 'lantern_up', ease((u - 0.15) * 4)))
        digS.head.rotation_euler = (0, 0, -0.5 * ease((u - 0.1) * 5))
        pivG.rotation_euler = ring(t - B[4])
        look((-2.6, -1.6 + 0.4 * u, 3.4), (-1.2, 3.4, 3.4), 45, 5.0, 2.4)
    elif t < B[6]:                                     # 6: deadpan in the coffin
        u = (t - B[5]) / (B[6] - B[5])
        dexC.face('deadpan'); dexC.pose('lie')
        LID.hide_render = True; CIN.data.energy = 30; portrait(dexC, 4.2 - 0.5 * ease(u), 42, -0.6 + 0.3 * u, -0.3)
    else:                                              # 7: digger asleep, bell ringing behind
        u = (t - B[6]) / (B[7] - B[6])
        pivG.rotation_euler = ring(t - B[6])
        digZ.head.rotation_euler = (8 * D + math.sin(t * 3) * 0.04, -16 * D, 10 * D)
        look((4.4 - 0.3 * u, 0.3 - 2.2 * ease(u), 1.45 + 0.35 * u), (3.9, 3.9, 1.5), 35, 3.6 + 2 * u, 2.8)

os.makedirs(OUT, exist_ok=True)
for f in ([] if os.environ.get('NORENDER') else FRAMES):
    p = f'{OUT}/f{f:04d}.png'
    if os.path.exists(p): continue
    frame(f / FPS)
    sc.render.filepath = p
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('FRAME', f, round(time.time() - t0, 1), flush=True)
