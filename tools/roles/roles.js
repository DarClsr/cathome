const cats=[
 ['orange','普通猫','同向带队','前方没有阻挡时，身后紧挨着、朝向相同的猫会跟着出发。'],
 ['round','胖猫','占据 2 × 2 格','胖猫需要两格宽的路。只要其中一排有阻挡，就得先让路。'],
 ['long','长条猫','头尾各占一格','身体沿朝向占两格。要等尾巴也离开交叉口，另一只猫才能走。'],
 ['kitten','小奶猫','钻过窄洞','只有小奶猫能穿过矮洞，普通猫要绕开。'],
 ['sleep','瞌睡猫','先唤醒再出发','第一次轻点把它叫醒，再点一次才会出发。'],
 ['shy','胆小猫','跟着前面的猫走','胆小猫不敢独自上路。让前面紧挨着的同向猫带它走。'],
 ['angry','暴躁猫','被撞后掉头','其他猫撞到它时，它会原地掉头。可以利用这一点改变出口方向。'],
 ['leap','跳跳猫','越过一只普通猫','紧邻的前方有一只普通猫，且下一格为空时，它能跳过去。'],
 ['turn','灵活猫','转向一次','每关可以原地顺时针转向一次，之后沿新方向出发。'],
 ['push','大力猫','推动一只猫','前方的普通猫身后有空格时，大力猫能向前推它一格。'],
 ['mother','猫妈妈','带小奶猫排队','小奶猫会依次踏进妈妈刚刚让出的格子，一起通过出口。'],
 ['twin','双胞胎','两路同时出发','两只系紫色蝴蝶结的猫要一起走。两条路线都畅通时才能出发。']
];
const byId=id=>document.getElementById(id);
const board=byId('board'),demo=byId('demo'),play=byId('play');
const list=byId('list');
const img=(id,cls='')=>'<img class="'+cls+'" src="'+id+'-coats.png" alt="">';
const colors={橘糖:'#f4a55a',银灰:'#afaec4',蜂蜜:'#ffdda2',深灰:'#766981',可可:'#986148',雾蓝:'#90aabd',墨黑:'#514e5c',玫瑰:'#e9b0b0',青瓷:'#92c5b6',奶霜:'#f7ebd4',丁香:'#cbb9df',香草:'#feeacd',奶咖:'#d4b5a2',蜜桃:'#e8b49b',重点色:'#9e7863',三花:'#ee9b55',赤橘:'#e88c4c',灰褐:'#b4aca6',栗棕:'#a35e38',紫灰:'#bb9fc8'};
const selected=cats.map(()=>0);
cats.forEach(([id,name,tag],i)=>{
 const card=document.createElement('button');
 card.className='card';
 let art=img(id);
 if(id==='mother')art+=img('kitten','mini');
 if(id==='twin')art=img(id,'pair').repeat(2);
 card.innerHTML='<div class="art"><i>'+String(i+1).padStart(2,'0')+'</i><span>'+art+'</span></div><strong>'+name+'</strong><small>'+tag+'</small>';
 card.onclick=()=>{start(i);demo.showModal()};
 const pick=document.createElement('div'), options=document.createElement('div');
 pick.className='pick';options.className='swatches';
 const caption=document.createElement('small');
 function choose(j){
  selected[i]=j;
  card.style.setProperty('--coat',100*j/3+'%');
  caption.textContent=swatches[id][j];
  [...options.querySelectorAll('button')].forEach((button,k)=>button.setAttribute('aria-pressed',k===j));
 }
 swatches[id].forEach((shade,j)=>{
  const button=document.createElement('button');
  button.title=shade;button.setAttribute('aria-label',name+' · '+shade);
  button.style.setProperty('--color',colors[shade]);
  button.onclick=()=>choose(j);
  options.append(button);
 });
 options.append(caption);choose(0);pick.append(card,options);list.append(pick);
});
let current,steps,index;
function start(i){
 current=i;
 const [id,name,tag,rule]=cats[i];
 byId('title').textContent=name+' · '+tag;
 byId('rule').textContent=rule;
 board.replaceChildren();index=0;steps=[];
 for(let k=0;k<24;k++)board.append(Object.assign(document.createElement('div'),{className:'cell'}));
 function route(x,y,w,h=1){
  for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)board.children[b*6+a].classList.add('path');
 }
 function piece(kind,x,y,arrow='←',w=1,h=1){
  const el=document.createElement('div');
  const wall=kind==='wall'||kind==='hole';
  el.className='piece'+(kind===id?' focus':'')+(wall?' wall':'');
  el.style.width=w*100/6+'%';el.style.height=h*25+'%';
  el.innerHTML=wall?(kind==='hole'?'<strong>窄洞</strong>':''):img(kind)+'<b>'+arrow+'</b>';
  if(wall)el.style.margin='0';
  if(!wall){
   if(kind===id)el.style.setProperty('--coat',100*selected[i]/3+'%');
   el.firstChild.style.width=kind==='kitten'?'66%':w===2&&h===1?'83%':'100%';
   if(arrow==='→')el.firstChild.style.transform='scaleX(-1)';
  }
  const move=(a,b)=>{el.style.left=a*100/6+'%';el.style.top=b*25+'%'};
  move(x,y);board.append(el);
  return {el,move};
 }
 const step=(label,note,action)=>steps.push({label,note,action});
 const lead=(x,y)=>piece('orange',x,y);
 const block=(x,y)=>piece('wall',x,y);
 const exit=(p,y)=>p.move(-2,y);
 let a,b,c;
 switch(id){
 case 'orange':
 case 'shy':
  route(0,2,5);a=lead(2,2);b=piece(id,3,2);c=piece('orange',4,2,id==='shy'?'↑':'←');
  if(id==='shy')step('点胆小猫','它留在原地，等前面的猫带路。',()=>b.el.animate([{translate:'-5px'},{translate:'5px'},{translate:'0'}],250));
  step('点队首橘猫',id==='shy'?'胆小猫跟着出发，后面朝上的猫留在原地。':'三只猫同向相邻，一次点击就能带走整队。',()=>{
   [a,b,...(id==='shy'?[]:[c])].forEach((p,j)=>p.move(-4+j,2));
  });break;
 case 'round':
  route(0,1,5,2);a=piece(id,3,1,'←',2,2);b=piece('orange',1,2,'↓');
  step('让橘猫先走','上下两排都空了，胖猫可以通过。',()=>b.move(1,5));
  step('放行胖猫','胖猫从两格宽的出口离开。',()=>exit(a,1));break;
 case 'long':
  route(0,1,5);route(3,0,1,4);a=piece(id,3,1,'←',2);b=piece('orange',3,3,'↑');
  step('前进一格','头已离开交叉口，尾巴还挡着橘猫。',()=>a.move(2,1));
  step('让尾巴通过','交叉口已空出来。',()=>exit(a,1));
  step('放行橘猫','橘猫可以向上出发了。',()=>b.move(3,-2));break;
 case 'kitten':
  route(0,2,5);for(let r=0;r<4;r++)piece(r===2?'hole':'wall',2,r);
  a=piece(id,4,2);
  step('钻进窄洞','小奶猫钻进了墙上的小洞。',()=>{a.move(2,2);a.el.style.opacity=.25});
  step('穿过墙壁','它从另一边钻出来了。',()=>{a.el.style.opacity=1;a.move(1,2)});
  step('回家','小奶猫安全离开。',()=>exit(a,2));break;
 case 'sleep':
  route(0,2,5);a=piece(id,4,2,'Zzz');
  step('叫醒它','它睁开眼睛了，位置没有变。',()=>{a.el.firstChild.src='awake-coats.png';a.el.lastChild.textContent='←'});
  step('再次轻点','醒来的猫沿箭头离开。',()=>exit(a,2));break;
 case 'angry':
  a=piece(id,2,1,'←');b=piece('orange',2,3,'↑');block(0,1);route(2,1,4);
  step('让橘猫碰它','暴躁猫被碰到，转身朝右。',()=>{
   b.el.animate([{top:'75%'},{top:'38%'},{top:'75%'}],450);
   a.el.firstChild.style.transform='scaleX(-1)';a.el.lastChild.textContent='→';
  });
  step('向右出发','暴躁猫从右边离开，橘猫的路也通了。',()=>a.move(7,1));break;
 case 'leap':
  route(0,2,5);lead(3,2);a=piece(id,4,2);
  step('跳过橘猫','它落在橘猫前面的空格，橘猫没有移动。',()=>{
   a.el.animate([{translate:'0'},{translate:'0 -110%'},{translate:'0'}],430);a.move(2,2);
  });
  step('继续前进','跳跳猫离开棋盘。',()=>exit(a,2));break;
 case 'turn':
  block(2,2);a=piece(id,3,2);route(3,0,1,3);
  step('顺时针转向','箭头从左变成上，本关的转向次数已用完。',()=>a.el.lastChild.textContent='↑');
  step('向上出发','灵活猫避开障碍，从上方离开。',()=>a.move(3,-2));break;
 case 'push':
  a=piece(id,4,2);b=piece('orange',3,2,'↑');block(3,1);route(2,0,1,3);
  step('向左推一格','橘猫离开障碍物下方，可以向上走了。',()=>{a.move(3,2);b.move(2,2)});
  step('放行橘猫','橘猫向上离开，大力猫的路也通了。',()=>b.move(2,-2));break;
 case 'mother':
  route(0,2,6);a=piece(id,3,2);b=piece('kitten',4,2);c=piece('kitten',5,2);
  step('让妈妈带队','小奶猫依次进入前一只猫腾出的格子。',()=>[a,b,c].forEach((p,j)=>p.move(j+1,2)));
  step('全家回家','妈妈和两只小奶猫一起离开。',()=>[a,b,c].forEach((p,j)=>p.move(j-4,2)));break;
 case 'twin':
  route(0,0,5);route(0,3,5);a=piece(id,4,0);b=piece(id,4,3);c=piece('orange',2,3,'↓');
  step('点上面的猫','下面的路线被挡住，两只都在等。',()=>c.el.animate([{opacity:1},{opacity:.1},{opacity:1}],550));
  step('先让橘猫走','两条路线都畅通了。',()=>c.move(2,5));
  step('点任意一只','双胞胎同时出发。',()=>{exit(a,0);exit(b,3)});break;
 }
 byId('note').textContent='观察橙框和箭头，再试试下方的操作。';
 play.textContent=steps[0].label;
}
play.onclick=()=>{
 if(index===steps.length){start(current);return}
 const s=steps[index++];s.action();byId('note').textContent=s.note;
 play.textContent=steps[index]?.label||'再试一次';
};
byId('reset').onclick=()=>start(current);
byId('closeDemo').onclick=()=>demo.close();
