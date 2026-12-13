"""Bake farm idle gestures from poses.js, preserving fixed feet."""
"""Bake original voxel slices into the ring atlas. Run: python land/yard/bake_ring.py"""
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
    squash,up=np.sin(np.deg2rad(34)),np.cos(np.deg2rad(34))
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


original=raw[0].copy()
y,z,x=np.indices(original.shape[:3])
occupied=original[:,:,:,3]>0
print('voxel bounds',[(int(v.min()),int(v.max())) for v in np.nonzero(occupied)],flush=True)
# Native cat nose is +Y. Tail articulates behind the rump; feet never move.
def pose(swing=0,stretch=0,blink=False,ear=0):
    # Inverse sample the volume, leaving all four paws at their rest coordinates.
    tail=np.clip((33-y)/14,0,1)*np.clip((x-30)/8,0,1)*np.clip((z-7)/6,0,1)
    head=np.clip((y-37)/12,0,1)*np.clip((z-5)/8,0,1)
    tips=np.clip((z-34)/7,0,1)*np.clip((y-39)/7,0,1)
    sy=np.rint(y-4*stretch*head).astype(int)
    sx=np.rint(x+8*swing*tail+ear*tips*np.sign(x-27)*3).astype(int)
    sz=np.rint(z+9*stretch*head-7*swing*tail+ear*tips*4).astype(int)
    result=original[sy.clip(0,L-1),sz.clip(0,H-1),sx.clip(0,W-1)].copy()
    if blink:
        eye=(sy>=59)&(sz>=27)&(sz<=33)&(abs(abs(sx-27)-7)<=3)&(result[:,:,:,3]>0)
        result[eye,:3]=[244,165,90]
        result[eye&(sz<30),:3]=[255,246,225]
        result[eye&(sz==30),:3]=[68,34,29]
    assert np.array_equal(result[:,:5],original[:,:5])
    return result

poses=[pose(blink=True),pose(ear=1),pose(ear=.5),
       *[pose(swing=t) for t in (.33,.66,1,-.33,-.66,-1)],
       *[pose(stretch=t,blink=t>.55,swing=t*.7) for t in (.25,.5,.75,1)]]
atlas=Image.new('RGBA',(len(poses)*84,96*84))
for direction,angle in enumerate([0,45,74,135,180,225,286,315]):
    for offset_index,offset in enumerate([-5,0,5]):
        for frame,pose in enumerate(poses):
            raw[0]=pose
            tile=np.array(render(0,angle+offset,0))
            masks=[np.all(tile[:,:,:3]==[(v>>16)&255,(v>>8)&255,v&255],axis=2)&(tile[:,:,3]==255) for v in PALETTE[0]]
            for coat in range(4):
                tinted=tile.copy()
                for mask,value in zip(masks,PALETTE[coat]):
                    tinted[mask,:3]=[(value>>16)&255,(value>>8)&255,value&255]
                atlas.paste(Image.fromarray(tinted),(frame*84,((coat*8+direction)*3+offset_index)*84))
    print('idle direction',direction,flush=True)
atlas.save(ROOT.parent/'farm3d'/'gestures.png',compress_level=6)
