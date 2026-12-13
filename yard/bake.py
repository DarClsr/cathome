"""Bake running poses for the 45-layer Mikan sprite. Run with the Sprite Stacking skill installed."""
import base64
import math
from pathlib import Path
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path.home() / '.codex/skills/sprite-stacking/scripts'))
from articulate import VoxelVolume

root = Path(__file__).resolve().parent
source = np.array(Image.open(root.parent / 'mikan/slices.png').convert('RGBA'))
assert source.shape == (55, 45 * 45, 4)
source = source.reshape(55, 45, 45, 4).transpose(1, 0, 2, 3)
z, y, x = np.nonzero(source[..., 3])
# Remove the resting legs and the curled tail. The chest, face and body keep their original pixels.
keep = (z >= 8) & ~((y <= 18) & (x > 22) & ((x > 32) | (y < 10) | (z > 22)))
z, y, x = (axis[keep] for axis in (z, y, x))
rgb = source[z, y, x, :3]
fur, shade, dark = (244,165,90), (219,128,66), (194,101,56)
cream, sock = (255,246,225), (239,204,171)
tau = math.tau
stride = 62

def pose(t, running=True):
    # The padded volume fits both the lifted head and a fully extended tail.
    vol = VoxelVolume(55, 83, 56)
    a = tau*t
    airborne = 0 if not running else 2.5 - 2.5*math.cos(2*a-2.48)
    pitch = 0 if not running else 0.16*math.cos(a-1.15)
    stretch = 0 if not running else 2.2*math.sin(a+1.85)
    def height_at(v):
        return airborne + np.clip(v-24, -10, 12)*pitch

    Y = y+17 + np.rint(np.clip((y-24)/10,-1,1)*stretch).astype(int)
    Z = z + np.rint(height_at(y)).astype(int)
    X = x+5
    # Interpolate each displaced column into the common volume to avoid holes at the shoulders.
    for off in (0,1):
        vol.rgb[Z,Y-off,X]=rgb
        vol.occ[Z,Y-off,X]=True
    vol.ellipsoid(27,41,11+airborne,10,14+stretch,6,shade)

    # Each paw travels backwards at ground speed during stance, before folding under the belly.
    for front in [False,True]:
        hip = (33+stretch if front else 15-stretch)
        for side in [-1,1]:
            lateral = 27+side*6.4
            phase = (t - (.46 if front else 0) - side*.055)%1
            contact = .28
            if not running:
                advance, lift = 0, 0
            elif phase < contact:
                advance, lift = stride*(contact/2-phase), 0
            else:
                swing = (phase-contact)/(1-contact)
                advance = -11.5*math.cos(math.pi*swing) + 2.82*math.cos(3*math.pi*swing)
                lift = (6 + airborne*.7)*math.sin(math.pi*swing)
            anchor = (lateral,hip+17,13+height_at(hip))
            toe = (lateral,hip+17+advance,2.2+lift)
            bend = (-1 if front else 1)*(2.0+lift*.29)
            joint = (lateral,hip+17+advance*.5+bend,(anchor[2]+toe[2])*.5)
            coat = (fur if front else shade) if side>0 else (shade if front else dark)
            vol.tube(anchor,joint,4.15,coat)
            vol.tube(joint,toe,2.7,coat)
            vol.ellipsoid(toe[0],toe[1]+1,toe[2],3.55,4.5,2.55,cream if side>0 else sock)

    for i in range(31):
        u=i/30
        tx=27+4+14*math.sin(1.62*u) if not running else 31+6*u+4*math.sin(a-.9*u)*u
        ty=32-11*math.sin(2.12*u) if not running else 32-stretch-22*u
        tz=12+14*u+1.15*math.sin(7*u) if not running else 13+height_at(15)+9*u+6*u*math.sin(a-u*3)
        color=cream if i>=24 else (dark if i%10<4 else fur)
        vol.ellipsoid(tx,ty,tz,3.45,3.45,3.45,color)
    assert not vol.occ[-1].any() and not vol.occ[:,[0,-1]].any()
    return np.concatenate(vol.to_rgba_volume(),axis=1)

if __name__ == '__main__':
    import io
    data=io.BytesIO()
    atlas=np.concatenate([pose(0,False)]+[pose(i/16) for i in range(16)],axis=0)
    Image.fromarray(atlas).save(data,format='PNG',optimize=True)
    # Inline the atlas for offline file:// previews. Canvas pixel reads require a same-origin image.
    (root / 'poses.js').write_text("const atlasUrl='data:image/png;base64," +
        base64.b64encode(data.getvalue()).decode('ascii') + "';\n",encoding="ascii")
