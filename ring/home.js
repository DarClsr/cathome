'use strict';
// Small homecoming moments use the same baked sprite atlas as the playable cats.
function createCatHome() {
  let seen=0,completeAt=null;
  const farm=typeof createFarm3D==='function';
  // Two windows, two roof perches and twelve garden spots.
  const garden=[[164,197,6],[268,198,2],[75,206,0],[356,206,0],
    [43,203,6],[389,204,2],[106,207,7],[326,206,1],[139,206,0],
    [294,206,0],[19,207,7],[414,209,1]];
  function reset(){seen=0;completeAt=null;}
  function draw(ctx,image,project,clock,arrivedCats,look,total,landmark) {
    const cats=arrivedCats||[];
    if(cats.length<seen)reset();
    if(cats.length!==seen){seen=cats.length;}
    if(!cats.length||!image||!image.complete||!image.naturalWidth)return;
    if(total>0&&cats.length>=total&&completeAt===null)completeAt=clock;
    const door=project(216,183,0);
    // Upper architecture rotates about the door, keeping feet on the roof/window.
    const angle=(look||0)*Math.PI/35;
    function architecture(x,y){return {x:door.x+(x-216)*Math.cos(angle),
      y:door.y+y-183+(x-216)*Math.sin(angle)*.5};}
    function sprite(cat,x,y,size,frame,direction,squash) {
      const row=((cat.coat||0)*8+(direction||0))*3+1+Math.round(look||0);
      ctx.save();ctx.translate(x,y);ctx.scale(1+(squash||0),1-(squash||0));
      const width=84*size;
      ctx.drawImage(image,frame*84,row*84,84,84,-width/2,-62*size,width,width);
      ctx.restore();
    }
    function shadow(x,y,r){
      ctx.fillStyle='rgba(71,69,40,.16)';ctx.fillRect(x-r,y,r*2,2);
    }
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(farm && landmark) {
      for(let i=0;i<Math.min(cats.length,garden.length+4);i++){
        const cat=cats[i],age=clock-cat.homeAt;
        const bounce=Math.sin(Math.min(1,age/.38)*Math.PI)*5;
        const cheer=completeAt===null?0:clock-completeAt-i*.06;
        const hop=cheer>0&&cheer<1.8?Math.max(0,Math.sin(cheer*9))*7:0;
        const phase=clock*2.5+i;
        if(i===0||i===6){
          const p=landmark(project,i===0?20:51,58,12);
          ctx.save();ctx.beginPath();ctx.rect(p.x-10,p.y-19,20,20);ctx.clip();
          sprite(cat,p.x,p.y+8-bounce-hop*.5+Math.sin(phase)*1.4,.47,0,0,0);
          ctx.restore();
          continue;
        }
        const roof=i===1||i===15;
        const slot=garden[i<6?i-2:i-3];
        const p=roof?landmark(project,i===1?19:53,43,43):project(slot[0],slot[1]);
        const direction=roof?(i===1?6:2):slot[2];
        shadow(p.x,p.y,9);
        if(i===2){
          const ball=project(180+Math.sin(phase)*5,199);
          ctx.fillStyle='#ae5446';ctx.fillRect(ball.x-4,ball.y-6,8,6);
          ctx.fillStyle='#fa8875';ctx.fillRect(ball.x-3,ball.y-8,6,7);
          ctx.fillStyle='#ffe5b0';ctx.fillRect(ball.x-2,ball.y-6,4,2);
          p.x+=Math.sin(phase)*3;
        }
        const row=(cat.coat*8+direction)*3+1+Math.round(look);
        drawIdleCat(ctx,image,row,p.x,p.y-hop-bounce,.231,cat.i,clock,.03*Math.sin(phase));
      }
      return ctx.restore();
    }
    if(completeAt!==null) {
      const age=clock-completeAt;
      const count=Math.min(6,cats.length);
      for(let i=0;i<count;i++) {
        const x=158+i*23,y=203+(i%2)*7;
        const p=project(x,y,0),hop=Math.max(0,Math.sin(age*4+i*.85))*5;
        shadow(p.x,p.y,8);
        sprite(cats[i],p.x,p.y-hop,.49,0,0,-hop*.007);
        if(age<3&&hop>3) {
          ctx.fillStyle=i%2?'#f5ce7a':'#fff0bf';
          ctx.fillRect(p.x-8,p.y-33-hop,2,2);
          ctx.fillRect(p.x+8,p.y-29-hop,2,2);
        }
      }
      ctx.restore();return;
    }
    // First resident peeks over the sill. The window masks the lower body.
    const window=landmark?landmark(project,20,58,12):architecture(184,151);
    ctx.save();ctx.beginPath();ctx.rect(window.x-10,window.y-19,20,22);ctx.clip();
    const peek=Math.sin(clock*.8)*1.1;
    sprite(cats[0],window.x,window.y+9-peek,.47,0,0,Math.sin(clock*1.1)*.012);
    const blink=(clock+cats[0].i*.37)%5.7;
    if(blink>5.53) {
      ctx.fillStyle='#836846';ctx.fillRect(window.x-5,window.y-8-peek,3,1);
      ctx.fillRect(window.x+3,window.y-8-peek,3,1);
    }
    ctx.restore();
    ctx.fillStyle='#e9cea0';ctx.fillRect(window.x-11,window.y+1,22,2);
    if(cats.length>1) {
      const roof=landmark?landmark(project,19,43,43):architecture(186,113);
      shadow(roof.x,roof.y,9);
      sprite(cats[1],roof.x,roof.y+Math.sin(clock*.7)*.5,.48,0,2,Math.sin(clock*.9)*.012);
    }
    // A few residents play beside the entrance, leaving the central approach clear.
    const slots=[[164,195],[266,199],[150,213],[278,215]];
    for(let i=2;i<Math.min(cats.length,6);i++) {
      const slot=slots[i-2],phase=clock*1.1+i;
      const x=slot[0]+Math.sin(phase)*2,y=slot[1];
      const p=project(x,y,0),hop=Math.max(0,Math.sin(clock*2.1+i))*1.8;
      shadow(p.x,p.y,8);
      const frame=Math.sin(phase)>.82?1+Math.floor(clock*5)%16:0;
      sprite(cats[i],p.x,p.y-hop,.47,frame,i%2?1:7,Math.sin(clock*1.3+i)*.016);
      if(i===2) {
        const toy=project(slot[0]+13+Math.sin(phase)*3,slot[1]+2,0);
        ctx.fillStyle='#d98336';ctx.fillRect(toy.x,toy.y-3,4,4);
        ctx.fillStyle='#f6c06a';ctx.fillRect(toy.x,toy.y-3,2,2);
      }
    }
    ctx.restore();
  }
  return {reset:reset,draw:draw};
}
if(typeof module!=='undefined')module.exports=createCatHome;
