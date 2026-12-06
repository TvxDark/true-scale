# Thumbnail layers built on the Short's sets: A = DEX close in the coffin, B = bell ringing next to the
# sleeping gravedigger (the inset used by compose_thumb.py).
# usage: NORENDER=1 blender -b -P thumb.py -- <variant> <out.png> <w> <h> <samples>
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__))
os.environ['NORENDER'] = '1'
args = sys.argv[sys.argv.index('--') + 1:]
VAR, OUTP, TW, TH, TS = args[0], args[1], int(args[2]), int(args[3]), int(args[4])
sys.argv = sys.argv[:sys.argv.index('--') + 1] + ['0', '1', os.path.join(HERE, '_nr')]
__file__ = os.path.join(HERE, 'shots.py'); exec(open(__file__).read())

sc.render.resolution_x, sc.render.resolution_y = TW, TH
sc.cycles.samples = TS

sat = mat('satinT', '#9c1c2c', 0.3, coat=0.4, noise=('#6e1220', 40), bump=0.15)
if VAR == 'A':      # big face: DEX screaming in a red satin coffin, pulling the rope
    box((5.0, 2.0, 0.06), (CX, 0.3, 0.1), sat, bevel=0.02)
    for o in bpy.data.objects:
        if o.data and hasattr(o.data, 'materials') and o.data.materials and o.data.materials[0] and o.data.materials[0].name == 'pillow':
            o.data.materials[0] = sat
    LID.hide_render = True; CIN.data.energy = 25
    dexC.face('terrified'); dexC.pose('pull')
    area('tkey', 260, 2.5, (1.0, 0.86, 0.72), (CX + 1.0, -2.5, 4.5), (CX + 0.6, 0.3, 0.9))
    area('trim', 300, 1.5, (1.0, 0.45, 0.2), (CX - 3.0, 1.5, 3.0), (CX - 0.6, 0.3, 0.8))
    portrait(dexC, 4.0, 32, -1.35, -0.55, f=2.8)
else:               # B: bell ringing right next to the sleeping digger
    pivG.rotation_euler = (0, 0.42, 0)
    digZ.head.rotation_euler = (-14 * D, -14 * D, 12 * D)
    area('tkey', 300, 2, (0.75, 0.85, 1.0), (5.5, 0.5, 3.5), (3.8, 3.8, 1.5))
    look((5.0, -0.7, 1.15), (3.8, 3.8, 1.75), 36, 4.4, 4.0)
sc.render.filepath = OUTP
bpy.ops.render.render(write_still=True)
