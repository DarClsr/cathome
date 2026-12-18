'use strict';
// Ring farm demo: existing orchard sprites, a new continuous courtyard and ring lane.
function createRingWorld() {
  function surface(w,h) {
    const c=typeof wx!=='undefined'&&wx.createOffscreenCanvas
      ?wx.createOffscreenCanvas({type:'2d',width:w,height:h})
      :document.createElement('canvas');
    c.width=w;c.height=h;return c;
  }
  const source=surface(1,1);
  const orchard=paintOrchard(source,true);
  const terrain=surface(756,950),g=terrain.getContext('2d');
  const pad=162;
  function random(n){return Math.abs(Math.sin(n*91.31+42)*43758.13)%1;}
  function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x+pad,y,w,h);}
  function oval(x,y,rx,ry,color){
    for(let j=-ry;j<=ry;j++){
      const r=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));
      box(x-r,y+j,r*2+1,1,color);
    }
  }
  let materials=null;
  function rebuildTerrain() {
  g.clearRect(0,0,756,950);
  box(-162,165,756,785,'#9fc669');
  let dirtPattern=null;
  if(materials) {
    g.fillStyle=g.createPattern(materials.grass,'repeat');g.fillRect(0,165,756,785);
    dirtPattern=g.createPattern(materials.dirt,'repeat');
  }
  for(let i=0;i<(materials?0:5600);i++){
    const x=-162+random(i)*756,y=172+random(i+9000)*778;
    box(x,y,1+i%3,1,i%3?'#b2d17a':'#8db75d');
  }
  // Low, overlapping grass islands make the margins read as a garden, not a frame.
  for(let i=0;i<(materials?25:45);i++){
    const x=-130+random(i+610)*690,y=180+random(i+805)*580;
    g.globalAlpha=materials?.15:1;
    oval(x,y,12+random(i+9)*24,4+Math.floor(random(i+42)*7),i%2?'#b2ce78':'#91b65e');
    g.globalAlpha=1;
  }
  // One meadow everywhere. The path is a noisy distance band, never a filled frame.
  function segmentDistance(x,y,ax,ay,bx,by) {
    const dx=bx-ax,dy=by-ay;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-ax-t*dx,y-ay-t*dy);
  }
  for(let y=174;y<950;y+=2)for(let x=-162;x<594;x+=2) {
    const qx=Math.abs(x-216)-146,qy=Math.abs(y-403)-148;
    const ring=Math.abs(Math.hypot(Math.max(qx,0),Math.max(qy,0))+
      Math.min(Math.max(qx,qy),0)-26);
    const door=segmentDistance(x,y,216,177,216,229);
    const bridge=segmentDistance(x,y,300,577,300,950);
    const west=segmentDistance(x,y,-165,369,44,389);
    const east=segmentDistance(x,y,388,470,594,489);
    const d=Math.min(ring,door,bridge,west,east);
    const noise=Math.sin(x*.029+y*.017)*2+Math.sin(y*.073-x*.013)*1.5;
    // Keep the southwest stream bank free while widening the main walking loop.
    const southwest=x<125&&y>548;
    const half=(southwest?18:20)+noise*.65;
    if(d<half) {
      const grit=random(x*7+y*19);
      if(dirtPattern) {
        g.fillStyle=dirtPattern;g.fillRect(x+pad,y,2,2);
      }else box(x,y,2,2,grit>.93?'#efd096':grit<.08?'#d4ae74':'#e1bb79');
    }else if(d<half+5+random(x+y)*3) {
      const mix=random(x*5+y*11);
      if(mix>.3)box(x,y,2,2,mix>.75?'#bbc07b':mix>.5?'#c9b47a':'#a4b774');
    }
  }
  // Sunlit grass islands cross the center without forming any enclosure.
  for(let i=0;i<(materials?18:28);i++) {
    const x=85+random(i+43)*260,y=265+random(i+301)*280;
    g.globalAlpha=materials?.15:1;
    oval(x,y,7+random(i+6)*17,3+Math.floor(random(i+79)*6),i%3?'#accb74':'#b9d382');
    g.globalAlpha=1;
  }
  for(let i=0;i<(materials?0:1100);i++) {
    const x=75+random(i+1)*285,y=253+random(i+901)*300;
    box(x,y,1+i%2,1,i%3?'#b2d17a':'#8fb65f');
    if(i%91===0) {
      box(x,y-3,1,3,'#729c50');box(x+2,y-2,1,2,'#86ab58');
      box(x-1,y-4,3,2,'#fff3cc');
    }
    if(i%173===0){oval(x,y+1,3,1,'#8eaa69');box(x-2,y-1,4,2,'#c0c7a0');}
  }
  function paw(x,y,rotation){
    const ca=Math.cos(rotation),sa=Math.sin(rotation);
    function mark(dx,dy,rx,ry){oval(x+dx*ca-dy*sa,y+dx*sa+dy*ca,rx,ry,'#b89763');}
    mark(0,1,2,2);mark(-3,-3,1,1);mark(0,-4,1,1);mark(3,-3,1,1);
  }
  for(let i=0;i<8;i++)paw(44+(i%2?3:-3),469-i*12,0);
  for(let i=0;i<8;i++)paw(388+(i%2?3:-3),305+i*12,Math.PI);
  paw(216,213,0);paw(217,194,0);
  function flower(x,y,color){box(x,y,1,6,'#598c44');box(x-2,y-2,5,3,color);box(x-1,y-3,3,5,color);box(x,y-1,1,1,'#efbd55');}
  for(let i=0;i<200;i++){
    const x=-145+random(i+5)*720,y=199+random(i+402)*510;
    if((x>16&&x<418&&y>202&&y<602)||Math.abs(x-300)<48&&y>600)continue;
    if(i%3===0)flower(x,y,['#fff3ce','#eeb2a5','#d4bddd'][i%3]);
    else oval(x,y,3+random(i)*4,2,i%2?'#659c49':'#80b552');
  }
  // Fence wings leave the doorway and its approach completely open.
  for(let x=-25;x<457;x+=15){
    if(x>168&&x<255)continue;
    box(x+4,205,12,3,'#829e5c');box(x,183,3,24,'#dacfa8');
    box(x,181,2,25,'#fff0c8');box(x,190,15,3,'#fff0c8');box(x,200,15,2,'#e7ddb7');
  }
  function crate(x,y){
    box(x+3,y+17,27,4,'#73974f');box(x,y,24,18,'#a57544');box(x,y,24,3,'#e7bd7e');
    for(let k=0;k<3;k++)box(x+3+k*8,y+3,2,14,'#cfa168');
    for(let k=0;k<4;k++){oval(x+4+k*5,y-2,4,3,'#ed9a27');box(x+3+k*5,y-4,2,1,'#ffe19a');}
  }
  crate(-4,389);crate(418,482);
  for(const [cx,cy] of [[8,306],[425,350],[12,506],[423,556]]) {
    oval(cx+4,cy+5,15,5,'#799c4e');
    for(let k=0;k<7;k++) {
      const x=cx+(random(k+cx)-.5)*22,y=cy+(random(k+cy)-.5)*12;
      oval(x,y,5,3,k%2?'#72a74f':'#96bd60');
      if(k%2)flower(x,y-3,k%3?'#fff0c2':'#e8b4ab');
    }
  }
  // Reuse actual banks directly on this meadow; no old scene pixels are composited.
  orchard.paintBanks((x,y,w,h,color)=>box(x*2,y*2+14,w*2,h*2,color));
  for(let i=0;i<29;i++) {
    const x=-25+i*18+random(i)*7;
    if(x>262&&x<341)continue;
    const r=orchard.riverAt(x/2);
    const y=(i%2?r.y+r.width:r.y-r.width)*2+14;
    oval(x+3,y+3,4+random(i)*3,2,'#7e9a61');
    if(i%3===0) {
      box(x-3,y-2,7,4,'#919d81');box(x-2,y-3,5,2,'#c8c8a4');
    }else{
      for(let k=0;k<3;k++)box(x+k*3,y-6-k%2*4,1,8+k%2*4,k%2?'#a6bf71':'#71954f');
      if(i%4===0)flower(x,y-3,'#fff1c6');
    }
  }
  for(const [x,y] of [[256,618],[343,623],[254,691],[345,697]]) {
    box(x+2,y,7,6,'#7c7960');box(x,y-3,7,6,'#b8b496');box(x+1,y-4,5,1,'#e0d6ae');
  }
  if(materials) {
    for(let i=0;i<15;i++) {
      const x=-28+i*28+random(i+761)*12;
      if(x>258&&x<347)continue;
      const r=orchard.riverAt(x/2);
      const y=(i%2?r.y+r.width:r.y-r.width)*2+14;
      const image=i%3===0?materials.bank:materials.tuft;
      const w=i%3===0?33:18,h=i%3===0?13:18;
      oval(x+1,y+3,w*.27,2,'#8dad65');
      g.globalAlpha=.51;
      g.drawImage(image,x+pad-w/2,y-h+5,w,h);
      g.globalAlpha=1;
    }
    for(const [x,y] of [[391,678],[410,705],[377,747],[29,692],[8,567],[419,525]]) {
      oval(x+1,y+1,6,2,'#8dad65');
      g.globalAlpha=.5;
      g.drawImage(materials.tuft,x+pad-9,y-15,18,18);
      g.globalAlpha=1;
    }
    // Narrow cropped bands use the authored grass/dirt transitions without replacing the path silhouette.
    function edge(sx,sy,x,y,vertical) {
      g.save();g.beginPath();
      g.rect(x+pad-(vertical?4:14),y-(vertical?14:4),vertical?8:28,vertical?28:8);g.clip();
      g.globalAlpha=.34;
      g.drawImage(materials.atlas,sx,sy,32,32,x+pad-32,y-32,64,64);
      g.restore();
    }
    for(const y of [288,361,489]) {
      edge(32,0,24,y,true);edge(96,64,64,y+21,true);
      edge(32,0,368,y+9,true);edge(96,64,408,y+31,true);
    }
    for(const x of [116,274,339]) {
      edge(96,0,x,209,false);edge(32,64,x+13,249,false);
      edge(96,0,x+7,557,false);edge(32,64,x-9,597,false);
    }
    for(let i=0;i<120;i++) {
      const x=78+random(i+909)*275,y=258+random(i+473)*290;
      if(i%4===0) {
        box(x,y-2,1,3,'#8eb260');box(x+2,y-1,1,2,'#b9d18b');
      }
      if(i%19===0)flower(x,y,'#f4efd0');
    }
  }
  }
  // Build the detailed cache once after local assets settle; errors retain procedural playability.
  box(-162,165,756,785,'#9fc669');
  const materialImages={};
  let materialCount=0;
  function texture(atlas,sx,sy,base,opacity,seed) {
    const tile=surface(32,32),tc=tile.getContext('2d');
    tc.imageSmoothingEnabled=false;tc.drawImage(atlas,sx,sy,32,32,0,0,32,32);
    const mosaic=surface(256,256),mc=mosaic.getContext('2d');
    mc.imageSmoothingEnabled=false;mc.fillStyle=base;mc.fillRect(0,0,256,256);
    for(let y=0;y<256;y+=64)for(let x=0;x<256;x+=64) {
      const n=x+y*7+seed;
      mc.save();mc.beginPath();mc.rect(x,y,64,64);mc.clip();
      mc.translate(x+32,y+32);mc.rotate(Math.floor(random(n)*4)*Math.PI/2);
      mc.scale(random(n+11)>.5?-1:1,1);
      mc.globalAlpha=opacity*(.82+random(n+23)*.18);
      const ox=Math.floor(random(n+90)*32)*2,oy=Math.floor(random(n+15)*32)*2;
      for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)
        mc.drawImage(tile,-32+ox+i*64,-32+oy+j*64,64,64);
      mc.restore();
    }
    return mosaic;
  }
  const terrainNames=['orchard','bank','tuft'];
  for(const name of terrainNames) {
    const image=typeof wx!=='undefined'&&wx.createImage?wx.createImage():new Image();
    function settled(ok) {
      if(ok)materialImages[name]=image;
      if(++materialCount!==terrainNames.length)return;
      if(materialImages.orchard) {
        materials={grass:texture(materialImages.orchard,0,96,'#9fc669',.33,47),
          dirt:texture(materialImages.orchard,64,32,'#e1bb79',.54,99),
          atlas:materialImages.orchard,
          bank:materialImages.bank||surface(1,1),tuft:materialImages.tuft||surface(1,1)};
      }
      rebuildTerrain();
    }
    image.onload=function(){settled(true);};
    image.onerror=function(){settled(false);};
    image.src='terrain/'+name+'.png';
  }
  // Static, crisp foliage clusters; only their tiny wind offset changes per frame.
  const shade=surface(128,80),sc=shade.getContext('2d');
  const canopyMask=surface(128,80),mc=canopyMask.getContext('2d');
  mc.fillStyle='#365437';
  // Overlapping opaque lobes are composited once, so their overlap never goes black.
  for(const [cx,cy,rx,ry] of [[26,14,24,12],[48,28,31,19],
    [78,39,32,21],[96,57,26,17],[54,52,24,16]]) {
    for(let y=-ry;y<=ry;y++) {
      const r=Math.round(rx*Math.sqrt(1-y*y/(ry*ry)));
      mc.fillRect(cx-r,cy+y,2*r+1,1);
    }
  }
  sc.globalAlpha=.48;sc.drawImage(canopyMask,0,0);sc.globalAlpha=1;
  for(let i=0;i<170;i++) {
    const x=random(i+533)*128,y=random(i+948)*80;
    const radius=Math.pow((x-64)/62,2)+Math.pow((y-40)/37,2);
    if(radius>1||random(i+166)<radius*.38)continue;
    sc.fillStyle=i%7===0?'rgba(201,217,150,.55)':'rgba(44,76,43,.65)';
    sc.fillRect(x,y,3+random(i+342)*8,2+random(i+212)*4);
  }
  function foliageShade(ctx,look,time) {
    ctx.save();transform(ctx,look||0);
    for(const [rootX,rootY,phase] of [[91,198,0],[354,206,2],[-7,759,4],[425,765,6]]) {
      const sway=Math.sin(time*1.12+phase)*6;
      // The narrow neck remains at the root while the canopy footprint sways right/down.
      ctx.globalAlpha=.24;
      ctx.drawImage(shade,rootX-16+sway*.35,rootY-5+Math.cos(time*.83+phase)*1.5);
    }
    ctx.restore();
  }
  function fallback(look){
    const a=look*Math.PI/35,co=Math.cos(a),si=Math.sin(a);
    return (x,y,z)=>({x:216+(x-216)*co-(y-400)*si/.56,y:400+(x-216)*si*.56+(y-400)*co-(z||0)});
  }
  function transform(ctx,look){
    const a=look*Math.PI/35,co=Math.cos(a),si=Math.sin(a);
    ctx.transform(co,si*.56,-si/.56,co,216-216*co+400*si/.56,400-216*si*.56-400*co);
  }
  function sprite(ctx,index,x,y,anchorX,anchorY,world){
    const p=world(x,y,0);ctx.drawImage(source,index*216,0,216,384,p.x-anchorX,p.y-anchorY,432,768);
  }
  function windTree(ctx,index,root,anchorX,anchorY,height,top,bottom,time,phase) {
    // The trunk remains fixed; narrow overlapping crown rows form a flexible volume.
    const dx=root.x-anchorX,dy=root.y-anchorY;
    ctx.drawImage(source,index*216,bottom,216,height-bottom,dx,dy+bottom*2,432,(height-bottom)*2);
    const gust=Math.sin(time*1.12+phase)*3.6+Math.sin(time*1.91+phase)*1.1;
    for(let y=top;y<bottom;y+=2) {
      const lift=(bottom-y)/(bottom-top);
      const sway=gust*(.35+.65*lift)+Math.sin(time*1.3+y*.11+phase)*.7;
      const rows=Math.min(2,bottom-y);
      ctx.drawImage(source,index*216,y,216,rows,dx+sway,dy+y*2,432,rows*2);
    }
  }
  function draw(ctx,look,time,project,doorOpen){
    look=look||0;time=time||0;const world=project||fallback(look);
    ctx.save();ctx.imageSmoothingEnabled=false;
    // Extract only the old sky, never its roads or props.
    ctx.drawImage(source,0,0,216,108,-12+look*3,0,456,216);
    ctx.save();transform(ctx,look);ctx.drawImage(terrain,-pad,0);
    ctx.restore();
    ctx.save();transform(ctx,look);ctx.translate(0,14);
    orchard.drawRiver(ctx,time);
    // Submerged grass bends downstream within the channel, away from the bridge.
    for(const x of [56,106,181,390]) {
      const r=orchard.riverAt(x/2),y=(r.y+r.width-4)*2;
      const sway=Math.sin(time*Math.PI/3+x)*2;
      ctx.strokeStyle='rgba(54,123,104,.55)';ctx.lineWidth=1;
      for(let k=0;k<3;k++) {
        ctx.beginPath();ctx.moveTo(x+k*3,y);
        ctx.quadraticCurveTo(x+k*3+3+sway,y-5,x+k*3+5+sway,y-10-k);ctx.stroke();
      }
    }
    ctx.restore();
    for(const tree of [[12,91,198,82,206,94],[13,354,206,362,218,100]]) {
      const root=world(tree[1],tree[2],0);
      ctx.fillStyle='rgba(65,99,52,.23)';
      ctx.beginPath();ctx.moveTo(root.x-19,root.y+1);
      ctx.quadraticCurveTo(root.x+29,root.y-8,root.x+44,root.y+10);
      ctx.quadraticCurveTo(root.x+4,root.y+18,root.x-19,root.y+1);ctx.fill();
      ctx.fillStyle='#8c6a3e';ctx.fillRect(root.x-4,root.y-22,9,23);
      ctx.fillStyle='#b58d50';ctx.fillRect(root.x-4,root.y-22,3,22);
      windTree(ctx,tree[0],root,tree[3],tree[4],tree[5],20,86,time,tree[0]);
    }
    const frame=Math.round((look+1)*4),door=world(216,183,0);
    const tilt=Math.sin(look*Math.PI/35)*.5;
    ctx.drawImage(source,(3+frame)*216,0,216,384,door.x-214,door.y-208,432,768);
    const opening=Math.max(0,Math.min(1,doorOpen||0));
    if(opening>.01) {
      // Light lies on the ground; door and jamb stay upright at the house anchor.
      ctx.save();transform(ctx,look);
      ctx.fillStyle='rgba(255,214,123,'+(opening*.2)+')';
      ctx.beginPath();ctx.moveTo(205,183);ctx.lineTo(227,183);
      ctx.lineTo(241,215);ctx.lineTo(193,215);ctx.closePath();ctx.fill();ctx.restore();
      ctx.save();ctx.translate(door.x,door.y);
      ctx.transform(1,tilt,0,1,0,0);
      ctx.fillStyle='#654b32';ctx.fillRect(-11,-37,23,37);
      ctx.fillStyle='#8b633b';ctx.fillRect(-9,-35,19,34);
      ctx.fillStyle='#bc9251';ctx.fillRect(-8,-3,18,3);
      const panel=22*Math.cos(opening*Math.PI*.49);
      ctx.fillStyle='#ae8450';ctx.fillRect(-11,-37,panel,37);
      ctx.fillStyle='#c7a064';ctx.fillRect(-11,-37,Math.max(1,panel-2),2);
      ctx.fillStyle='#805c38';ctx.fillRect(-11+panel,-37,2,37);
      if(panel>5){ctx.fillStyle='#e1bc70';ctx.fillRect(-14+panel,-17,2,2);}
      ctx.restore();
    }
    // Break the broad house shadow into the surrounding meadow with irregular grass.
    for(let i=0;i<35;i++) {
      const side=i%2?-1:1;
      const x=216+side*(46+random(i+910)*35);
      const y=177+random(i+421)*23;
      const p=world(x,y,0);
      ctx.fillStyle=i%3?'#9fc669':'#aacc75';
      ctx.fillRect(p.x,p.y,3+random(i+622)*7,1+random(i+46)*3);
      if(i%4===0) {
        ctx.fillStyle='#83ac58';ctx.fillRect(p.x+1,p.y-2,1,3);
      }
    }
    for(let i=0;i<3;i++){
      const phase=(time*.14+i/3)%1;ctx.globalAlpha=(1-phase)*.3;ctx.fillStyle='#fff1d7';
      const chimney=orchard.chimneyOrigins[frame];
      ctx.fillRect(door.x-214+chimney[0]*2+phase*9,
        door.y-208+chimney[1]*2-phase*25,4+phase*4,3+phase*4);
    }
    ctx.globalAlpha=1;ctx.restore();
  }
  function foreground(ctx,look,time,project){
    const world=project||fallback(look||0);ctx.save();ctx.imageSmoothingEnabled=false;
    windTree(ctx,14,world(-7,759,0),216,620,384,195,289,time,1);
    windTree(ctx,15,world(425,765,0),216,620,384,195,289,time,3);
    for(const [x,y] of [[25,613],[76,625],[170,666],[365,677],[416,640]]) {
      const p=world(x,y,0);
      ctx.fillStyle='#758e78';ctx.fillRect(p.x-5,p.y,11,5);
      ctx.fillStyle='#c6c5a0';ctx.fillRect(p.x-4,p.y-2,8,3);
      for(let k=0;k<4;k++) {
        const reed=world(x-9+k*4,y+2,0);
        ctx.fillStyle=k%2?'#739b56':'#9bb76d';
        ctx.fillRect(reed.x,reed.y-11-k%3*3,1,14+k%3*3);
      }
    }
    foliageShade(ctx,look,time);
    ctx.restore();
  }
  return {draw:draw,foreground:foreground,elevation:null,landmark:null};
}
if(typeof module!=='undefined')module.exports=createRingWorld;
