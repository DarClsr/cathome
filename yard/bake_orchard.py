"""Bake original voxel slices into the orchard atlas. Run: python land/yard/bake_orchard.py"""
from pathlib import Path
import base64, io, re
import numpy as np
from PIL import Image, ImageFilter
ROOT=Path(__file__).resolve().parent
W,L,H=55,83,56
PALETTE=[[0xfff6e1,0xefccab,0xdb8042,0xc26538,0xf4a55a,0xffbd6d],[0xfff6ed,0xe9d0cb,0x867e9a,0x534862,0xafaec4,0xd6d4e0],[0xfff8e4,0xe8d5be,0xc99d75,0x995d41,0xffdda2,0xffedc1],[0xfffaf5,0xf0d3c5,0x554961,0x322941,0x766981,0x998b9d]]
data=re.search(r'base64,([^\x27]+)',(ROOT/'poses.js').read_text()).group(1)
raw=np.array(Image.open(io.BytesIO(base64.b64decode(data)))).reshape(17,L,H,W,4)
assert raw.shape==(17,L,H,W,4)
# Same inverse nearest-neighbour XY slice sampling as yard/demo.js.
def render(frame,angle,coat):
    co,si=np.cos(np.deg2rad(angle)),np.sin(np.deg2rad(angle))
    squash,up=np.sin(np.deg2rad(30)),np.cos(np.deg2rad(30))
    plane=np.zeros((108,108,4),dtype=np.uint8)
    x,y=np.meshgrid(np.arange(-50,51),np.arange(-50,51))
    a=np.floor(x*co+y*si+.5).astype(int)+27
    b=np.floor(y*co-x*si+.5).astype(int)+41
    valid=(a>=0)&(a<W)&(b>=0)&(b<L)
    for z in range(H):
        xx=x+54; yy=78+np.floor(y*squash+.5).astype(int)-int(np.floor(z*up+.5))
        ok=valid&(yy>=0)&(yy<108)
        vals=raw[frame,b[ok],z,a[ok]].copy()
        for source,dest in zip(PALETTE[0],PALETTE[coat]):
            match=np.all(vals[:,:3]==[(source>>16)&255,(source>>8)&255,source&255],axis=1)
            vals[match,:3]=[(dest>>16)&255,(dest>>8)&255,dest&255]
        keep=vals[:,3]>0
        plane[yy[ok][keep],xx[ok][keep]]=vals[keep]
    mask=plane[:,:,3]>0
    edge=(np.roll(mask,1,0)|np.roll(mask,-1,0)|np.roll(mask,1,1)|np.roll(mask,-1,1))&~mask
    plane[edge]=[75,50,32,255]
    # Project actual occupied volume onto ground along a screen-fixed upper-left light.
    by,bz,bx=np.nonzero(raw[frame,:,:,:,3])
    rx=(bx-27)*co-(by-41)*si
    ry=(by-41)*co+(bx-27)*si
    sx=np.rint(54+rx+bz*.45).astype(int)
    sy=np.rint(78+ry*squash+bz*.12).astype(int)
    shadow=np.zeros((108,108),np.uint8)
    ok=(sx>=0)&(sx<108)&(sy>=0)&(sy<108)
    shadow[sy[ok],sx[ok]]=62
    soft=np.array(Image.fromarray(shadow).filter(ImageFilter.GaussianBlur(2.8)),dtype=float)
    contact=np.zeros((108,108),np.uint8)
    feet=bz<3
    cx=np.rint(54+rx[feet]).astype(int);cy=np.rint(78+ry[feet]*squash).astype(int)
    contact[cy,cx]=100
    soft=np.maximum(soft,np.array(Image.fromarray(contact).filter(ImageFilter.GaussianBlur(1.25))))
    # Fade before crop boundaries, so a cast shadow never ends at a tile edge.
    gy,gx=np.mgrid[:108,:108]
    fade=np.clip(np.minimum.reduce([gx-12,95-gx,gy-16,99-gy])/5,0,1)
    ground=np.zeros((108,108,4),np.uint8);ground[:,:,:3]=[55,57,42];ground[:,:,3]=(soft*fade).astype(np.uint8)
    image=Image.alpha_composite(Image.fromarray(ground),Image.fromarray(plane))
    return image.crop((12,16,96,100))

atlas=Image.new('RGBA',(17*84,40*84))
pairs=[(0,1),(1,1),(2,0),(3,3),(0,3),(1,2),(2,3),(1,3)]
for pair,(coat,direction) in enumerate(pairs):
    for index,offset in enumerate([-12,-6,0,6,12]):
        for frame in range(17):
            atlas.paste(render(frame,[0,74,180,286][direction]+offset,coat),(frame*84,(pair*5+index)*84))
    print('Rendered coat/direction',coat,direction,flush=True)
out=ROOT.parent/'orchard'/'cats.png'
atlas.save(out,optimize=True)
print(out,atlas.size)
