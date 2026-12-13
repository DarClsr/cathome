'use strict';
const $ = id=>document.getElementById(id);
const hint = $('tip'), sleep = $('sleep'), result = $('result');
const title = document.querySelector('h1');
for(const letter of title.getAttribute('aria-label')){
  const span = document.createElement('span');
  span.dataset.char = span.textContent = letter;
  title.append(span);
}

// Platforms are listed from the bed up. The last coordinate is the cat's centre.
const rounds = [
  {nest:0,  x:[0,0,0,0,0,0], width:[228,216,225,208,220], tip:'快速横滑，抽走果冻'},
  {nest:-61,x:[-14,-4,9,18,24,24],width:[200,206,180,198,192],tip:'慢慢往左拖，带猫回窝'},
  {nest:60, x:[22,38,1,-16,-32,-30],width:[194,158,170,184,191],bell:2,tip:'抽铃铛前，先摸摸小橘'},
  {nest:-21,x:[-28,-34,-4,27,40,43],width:[174,146,164,150,173],dream:true,tip:'抽完果冻，接住梦泡里的小橘'},
  {nest:62,x:[36,12,-9,-28,-43,-44],width:[162,137,140,143,162],tip:'窄果冻容易翻，小步往右挪'},
  {nest:-56,x:[-30,-8,5,30,49,51],width:[146,119,131,144,155],bell:3,dream:true,tip:'先摸小橘再抽铃铛，最后戳梦泡'}
];
let round, nest, tower, kitty, phase, drag, motion, started, patTime, sparkTime, outcome;
let bellLayer,calmed,miss;
let audio, audible = true;
function unlock(){
  if(!audible || !window.AudioContext)return;
  audio ??= new AudioContext();
  if(audio.state==='suspended')audio.resume();
}
function note(from,to,duration=.12,delay=0,volume=.07) {
  if(!audible || !audio)return;
  const t=audio.currentTime+delay;
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.frequency.setValueAtTime(from,t);
  osc.frequency.exponentialRampToValueAtTime(to,t+duration*.83);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(volume,t+.018);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);osc.stop(t+duration);
}
$('sound').onclick=()=>{
  audible=!audible;
  $('sound').setAttribute('aria-pressed',audible);
  unlock();note(580,840);
};
$('retry').onclick=()=>start(round);
$('next').onclick=()=>start(outcome==='win'?(round+1)%rounds.length:round);

function start(n) {
  round=n;
  const data=rounds[n];
  $('level').textContent='第 '+(n+1)+' 关';
  nest=bed.position.x=bedShadow.position.x=data.nest;
  bed.scale.x=n===0?1:.87;
  for(const l of layers)l.block.visible=false;
  tower=data.width.map((w,i)=>{
    const layer=layers[(i+n)%layers.length];
    layer.block.visible=true;
    layer.block.rotation.z=0;
    return {...layer,x:data.x[i],w};
  });
  kitty=data.x.at(-1);
  bellLayer=tower[data.bell];
  calmed=false;miss='';
  bubble.visible=bell.visible=false;
  phase='ready';drag=motion=outcome=null;
  started=performance.now();patTime=sparkTime=-Infinity;
  cat.rotation.z=0;
  result.hidden=true;
  $('arrows').hidden=n!==0;
  document.querySelector('footer').hidden=false;
  sleep.hidden=false;
  hint.textContent=data.tip;
}

const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function point(e) {
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*420/r.width-210,y:(e.clientY-r.top)*820/r.height};
}
function burstAt(x,y) {
  sparkTime=performance.now();
  stars.forEach((s,i)=>{
    const a=i*Math.PI*2/stars.length;
    s.userData={x,y,dx:Math.cos(a)*(75+i%3*18),dy:Math.sin(a)*(52+i%4*12)+48};
  });
}
// Don't let the browser consume the next button tap to stop a touch fling.
canvas.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  unlock();
  const p=point(e);
  if(phase==='float'){
    if(Math.hypot(p.x-kitty,p.y-projectY(bubble.position.y))>149)return;
    const y=bubble.position.y-67;
    phase='pop';motion={t:performance.now(),y};
    burstAt(kitty,y+65);
    note(650,1540);
    hint.textContent='轻轻落下…';
    return;
  }
  if(phase!=='ready')return;
  const y=projectY(tower.length*height,56);
  if(p.y<y+6 && p.y>y-140 && Math.abs(p.x-kitty)<117) {
    patTime=performance.now();burstAt(kitty-25,tower.length*height+75);
    if(bellLayer){
      calmed=true;
      hint.textContent='呼噜声盖住了铃声，抽走它！';
    }
    note(430,760,.18);note(740,520,.21,.12);
    return;
  }
  const k=Math.floor((projectY(0,55)-p.y)/(height*Math.cos(tilt)));
  const item=tower[k];
  if(!item || Math.abs(item.x-p.x)>item.w/2+4)return;
  canvas.setPointerCapture(e.pointerId);
  phase='drag';
  $('arrows').hidden=true;
  drag={id:e.pointerId,k,x:p.x,time:e.timeStamp,dx:0,carry:0};
});
function move(e) {
  if(phase!=='drag'||drag.id!==e.pointerId)return;
  const dx=point(e).x-drag.x;
  // Short flicks slip out. A sustained pull couples the upper stack to the finger.
  const elapsed=e.timeStamp-drag.time;
  const coupling=clamp((elapsed-210)/275,0,1);
  drag.dx=dx;
  drag.carry=clamp(clamp(dx,-106,106)*coupling*.72,-104-kitty,101-kitty);
  if(Math.abs(dx)<34)hint.textContent='再往旁边拉一点';
  else if(tower[drag.k]===bellLayer&&!calmed)hint.textContent='先拖回原位，摸猫再抽！';
  else if(tower.length===1&&rounds[round].dream)hint.textContent='松手后，等梦泡飘到窝上方';
  else if(tower.length===1)hint.textContent=Math.abs(kitty+drag.carry-nest)<=nestReach()?'对准啦，松手！':'还没对准，往回拖可以取消';
  else hint.textContent=Math.abs(drag.carry)>12?'轻轻松手，让它落下':'松开手，抽出这一层';
}
canvas.addEventListener('pointermove',move);
function release(e) {
  if(phase!=='drag'||drag.id!==e.pointerId)return;
  if(e.type==='pointerup' && Math.abs(point(e).x-drag.x-drag.dx)>1)move(e);
  const {dx,k,carry}=drag;
  const t=performance.now();
  if(e.type!=='pointerup'||Math.abs(dx)<34) {
    phase='return';motion={t};
    hint.textContent='按住果冻，往左或往右划';
    return;
  }
  const [item]=tower.splice(k,1);
  if(item===bellLayer){
    if(!calmed){
      miss='铃铛响了！下次先摸小橘，再抽铃铛。';
      note(1380,1390,.48);note(1700,1660,.42,.12);
    }
    bellLayer=null;
  }
  calmed=false;
  item.x+=dx;
  for(let j=k;j<tower.length;j++)tower[j].x+=carry;
  kitty+=carry;
  motion={t,item,k,sign:Math.sign(dx),landed:false,lift:!tower.length&&rounds[round].dream&&!miss};
  drag=null;
  phase='fall';
  note(480,1050,.11);
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release);

const nestReach=()=>round===0?68:48;
// Test the horizontal centre of mass at every contact, including the bed.
function imbalance() {
  let mass=2, sum=kitty*mass;
  for(let i=tower.length-1;i>=0;i--) {
    const {x,w}=tower[i];
    const delta=sum/mass-x;
    // Leave a little more room for the cat's paws than for a flat jelly.
    const reach=w*(i===tower.length-1 ? .43 : .46);
    if(Math.abs(delta)>reach)return Math.sign(delta);
    sum+=x;mass++;
  }
  const delta=sum/mass-nest;
  const reach=tower.length?96:nestReach();
  return Math.abs(delta)>reach?Math.sign(delta):0;
}
function settle(t){
  const side=miss?motion.sign:imbalance();
  if(side){
    phase='tumble';motion={t,side,from:kitty,y:tower.length*height};
    hint.textContent=miss?'叮铃！':'哎呀，歪了！';
  }else if(tower.length===0){
    phase='rest';motion={t};
    burstAt(kitty,58);
    [523,659,784,1047].forEach((f,i)=>note(f,f*1.02,.34,i*.105));
    hint.textContent='呼噜呼噜…';
  }else{
    phase='ready';motion=null;
    const delta=nest-kitty;
    hint.textContent=bellLayer?'抽铃铛前，先摸摸小橘':
      rounds[round].dream?'抽完果冻，梦泡会带小橘飞起来':
      Math.abs(delta)>nestReach()?(delta>0?'往右慢拖，带猫回窝':'往左慢拖，带猫回窝'):
      tower.length===1?'对准了，快速抽走最后一层':'快抽不偏，慢拖带猫移动';
  }
}
function finish(win) {
  outcome=win?'win':'lose';phase='done';
  const last=round===rounds.length-1;
  result.querySelector('h2').textContent=win?(last?'六个好梦，都守住啦！':'呼，睡得好香…'):'喵？谁晃我的床！';
  result.querySelector('p').textContent=win?(last?'小橘送了你一串呼噜声。':'小橘已经在窝里做梦啦。'):miss||'慢拖能移动小橘，快抽让它直直落下。';
  $('next').textContent=win?(last?'再玩一轮':'下一关'):'再试一次';
  document.querySelector('footer').hidden=true;
  result.hidden=false;
}

function animate(t) {
  let age=t-(motion?.t??t);
  if(phase==='return' && age>=200){drag=motion=null;phase='ready'}
  if(phase==='fall'){
    if(!motion.landed && !motion.lift && age>=270){
      motion.landed=true;
      note(275,95,.17);
    }
    if(age>=510){
      motion.item.block.visible=false;
      if(motion.lift){
        phase='float';motion={t,from:kitty};
        hint.textContent='飘到窝上方时，点击梦泡';
      }else settle(t);
      age=0;
    }
  }
  if(phase==='pop' && age>=440){
    settle(t);
    if(phase==='tumble')miss='等梦泡飘到猫窝正上方，再点一下。';
    age=0;
  }
  if(phase==='tumble' && age>=510){
    note(680,370,.32);note(420,240,.26,.2);
    finish(false);
  }
  if(phase==='rest' && age>=600)finish(true);

  const seconds=t*.001;
  const back=phase==='return'?(1-age/200)**2:1;
  const dx=(drag?.dx??0)*back, shift=(drag?.carry??0)*back;
  const falling=phase==='fall';
  let drop=0,bounce=0;
  if(falling) {
    const {item,sign}=motion;
    const u=clamp(age/245,0,1);
    item.block.position.x=item.x+sign*u*475;
    item.block.rotation.z=-sign*u*.46;
    item.block.scale.set(item.w/220*(1+.23*Math.sin(Math.PI*u)),1-.2*Math.sin(Math.PI*u),1);
    item.shade.visible=false;
    drop=height*(1-clamp((age-60)/210,0,1)**2);
    const after=Math.max(0,age-270);
    bounce=Math.sin(after*Math.PI/120)*Math.exp(-after/105);
    drop-=bounce*15;
  }
  const floating=phase==='float';
  const rising=falling&&motion.lift;
  bubble.visible=floating||rising;
  if(rising){
    const u=age/510;
    drop=height+145*u*u;
    bubble.scale.setScalar(Math.min(1,u*2));
  }else if(floating){
    const u=age*.001;
    const drift=round===5?2.2:1.55;
    kitty=motion.from*Math.max(0,1-u*2)+65*Math.sin(u*drift)*Math.min(1,u*2);
    drop=205+15*Math.sin(3*u);
    bubble.scale.setScalar(1);
    hint.textContent=Math.abs(kitty-nest)<nestReach()?'对准啦，戳破梦泡！':'飘到窝上方时，点击梦泡';
  }else if(phase==='pop'){
    drop=motion.y*(1-(age/440)**2);
  }
  bubble.position.set(kitty,drop+67,23);
  const catX=kitty+shift;
  const opening=clamp((t-started)/620,0,1);
  const wave=Math.sin(opening*Math.PI*2)*(1-opening);
  tower.forEach((item,i)=>{
    const {block,shade,w,x}=item;
    const over=drag && i>drag.k, held=drag && i===drag.k;
    const follow=falling && i>=motion.k;
    const amount=held?clamp(Math.abs(dx)/75,0,1):0;
    const jiggle=falling?bounce*.13:wave*.047;
    block.position.set(x+(held?dx:over?shift:0),height*(i+.5)+(follow?drop:0),0);
    block.scale.set(w/220*(1+amount*.09+jiggle),1-amount*.08-jiggle,1);
    block.rotation.z=over?shift*.00054:follow?-.028*motion.sign*bounce:0;
    shade.visible=i<tower.length-1 && !held;
    if(shade.visible)shade.position.x=(tower[i+1].x-block.position.x+(drag&&i+1>drag.k?shift:0)+(drag&&i+1===drag.k?dx:0))/block.scale.x;
  });

  bell.visible=!!bellLayer;
  if(bellLayer){
    const {block,w}=bellLayer;
    bell.position.set(block.position.x+w*.32,block.position.y,85);
    bell.rotation.z=calmed?0:Math.sin(4*seconds)*.16;
    bell.scale.setScalar(calmed ? .68 : 1);
  }
  const upset=phase==='tumble'||outcome==='lose';
  const pet=clamp((t-patTime)/780,0,1);
  const sleepy=phase==='rest'||outcome==='win';
  const breath=Math.sin(2.5*seconds);
  let y=height*tower.length+drop+(sleepy?7:0), x=catX;
  cat.rotation.z=shift*-.0017+wave*.063+(falling?motion.sign*bounce*.19:0);
  if(upset){
    const u=clamp(age/510,0,1);
    const {side,from}=motion;
    x=from+(side*65-from)*Math.sin(u*Math.PI/2);
    y=motion.y*(1-u*u)-9*u+35*Math.sin(Math.PI*u);
    cat.rotation.z=-side*(.35*Math.sin(Math.PI*u)+.05*u);
    cat.position.z=190*u;
    for(let i=0;i<tower.length;i++){
      const {block,w}=tower[i];
      block.rotation.z=side*u*(i%2?1:-1);
      block.scale.setScalar(w/220*(1-u));
      block.visible=u<1;
    }
  }else cat.position.z=0;
  cat.position.x=x;cat.position.y=y;
  const squash=bounce*.16+wave*.048;
  cat.scale.set(1+squash*.6,1-squash,1);
  body.scale.y=53+breath*2.3;
  head.position.y=61+breath*1.4+6*Math.sin(pet*Math.PI)+(upset?8:0);
  head.rotation.y=.05+Math.sin(pet*Math.PI)*.14;
  ears[1].rotation.z=-.56-.3*Math.sin(pet*Math.PI*4)*(1-pet);
  head.rotation.z=-.047+.023*breath+.13*Math.sin(pet*Math.PI)+(upset?.16:0);
  tail.rotation.z=.13*Math.sin(seconds*1.8)+.2*Math.sin(seconds*7)*Math.sin(pet*Math.PI)+clamp((x-62)/34,0,1)*1.22;
  paws[0].rotation.z=.14*Math.sin(seconds*2.1);
  eyes.awake.visible=upset;
  eyes.happy.visible=!upset && pet<1;
  eyes.sleep.visible=!upset && pet===1;
  smile.visible=!upset;
  catShade.position.set(catX,tower.length*height+1.6+(falling && motion.k<tower.length?drop:0),0);
  catShade.visible=!upset && !!tower.length && !(drag && drag.k===tower.length-1);
  sleep.hidden=upset||pet<1;
  sleep.style.left=clamp((x+273)/4.2,4,84)+'%';
  sleep.style.top=(projectY(y+114)/8.2)+'%';
  const f=clamp((t-sparkTime)/840,0,1);
  for(let i=0;i<stars.length;i++) {
    const s=stars[i];
    s.visible=f<1;
    if(!s.visible)continue;
    const b=s.userData;
    s.position.set(b.x+b.dx*Math.sqrt(f),b.y+b.dy*f-32*f*f,140);
    s.rotation.z=i+f*4;
    s.scale.setScalar((5+i%3*3)*Math.sin(Math.PI*f));
  }
  renderer.render(scene,camera);
  requestAnimationFrame(animate);
}
start(0);
requestAnimationFrame(animate);
