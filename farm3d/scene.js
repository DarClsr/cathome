'use strict';
function createFarm3D(terrain,riverAt){
  const T=THREE,scene=new T.Scene(),root=new T.Group();
  const renderer=new T.WebGLRenderer({alpha:true,antialias:false});
  renderer.setSize(432,768,false);
  const pitch=.56,lift=Math.sqrt(1-pitch*pitch);
  const camera=new T.OrthographicCamera(-216,216,400,-368,1,3000);
  camera.position.set(0,1200*pitch,1200*lift);camera.lookAt(0,0,0);
  scene.add(root,new T.HemisphereLight(0xfffdf5,0xffecd9,2.22));
  const sun=new T.DirectionalLight(0xfff3dd,1.45);
  sun.position.set(-360,890,-310);scene.add(sun);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-690,right:690,top:690,bottom:-690,near:10,far:2100});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=1.2;
  const land=createLandscape(T,root,terrain,riverAt,pitch,lift);
  const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1);
  const material=new T.MeshLambertMaterial({flatShading:true});
  function batch(parent,geometry,items){
    const mesh=new T.InstancedMesh(geometry,material,items.length);
    items.forEach(([x,y,z,w,h,d,color],i)=>{
      mesh.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(i,new T.Color(color));
    });
    mesh.castShadow=true;parent.add(mesh);
  }
  function group(x,y){
    const g=new T.Group();g.position.set(x-216,0,(y-400)/pitch);root.add(g);return g;
  }
  const home=group(216,183),unit=1.56/lift;
  // Keep the turntable model intact and tint its clay, plaster and beams here.
  const paint=farmHouse.colors.slice();
  paint.splice(1,12,0x88513b,0xa76c48,0xc48a52,0xeeb776,0xffdb9d,0xffedbb,
    0xba613d,0xd97741,0xe98a49,0xf49b51,0xffaf60,0xffc781);
  const blocks=farmHouse.runs.map(([x,y,z,w,c])=>[(x+w/2-36)*2.18,(z+.5)*unit,(y+.5-62)*1.38,w*2.18,unit,1.38,paint[c]]);
  blocks.push([0,23,-3,26,36,1,0x512c24]);
  batch(home,cube,blocks);
  const door=new T.Group();door.position.set(-13,0,0);home.add(door);
  batch(door,cube,[[13,23,0,26,36,2,0xb16a39],[22,22,2,3,3,3,0xffcf55],
    ...[5,11,17,23].map(x=>[x,23,1,1,36,1,0x96522e])]);
  // One box spans each solid row of a rounded voxel cluster.
  function cluster(rows,x,y,z,rx,ry,rz,step,tones){
    for(let j=-ry+step/2;j<ry;j+=step){
      for(let k=-rz+step/2;k<rz;k+=step){
        const span=1-(j/ry)**2-(k/rz)**2;
        if(span<=0)continue;
        const half=Math.max(1,Math.round(Math.sqrt(span)*rx/step))*step;
        const color=tones[j>ry*.46?2:j>-.35*ry?1:0];
        rows.push([x,y+j,z+k,half*2,step,step,color]);
      }
    }
  }
  const crowns=[];
  const green=[0x407942,0x579f4a,0x7dbf54],lime=[0x529246,0x78b94e,0xa6d45c];
  const orange=[0xd97729,0xf99b28,0xffc443];
  for(const [x,y,s] of [[78,196,.81],[353,197,.92],[-8,779,1.09],[437,783,1.1]]){
    const trunk=group(x,y);trunk.scale.setScalar(s);
    batch(trunk,cube,[[0,32,0,14,64,14,0x966035],[-4,32,7,5,64,2,0xc9914c],
      [0,4,0,20,8,18,0x8e5932]]);
    const crown=new T.Group();trunk.add(crown);crown.position.y=84;crowns.push(crown);
    const rows=[];
    const side=x<216?1:-1;
    cluster(rows,0,-17,0,52,31,44,4,green);
    cluster(rows,-20*side,9,2,38,34,42,4,green);
    cluster(rows,19*side,13,5,38,34,42,4,lime);
    cluster(rows,side>0?-11:5,side>0?32:37,-1,40,28,36,4,lime);
    cluster(rows,side>0?32:-32,23,13,24,22,24,4,green);
    cluster(rows,-6*side,7,29,31,25,24,4,green);
    for(const [a,h,d] of [[-39,19,29],[-21,-11,43],[2,13,50],[29,27,35],
          [39,1,34],[20,-18,39],[-7,-30,37],[-16,38,28],[49,10,11],[-48,-3,12]]){
      const px=a*side+(side>0?3:0);
      cluster(rows,px,h,d,9,9,9,3,orange);
      rows.push([px+3,h+9,d,8,3,5,0x43743a],[px-3,h+4,d+8,4,3,2,0xffed98]);
    }
    batch(crown,cube,rows);
  }
  const fence=[];
  for(const side of [-1,1]){
    for(let i=0;i<14;i++)fence.push([side*(53+i*16),11,0,3,22,3,0xffedbd]);
    for(const y of [6,15])fence.push([side*157,y,-3,210,3,3,0xffe7ad]);
  }
  batch(group(216,205),cube,fence);
  // Raised flower beds leave the walking lanes and the front steps clear.
  const beds=[[124,200],[297,203],[30,194],[398,200],[22,604],[372,612]];
  const garden=[];
  for(const [index,[x,y]] of beds.entries()){
    const scale=index<2?1:.72;
    const base=land.elevation(x,y)/lift;
    const a=x-216,b=(y-400)/pitch;
    cluster(garden,a-7,base+8*scale,b-14,18*scale,13*scale,13,3,green);
    cluster(garden,a+9,base+6*scale,b-10,14*scale,10*scale,10,3,lime);
    for(let i=-2;i<=2;i++){
      const px=a+i*8,py=base+(i===0?16:8+(i+index+2)%3*3),pz=b+5+Math.abs(i)*2;
      const petal=[0xffaeae,0xfff8dc,0xf58882,0xffdb7e,0xfff6e0][(i+index+2)%5];
      garden.push([px,(py+base)/2,pz,2,py-base,2,0x568544],
        [px-2,base+4,pz,5,3,3,0x91b74c],[px,py,pz,8,3,4,petal],
        [px,py,pz,4,7,4,petal],[px,py,pz+2,3,3,2,0xffb536]);
    }
  }
  batch(root,cube,garden);
  const butterflies=beds.slice(0,2).map(([x,y],i)=>{
    const insect=group(x,y);
    const wings=[-1,1].map(side=>{
      const wing=new T.Group();insect.add(wing);
      batch(wing,cube,[[side*3,0,0,5,2,6,i?0xffcc56:0xd19cf3],
        [side*5,0,-2,3,2,4,0xfff7dc]]);
      return wing;
    });
    batch(insect,cube,[[0,0,0,1.5,2,6,0x634536]]);
    return {insect,wings,rest:land.elevation(x,y)/lift+20,x,y};
  });
  const bridge=[];
  for(let i=-8;i<=8;i++)bridge.push([0,4+6*Math.cos(i*.19),9*i,76,6,8.6,i%2?0xdca66c:0xe7b977]);
  for(const x of [-36,36]){
    bridge.push([x,21,0,5,5,148,0xb57543]);
    for(const z of [-71,0,71])bridge.push([x,12,z,8,32,8,0x99603c],[x,29,z,9,3,9,0xf1ba76]);
  }
  batch(group(300,655),cube,bridge);
  for(const [x,y] of [[8,404],[425,497]]){
    const box=group(x,y);
    batch(box,cube,[[0,10,0,29,20,22,0xb67944],[0,18,0,31,4,24,0xf2bf78]]);
    batch(box,ball,Array.from({length:6},(_,i)=>[(i%3-1)*9,21,i<3?-5:5,5,5,5,0xfa9623]));
  }
  const stones=[],reeds=[];
  for(let i=0;i<94;i++){
    const x=(i*137)%620-94,[mid,r]=land.channel(x);
    const side=i%2?1:-1,w=2+(i*11)%6;
    const bank=i%3===0;
    const y=mid+side*(bank?r-2:(r-5)*((i*43)%29)/29);
    if(bank&&Math.abs(x-300)>47){
      for(let j=0;j<4;j++){
        const h=10+(j*7+i)%10;
        reeds.push([x-216+j*3,h/2-6,(y-400)/pitch-j,2,h,2,j%2?0xaec758:0x69934d]);
      }
    }
    stones.push([x-216,bank?-1:-15+(i%7),(y-400)/pitch,w,bank?8:w*.85,w*1.2,
      [0xa7aa82,0x9db1a6,0x657f78,0xd5c09c][i%4]]);
  }
  batch(root,ball,stones);
  batch(root,cube,reeds);
  const fish=[0xff9527,0xffcb57,0xff8841].map(color=>{
    const body=new T.Group();root.add(body);
    batch(body,ball,[[0,0,0,6,2,3.5,color],[-6,0,0,2,1,4,color],[3,1,0,2,1,3,0xfff1cd]]);
    return body;
  });
  return {refresh:land.refresh,elevation:land.elevation,draw(ctx,look,time,opening){
    land.update(time);
    butterflies.forEach(({insect,wings,rest,x,y},i)=>{
      const t=Math.min(1,((time+i*5)%12)/9)*Math.PI*2;
      const flight=(1-Math.cos(t))/2;
      insect.position.set(x-216+(i?1:-1)*flight*(81+28*Math.sin(2*t)),
        rest+flight*(27+10*Math.sin(5*t)),(y-400)/pitch+5+flight*(65+45*Math.cos(3*t)));
      insect.rotation.y=Math.sin(t)*.9;
      const flap=.75+(.14+.58*flight)*Math.sin(time*(t===2*Math.PI?4:16)+i);
      wings[0].rotation.z=-flap;wings[1].rotation.z=flap;
    });
    fish.forEach((body,i)=>{
      const x=(time*(13+i*2)+i*222+126)%680-124;
      const [mid,r]=land.channel(x);
      const y=mid+Math.sin(time*.9+i*3)*r*.34;
      body.position.set(x-216,-8,(y-400)/pitch);
      body.rotation.y=-Math.atan2(land.channel(x+4)[0]-mid,4*pitch)+.18*Math.sin(time*6+i);
    });
    root.rotation.y=-look*Math.PI/35;
    door.rotation.y=-opening*1.48;
    crowns.forEach((c,i)=>c.rotation.z=.047*Math.sin(time*1.25+i));
    renderer.render(scene,camera);ctx.drawImage(renderer.domElement,0,0);
  }};
}


