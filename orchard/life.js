'use strict';
const orchardLife=(()=>{
  function painter(ctx,world){
    function poly(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach((p,i)=>{const q=world(p[0],p[1],p[2]||0);if(i)ctx.lineTo(Math.round(q.x),Math.round(q.y));else ctx.moveTo(Math.round(q.x),Math.round(q.y));});ctx.closePath();ctx.fill();}
    function box(x,y,w,d,h,color,side='#8e5937',top='#ffe1a0',z=0){
      poly([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],top);
      poly([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],color);
      poly([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],side);
    }
    function pixel(x,y,z,w,h,color){const p=world(x,y,z);ctx.fillStyle=color;ctx.fillRect(Math.round(p.x-w/2),Math.round(p.y-h),w,h);}
    function shadow(x,y,w){const p=world(x,y);ctx.fillStyle='#355e342c';ctx.beginPath();ctx.ellipse(p.x+5,p.y+3,w,w*.22,0,0,Math.PI*2);ctx.fill();}
    function leaf(x,y,z,r){
      const p=world(x,y,z);
      const colors=['#326d43','#438748','#65a348','#8bc24e'];
      for(let layer=0;layer<4;layer++){
        const radius=r-layer*1.7,cx=p.x-layer*.8,cy=p.y-r*.42-layer*2;
        ctx.fillStyle=colors[layer];
        for(let row=-Math.floor(radius*.72);row<radius*.55;row+=2){
          const half=Math.floor(radius*Math.sqrt(Math.max(0,1-row*row/(radius*.78*radius*.78)))/2)*2;
          if(half>0)ctx.fillRect(Math.round(cx-half),Math.round(cy+row),half*2,2);
        }
      }
      for(let k=0;k<5;k++)pixel(x-r*.55+(k*7)%(r*1.1),y,z+r*.45+(k%2)*3,3,2,k%2?'#bcd970':'#9acc59');
    }
    function orange(x,y,z){pixel(x,y,z,7,6,'#bb681e');pixel(x,y,z+2,7,5,'#f6a32d');pixel(x-1,y,z+4,3,2,'#ffe17b');pixel(x+1,y,z+7,3,2,'#527944');}
    function flower(x,y,color,z=0){pixel(x,y,z,2,9,'#4a8848');pixel(x-2,y,z+4,4,2,'#649d4c');pixel(x,y,z+9,7,3,color);pixel(x,y,z+7,3,7,color);pixel(x,y,z+10,2,2,'#ffd75a');}
    function bush(x,y,r){shadow(x,y,r);leaf(x,y,5,r);leaf(x-r*.6,y+2,3,r*.63);leaf(x+r*.65,y+2,3,r*.65);}
    function crate(x,y,z=0){box(x,y,23,15,18,'#b47c48','#8c5b36','#e9bc7d',z);for(let k=0;k<3;k++)box(x+1,y+15,21,1,2,'#d3a169','#9c6b3e','#e6b777',z+3+k*5);box(x+2,y+15,3,1,18,'#edc58d','#9c6b3e','#e6b777',z);box(x+18,y+15,3,1,18,'#edc58d','#9c6b3e','#e6b777',z);for(let k=0;k<5;k++)orange(x+4+(k%3)*7,y+4+Math.floor(k/3)*6,z+18);}
    function rock(x,y,r){shadow(x,y,r);poly([[x-r,y,0],[x-r*.7,y-5,7],[x+r*.25,y-6,11],[x+r,y,3],[x+r*.5,y+4,0]],'#a3b1a1');poly([[x-r*.7,y-5,7],[x+r*.25,y-6,11],[x+r*.5,y-1,8],[x-r*.3,y,7]],'#d4d7b9');}
    function reed(x,y){for(let k=0;k<4;k++){pixel(x+k*3,y,0,2,17+k*3,'#568c57');pixel(x+k*3,y,18+k*3,3,7,k%2?'#c8b773':'#9c8152');}}
    function fence(x,y){for(let k=0;k<3;k++){box(x+k*15,y,4,5,28,'#d4ad78','#a0754e','#f8dfaa');}box(x,y+5,34,2,4,'#e0bf89','#a0754e','#f5dba1',9);box(x,y+5,34,2,4,'#e0bf89','#a0754e','#f5dba1',21);}
    return {box,pixel,shadow,leaf,orange,flower,bush,crate,rock,reed,fence,poly};
  }
  function back(ctx,world,time){
    const p=painter(ctx,(x,y,z)=>world(x<65?x+27:x>370?x-29:x,y,z));
    for(const [x,y,r] of [[-9,260,25],[8,350,17],[-6,375,22],[441,250,26],[431,330,21],[450,389,29],[-8,500,22],[442,510,24]])p.bush(x,y,r);
    p.shadow(410,362,29);p.box(407,340,6,6,29,'#a87440','#7b5736','#dca665');p.leaf(409,343,39,25);p.leaf(395,350,32,17);p.leaf(426,348,32,17);p.orange(396,350,37);p.orange(418,342,45);p.orange(430,350,31);
    p.crate(388,373);p.crate(414,388);p.orange(382,397,0);p.orange(410,405,0);
    p.box(5,462,29,19,12,'#b78455','#90613f','#e6bf87');for(let i=0;i<6;i++)p.flower(9+i*4,470+i%2*4,['#fff0c5','#f7b9ac','#d9c2e7'][i%3],12);
    p.box(29,453,4,5,30,'#ad7f4a','#805e37','#e5bd80');p.box(19,449,25,3,14,'#edcf95','#b18a57','#fff0c4',22);p.pixel(29,451,28,12,2,'#9c7548');p.crate(3,497);p.crate(20,514);p.crate(3,497,19);
    for(const [x,y,r] of [[40,596,10],[124,601,7],[397,596,11],[429,605,8]])p.rock(x,y,r);
    for(const [x,y] of [[25,602],[57,608],[137,610],[387,606],[421,612]])p.reed(x,y);
    p.box(91,591,17,12,13,'#a37c4c','#775f3e','#debd83');p.pixel(99,596,14,9,2,'#b78e5c');
    for(const [x,y] of [[74,598],[117,592],[405,588]]){p.flower(x,y,'#fff2ca');p.flower(x+6,y+4,'#e8c6dd');}
    // Low, irregular planting islands keep the paths open while softening the lawn.
    function island(x,y,r){
      for(let j=0;j<4;j++){
        ctx.fillStyle=['#79ae5940','#8abb5b55','#a0c86166','#b4d47455'][j];
        for(let v=-r*.35;v<r*.35;v+=3){
          const w=Math.sqrt(Math.max(0,1-v*v/(r*.4*r*.4)))*(r-j*3);
          const q=world(x-w,y+v);ctx.fillRect(Math.round(q.x),Math.round(q.y),Math.max(1,w*2),3);
        }
      }
      for(let k=0;k<15;k++){
        const gx=x-r*.8+(k*17)%(r*1.6),gy=y-r*.22+(k*11)%(r*.5);
        p.pixel(gx,gy,0,2,3+k%4,k%3?'#6f9f4d':'#95bb59');
        if(k%4===0)p.pixel(gx+2,gy,1,3,2,'#d5d9ab');
      }
    }
    for(const [x,y,r] of [[151,327,24],[254,465,27],[57,348,21],[361,502,26],[166,574,24],[347,270,20]])island(x,y,r);
    for(const [x,y] of [[145,325],[260,460],[59,350],[349,504]]){
      for(let i=0;i<7;i++)p.flower(x-12+(i*13)%29,y-4+(i*7)%13,['#fff4d3','#f5b2b6','#dfc3e6','#ffe292'][i%4]);
      p.rock(x+16,y+9,4);p.leaf(x-17,y+8,2,7);
    }
    // A small diagonal picnic, tucked between the cats and the paths.
    const cloth=(u,v,z=1)=>[221+u*.94-v*.32,329+u*.18+v*.72,z];
    p.poly([cloth(-33,-18,0),cloth(34,-18,0),cloth(34,19,0),cloth(-33,19,0)],'#526f4038');
    p.poly([cloth(-32,-18),cloth(32,-18),cloth(32,18),cloth(-32,18)],'#fff1d8');
    for(let row=0;row<6;row++)for(let col=0;col<10;col++)if((row+col)%2===0){
      const u=-30+col*6,v=-16+row*5;
      p.poly([cloth(u,v,2),cloth(u+6,v,2),cloth(u+6,v+5,2),cloth(u,v+5,2)],'#e9a7a4');
    }
    p.shadow(256,346,12);p.box(250,339,17,12,8,'#bc8c53','#987143','#ebca90');
    for(let i=0;i<5;i++)p.orange(253+i%3*5,341+Math.floor(i/3)*4,10);

    // Slow, separated flights leave the central paths quiet.
    for(let i=0;i<2;i++){
      const phase=(time+i*8)%19;
      const x=i?374:49,y=i?451:383;
      const moving=phase<5,travel=moving?Math.sin(phase/5*Math.PI):0;
      const point=world(x+travel*(i?-30:35),y-travel*28,14+travel*6);
      const wing=1+Math.round(Math.abs(Math.sin(time*7+i))*3);
      ctx.fillStyle=i?'#f0a06d':'#fff1a6';ctx.fillRect(Math.round(point.x-wing-1),Math.round(point.y-2),wing,4);ctx.fillRect(Math.round(point.x+1),Math.round(point.y-2),wing,4);ctx.fillStyle='#815e48';ctx.fillRect(Math.round(point.x),Math.round(point.y-2),1,5);
    }
    const bird=(time%29)/7;if(bird<1){const q=world(-30+bird*500,80+bird*35,0);ctx.strokeStyle='#668f8366';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(q.x-7,q.y);ctx.lineTo(q.x-2,q.y-2);ctx.lineTo(q.x,q.y);ctx.lineTo(q.x+3,q.y-2);ctx.lineTo(q.x+8,q.y);ctx.stroke();}
  }
  function front(ctx,world){
    const p=painter(ctx,world);
    p.fence(20,736);p.fence(368,746);
    for(const [x,y,r] of [[-6,712,26],[15,755,24],[45,781,26],[424,704,22],[438,762,31],[388,793,24]])p.bush(x,y,r);
    for(let i=0;i<22;i++){
      const right=i>10,x=right?370+(i*17)%66:3+(i*13)%64,y=704+(i*19)%83;
      p.flower(x,y,['#fff3cd','#f7b5ad','#d9c0e8','#f8df81'][i%4]);
    }
    for(const [x,y] of [[61,740],[30,699],[391,730],[414,786]])p.orange(x,y,1);
    p.rock(67,784,9);p.rock(365,778,8);
    for(const [x,y,r,z] of [[-5,775,42,48],[27,790,32,40],[69,801,24,23],[437,769,45,54],[403,797,32,42],[368,813,26,25]]){
      p.shadow(x,y,r);p.leaf(x,y,z,r);p.leaf(x+13,y+8,z-12,r*.65);
      for(let i=0;i<4;i++)p.pixel(x-r*.5+i*9,y,z+r*.35+(i%2)*4,3,2,'#c4d976');
    }
    for(const [x,y] of [[72,759],[355,774],[44,732],[395,729]]){p.flower(x,y,'#f8c7d2',7);p.flower(x+6,y+4,'#fff0b9',3);}

  }
  return {back,front};
})();
if(typeof module!=='undefined')module.exports=orchardLife;
