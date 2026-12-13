'use strict';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
ctx.scale(2, 2);
const dialog = document.querySelector('dialog');
const cols = 7, rows = 8, size = 60, inset = 6;
const colors = [
  ['#ffb2c9', '#ff729c', '#e34279', '#bd326b'],
  ['#fff59a', '#ffcf42', '#fa9d21', '#db7524'],
  ['#9cffe1', '#47e4b2', '#14bf99', '#009482'],
  ['#d4c0ff', '#ac8bff', '#8960df', '#6d48b4']
];

// Paint the candy and its face once, then animate the cached sprite.
function jelly(type, blink) {
  const image = document.createElement('canvas');
  image.width = image.height = 120;
  const pen = image.getContext('2d');
  pen.scale(2, 2);
  const [light, mid, dark, base] = colors[type];
  function oval(x,y,w,h,fill,angle=0) {
    pen.fillStyle = fill;
    pen.beginPath();
    pen.ellipse(x,y,w,h,angle,0,Math.PI*2);
    pen.fill();
  }
  function box(x,y,w,h,r,fill) {
    pen.fillStyle = fill;
    pen.beginPath();
    pen.roundRect(x,y,w,h,r);
    pen.fill();
  }
  const tint = pen.createLinearGradient(0,4,0,52);
  tint.addColorStop(0,light);
  tint.addColorStop(.6,mid);
  tint.addColorStop(1,dark);
  box(3,8,54,51,16,'#143b6c80');
  box(3,5,54,52,16,base);
  box(3,3,54,51,16,tint);
  box(6,5,48,44,14,'#ffffff24');
  box(8,6,44,15,10,'#ffffff35');
  oval(15,12,6,3,'#fffffff0',-.48);
  oval(24,9,2,1.6,'#ffffffbb');
  oval(46,44,5,2,'#ffffff50',-.5);
  const ink = '#482f51';
  for (const x of [19,41]) {
    oval(x===19?14:46,35,4.3,2.5,'#ff5e8080');
    oval(x,29,3.1,blink?1:4,ink);
    if (!blink) oval(x-.6,27.6,1,1,'white');
  }
  pen.lineWidth = 2.2;
  pen.lineCap = 'round';
  pen.strokeStyle = ink;
  if (type===0) {
    pen.fillStyle = ink;
    pen.fill(new Path2D('M25 31H35Q30 45 25 31'));
  } else if (type===1) {
    oval(30,33,4,3,'#f57c27');
  } else {
    pen.stroke(new Path2D(type===2?'M26 32Q30 37 34 32':'M24 32Q27 37 30 32Q33 37 36 32'));
  }
  return image;
}
const sprites = colors.map((_,i) => [jelly(i,false),jelly(i,true)]);

let cells, level, score, goal, moves, burst, frame;
let audio, sound = true;
function unlockSound() {
  if (!sound || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
}
function chirp(frequency, delay=0) {
  if (!audio || !sound) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator(), volume = audio.createGain();
  osc.frequency.setValueAtTime(frequency*.6,start);
  osc.frequency.exponentialRampToValueAtTime(frequency*1.4,start+.065);
  volume.gain.setValueAtTime(.001,start);
  volume.gain.exponentialRampToValueAtTime(.085,start+.008);
  volume.gain.exponentialRampToValueAtTime(.001,start+.14);
  osc.connect(volume).connect(audio.destination);
  osc.start(start);
  osc.stop(start+.15);
}
$('sound').onclick = () => {
  sound = !sound;
  $('sound').setAttribute('aria-pressed',sound);
  unlockSound();
  chirp(660);
};

function hud() {
  $('level').textContent = '第 ' + level + ' 关';
  $('score').textContent = score;
  $('goal').textContent = '/ ' + goal;
  $('bar').style.width = Math.min(100,score/goal*100) + '%';
  $('moves').textContent = moves;
}
const randomType = () => Math.floor(Math.random()*colors.length);
function start(n) {
  cancelAnimationFrame(frame);
  level = n;
  moves = 12;
  goal = Math.min(4200,1500 + (level-1)*300);
  score = 0;
  burst = null;
  // The opening puzzle has a guaranteed cluster large enough for a blast.
  const first = ['0012233','0100213','2113032','3211130','0021132','2300221','2331001','1103322'].join('');
  cells = Array.from({length:cols*rows},(_,i)=>({
    type: level===1 ? Number(first[i]) : randomType(), drop:0
  }));
  hud();
  draw(performance.now());
}

function neighbors(i) {
  const list = [];
  if (i%cols>0) list.push(i-1);
  if (i%cols<cols-1) list.push(i+1);
  if (i>=cols) list.push(i-cols);
  if (i<cells.length-cols) list.push(i+cols);
  return list;
}
function groupAt(index) {
  const group = new Set([index]);
  for (const i of group) {
    for (const j of neighbors(i)) {
      if (cells[j].type===cells[index].type) group.add(j);
    }
  }
  return group;
}
function refill(removed) {
  for (let x=0; x<cols; x++) {
    let gaps = 0;
    for (let y=rows-1; y>=0; y--) {
      const i = y*cols+x;
      if (removed.has(i)) gaps++;
      else cells[i+gaps*cols] = {type:cells[i].type,drop:gaps};
    }
    for (let y=0; y<gaps; y++) cells[y*cols+x] = {type:randomType(),drop:gaps};
  }
}
const centerX = i => inset + (i%cols+.5)*size;
const centerY = i => inset + (Math.floor(i/cols)+.5)*size;

function pop(index) {
  const group = groupAt(index);
  const removed = new Set(group);
  const blast = group.size>=6;
  if (blast) {
    for (const i of group) {
      const x = i%cols, y = Math.floor(i/cols);
      for (let row=Math.max(0,y-1); row<=Math.min(rows-1,y+1); row++) {
        for (let col=Math.max(0,x-1); col<=Math.min(cols-1,x+1); col++) {
          removed.add(row*cols+col);
        }
      }
    }
  }
  const points = 10*group.size**2 + 15*(removed.size-group.size);
  score += points;
  moves--;
  hud();
  const particles = [];
  for (const i of removed) {
    for (let n=0; n<7; n++) {
      const angle = (n+Math.random())*Math.PI*2/7;
      const speed = 25+Math.random()*52;
      particles.push({x:centerX(i),y:centerY(i),vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        color:n%3===0?'white':colors[cells[i].type][1]});
    }
  }
  burst = {time:performance.now(),x:centerX(index),y:centerY(index),points,blast,particles};
  refill(removed);
  for (let n=0; n<Math.min(group.size,7); n++) chirp(380*2**(n/9),n*.033);
}

function draw(now) {
  ctx.clearRect(0,0,432,492);
  const age = burst ? Math.max(0,now-burst.time) : Infinity;
  cells.forEach(({type,drop},i)=>{
    const t = drop ? Math.min(1,Math.max(0,(age-45)/(155+drop*16))) : 1;
    const y = centerY(i)-drop*size*(1-t*t);
    const squash = drop && t===1 ? Math.sin(Math.PI*Math.min(1,(age-200-drop*16)/95))*.12 : 0;
    const blink = (now+1731*i)%4100<108;
    ctx.drawImage(sprites[type][+blink],centerX(i)-30-15*squash,y-30+60*squash,60+30*squash,60-60*squash);
  });
  if (age<620) {
    const {x,y,points,blast,particles} = burst;
    ctx.save();
    const t = Math.min(1,age/380);
    if (t<1) {
      ctx.globalAlpha = 1-t*t;
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x+p.vx*t,p.y+p.vy*t+32*t*t,6*(1-t),0,Math.PI*2);
        ctx.fill();
      }
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 5*(1-t);
      ctx.beginPath();
      ctx.arc(x,y,15+(blast?118:40)*t,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1,(620-age)/180);
    ctx.font = '900 '+(blast?38:31)+'px Microsoft YaHei, sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#523465';
    ctx.fillStyle = blast?'#ffed59':'white';
    ctx.textAlign = 'center';
    const label = (blast?'爆!  ':'')+'+'+points;
    const width = ctx.measureText(label).width/2+10;
    const tx = Math.max(width,Math.min(432-width,x));
    const ty = Math.max(75,y)-age*.055;
    ctx.strokeText(label,tx,ty);
    ctx.fillText(label,tx,ty);
    ctx.restore();
  } else if (burst) {
    burst = null;
    if (score>=goal || !moves) finish();
  }
  frame = requestAnimationFrame(draw);
}

canvas.addEventListener('pointerdown', event=>{
  if (event.button!==0 || !event.isPrimary || moves===0 || score>=goal || dialog.open) return;
  if (burst && performance.now()-burst.time<330) return;
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX-rect.left)*432/rect.width-inset)/size);
  const y = Math.floor(((event.clientY-rect.top)*492/rect.height-inset)/size);
  if (x<0 || y<0 || x>=cols || y>=rows) return;
  unlockSound();
  pop(y*cols+x);
});

function promptRound(title,description,action,next,canCancel) {
  $('title').textContent = title;
  $('result').textContent = description;
  $('cancel').hidden = !canCancel;
  $('again').textContent = action;
  $('again').onclick = () => { dialog.close(); start(next); };
  dialog.showModal();
}
function finish() {
  const won = score>=goal;
  if (won) [520,660,784,1040].forEach((tone,i)=>chirp(tone,i*.08));
  promptRound(won?'过关啦！':'步数用完啦', '本关得分 '+score+' / '+goal,
    won?'下一关':'再来一次',won?level+1:level,false);
}
$('reset').onclick = () => {
  if (moves && score<goal) promptRound('重玩本关？','本关得分和步数将重置','重新开始',level,true);
};
$('cancel').onclick = () => dialog.close();
dialog.oncancel = event => { if ($('cancel').hidden) event.preventDefault(); };
start(1);
