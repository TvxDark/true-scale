import os
# Thumbnail hero layer: DEX screaming inside a red satin coffin, both hands yanking the bell rope.
# Seen "from above", so he is built upright in front of a vertical coffin floor.
# usage: blender -b -P thumb3.py -- <out.png> <w> <h> <samples>
import sys, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; from gset import *
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]
OUTP, TW, TH, TS = a[0], int(a[1]), int(a[2]), int(a[3])
clear(); world('#120806', '#1d0f0a', 0.3); sc = render_settings(TW, TH, TS)
sc.render.use_compositing = False

sat = mat('satinH', '#a3192b', 0.55, coat=0.15, noise=('#6a0f1c', 30), bump=0.2)
btn = mat('btnH', '#5e0c16', 0.4)
wood = mat('cwoodH', '#7a4a2c', 0.65, noise=('#4a2b18', 14), bump=0.3)
rope = mat('ropeH', '#d8c49a', 0.9, noise=('#a8946a', 60), bump=0.4)
# coffin floor (backdrop) with tufted quilting
box((4.2, 0.2, 6.0), (0, 0.75, 1.6), sat, bevel=0.05)
for i in range(-4, 5):
    for j in range(-1, 9):
        x = i * 0.45 + (0.225 if j % 2 else 0); z = -1.0 + j * 0.55
        sphere(0.035, (x, 0.64, z), btn, seg=10)
# pillow behind head
box((1.8, 0.35, 1.0), (0, 0.5, 2.55), mat('pillowH', '#b52436', 0.35, coat=0.3), bevel=0.25)
# wooden sides (left/right), framing the shot
box((0.35, 1.6, 6.5), (-1.95, 0.1, 1.6), wood, bevel=0.04)
box((0.35, 1.6, 6.5), (1.95, 0.1, 1.6), wood, bevel=0.04)
box((4.2, 1.6, 0.35), (0, 0.1, 4.55), wood, bevel=0.04)  # head end

dex = Char('dex', (0, 0.05, -0.15))
dex.face('terrified')
# both hands up, gripping the rope above his head
dex.pose(dict(ra=(10, 150), re=(0, 0), la=(30, 120), le=(10, 0), head=(-4, 0, -8), torso=(-3, 0, 4), rl=(0, 8), ll=(0, 8)))
bpy.context.view_layer.update()
hR = dex.hand[-1].matrix_world.translation
cyl(0.045, 6.0, (hR.x, hR.y, hR.z + 2.9), rope)
# sweat drops flying off
for k, (dx, dz) in enumerate([(-1.0, 2.75), (1.05, 2.9), (-1.15, 2.2)]):
    sphere(0.07, (dx, -0.4, dz), mat('sweatH', '#8fd3ff', 0.05, coat=1.0), scale=(0.8, 0.8, 1.2), seg=16)

def area(name, e, size, col, loc, tgt):
    L = bpy.data.lights.new(name, 'AREA'); L.energy = e; L.size = size; L.color = col
    o = bpy.data.objects.new(name, L); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
area('key', 1100, 2.5, (1.0, 0.93, 0.85), (-2.5, -5.0, 4.0), (0, 0, 2.3))
area('fill', 250, 4, (0.6, 0.7, 1.0), (3.5, -4.0, 1.5), (0, 0, 2.0))
area('top', 700, 1.5, (1.0, 0.6, 0.3), (0, -1.0, 6.5), (0, 0, 3.0))   # lantern-ish glow from the "lid gap"
camera((0.05, -5.6, 2.45), (-0.15, 0, 2.3), 35, 5.5, 4.0)
sc.render.filepath = OUTP
bpy.ops.render.render(write_still=True)
