"""Rebuild the MagicaVoxel model and its horizontal layer atlas."""
from pathlib import Path
from struct import pack
from PIL import Image

out = Path(__file__).parent
W,H = 72,62
colors = '684137 996044 bd8052 e2a66b f6d292 ffe9b6 903e32 bb5034 de6838 ed8244 fca958 ffc57b 446377 78b8c1 a7e1da fffce2 526d39 769847 aac750 d95558 ff96a0 ffce52 99826c cdb598 382c36'.split()
rgb = [bytes.fromhex(c) for c in colors]
v = {}
def box(x,y,z,w,d,h,c):
    for i in range(x,x+w):
        for j in range(y,y+d):
            for k in range(z,z+h):
                v[i,j,k]=c

# Front faces +Y in the browser.
box(9,14,0,54,44,4,23)
box(10,15,4,52,42,26,5)
for x in (10,59):
    box(x,15,3,3,42,27,4)
for x in (9,59):
    for y in (14,54):
        box(x,y,2,4,4,29,2)
        box(x,y+3,4,3,1,25,3)
for y in (14,57):
    box(10,y,4,52,1,2,2)
    box(10,y,27,52,1,3,2)
    for x in (20,51):
        box(x-6,y,10,12,1,14,1)
        box(x-5,y,11,10,1,12,13)
        box(x-4,y,12,8,1,10,14)
        box(x-4,y,19,8,1,3,15)
        box(x-1,y,11,2,1,12,5)
        box(x-5,y,16,10,1,1,5)
        box(x-7,y-2,9,14,5,2,3)
    for k in range(22):
        inset=(k+1)*5//4
        box(9+inset,y,30+k,54-2*inset,1,1,6)
for x in (9,62):
    for y in (26,45):
        box(x,y-6,10,1,12,14,2)
        box(x,y-5,11,1,10,12,14)
        box(x,y-1,11,1,2,12,5)
        box(x,y-5,16,1,10,1,5)
        box(x-1,y-7,9,3,14,2,3)
box(28,57,2,16,3,22,1)
for i in range(4):
    box(30+3*i,60,3,3,1,19,2)
    box(30+3*i,61,3,2,1,19,3)
box(26,58,23,20,5,2,2)
box(26,58,25,20,5,1,4)
box(39,62,11,2,2,2,22)
for i in range(3):
    box(27-i,59+i*3,0,18+2*i,4,3-i,24)
for x in (20,51):
    box(x-6,58,7,12,4,4,2)
    box(x-7,58,10,14,5,1,4)
    for i in range(6):
        box(x-6+2*i,59,11,3,4,2+i%2,17+i%3)
        if i%2==0:
            box(x-6+2*i,61,12,3,2,3,20+i%4//2)
            box(x-5+2*i,63,13,1,1,1,22)
# Deep eaves, offset rows of clay tiles and ridge caps.
for x in range(4,68):
    t=min(x-4,67-x)
    z=26+t*4//5
    box(x,10,z,1,52,3,1)
    box(x,9,z+1,1,54,2,3)
    for y in range(9,63):
        seam=(y+3*(t//6))%7
        box(x,y,z+3,1,1,2+(seam==1),7+(t%6!=0)+(seam!=0)+(x<36)+(seam==1))
for y in range(8,64,4):
    box(33,y,53,6,4,2,8)
    box(34,y,55,4,4,1,10)
    box(34,y,55,4,1,1,12)
box(48,22,36,8,8,21,2)
for z in range(41,57,4):
    box(48,22,z,8,8,1,4)
box(47,21,57,10,10,3,3)
box(47,21,60,10,10,1,4)
box(49,23,60,6,6,1,25)
# Paw medallion
for x in range(-8,8):
    for z in range(-8,8):
        r=(x+.5)**2+(z+.5)**2
        if r<57: box(36+x,58,35+z,1,3,1,5 if r<40 else 2)
for x,z in [(31,35),(34,37),(37,37),(40,35)]:
    box(x,61,z,2,1,2,2)
box(33,61,31,6,1,3,2)
box(34,61,34,4,1,1,2)

def chunk(name,data,children=b''):
    return name+pack('<II',len(data),len(children))+data+children
atlas=Image.new('RGBA',(W*H,W))
points=bytearray()
for (x,y,z),c in v.items():
    assert 0<=x<W and 0<=y<W and 0<=z<H
    points.extend((x,W-1-y,z,c))
    shade=1 if (x,y,z+1) not in v else (.95 if (x-1,y,z) not in v else .82)
    atlas.putpixel((z*W+x,y),tuple(round(a*shade) for a in rgb[c-1])+(255,))
palette=b''.join(c+bytes([255]) for c in rgb).ljust(1024,b'\0')
body=chunk(b'SIZE',pack('<III',W,W,H))+chunk(b'XYZI',pack('<I',len(v))+points)+chunk(b'RGBA',palette)
(out/'orange.vox').write_bytes(b'VOX '+pack('<I',150)+chunk(b'MAIN',b'',body))
atlas.save(out/'layers.png')
