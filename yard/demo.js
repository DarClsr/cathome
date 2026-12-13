'use strict';
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
c.imageSmoothingEnabled=false;
const PI=Math.PI;
const W=55,L=83,H=56,N=16,STRIDE=62;
const atlas=new Image(), cache=new Map();
let colors;
const palette=[
  [0xfff6e1,0xefccab,0xdb8042,0xc26538,0xf4a55a,0xffbd6d],
  [0xfff6ed,0xe9d0cb,0x867e9a,0x534862,0xafaec4,0xd6d4e0],
  [0xfff8e4,0xe8d5be,0xc99d75,0x995d41,0xffdda2,0xffedc1],
  [0xfffaf5,0xf0d3c5,0x554961,0x322941,0x766981,0x998b9d]
];
const rgba=n=>((n&255)<<16 | (n&65280) | n>>16 | 0xff000000)>>>0;

// Draw layers back to front in the camera's frame, starting at the ground.
// A single silhouette is traced around the final volume.
function sprite(frame,deg,coat=0,mini=false){
  const key=[frame,deg,coat,mini].join(':');
  if(cache.has(key))return cache.get(key);
  const rad=deg*PI/180,co=Math.cos(rad),si=Math.sin(rad);
  const pitch=(mini?26:13)*PI/180,up=Math.cos(pitch),squash=Math.sin(pitch);
  const side=108,half=54,base=78;
  const plane=new Uint32Array(side*side);
  const src=colors[coat],rowStride=W*H;
  for(let z=0;z<H;z++){
    const layer=frame*L*rowStride+z*W;
    for(let y=-50;y<=50;y++){
      const at=(base+Math.round(y*squash)-Math.round(z*up))*side+half;
      for(let x=-50;x<=50;x++){
        const a=Math.round(x*co+y*si)+27,b=Math.round(y*co-x*si)+41;
        if(a<0||b<0||a>=W||b>=L)continue;
        const v=src[layer+b*rowStride+a];
        if(v)plane[at+x]=v;
      }
    }
  }
  const tile=document.createElement('canvas');
  tile.width=tile.height=side;
  const t=tile.getContext('2d'),img=t.createImageData(side,side);
  const target=new Uint32Array(img.data.buffer);
  for(let i=side;i<plane.length-side;i++){
    if(plane[i])target[i]=plane[i];
    else if(plane[i-1]||plane[i+1]||plane[i+side]||plane[i-side])target[i]=0xff20324b;
  }
  t.putImageData(img,0,0);
  if(cache.size>=180)cache.delete(cache.keys().next().value);
  cache.set(key,tile);
  return tile;
}

function rect(x,y,w,h,color){
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function oval(x,y,w,h,color){
  for(let i=-h;i<=h;i++){
    const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
    rect(x-r,y+i,r*2+1,1,color);
  }
}
function flower(x,y,color){
  rect(x,y,1,6,'#4d9b51');rect(x-2,y+3,4,1,'#589f56');
  rect(x-2,y-1,5,3,color);rect(x-1,y-2,3,5,color);rect(x,y,1,1,'#ec9c28');
}
function tree(x,y){
  rect(x-6,y,12,53,'#9d5543');rect(x-3,y,7,52,'#c87b49');
  for(const [dx,dy,r] of [[-17,9,21],[18,7,23],[0,-10,27],[1,15,22]]){
    oval(x+dx,y+dy,r,r,'#418452');oval(x+dx,y+dy-4,r-1,r-2,'#72b548');
    oval(x+dx-2,y+dy-9,r-5,r-7,'#9ed746');
  }
  for(const [dx,dy] of [[-19,9],[5,-17],[17,11],[-6,20]]){
    oval(x+dx,y+dy,4,4,'#ec762b');oval(x+dx-1,y+dy-1,3,3,'#ffb22c');
    rect(x+dx-2,y+dy-2,2,1,'#fff286');rect(x+dx,y+dy-5,4,2,'#318348');
  }
}
function garden(xshift,game){
  c.setTransform(4,0,0,4,0,0);
  const horizon=game?90:176;
  const sky=c.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,'#79ccec');sky.addColorStop(1,'#e6fcf1');rect(0,0,216,384,sky);
  for(let i=0;i<5;i++){
    const x=((i*89-xshift*.12)%342+342)%342-54,y=game?42+i*9:48+(i*37)%85;
    oval(x,y,29,5,'#fffdf2');oval(x-11,y-4,11,8,'#fffdf2');
    oval(x+3,y-6,11,13,'#fffdf2');oval(x+15,y-4,8,8,'#fffdf2');
  }
  for(let i=0;i<7;i++)oval(i*45-10,horizon,47,25+i*13%23,'#81cba5');
  for(let i=0;i<12;i++)oval(i*25-16,horizon,31,19+i*7%14,'#91cc64');
  rect(0,horizon,216,384-horizon,'#b2dc74');
  if(!game){tree(3,horizon-47);tree(214,horizon-39)}
  for(let i=0;i<15;i++){
    const x=i*16-5;
    rect(x,horizon-14,10,22,'#b7744a');rect(x+1,horizon-16,8,22,'#e9ac68');
    rect(x+3,horizon-18,5,20,'#ffdf94');
  }
  rect(0,horizon-8,216,6,'#b97346');rect(0,horizon-9,216,4,'#ffdf94');
  for(let i=0;i<24;i++){
    const x=i*10,y=horizon+7,r=7+i*3%6;
    oval(x,y,r,r,'#4d9a51');oval(x,y-2,r-1,r-2,'#80c554');
    if(i%2===0)flower(x,y-4,i%4?'#fff8da':'#ffa594');
  }
  for(let i=0;i<300;i++){
    const x=(i*71)%216,y=horizon+15+(i*163)%(370-horizon);
    rect(x,y,3,1,i%3?'#9ace60':'#e1f88c');
  }
  for(let i=0;i<18;i++){
    const y=horizon+24+(i*51)%(343-horizon);
    flower(i%2===0?6+i%11:210-i%11,y,i%4===0?'#ff9d85':'#fff8e1');
  }
  if(game){
    rect(12,83,192,218,'#c28547');rect(10,85,196,214,'#986039');
    rect(12,82,192,215,'#ef9558');rect(14,84,188,211,'#ffebbc');
    for(let y=0;y<3;y++)for(let x=0;x<3;x++)rect(15+x*62,85+y*70,62,70,(x+y)%2?'#ffdda6':'#fff0cc');
    for(let i=0;i<33;i++){rect(13+6*i,82,3,1,'#fff6ce');rect(13+6*i,296,3,1,'#fff6ce')}
  }else{
    rect(0,219,216,66,'#e4a666');rect(0,221,216,61,'#ffda93');
    for(let i=0;i<75;i++){
      const x=((i*83-xshift)%230+230)%230-8,y=223+(i*47)%56;
      rect(x,y,2+i%6,1+i%2,i%3?'#f1bc72':'#fff3ad');
    }
    for(let i=0;i<32;i++){
      const x=((i*53-xshift)%238+238)%238-10;
      rect(x,217,5,3,'#9acf4b');rect(x,283,4,3,'#98cc51');
      if(i%4===0)flower(x,287+i%11,'#fff9da');
    }
  }
  c.setTransform(2,0,0,2,0,0);
}
function drawCat(x,y,size,deg,frame,coat=0,mini=false){
  const tile=sprite(frame,deg,coat,mini);
  const wave=frame===0?0:(frame-1)/N*PI*4-2.48;
  const spread=frame===0?1:.91+Math.cos(wave)*.09;
  const side=Math.abs(Math.sin(deg*PI/180));
  oval(x,y+size,Math.round(size*(13+side*10)*spread),Math.ceil(size*(mini?5:3)),'#8b452c42');
  c.drawImage(tile,Math.round(x-54*size),Math.round(y-78*size),108*size,108*size);
}

// The same phase drives foot travel, takeoff and forward distance.
let isGame=false,paused=false,slow=false,heading=302,phase=0,previous=0;
const board=$('board'),say=s=>$('guide').textContent=s;
const layout=[1,1,0,3,3,0,2,3,3];
const dx=[0,-1,0,1],dy=[1,0,-1,0],coats=[0,1,2,3,0,2,1,2,0];
const speed=1/.48;
let cats=[],turns=0,highlight=-1,finished=false,clock=0;
function play(){
  paused=false;
  $('pause').querySelector('path').setAttribute('d','M4 3h4v14H4zm8 0h4v14h-4z');
  $('pause').querySelector('span').textContent='暂停';
}
$('pause').onclick=()=>{
  if(paused)return play();
  paused=true;
  $('pause').querySelector('path').setAttribute('d','M4 2L18 10 4 18Z');
  $('pause').querySelector('span').textContent='继续';
};
$('slow').onclick=()=>{slow=!slow;$('slow').setAttribute('aria-pressed',slow)};
$('turn').onclick=()=>{heading+=90};
let drag;
// Keep a fast rotation from swallowing the very next tap on a control.
canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
canvas.onpointerdown=e=>{
  if(isGame||!e.isPrimary)return;
  canvas.setPointerCapture(e.pointerId);
  drag={start:e.clientX,deg:heading};
};
canvas.onpointermove=e=>{
  if(drag&&e.isPrimary)heading=drag.deg-(e.clientX-drag.start)*360/canvas.clientWidth;
};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{
  if(!isGame&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();heading+=e.key==='ArrowLeft'?15:-15;
  }
};

function mode(game){
  isGame=game;
  $('run').setAttribute('aria-pressed',!game);
  $('game').setAttribute('aria-pressed',game);
  $('playTools').hidden=game;
  board.hidden=$('count').hidden=$('puzzleTools').hidden=!game;
  canvas.style.cursor=game?'default':'grab';
  say(game?(finished?'全员出发！用了 '+turns+' 步':'点猫出发，身后同向的猫会一起跑'):'左右拖动，看小猫从不同角度跑过');
}
$('run').onclick=()=>mode(false);
$('game').onclick=()=>mode(true);
function reset(){
  turns=0;highlight=-1;finished=false;board.replaceChildren();
  $('count').textContent='出发  0 / 9';
  say('点猫出发，身后同向的猫会一起跑');
  cats=layout.map((d,i)=>{
    const b=document.createElement('button');
    const col=i%3,row=Math.floor(i/3);
    b.style.left=col*100/3+'%';b.style.top=row*100/3+'%';
    b.setAttribute('aria-label','第'+(row+1)+'排第'+(col+1)+'只，向'+'下左上右'[d]);
    board.append(b);b.onclick=()=>move(i);
    return {i,d,b,x:92+124*col,y:263+140*row,leave:null,bump:-10};
  });
}
function neighbour(i,d){
  const x=i%3+dx[d],y=Math.floor(i/3)+dy[d];
  return x<0||x>2||y<0||y>2?null:cats[y*3+x];
}
function blocked(cat){
  for(let a=neighbour(cat.i,cat.d);a;a=neighbour(a.i,cat.d)){
    if(a.leave===null)return a;
  }
}
function move(i){
  const kit=cats[i],d=kit.d;
  if(kit.leave!==null)return;
  const stop=blocked(kit);
  if(stop){
    highlight=stop.i;kit.bump=clock;
    say('撞到啦！先给黄圈里的小猫让路');return;
  }
  highlight=-1;turns++;
  let n=0;
  for(let a=kit;a&&a.leave===null&&a.d===d;a=neighbour(a.i,d^2)){
    a.leave=clock+n*.08;a.b.disabled=true;n++;
  }
  const count=cats.filter(a=>a.leave!==null).length;
  $('count').textContent='出发  '+count+' / 9';
  say(n>1?'好耶！'+n+' 只小猫一起出发啦':'看看还有谁可以跑出去');
}
$('hint').onclick=()=>{
  const a=cats.find(a=>a.leave===null&&!blocked(a));
  if(a){highlight=a.i;say('试试这只，前面没有小猫挡路')}
};
$('reset').onclick=reset;
function arrow(x,y,d){
  c.save();c.translate(x,y);c.rotate(d*PI/2);c.fillStyle='#784128';
  c.strokeStyle='#fffdf1';c.lineWidth=5;c.lineJoin='round';
  const path=new Path2D('M-4 -10H4V1H11L0 12L-11 1H-4Z');
  c.stroke(path);c.fill(path);c.restore();
}
function puzzle(){
  garden(0,true);
  const actors=[];
  for(const a of cats){
    const active=a.leave!==null;
    const t=active?Math.max(0,clock-a.leave):0;
    const bump=active?0:Math.max(0,1-Math.abs(clock-a.bump-.17)/.17);
    const dist=t*speed*STRIDE*2+13*bump;
    const x=a.x+dist*dx[a.d],y=a.y+dist*dy[a.d];
    if(x< -88||x>520||y< -15||y>895)continue;
    if(!active){
      if(a.i===highlight){
        oval(x,y-29,58,55,'#ffa238');oval(x,y-29,53,50,'#fff476');
      }
      arrow(a.x,a.y+27,a.d);
    }
    const frame=t>0?1+Math.floor(t*speed*N)%N:0;
    const deg=[0,74,180,286][a.d];
    actors.push({a,x,y,frame,deg});
  }
  actors.sort((a,b)=>a.y-b.y);
  for(const {a,x,y,frame,deg} of actors)drawCat(x,y,2,deg,frame,coats[a.i],true);
  if(!actors.length&&!finished){
    finished=true;say('全员出发！用了 '+turns+' 步，点重来再试一次');
  }
}
function render(){
  if(isGame){puzzle();return}
  const direction=Math.round((heading%360+360)%360);
  const distance=phase*STRIDE;
  garden(-Math.sin(direction*PI/180)*distance*2.5,false);
  drawCat(216,503,5,direction,1+Math.floor(phase*N)%N);
}
function tick(time){
  const dt=Math.min(.075,(time-previous)/1000);previous=time;
  if(isGame)clock+=dt;
  else if(!paused)phase+=dt*speed*(slow ? .3 : 1);
  render();requestAnimationFrame(tick);
}
atlas.onload=()=>{
  if(atlas.width!==W*H||atlas.height!==L*(N+1))throw Error('蜜橘的切片尺寸不匹配');
  const raw=document.createElement('canvas');
  raw.width=atlas.width;raw.height=atlas.height;
  const r=raw.getContext('2d');r.drawImage(atlas,0,0);
  const pixels=new Uint32Array(r.getImageData(0,0,raw.width,raw.height).data.buffer);
  colors=palette.map((p,i)=>{
    if(!i)return pixels;
    const map=new Map(palette[0].map((v,k)=>[rgba(v),rgba(p[k])]));
    return pixels.map(v=>map.get(v)??v);
  });
  reset();mode(false);requestAnimationFrame(tick);
};
atlas.src=atlasUrl;
