# Cast lineup render: DEX, THE DIGGER, THE UNDERTAKER in the moonlit graveyard.
# usage: blender -b -P cast.py -- <out.png> <w> <h> <samples>
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; from gset import *
a = sys.argv[sys.argv.index('--') + 1:]
OUTP, TW, TH, TS = a[0], int(a[1]), int(a[2]), int(a[3])
clear(); build_graveyard(); sc = render_settings(TW, TH, TS)
dig = Char('digger', (-2.6, 2.0, 0), rot_z=12 * D); dig.face('deadpan'); lantern(dig.hand[-1]); dig.pose('lantern')
dex = Char('dex', (0.0, 1.6, 0)); dex.face('nervous'); dex.pose('nervous')
und = Char('undertaker', (2.6, 2.0, 0), rot_z=-12 * D); und.face('creepy'); und.pose(dict(ra=(20, 6), la=(20, 6), re=(80, -40), le=(80, -40)))
shovel(dig.hand[1])
camera((0.0, -8.6, 2.2), (0.0, 1.8, 2.05), 34, 10.2, 3.2)
sc.render.filepath = OUTP
bpy.ops.render.render(write_still=True)
