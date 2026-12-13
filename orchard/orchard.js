'use strict';

function createOrchard(screen, drawGarden, catsImage) {
  const c=screen.getContext('2d');
  // down, left, up, right. Start with two clear routes and one blocked row.
  const dirs=[1,1,0,3,3,0,2,3,3], pairs=[0,1,2,3,4,2,5,6,4];
  const dx=[0,-1,0,1],dy=[1,0,-1,0];
  const speed=62*2/.48;
  let cats,steps,highlight,tip,until,now,won;
  let scale,left,top,look=-.65,targetLook=0,drag=null,lastTime=0,intro=true;
  const feet=[[106,296],[200,296],[300,276],[106,420],[203,420],[300,420],[106,548],[206,548],[300,548]];
  const routes=[[1,0,[-85,296]],[3,4,5,[525,420]],[7,8,[525,548]],[2,5,8,[300,900]],[6,3,0,[106,234],[204,234],[204,199],[204,140]]];
  const paths=[0,0,3,1,1,3,4,2,2].map((route,i)=>{const points=routes[route];return points.slice(points.indexOf(i)).map(p=>Array.isArray(p)?p:feet[p]);});
  const buttons=[{x:18,w:78,label:'重来'},{x:336,w:78,label:'提示'}];
  const buttonY=696;

  function resize(width,height,ratio,inset,bottom){
    screen.width=Math.round(width*ratio);
    screen.height=Math.round(height*ratio);
    scale=Math.min(width/432,(height-inset-bottom)/768);
    left=(width-432*scale)/2;
    top=inset+(height-inset-bottom-768*scale)/2;
    c.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio);
    c.imageSmoothingEnabled=false;
    c.fillStyle='#94d4db';
    c.fillRect(-left/scale,-top/scale,width/scale,height/scale);
    c.fillStyle='#98ce67';
    c.fillRect(-left/scale,768,width/scale,height/scale);

  }
  function reset(){
    steps=0;highlight=-1;until=0;won=null;
    cats=dirs.map((d,i)=>({i,d,x:feet[i][0],y:feet[i][1],leave:null,bump:-10}));
  }
  function next(i,d){
    const x=i%3+dx[d],y=Math.floor(i/3)+dy[d];
    return x<0||x>=3||y<0||y>=3?null:cats[y*3+x];
  }
  function obstacle(a){
    for(let b=next(a.i,a.d);b;b=next(b.i,a.d))if(b.leave===null)return b;
  }
  function say(s,seconds=2){
    tip=s;until=now+seconds;
  }
  function move(a){
    if(a.leave!==null)return;
    const block=obstacle(a);
    if(block){
      highlight=block.i;
      a.bump=now;
      say('先帮挡路的猫让路');
      return;
    }
    steps++;
    highlight=-1;
    let n=0;
    for(let b=a;b&&b.leave===null&&b.d===a.d;b=next(b.i,a.d^2)){
      b.leave=now+n*.1;n++;
    }
    say(n>1?'同伴一起出发啦':'点小猫，带同伴出发');
  }
  function tap(px,py){
    const x=(px-left)/scale,y=(py-top)/scale;
    if(won!==null){
      if(x>=117&&x<=315&&y>=408&&y<=475)reset();
      return;
    }
    const action=buttons.findIndex(b=>x>=b.x-4&&x<=b.x+b.w+4&&y>=buttonY-4&&y<=buttonY+58);
    if(action===0){reset();return;}
    if(action===1){
      const a=cats.find(k=>k.leave===null&&!obstacle(k));
      if(a){highlight=a.i;say('试试黄圈里的小猫');}
      return;
    }
    const hits=cats.filter(a=>a.leave===null).map(a=>{
      const p=project(a.x,a.y,bridgeHeight(a.x,a.y)),size=catSize(a.y),mark=marker(a);
      const head=project(a.x+(a.d===1?-30:a.d===3?30:0)*size,a.y-55*size);
      const headScore=a.d%2?Math.pow((x-head.x)/(27*size),2)+Math.pow((y-head.y)/(29*size),2):Infinity;
      const body=Math.pow((x-p.x)/(31*size),2)+Math.pow((y-(p.y-34*size))/(42*size),2);
      return {a,score:Math.min(body,headScore,Math.hypot(x-mark.x,y-mark.y)/17)};
    }).filter(h=>h.score<=1).sort((a,b)=>a.score-b.score);
    if(hits.length)move(hits[0].a);
    else if(drawGarden.touch)drawGarden.touch(x,y,look,now);
  }
  function pointerDown(x,y){intro=false;targetLook=look;drag={x,y,moved:false};}
  function pointerMove(x,y){
    if(!drag)return;
    if(Math.hypot(x-drag.x,y-drag.y)>7)drag.moved=true;
    targetLook=Math.max(-1,Math.min(1,(x-drag.x)/90));
  }
  function pointerUp(x,y){
    if(drag&&!drag.moved&&Math.hypot(x-drag.x,y-drag.y)<=7)tap(x,y);
    drag=null;targetLook=0;
  }
  function pointerCancel(){drag=null;targetLook=0;}
  function project(x,y,height=0){
    const angle=look*Math.PI/15,cos=Math.cos(angle),sin=Math.sin(angle);
    return {x:216+(x-216)*cos-(y-400)*sin/.56,y:400+(x-216)*sin*.56+(y-400)*cos-height};
  }
  function bridgeHeight(x,y){return x>265&&x<335&&y>602&&y<677?8*Math.sin((y-602)/75*Math.PI):0;}
  function catSize(y){return .67+Math.max(0,y-260)*.00065;}
  function along(a,distance){
    const path=paths[a.i];
    let direction=a.d;
    for(let i=1;i<path.length;i++){
      const start=path[i-1],end=path[i],vx=end[0]-start[0],vy=end[1]-start[1],length=Math.hypot(vx,vy);
      direction=Math.abs(vx)>Math.abs(vy)?(vx>0?3:1):(vy>0?0:2);
      if(distance<=length)return {x:start[0]+vx*distance/length,y:start[1]+vy*distance/length,d:direction,done:false};
      distance-=length;
    }
    const end=path[path.length-1];return {x:end[0],y:end[1],d:direction,done:true};
  }
  function marker(a){
    const start=along(a,0),next=along(a,24),p=project(start.x,start.y),q=project(next.x,next.y);
    const angle=Math.atan2(q.y-p.y,q.x-p.x);
    if(a.d===2){const m=project(a.x+43,a.y-45);return {...m,angle:angle-Math.PI/2};}
    return {x:p.x+Math.cos(angle)*37,y:p.y+10+Math.sin(angle)*24,angle:angle-Math.PI/2};
  }
  function pill(x,y,w,h,color,edge='#653c2d'){
    const r=Math.min(20,h/2);
    c.beginPath();c.moveTo(x+r,y);
    c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
    c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=2.8;c.stroke();
  }
  function label(s,x,y,size,color='#5a3725',outline=0){
    c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+size+'px sans-serif';c.lineJoin='round';
    if(outline){c.strokeStyle='#fffade';c.lineWidth=outline;c.strokeText(s,x,y)}
    c.fillStyle=color;c.fillText(s,x,y);
  }
  function disc(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function paw(x,y){
    disc(x,y+4,6,'#ed8731');
    for(let i=0;i<4;i++)disc(x+(i-1.5)*6,y+(i===0||i===3?-1:-7),2.7,'#ed8731');
  }
  function button(x,y,w,s,primary){
    pill(x,y+5,w,53,'#bd7235');
    pill(x,y,w,53,primary?'#ffce55':'#fff5d6');
    label(s,x+w/2,y+27,21);
  }
  function arrow(a){
    const m=marker(a);c.save();c.translate(m.x,m.y);c.rotate(m.angle);c.scale(.66,.66);
    c.fillStyle='#815536';c.strokeStyle='#fff9dd';c.lineWidth=5;c.lineJoin='round';
    c.beginPath();c.moveTo(-4,-11);c.lineTo(4,-11);c.lineTo(4,0);c.lineTo(12,0);
    c.lineTo(0,12);c.lineTo(-12,0);c.lineTo(-4,0);c.closePath();c.stroke();c.fill();c.restore();
  }
  function results(){
    c.fillStyle='#44352455';c.fillRect(0,0,432,768);
    pill(43,248,346,252,'#fff5cf');
    paw(216,281);label('小院清空啦！',216,324,34);
    label('用了 '+steps+' 步，9 只小猫都出发了',216,373,19);
    button(117,410,198,'再玩一次',true);
    const t=now-won;
    for(let i=0;i<48;i++){
      const x=(i*109)%422, y=(t*(125+i%5*25)-i*9);
      if(y>0&&y<760){
        c.fillStyle=['#ffde50','#ff907a','#6ecfcc'][i%3];
        c.fillRect(x+9*Math.sin(i+t*4),y,6,9);
      }
    }
  }
  function draw(seconds){
    now=seconds;
    if(intro){look=-.65*Math.pow(Math.max(0,1-now/1.4),3);if(now>=1.4)intro=false;}
    if(!intro)look+=(targetLook-look)*(1-Math.exp(-Math.min(.1,Math.max(0,now-lastTime))*12));lastTime=now;
    c.save();
    c.beginPath();c.rect(0,0,432,768);c.clip();
    drawGarden(c,look,now,project);
    const runners=[];
    let sent=0;
    for(const a of cats){
      const active=a.leave!==null, t=active?Math.max(0,now-a.leave):0;
      const dist=t*speed+(active?0:Math.max(0,1-Math.abs((now-a.bump)/.16-1))*7);
      const ground=along(a,dist);
      if(active)sent++;
      if(active&&ground.done)continue;
      const p=project(ground.x,ground.y,bridgeHeight(ground.x,ground.y)),x=p.x,y=p.y;
      let size=catSize(ground.y);
      if(!active){
        if(a.i===highlight){disc(x,y-27*size,38*size,'#ffb841');disc(x,y-27*size,34*size,'#fff5a8');}
      }
      const phase=(now+a.i*1.37)%7;
      const lift=!active&&phase<.8?Math.sin(phase/.8*Math.PI)*1.5:0;
      runners.push({x,y,a,t,size,d:ground.d,lift,ground});
    }
    runners.sort((a,b)=>a.y-b.y);
    for(const {x,y,a,t,size,d,lift,ground} of runners){
      const frame=t>0?1+Math.floor(t/.48*16)%16:0;
      if(t>0)for(let k=0;k<3;k++){const age=(t+k*.13)%.45;c.fillStyle='rgba(219,203,151,'+(.3*(1-age/.45))+')';c.fillRect(x-10+k*8-dx[d]*age*28,y+3-dy[d]*age*18,3,2);}
      const pair=a.i===6&&d===3?7:pairs[a.i];
      const row=5*pair+Math.round(look*2)+2;
      c.save();
      if(a.i===6&&ground.x===204&&ground.y<=234&&drawGarden.clipDoor)drawGarden.clipDoor(c,project,look);
      c.drawImage(catsImage,frame*84,row*84,84,84,x-84*size,y-lift-124*size,168*size,168*size);
      c.restore();
      if(a.leave===null&&ground.y>330){
        c.strokeStyle='#89ad55';c.lineWidth=1.5;c.beginPath();c.moveTo(x-9*size,y+1);c.lineTo(x-11*size,y-4);c.moveTo(x+8*size,y+1);c.lineTo(x+11*size,y-3);c.stroke();
      }
      if(a.leave===null)arrow(a);
    }
    if(drawGarden.foreground)drawGarden.foreground(c,look,now,project);
    pill(20,18,235,52,'#fff6dc');
    pill(24,22,88,44,'#fa953b','#fa953b');
    label('第 1 关',68,44,19,'#502a1c');
    label('橘子小院',181,44,25);
    pill(294,18,118,52,'#fff8dd');paw(320,44);label(sent+' / 9',366,44,22);
    const crossing=runners.some(r=>r.a.leave!==null&&r.a.d===0&&r.y>690&&r.y<830);
    c.save();c.globalAlpha=crossing ? 0.12 : 1;
    label(now<until?tip:now>4&&now<11?'左右拖动看小院':'点小猫，带同伴出发',216,722,16,'#28472b',4);
    c.restore();
    buttons.forEach((b,i)=>button(b.x,buttonY,b.w,b.label,i===1));
    if(!runners.length&&won===null)won=now;
    if(won!==null)results();
    c.restore();
    return won!==null ? now-won<7 : runners.some(r=>r.a.leave!==null||now-r.a.bump<.34);
  }
  reset();
  return {resize,draw,tap,pointerDown,pointerMove,pointerUp,pointerCancel};
}
if(typeof module!=='undefined')module.exports=createOrchard;
