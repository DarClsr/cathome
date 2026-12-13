'use strict';
// Cached, orthographic voxel garden. Art pixels are doubled by the compositor.
function paintOrchard(canvas, facingFront) {
  const life=typeof require==='function' ? require('./life') : orchardLife;
  canvas.width=3996; canvas.height=512;
  const c=canvas.getContext('2d');
  let offset=0;
  let angle=0;
  let frontHouse=false;
  function layer(index) {
    c.restore();
    c.save();
    offset=index*216;
    c.beginPath();
    c.rect(offset,0,216,384);
    c.clip();
  }
  c.save();
  layer(0);
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x+offset),Math.round(y),w,h);}
  function poly(points,color){c.fillStyle=color;c.beginPath();points.forEach((p,i)=>i?c.lineTo(Math.round(p[0]+offset),Math.round(p[1])):c.moveTo(Math.round(p[0]+offset),Math.round(p[1])));c.closePath();c.fill();}
  function ellipse(x,y,rx,ry,color){for(let j=-ry;j<=ry;j++){let r=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));rect(x-r,y+j,2*r+1,1,color);}}
  function seed(n){return Math.abs(Math.sin(n*127.1+31.7)*43758.5453)%1;}
  function project(x,y,z,ox,oy) {
    if(frontHouse) {
      const dx=x-22,dy=y-29;
      const u=dx*Math.cos(angle)-dy*Math.sin(angle);
      const v=dx*Math.sin(angle)+dy*Math.cos(angle);
      return [107+u*1.15,104+v*.5-z];
    }
    const dx=x-21, dy=y-14.5;
    const u=dx*Math.cos(angle)-dy*Math.sin(angle)+21;
    const v=dx*Math.sin(angle)+dy*Math.cos(angle)+14.5;
    return [ox+u*.88-v*.52,oy+u*.32+v*.5-z];
  }
  function cube(x,y,z,w,d,h,ox,oy,top,left,right){let p=(a,b,k)=>project(a,b,k,ox,oy);poly([p(x,y,z+h),p(x+w,y,z+h),p(x+w,y+d,z+h),p(x,y+d,z+h)],top);poly([p(x,y+d,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x,y+d,z+h)],left);poly([p(x+w,y,z),p(x+w,y+d,z),p(x+w,y+d,z+h),p(x+w,y,z+h)],right);}
  // Warm horizon and cool zenith, without a hard band in the open sky.
  for(let y=0;y<384;y++) {
    const t=Math.min(1,y/125);
    const r=Math.round(104+139*t),g=Math.round(182+52*t),b=Math.round(213-47*t);
    rect(0,y,216,1,'rgb('+r+','+g+','+b+')');
  }
  for(let ridge=0;ridge<4;ridge++) {
    const points=[[-30,160]];
    for(let x=-30;x<=246;x+=5) points.push([x,
      64+ridge*13+Math.sin(x*.027+ridge)*9+Math.sin(x*.066+ridge*2)*4]);
    points.push([246,160]);
    poly(points,['#95bcb3','#83afa0','#6f9f85','#638f6e'][ridge]);
  }
  for(let i=0;i<26;i++) {
    const x=i*10-15,y=102+Math.sin(i*.8)*6;
    poly([[x-3,y],[x,y-8-seed(i)*6],[x+4,y],[x+1,y+3]],'#648d70');
  }
  for(const [x,y] of [[14,29],[136,18],[189,43]]) {
    rect(x,y,27,3,'#f6f6dc');rect(x+5,y-3,17,4,'#fffce7');
    rect(x-5,y+3,41,2,'#dce9da');
  }
  function flower(x,y,color) {
    rect(x,y,1,5,'#548943');
    rect(x-2,y-1,5,2,color);
    rect(x-1,y-2,3,4,color);
    rect(x,y-1,1,1,'#ffd46a');
  }
  function tree(ox,oy,s){ellipse(ox+9,oy+2,22*s,7*s,'#6f984b');cube(-2,-2,0,5,5,27*s,ox,oy,'#b88b51','#ad7d43','#795d39');
    for(const [dx,dy,dz,r] of [[-10,0,29,14],[9,4,30,15],[0,-7,38,17],[-5,5,42,13]]){
      for(let z=-r;z<=r;z++){let radius=Math.sqrt(r*r-z*z)*s;let p=project(dx*s,dy*s,dz*s+z*s,ox,oy);ellipse(p[0],p[1],radius,Math.max(1,Math.round(radius*.42)),z>r*.5?'#a5ce57':z>0?'#76b948':z>-r*.5?'#4f993f':'#357c3b');}
    }
    for(let i=0;i<12;i++){let x=ox+(seed(i+ox)-.5)*32*s,y=oy-(19+seed(i+oy)*26)*s;ellipse(x+1,y+1,3,3,'#a85b28');ellipse(x,y,3,3,'#f69b23');rect(x-1,y-2,2,1,'#ffe183');rect(x,y-4,3,1,'#3d7939');}
  }
  const chimneyOrigins=[];
  // Nine independently cached camera angles. Rotate the volume, not its bitmap.
  for(let frame=0;frame<9;frame++) {
    layer(3+frame);
    frontHouse=!!facingFront;
    angle=facingFront?(frame-4)*Math.PI/140:(frame-4)*Math.PI/180*3.5;
  // Orange cottage: floor-to-roof slices; projection exposes two walls and broad roof.
  ellipse(114,103,44,10,'#739748');
  for(let z=0;z<25;z++)cube(0,0,z,42,29,1,104,83,z%6===0?'#e6bf86':'#f6d79e','#f1cc91','#bc9267');
  // Front windows and door, projected onto front wall.
  function facade(x,z,w,h,color){poly([project(x,29,z,104,83),project(x+w,29,z,104,83),project(x+w,29,z+h,104,83),project(x,29,z+h,104,83)],color);}
  facade(17,0,10,19,'#926a49');facade(19,1,6,16,'#bc9560');facade(4,10,9,10,'#8b7350');facade(5,11,7,8,'#78c7c7');facade(8,11,1,8,'#fff0bd');facade(5,14,7,1,'#fff0bd');cube(3,28,9,11,4,2,104,83,'#fff0b8','#d8b57f','#a9865c');facade(33,11,6,7,'#77b8bc');

    // Thick eaves and two stepped stone landings.
    cube(-4,-4,24,50,37,2,104,83,'#e29450','#9c603c','#78523b');
    // Roof above the eaves.
    for(let z=0;z<20;z++) {
      let inset=z*.98;
      cube(-5+inset,-5,26+z,52-inset*2,39,1,104,83,
        z%4===0?'#ffbd6c':'#f69a49',z%4===0?'#ad5032':'#d7733d','#a55235');
      if(z%4===0) for(let y=-4;y<34;y+=6)
        cube(-5+inset,y,27+z,3,5,1,104,83,'#ffd084','#ec9654','#b65e39');
    }
    cube(26,4,35,6,6,16,104,83,'#ffe3a3','#e7ba7c','#a87857');
    cube(25,3,51,8,8,2,104,83,'#f6d398','#d3a36f','#996c51');
    cube(27,5,53,4,4,.3,104,83,'#694d41','#694d41','#694d41');
    chimneyOrigins[frame]=project(29,7,53,104,83);
    cube(15,30,0,14,8,2,104,83,'#e9dcad','#c5b48a','#a59473');
    cube(17,29,2,10,5,2,104,83,'#f6e9bd','#cbb58c','#a58e6c');
    function side(y,z,w,h,color) {
      poly([project(42,y,z,104,83),project(42,y+w,z,104,83),
        project(42,y+w,z+h,104,83),project(42,y,z+h,104,83)],color);
    }
    if(!facingFront) {
    side(8,8,12,12,'#886c50');
    side(9,9,10,10,'#a4d7cc');
    side(13,9,1,10,'#ffe6b6');
    side(9,13,10,1,'#ffe6b6');
    cube(41,7,6,4,14,3,104,83,'#c78854','#ac714c','#865940');
    for(let k=0;k<5;k++) {
      const point=project(44,9+k*2,10,104,83);
      flower(point[0],point[1],k%2?'#fff1bc':'#f1a7a0');
    }
    }
    const sign=project(34,30,19,104,83);
    ellipse(sign[0],sign[1],4,4,'#9d6945');
    ellipse(sign[0],sign[1]-1,3,3,'#ffe1a0');
    rect(sign[0]-1,sign[1],2,1,'#bb8355');
    rect(sign[0]-2,sign[1]-2,1,1,'#bb8355');
    rect(sign[0]+1,sign[1]-2,1,1,'#bb8355');
  }
  angle=0;
  frontHouse=false;
  layer(12);
  tree(41,103,1);
  layer(13);
  tree(181,109,1.12);
  layer(14);
  tree(108,310,1.3);
  layer(15);
  tree(108,310,1.3);
  // Shared river geometry, sampled once from a continuous cubic riverbed.
  const river=[];
  const controls=[[-432,318],[-240,300],[-70,328],[-20,318],
    [30,291],[54,330],[101,323],[140,315],[177,309],[236,329],
    [330,349],[480,303],[648,320]];
  for(let segment=0;segment<4;segment++) {
    const a=controls[segment*3],b=controls[segment*3+1];
    const d=controls[segment*3+2],e=controls[segment*3+3];
    for(let k=0;k<240;k++) {
      const t=k/240,u=1-t;
      const x=u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*d[0]+t*t*t*e[0];
      const y=u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*d[1]+t*t*t*e[1];
      river.push({x:x,y:y,width:12+Math.sin(x*.041)*2+Math.sin(x*.017)*2});
    }
  }
  function riverAt(x) {
    let lo=0,hi=river.length-1;
    while(hi-lo>1) {const mid=(hi+lo)>>1;if(river[mid].x<x)lo=mid;else hi=mid;}
    const a=river[lo],b=river[hi],t=Math.max(0,Math.min(1,(x-a.x)/(b.x-a.x)));
    return {x:x,y:a.y+(b.y-a.y)*t,width:a.width+(b.width-a.width)*t};
  }
  const waterClip=[];
  for(let x=-180;x<=400;x+=3) {
    const r=riverAt(x);waterClip.push([x*2,(r.y-r.width+5)*2]);
  }
  for(let x=400;x>=-180;x-=3) {
    const r=riverAt(x);waterClip.push([x*2,(r.y+r.width-1)*2]);
  }
  const riverRocks=[28,76,112,190].map(x=> {
    const r=riverAt(x);return {x:x,y:r.y+(x%3-1)*4};
  });
  function paintBanks(rectFn) {
  // Uneven cut banks reveal soil and moss, with deeper moving water below.
  for(let x=-165;x<380;x++) {
    const r=riverAt(x),far=r.y-r.width,near=r.y+r.width;
    rectFn(x,far-4,1,near-far+8,'#729551');
    rectFn(x,far-1,1,near-far+3,'#a08b5e');
    rectFn(x,far+3,1,near-far-1,'#377d79');
    rectFn(x,far+5,1,near-far-5,'#51aaa8');
    rectFn(x,r.y-3,1,r.width+1,'#68c4bc');
    if(seed(x+731)>.78) {
      rectFn(x,far-3,2+Math.floor(seed(x)*4),2,'#b5ce77');
      rectFn(x,far+seed(x)*3,1+Math.floor(seed(x+3)*3),2,'#586f4b');
    }
    if(seed(x+522)>.88) {
      rectFn(x,near-1,4,3,'#8cac61');
      rectFn(x+1,near-3,1,3,'#b5d581');
    }
  }
  }
  {
  // One continuous, truly drawn wide terrain cache; no stretched seams.
  c.restore();c.save();
  offset=3618;
  c.beginPath();c.rect(3456,0,540,512);c.clip();

  rect(-162,97,540,415,'#a1cc63');
  
  for(let i=0;i<2500;i++){let x=-162+seed(i)*540,y=107+seed(i+1100)*405;rect(x,y,1+(i%3),1,i%3?'#acd571':'#83b859');}
  // Broad irregular meadow patches, broken into softly interlocking pixel lobes.
  for(const [cx,cy,rx,ry,color] of [[27,176,32,19,'#91bb5d'],
    [165,156,40,22,'#b6d477'],[139,249,45,18,'#93bd62'],
    [38,270,36,21,'#b8d67b'],[194,213,26,17,'#8eb85b']]) {
    for(let k=0;k<7;k++) {
      const theta=k/7*Math.PI*2;
      ellipse(cx+Math.cos(theta)*rx*.45,cy+Math.sin(theta)*ry*.4,
        rx*(.43+seed(k+cx)*.2),Math.max(2,Math.round(ry*.55)),color);
    }
  }
  // Uneven sunlit grass islands keep the clearing natural and open.
  for(let i=0;i<34;i++) {
    const x=seed(i+610)*216, y=115+seed(i+720)*185;
    ellipse(x,y,8+seed(i+32)*14,3+Math.floor(seed(i+52)*5),
      i%3===0?'#b6d97c':i%3===1?'#98c466':'#a9d070');
  }
  // Orthogonal farm lanes: one connected trunk with open T-junctions.
  // Coordinates below are native art pixels (one half of the world coordinates).
  const lanes=[
    [102,99.5,102,117,15],
    [53,117,102,117,15],
    [53,117,53,210,16],
    [-180,148,53,148,15],
    [53,210,390,210,17],
    [150,210,150,520,19],
    [150,274,390,274,17]
  ];
  function laneRect(lane,pad,color) {
    const x=Math.min(lane[0],lane[2]),y=Math.min(lane[1],lane[3]);
    const half=lane[4]/2+pad;
    rect(x-half,y-half,Math.abs(lane[2]-lane[0])+half*2,
      Math.abs(lane[3]-lane[1])+half*2,color);
  }
  // Draw each color pass across the network so junctions remain the same material.
  for(const lane of lanes) laneRect(lane,1,'#afad79');
  for(const lane of lanes) laneRect(lane,0,'#e0cd98');
  // Widely spaced warm slab joints, avoiding lines across T-junctions.
  for(const lane of lanes) {
    const vertical=lane[0]===lane[2];
    const start=vertical?Math.min(lane[1],lane[3]):Math.min(lane[0],lane[2]);
    const end=vertical?Math.max(lane[1],lane[3]):Math.max(lane[0],lane[2]);
    for(let v=start+8;v<end-4;v+=9) {
      const x=vertical?lane[0]:v,y=vertical?v:lane[1];
      if(lanes.some(other=>other!==lane &&
        x>=Math.min(other[0],other[2])-other[4]/2-3 &&
        x<=Math.max(other[0],other[2])+other[4]/2+3 &&
        y>=Math.min(other[1],other[3])-other[4]/2-3 &&
        y<=Math.max(other[1],other[3])+other[4]/2+3)) continue;
      if(vertical) {
        rect(x-lane[4]/2+2,y,lane[4]-4,1,'#cdbb8b');
        rect(x-lane[4]/2+2,y-1,lane[4]-5,1,'#eadbb0');
      } else {
        rect(x,y-lane[4]/2+2,1,lane[4]-4,'#cdbb8b');
        rect(x-1,y-lane[4]/2+2,1,lane[4]-5,'#eadbb0');
      }
      if(Math.floor(v)%3===0) rect(x+2,y+2,1,1,'#bdb382');
    }
  }
  // Short garden stepping stones leave the lower-left meadow mostly green.
  for(let y=222;y<269;y+=9) {
    ellipse(54,y+2,5,2,'#8eaa68');
    rect(49,y-1,10,4,'#d9cba0');
    rect(50,y-2,8,1,'#eee0b9');
  }
  paintBanks(rect);
  for(let i=0;i<110;i++) {
    const x=seed(i+120)*216,y=118+seed(i+800)*180;
    if(i%4===0) {
      ellipse(x+1,y+1,2,1,'#8caa63');
      rect(x,y,2,1,'#d3d5a6');
    } else if(x<18||x>199||i%7===0) {
      if(y<riverAt(x).y-riverAt(x).width-7) flower(x,y,['#fff0c8','#eab3b3','#c4b5d4'][i%3]);
    }
  }
  // The gate opens broadly toward the house, without closing the upper exit.
  for(let x=-430;x<650;x+=13) {
    if(x>33&&x<75) continue;
    poly([[x,111],[x+5,112],[x+12,118],[x+6,118]],'#739a51');
    rect(x,98,3,15,'#d5d8b4');
    rect(x,98,2,14,'#fff3d0');
    poly([[x,98],[x+1,95],[x+3,98]],'#fff8dd');
    rect(x,102,13,2,'#fff0c9');
    rect(x,108,13,2,'#e7ddb6');
  }
  // Clustered canopies are solid volumes made of horizontal cross sections.

  for(let i=0;i<80;i++){let x=seed(i+840)*216,y=112+seed(i+540)*270;if((x<23||x>196||y>363)&&Math.abs(y-riverAt(x).y)>riverAt(x).width+7)flower(x,y,['#fff4c5','#f5a7ac','#d3b8e9'][i%3]);}
  }
  c.restore();
  const decorations=[];
  function effect(kind,x,y,look,time,height) {
    const a=(look||0)*Math.PI/15,co=Math.cos(a),si=Math.sin(a);
    const dx=x-216,dy=y+(height||0)-400;
    decorations.push({kind:kind,x:216+dx*co+dy*si/.56,
      y:400-dx*si*.56+dy*co,z:height||0,time:time||0});
  }
  function worldProjection(look) {
    const a=look*Math.PI/15, co=Math.cos(a), si=Math.sin(a);
    return function(x,y,z) {
      return {x:216+(x-216)*co-(y-400)*si/.56,
        y:400+(x-216)*si*.56+(y-400)*co-(z||0)};
    };
  }
  function groundTransform(ctx,look) {
    const a=look*Math.PI/15, co=Math.cos(a),si=Math.sin(a);
    ctx.transform(co,si*.56,-si/.56,co,
      216-216*co+400*si/.56,400-216*si*.56-400*co);
  }
  function drawRiver(ctx,time,omitBridge=false) {
    const waterPhase=time*Math.PI/6;
    ctx.save();
    ctx.save();
    ctx.beginPath();
    for(let i=0;i<waterClip.length;i++) {
      const p=waterClip[i];if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
    }
    ctx.closePath();ctx.clip();
    for(let i=0;i<4;i++) {
      const fx=36+i*101+Math.sin(waterPhase+i)*19;
      const fy=riverAt(fx/2).y*2;
      ctx.fillStyle='rgba(42,100,106,.42)';
      ctx.beginPath();ctx.moveTo(fx-6,fy);ctx.quadraticCurveTo(fx,fy-4,fx+6,fy);
      ctx.quadraticCurveTo(fx,fy+3,fx-6,fy);ctx.fill();
      ctx.fillRect(fx-9,fy-2,3,4);
    }
    // Refracted pebbles and bent submerged plants are animated in world coordinates.
    for(let i=0;i<20;i++) {
      const x=12+i*22;
      if(x>262&&x<342) continue;
      const y=riverAt(x/2).y*2;
      const wave=Math.sin(waterPhase*4+x*.07)*2;
      ctx.fillStyle=i%2?'#4fa8a5':'#a5d2b7';
      ctx.fillRect(x+wave,y+Math.cos(waterPhase*2+x)*2,7,3);
      ctx.fillStyle='#a5e3d2';
      ctx.fillRect(x+wave+2,y,4,1);
      if(i%4===0) {
        ctx.strokeStyle='#488f80';
        ctx.beginPath();ctx.moveTo(x,y+5);
        ctx.quadraticCurveTo(x+wave*3,y-1,x+wave*2,y-5);ctx.stroke();
      }
    }
    // Repeated lane patterns translate continuously and return exactly after 12 seconds.
    for(let laneIndex=0;laneIndex<5;laneIndex++) {
      const lane=(laneIndex-2)/2;
      const period=laneIndex===2?528:laneIndex%2?378:228;
      const shift=(time/12%1)*period;
      const count=laneIndex===2?12:9;
      for(let tile=-4;tile<=4;tile++) for(let i=0;i<count;i++) {
        const x=tile*period+shift+(i+seed(i+laneIndex*71)*.65)*period/count;
        if(x< -360||x>800)continue;
        const r=riverAt(x/2),y=r.y*2+lane*r.width*1.25;
        const length=5+seed(i+laneIndex*13+812)*18;
        ctx.fillStyle=i%4===0?'#e1fff0':i%3===0?'#9cebdd':'#328f98';
        ctx.fillRect(x,y,length,1+i%2);
        if(i%7===0)ctx.fillRect(x+length-2,y-2,3,1);
      }
    }
    // Two-color leaf pattern repeats every 464px; one full pattern passes in 12s.
    const leafShift=(time/12%1)*464;
    for(let i=-6;i<=6;i++) {
      const x=200+i*232+leafShift;
      if(x< -360||x>800)continue;
      const r=riverAt(x/2);
      let leafY=r.y*2;
      for(const rock of riverRocks)leafY+=Math.exp(-Math.pow((x-rock.x*2)/21,2))*10;
      ctx.fillStyle=Math.abs(i)%2?'#e6bc50':'#df9652';
      ctx.beginPath();ctx.moveTo(x-5,leafY);ctx.lineTo(x+1,leafY-4);
      ctx.lineTo(x+8,leafY);ctx.lineTo(x+1,leafY+4);ctx.closePath();ctx.fill();
      ctx.fillStyle='#a96f35';ctx.fillRect(x-2,leafY+2,5,1);
      ctx.fillStyle='#f7d78a';ctx.fillRect(x-1,leafY-1,6,1);
    }
    for(const item of decorations) {
      if(item.kind!=='water')continue;
      const age=time-item.time;
      if(age<0||age>1.6)continue;
      const x=item.x+age*22;
      const r=riverAt(x/2),base=riverAt(item.x/2);
      const y=item.y+(r.y-base.y)*2;
      ctx.strokeStyle='rgba(229,255,239,'+(1-age/1.6)+')';
      ctx.lineWidth=2;ctx.beginPath();
      for(let k=0;k<=24;k++) {
        const a=k/24*Math.PI*2,px=x+Math.cos(a)*(4+age*16),py=y+Math.sin(a)*(2+age*6);
        if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      }
      ctx.stroke();
      ctx.fillStyle='rgba(218,255,240,'+(1-age/1.6)+')';
      for(let k=0;k<4;k++) {
        ctx.fillRect(x+(k-1.5)*age*14,y-Math.sin(age/1.6*Math.PI)*16,2,3);
      }
    }
    ctx.restore();
    // Exposed stones split the flow: upstream froth and short downstream wakes.
    for(const rock of riverRocks) {
      const x=rock.x*2,y=rock.y*2,sz=rock.x%3+4;
      ctx.fillStyle='rgba(39,98,91,.3)';ctx.fillRect(x-7,y+3,20,5);
      ctx.fillStyle='#748e83';
      ctx.beginPath();ctx.moveTo(x-sz,y);ctx.lineTo(x-sz+2,y-5);
      ctx.lineTo(x+sz-1,y-4);ctx.lineTo(x+sz+2,y+2);
      ctx.lineTo(x+sz-2,y+5);ctx.lineTo(x-sz+1,y+4);ctx.closePath();ctx.fill();
      ctx.fillStyle='#bac5a7';ctx.fillRect(x-sz+2,y-4,sz+2,3);
      ctx.fillStyle='#e0dfbb';ctx.fillRect(x-3,y-5,5,1);
      ctx.fillStyle='#c4ecdb';
      ctx.fillRect(x-11,y-1,3,2);
      for(let k=0;k<3;k++) {
        const phase=(time/4+k/3)%1;
        const drift=phase*19;
        ctx.globalAlpha=Math.sin(phase*Math.PI);
        ctx.fillRect(x+8+drift,y-3+k*4,4,1);
        ctx.globalAlpha=1;
      }
    }
    if(omitBridge){ctx.restore();return;}
    // Masonry abutments and diagonal shadows give the bridge weight.
    ctx.fillStyle='rgba(42,87,73,.24)';
    ctx.beginPath();ctx.moveTo(268,610);ctx.lineTo(340,610);
    ctx.lineTo(361,675);ctx.lineTo(290,675);ctx.closePath();ctx.fill();
    for(const bx of [263,331]) {
      ctx.fillStyle='#728578';ctx.fillRect(bx+3,612,8,58);
      ctx.fillStyle='#b3b59a';ctx.fillRect(bx,605,7,58);
      ctx.fillStyle='#d9d5b1';ctx.fillRect(bx-1,604,9,3);
      ctx.fillStyle='#839180';
      for(let by=615;by<662;by+=10)ctx.fillRect(bx,by,7,1);
    }
    // Bridge boards lift gradually above the stream, with a dark underside.
    ctx.fillStyle='rgba(43,88,78,.25)';
    ctx.fillRect(267,621,75,48);
    ctx.fillStyle='#775237';
    ctx.fillRect(264,601,74,80);
    for(let y=602;y<677;y+=4) {
      const lift=Math.sin((y-602)/75*Math.PI)*8;
      ctx.fillStyle='#8d603c';
      ctx.fillRect(264,y-lift+3,74,3);
      ctx.fillStyle='#d9ab71';
      ctx.fillRect(264,y-lift,74,3);
      ctx.fillStyle='#f0ce95';
      ctx.fillRect(266,y-lift,70,1);
      ctx.fillStyle='#b78a58';
      ctx.fillRect(280+(y%3)*5,y-lift+2,8,1);
    }
    ctx.restore();
  }
  function drawGarden(ctx,look,time,projectWorld) {
    look=Math.max(-1,Math.min(1,look||0));
    time=time||0;
    const world=projectWorld||worldProjection(look);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(canvas,0,0,216,384,look*7-8,0,448,768);
    // Cloud wisps move slowly while the ground stays still.
    ctx.fillStyle='#eff8df';
    const cloudX=((time*1.2)%470)-30+look*7;
    ctx.fillRect(Math.round(cloudX),73,24,4);
    ctx.fillRect(Math.round(cloudX+6),69,13,4);
    ctx.save();
    groundTransform(ctx,look);
    ctx.drawImage(canvas,3456,0,540,512,-324,0,1080,1024);
    drawRiver(ctx,time);
    ctx.restore();
    life.back(ctx,world,time,look);
    for(const tree of [[12,82,206],[13,362,218]]) {
      const anchor=world(tree[1],tree[2],0);
      ctx.drawImage(canvas,tree[0]*216,0,216,384,
        anchor.x-tree[1],anchor.y-tree[2],432,768);
    }
    const frame=Math.round((look+1)*4);
    const door=world(204,199,0);
    const houseX=door.x-214,houseY=door.y-208;
    ctx.drawImage(canvas,(3+frame)*216,0,216,384,houseX,houseY,432,768);
    for(let i=0;i<3;i++) {
      const phase=(time*.17+i/3)%1;
      ctx.globalAlpha=(1-phase)*.35;
      ctx.fillStyle='#fff5de';
      const origin=chimneyOrigins[frame];
      const x=origin[0]*2+houseX+phase*12+Math.sin(phase*5)*3;
      const y=origin[1]*2+houseY-phase*28;
      const size=4+Math.floor(phase*5);
      ctx.fillRect(Math.round(x),Math.round(y),size,size-1);
    }
    ctx.globalAlpha=1;
    for(let i=decorations.length-1;i>=0;i--) {
      const source=decorations[i], age=time-source.time;
      const anchor=world(source.x,source.y,source.z);
      const item={kind:source.kind,x:anchor.x,y:anchor.y};
      if(age>1.6) { decorations.splice(i,1); continue; }
      if(age<0||source.kind==='water') continue;
      ctx.globalAlpha=1-age/1.6;
        const fall=Math.min(age,1);
        ctx.fillStyle='#d77a25';
        ctx.fillRect(item.x-4,item.y+fall*fall*72,9,9);
        ctx.fillStyle='#ffc44b';
        ctx.fillRect(item.x-4,item.y+fall*fall*72,6,6);
        ctx.fillStyle='#5c9c41';
        for(let k=0;k<4;k++) ctx.fillRect(item.x+Math.sin(age*4+k)*15,
          item.y+age*26+k*6,4,2);
    }
    ctx.globalAlpha=1;
    ctx.restore();
  }
  drawGarden.foreground=function(ctx,look,time,projectWorld) {
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    const world=projectWorld||worldProjection(look||0);
    for(const tree of [[14,-75,744],[15,508,752]]) {
      const root=world(tree[1],tree[2],0);
      ctx.drawImage(canvas,tree[0]*216,0,216,384,root.x-216,root.y-620,432,768);
    }
    // Dappled canopy shadows and warm gaps share the terrain projection.
    ctx.save();
    groundTransform(ctx,look||0);
    for(let i=0;i<38;i++) {
      const x=35+seed(i+170)*355,y=230+seed(i+255)*320;
      ctx.fillStyle=i%5===0?'rgba(255,243,170,.09)':'rgba(53,92,54,.065)';
      ctx.fillRect(x,y,5+seed(i+90)*13,2+seed(i+14)*5);
    }
    ctx.restore();
    ctx.save();
    groundTransform(ctx,look||0);
    // Near bridge rail occludes paws only at the edge, never the walking center.
    ctx.fillStyle='#956239';
    ctx.fillRect(331,607,5,62);
    ctx.fillStyle='#efc790';
    ctx.fillRect(331,605,2,61);
    ctx.fillRect(329,603,9,4);
    ctx.restore();
    ctx.restore();
    life.front(ctx,world,time,look);
  };
  drawGarden.touch=function(x,y,look,time) {
    const world=worldProjection(look||0);
    for(const tree of [[82,206,78,52,54],[362,218,88,60,60]]) {
      const crown=world(tree[0],tree[1],tree[2]);
      if(Math.pow((x-crown.x)/tree[3],2)+Math.pow((y-crown.y)/tree[4],2)<1) {
        effect('fruit',x,y,look,time,tree[2]);
        return true;
      }
    }
    const a=(look||0)*Math.PI/15,co=Math.cos(a),si=Math.sin(a);
    const dx=x-216,dy=y-400;
    const wx=216+dx*co+dy*si/.56;
    const wy=400-dx*si*.56+dy*co;
    const waterPoint=riverAt(wx/2);
    if(wy>(waterPoint.y-waterPoint.width+5)*2 && wy<(waterPoint.y+waterPoint.width-1)*2 && (wx<264||wx>338)) {
      effect('water',x,y,look,time,0);
      return true;
    }
    return false;
  };
  // The entering cat disappears behind the door jamb rather than walking through plaster.
  drawGarden.clipDoor=function(ctx,projectWorld,look) {
    const world=projectWorld||worldProjection(look||0);
    const door=world(204,199,0);
    ctx.beginPath();
    ctx.moveTo(-600,-600);
    ctx.lineTo(door.x-13,-600);
    ctx.lineTo(door.x-13,door.y-34);
    ctx.lineTo(door.x+11,door.y-34);
    ctx.lineTo(door.x+11,door.y+3);
    ctx.lineTo(1000,door.y+3);
    ctx.lineTo(1000,1200);
    ctx.lineTo(-600,1200);
    ctx.closePath();
    ctx.clip();
  };
  drawGarden.chimneyOrigins=chimneyOrigins;
  drawGarden.paintBanks=paintBanks;
  drawGarden.drawRiver=drawRiver;
  drawGarden.riverAt=riverAt;
  return drawGarden;
}
if(typeof module!=='undefined')module.exports=paintOrchard;

