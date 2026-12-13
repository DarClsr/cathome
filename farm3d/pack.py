"""Pack exposed voxel runs so the preview can open on file://."""
from pathlib import Path
from struct import unpack_from
import json
root=Path(__file__).parent
data=(root/'../cottage/orange.vox').read_bytes()
start=data.index(b'XYZI')+12
n=unpack_from('<I',data,start)[0]
palette=data.index(b'RGBA',start+4+n*4)+12
cells={}
for i in range(n):
    x,y,z,c=data[start+4+4*i:start+8+4*i]
    cells[x,71-y,z]=c
runs=[]
for (x,y,z),c in sorted(cells.items(),key=lambda p:p[0][::-1]):
    if 30<=x<42 and y>=60 and 3<=z<22: continue
    if all((x+i,y+j,z+k) in cells for i,j,k in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))): continue
    if runs and runs[-1][0]+runs[-1][3]==x and runs[-1][1:3]==[y,z] and runs[-1][4]==c:
        runs[-1][3]+=1
    else: runs.append([x,y,z,1,c])
colors=[int.from_bytes(data[i:i+3],'big') for i in range(palette,palette+1024,4)]
(root/'house.js').write_text('const farmHouse='+json.dumps(dict(colors=[0]+colors,runs=runs),separators=(',',':'))+';')

# WebGL cannot sample a canvas tainted by file:// images.
from base64 import b64encode
tiles={key:'data:image/png;base64,'+b64encode((root/'../ring/terrain'/f'{key}.png').read_bytes()).decode()
       for key in ('orchard','bank','tuft')}
(root/'tiles.js').write_text('const farmTiles='+json.dumps(tiles)+';')
