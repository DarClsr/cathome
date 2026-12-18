"""Bake the PixelLab designs with Python 3, NumPy and Pillow.

The stack carries geometry, coat, paws and shadows. Direction-specific
face details come from the corresponding PixelLab view at native resolution.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

HERE = Path(__file__).resolve().parent
RING = HERE.parent / 'ring'
W,L,H = 55,83,56
PALETTES = [
    (0xc1d4dd,0x90aabd,0x829eb1,0x697f97,0x485970,0x3b485f),
    (0x797482,0x514e5c,0x474351,0x3d3946,0x2a2633,0x211e27),
]
NAMES=['round','silver','short','fluff','fold','siam','bob']
SHAPES=[
    # radius, half straight length, vertical radius, center height, shoulder,
    # head height, head radius, tail extension and thickness
    (24,0,22,23,13,30,14,13,4),
    (8,18,8,14,19,28,13,9,4),
    (11,5,9,12,9,22,13,14,4),
    (14,4,13,17,10,27,15,11,7),
    (13,4,11,15,9,24,15,13,4),
    (9,9,9,18,12,29,13,16,3),
    (11,6,10,16,10,25,13,8,4),
]
PALETTES.extend([
    (0xfff3dc,0xfeeacd,0xf8d7ad,0xebb989,0xe4a875,0xa37454),
    (0xfffcf6,0xf7eee2,0xf4e4d6,0xdbbfa7,0x8d6a5b,0x563f38),
    (0xfac7ad,0xe8b49b,0xdea78f,0xcc8c76,0xd08d75,0x995949),
    (0xffe8d4,0xf8dfc2,0xeac7a4,0xc69877,0x7d5540,0x4b352a),
    (0xffffff,0xfffcf6,0xefe2d5,0xdac6b7,0x424142,0x342731)
])

MATERIALS = [[0xffbd6d,0xffbd6e,0xd8d4dd,0xd9d3dc,0xd6d4e0],
             [0xf3a359,0xf4a55a,0xafaec4],[0xeb974f],
             [0xdb8042,0x867e9a,0x807d97],[0xc46738,0xc26538,0xcc6d3a,0x534862],[0xb95b32]]
# Contours on the front, three-quarter and side drawings, in source pixels.
FACES = [
    [(26,44),(29,32),(32,30),(36,32),(48,32),(53,30),(57,36),(58,46),(53,54),(46,58),(37,58),(29,52)],
    [(14,43),(21,20),(27,21),(31,25),(39,28),(45,35),(46,43),(43,51),(36,55),(25,57),(17,51)],
    [(8,40),(18,20),(24,21),(30,27),(35,36),(34,45),(28,52),(19,55),(10,48)],
    [(26,43),(28,30),(52,30),(56,35),(58,45),(56,53),(51,59),(42,63),(31,58)],
    [(5,44),(14,22),(21,25),(30,29),(36,36),(38,46),(34,54),(25,59),(15,57),(9,52)],
    [(2,40),(16,18),(22,19),(31,29),(34,37),(34,46),(28,53),(18,56),(9,51)],
]
EYES = [[(34,48),(50,48)],[(28,47)],[(15,43)],[(35,51),(50,51)],[(20,50)],[(11,45)]]


OFFSETS=[
    [(0,0),(-2,0),(1,0)],[(0,4),(0,2),(0,-1)],
    [(0,-3),(2,-2),(4,-2)],[(0,0),(1,0),(2,-2)],
    [(0,-2),(2,-2),(3,-2)],[(0,1),(1,0),(2,-1)],
    [(0,-2),(1,-1),(3,-2)]
]
# Front, oblique and side silhouettes for the remaining five designs.
for left,right,top,bottom in [
    (25,58,30,62),(15,47,22,59),(12,43,18,56),
    (22,61,29,65),(13,48,22,61),(12,46,18,56),
    (24,59,30,62),(15,47,25,59),(12,43,22,55),
    (25,58,21,63),(15,46,17,59),(12,41,13,55),
    (25,58,30,62),(15,46,22,59),(12,43,18,56)
]:
    FACES.append([(left,top),(right-3,top),(right,bottom-13),
                  (right-3,bottom-5),(right-10,bottom),(left+9,bottom),(left,bottom-7)])
EYES.extend([
    [(34,51),(50,51)],[(29,50)],[(22,45)],
    [(34,51),(50,51)],[(20,45),(30,50)],[(21,44)],
    [(34,51),(50,51)],[(30,50)],[(22,45)],
    [(34,51),(50,51)],[(21,49),(30,51)],[(21,44)],
    [(34,51),(50,51)],[(30,50)],[(22,45)],
])

def rgb(v):
    return [v>>16,(v>>8)&255,v&255]

def face(i,blink):
    kind = i//3
    name = NAMES[kind]+str(i%3)
    pixels = np.array(Image.open(HERE/'profiles'/(name+'.png')).convert('RGBA'))
    original = pixels.copy()
    for sources, color in zip(MATERIALS if kind<2 else [],PALETTES[kind]):
        for source in sources:
            pixels[(original[:,:,:3]==rgb(source)).all(2),:3]=rgb(color)
    mask=Image.new('L',(84,84))
    ImageDraw.Draw(mask).polygon(FACES[i],fill=255)
    pixels[np.array(mask)==0]=0
    if blink:
        for x,y in EYES[i]:
            zone=pixels[y-3:y+4,x-3:x+4]
            tone=PALETTES[kind][4 if kind in (3,5) else 1]
            zone[zone[:,:,3]>0,:3]=rgb(tone)
            pixels[y,x-2:x+3]=[70,40,32,255]
    return Image.fromarray(pixels)

HEADS = [[face(i,blink) for i in range(len(NAMES)*3)] for blink in (False,True)]

def motion(kind,frame,idle):
    running=not idle and frame>0
    t=2*np.pi*(frame-1)/16 if running else 0
    lift=round((1-np.cos(2*t))*(1.3 if kind==0 else 2)) if running else 0
    sway=[0,4,-4,0][frame] if idle else (3*np.sin(t) if running else 0)
    return running,t,lift,sway

def model(kind,frame,idle):
    fat=kind==0
    stack=np.zeros((L,H,W,4),np.uint8)
    running,t,lift,sway=motion(kind,frame,idle)
    light,fur,mid,shade,stripe,dark=PALETTES[kind]
    cream=0xfff5e6
    def paint(mask,color):
        stack[mask]=[color>>16,(color>>8)&255,color&255,255]
    def ball(x,y,z,w,d,h,color):
        b,k,a=np.ogrid[:L,:H,:W]
        # Restrict each brush to its local box.
        region=tuple(slice(max(0,int(o-r)),min(m,int(o+r)+2)) for o,r,m in [(y,d,L),(z,h,H),(27+x,w,W)])
        B,K,A=region
        q=((b[B]-y)/d)**2+((k[:,K]-z)/h)**2+((a[:,:,A]-27-x)/w)**2
        stack[region][q<=1]=[color>>16,(color>>8)&255,color&255,255]
    # The cross-section is circular for the round cat and a capsule for
    # the long cat. Stripes follow the spine and wrap down both flanks.
    width,half,height,center,shoulder,head_z,head_r,tail_len,tail_r = SHAPES[kind]
    b,k,a=np.ogrid[:L,:H,:W]
    x=a-27
    y=b-41
    z=k-lift
    core=np.maximum(abs(y)-half,0)
    body=(x/width)**2+(core/width)**2+((z-center)/height)**2<=1
    paint(body,fur)
    paint(body&(z<center-2),mid)
    paint(body&(z<center-height*.6),shade)
    paint(body&(z>center+height*.82),light)
    if kind in (0,1,2,4):
        line=(y+abs(x)*.19+np.maximum(center-z,0)*.5)%(10 if fat else 8)
        paint(body&(line<(3 if fat else 2))&(z>center-height*.45),stripe)
    elif kind==6:
        paint(body&(((x+6)/8)**2+((y+7)/10)**2<1),0xe48d43)
        paint(body&(((x-6)/8)**2+((y-4)/9)**2<1),0x453a41)
    paint(body&(y>shoulder*.62)&(abs(x)<width*.46)&(z<center+4),cream)

    # Sweep a tapered tail along an articulated curve. Keep the tip inside
    # the frame even for the longest profile at full extension.
    for u in np.linspace(0,1,27):
        by=41-half-width*.72-u*tail_len
        bz=center+lift+u*(6 if fat else 10)+3*np.sin(u*3.5+t)*u
        bx=(sway+9)*u+4*np.sin(3*u)
        r=tail_r*(1-.15*u)
        tone=cream if u>.8 else (stripe if int(u*8)%3==1 else fur)
        if kind in (5,6):tone=stripe
        if kind==3:
            r=4+4*np.sin(u*2.8)
            bz+=5*u
            tone=stripe if u<.35 else (shade if u<.7 else 0xb68e77)
            ball(bx,by,bz+3,r*.8,r*.9,r*.86,mid if u<.82 else shade)
        if kind==6:bz=center+lift+u*5
        ball(bx,by,bz,r,r,r,tone)
    for sign in (-1,1):
        for side in (-1,1):
            phase=t+(np.pi if sign*side<0 else 0)
            hip=41+sign*shoulder
            foot=hip+((4 if fat else 6)*np.sin(phase) if running else 0)
            toe=2+(max(0,np.cos(phase))*5 if running else 0)
            lateral=side*min(10,width*.56)
            leg= (stripe if kind==5 else shade if side<0 else fur)
            for u in np.linspace(0,1,7):
                ball(lateral,hip+(foot-hip)*u,(center+lift)*(1-u)+toe*u,
                     2.45 if kind==5 else 3.1,3.1,2.5,leg)
            ball(lateral,foot+1,toe,3,3.65,2.3,stripe if kind==5 else cream)

    torso=stack.copy()
    # The head volume determines the back views and the projected shadow.
    hy=41+shoulder+2
    hz=head_z+lift+round(np.sin(t))
    r=head_r
    ball(0,hy,hz-9,r*.80,10,4,cream)
    ball(0,hy,hz-8,r*.79,10,1.5,0x348987)
    ball(0,hy,hz,r,11,11,fur)
    if kind in (0,1,2,4):
        for cx in (-5,0,5):
            ball(cx,hy,hz+9.4-abs(cx)*.15,1.4,5,1.8,stripe)
    if kind==6:
        ball(-6,hy-4,hz+4,7,7,6,0xe48d43)
    for side in (-1,1):
        if kind==3:
            for j in range(3):
                ball(side*(r-1),hy,hz-5+j*4,4-j*.5,7,3,cream)
        ear=stripe if kind in (3,5,6) else fur
        if kind==6 and side<0:ear=0xe48d43
        if kind==4:
            ball(side*(r-3),hy,hz+6,5,5,3,mid)
        else:
            count=15 if kind==5 else 10
            for j in range(count):
                radius=5-j*4/count
                ball(side*(r-6+j*.49),hy,hz+4+j,radius,radius,1.3,ear)
    return stack,torso

def render(pose,angle,detail):
    c,s=np.cos(np.deg2rad(angle)),np.sin(np.deg2rad(angle))
    tilt=np.deg2rad(34)
    u,v=np.meshgrid(np.arange(-52,53),np.arange(-52,53))
    a=np.floor(u*c+v*s+.5).astype(int)+27
    b=np.floor(v*c-u*s+.5).astype(int)+41
    ok=(a>=0)&(a<W)&(b>=0)&(b<L)
    visible=pose if detail is None else detail[0]
    j,k=np.nonzero(visible[b[ok],:,a[ok],3])
    xx=u[ok][j]+42
    yy=62+np.floor(v[ok][j]*np.sin(tilt)+.5).astype(int)-np.floor(k*np.cos(tilt)+.5).astype(int)
    assert min(xx.min(),yy.min())>=1 and max(xx.max(),yy.max())<=82,(angle,xx.min(),xx.max(),yy.min(),yy.max())
    plane=np.zeros((84,84,4),np.uint8)
    order=k.argsort(kind='stable')
    plane[yy[order],xx[order]]=visible[b[ok][j[order]],k[order],a[ok][j[order]]]
    mask=plane[:,:,3]>0
    edge=(np.roll(mask,1,0)|np.roll(mask,-1,0)|np.roll(mask,1,1)|np.roll(mask,-1,1))&~mask
    plane[edge]=[75,50,32,255]
    by,bz,bx=np.nonzero(pose[...,3])
    rx=(bx-27)*c-(by-41)*s
    ry=((by-41)*c+(bx-27)*s)*np.sin(tilt)
    def shadow(x,y,opacity,blur):
        layer=np.zeros((84,84),np.uint8)
        sx=np.rint(42+x).astype(int)
        sy=np.rint(62+y).astype(int)
        ok=(sx>=0)&(sx<84)&(sy>=0)&(sy<84)
        layer[sy[ok],sx[ok]]=opacity
        return np.array(Image.fromarray(layer).filter(ImageFilter.GaussianBlur(blur)))
    feet=bz<3
    soft=np.maximum(shadow(rx+bz*.45,ry+bz*.12,62,2.8),shadow(rx[feet],ry[feet],100,1.25))
    gy,gx=np.mgrid[:84,:84]
    fade=np.clip(np.minimum.reduce([gx,83-gx,gy,83-gy])/5,0,1)
    ground=np.full_like(plane,[55,57,42,0])
    ground[:,:,3]=soft*fade
    tile=Image.alpha_composite(Image.fromarray(ground),Image.fromarray(plane))
    if detail is not None:
        _,head,offset=detail
        tile.alpha_composite(head,offset)
    return tile



def frame_tiles(kind,frame,idle):
    stack,torso=model(kind,frame,idle)
    _,t,lift,_=motion(kind,frame,idle)
    blink=idle and frame in (0,3)
    for row in range(24):
        direction,look=divmod(row,3)
        angle=[0,45,74,135,180,225,286,315][direction]+5*(look-1)
        view=min(direction,8-direction)
        detail=None
        if view<=2:
            head=HEADS[blink][kind*3+view]
            if direction>4:
                head=head.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            dx,dy=OFFSETS[kind][view]
            if direction>4: dx=-dx
            dx+=(1-look)*(2 if view==0 else 1)
            dy-=lift+round(np.sin(t))
            detail=(torso,head,(dx,dy))
        yield render(stack,angle,detail)

def bake(name,count):
    # Two columns of four banks keep both dimensions below 8192.
    atlas=Image.new('RGBA',(84*count*2,84*96))
    for kind,n in enumerate(NAMES):
        print(name,n,flush=True)
        for f in range(count):
            if name=='cats' and f==0:
                stack,_=model(kind,f,False)
                Image.fromarray(stack.reshape(L,H*W,4)).save(HERE/(n+'-slices.png'))
            for row,tile in enumerate(frame_tiles(kind,f,name=='idle')):
                atlas.paste(tile,(((kind//4)*count+f)*84,(kind%4*24+row)*84))
    atlas.save(RING/(name+'-shapes.png'))

if __name__=='__main__':
    bake('idle',4)
    bake('cats',17)
