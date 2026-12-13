'use strict';
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)));
renderer.setSize(420,820,false);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-210,210,410,-410,1,3000);
const tilt = .21, floorY = 616, height = 60;
camera.position.set(0,1000*Math.sin(tilt),1000*Math.cos(tilt));
camera.lookAt(0,0,0);
const world = new THREE.Group();
world.position.y = (410-floorY)/Math.cos(tilt);
scene.add(world);
const projectY = (y,z=0) => floorY - y*Math.cos(tilt) + z*Math.sin(tilt);

function group(parent,x=0,y=0,z=0) {
  const node = new THREE.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
function mesh(parent,geometry,material,x=0,y=0,z=0) {
  const node = new THREE.Mesh(geometry,material);
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
function texture(width,h,paint) {
  const sheet = document.createElement('canvas');
  sheet.width=width; sheet.height=h;
  paint(sheet.getContext('2d'));
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
// Warm light from the bedside lamp and a lavender edge from the moon.
scene.add(new THREE.HemisphereLight(0xffefff,0xffb59a,1.26));
const key = new THREE.DirectionalLight(0xffede0,2.5);
key.position.set(-270,460,350);
key.target.position.y=-30;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
key.castShadow=true;
key.shadow.mapSize.set(1024,1024);
Object.assign(key.shadow.camera,{left:-320,right:320,top:300,bottom:-300,near:100,far:1050});
key.shadow.normalBias=1.1;
key.shadow.bias=-.00045;
scene.add(key,key.target);
const rim = new THREE.DirectionalLight(0xb9caff,3.9);
rim.position.set(4,3,-4);
scene.add(rim);
const bounceLight=new THREE.DirectionalLight(0xffc79b,.54);
bounceLight.position.set(2,-1,4);
scene.add(bounceLight);
const mats = new Map();
function plush(color) {
  if (!mats.has(color)) mats.set(color,new THREE.MeshLambertMaterial({color}));
  return mats.get(color);
}
const sphere = new THREE.SphereGeometry(1,48,32);
function oval(parent,color,x,y,z,w,h,d,geo=sphere) {
  const o = mesh(parent,geo,typeof color==='string'?plush(color):color,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
const shadowMap = texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#57233fcc');g.addColorStop(.55,'#70224677');g.addColorStop(1,'#78244a00');
  c.fillStyle=g;c.fillRect(0,0,128,128);
});
function shadow(parent,x,y,z,w,d,opacity=.55) {
  const m = new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity,depthWrite:false});
  const s = mesh(parent,new THREE.PlaneGeometry(w,d),m,x,y,z);
  s.rotation.x=-Math.PI/2;
  return s;
}
function arc(parent,color,points,r) {
  const curve = new THREE.CatmullRomCurve3(points.map(a=>new THREE.Vector3(...a)));
  const o = mesh(parent,new THREE.TubeGeometry(curve,24,r,10),plush(color));
  for(const p of [points[0],points.at(-1)]) oval(parent,color,...p,r,r,r);
  return o;
}

// Sample a tiny two-tone fleece texture on the toy surfaces. The grazing
// highlight is strongest along the silhouette of the fur.
const fleece=texture(256,256,c=>{
  c.fillStyle='#aaa';c.fillRect(0,0,256,256);
  for(let i=0;i<26000;i++){
    c.fillStyle=i%2?'#ffffffad':'#2821328c';
    c.fillRect(Math.random()*256,Math.random()*256,1,2+Math.random()*3);
  }
});
fleece.wrapS=fleece.wrapT=THREE.RepeatWrapping;
function velvet(color,map=null) {
  const mat=new THREE.MeshLambertMaterial({color,map});
  mat.onBeforeCompile=s=>{
    s.uniforms.fleece={value:fleece};
    s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlocalP=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));');
    s.fragmentShader='uniform sampler2D fleece; varying vec3 localP;\n'+s.fragmentShader.replace('#include <opaque_fragment>', `
      float fiber=texture2D(fleece,(localP.xy+0.35*localP.z)/114.0).r;
      float nap=pow(1.0-clamp(normal.z,0.0,1.0),2.0);
      outgoingLight *= 0.92 + 0.20 * fiber;
      outgoingLight += (vec3(.95,.63,.44)+vec3(.0,.16,.58)*normal.x)*nap*(.25+fiber*.72);
      #include <opaque_fragment>`);
  };
  return mat;
}

const cream=velvet('#fff1d5'), ginger=velvet('#ffac57');
const bed = group(world);
const bedShadow=shadow(world,0,-62,0,372,333,1);
shadow(bed,0,-61,5,325,226,.96);
oval(bed,'#b74b65',0,-37,0,138,25,91);
const bolster = mesh(bed,new THREE.TorusGeometry(106,29,40,108),velvet('#f6738a'),0,-18,0);
bolster.rotation.x=Math.PI/2;
bolster.scale.set(1.08,.72,1.13);
const piping = mesh(bed,new THREE.TorusGeometry(134,2.1,8,96),cream,0,-24,0);
piping.rotation.x=Math.PI/2;
piping.scale.set(1.08,.72,1);
oval(bed,cream,0,-6,0,105,12,68);
shadow(bed,0,7,0,202,134,.46);
const patch = group(bed,0,-21,98);
patch.rotation.x=-tilt;
oval(patch,'#cc565f',0,0,-1,30,20,6);
oval(patch,cream,0,0,1,27,17.6,6);
oval(patch,'#f38481',0,-3,7,8,5.9,2);
for(let i=0;i<4;i++) oval(patch,'#f38481',(i-1.5)*6.6,i===0||i===3?3:8,7,2.7,3.3,1.7);
for(let i=-10;i<=10;i++) {
  if(Math.abs(i)<3)continue;
  const a=i*.13;
  const stitch=oval(bed,'#ffb8ab',142*Math.sin(a),-13,95*Math.cos(a),3.2,1.05,1.1);
  stitch.rotation.y=a;
}

// A broad, low cheek line gives the kitten a squashed sleeping pose.
const faceGeo = new THREE.SphereGeometry(1,80,56);
const xyz = faceGeo.attributes.position;
for(let i=0;i<xyz.count;i++){
  const y=xyz.getY(i),x=xyz.getX(i)*(1-.16*y);
  xyz.setX(i,x);
  xyz.setY(i,y<0?y*(1-.19*y*y):y);
  faceGeo.attributes.uv.setXY(i,.5+x*.48,.5+y*.49);
}
faceGeo.computeVertexNormals();
const coat=texture(768,576,c=>{
  c.scale(4,4);
  c.fillStyle='#ffae58';c.fillRect(0,0,192,144);
  c.fillStyle='#d86c30';
  c.fill(new Path2D('M47 0C45 45 68 58 66 0 M83 0C74 57 104 61 106 0 M123 0C117 48 142 50 144 0 M0 45Q58 68 0 62 M0 71Q55 78 0 84 M192 45Q134 68 192 62 M192 71Q137 78 192 84'));
  c.fillStyle='#fff3dc';
  c.fill(new Path2D('M0 99C16 83 32 82 57 83C83 84 84 54 96 54C108 54 109 84 135 83C160 82 176 83 192 99V144H0Z'));
  for (const x of [43,149]) {
    const blush=c.createRadialGradient(x,95,2,x,94,20);
    blush.addColorStop(0,'#ff777a');blush.addColorStop(1,'#ff827900');
    c.fillStyle=blush;c.fillRect(x-21,74,42,41);
    c.fillStyle='#fffcde';
    for(let i=0;i<3;i++){
      c.beginPath();c.arc(x-6+6*i,94+i%2*4,1.7,0,7);c.fill();
    }
  }
});
const cat = group(world);
const body = oval(cat,ginger,35,48,-10,76,53,66);
const tail = group(cat,78,20,4);
const curl = new THREE.CatmullRomCurve3([[0,0,0],[27,0,6],[47,19,3],[48,47,0],[33,66,-2],[19,65,0]]
  .map(p=>new THREE.Vector3(...p)));
const rings = texture(512,8,c=>{
  c.fillStyle='#ffac57';c.fillRect(0,0,512,8);
  c.fillStyle='#d96b33';c.fillRect(118,0,50,8);c.fillRect(254,0,46,8);
  c.fillStyle='#fff1d5';c.fillRect(372,0,140,8);
});
mesh(tail,new THREE.TubeGeometry(curl,60,16,24),velvet('#fff',rings));
oval(tail,cream,19,65,0,16,16,16);
oval(cat,cream,63,10,46,25,15,22);
const head = group(cat,-27,61,29);
head.rotation.x=-tilt;
const face = oval(head,velvet('#fff',coat),0,0,0,83,69,61,faceGeo);
const earGeo = sphere.clone();
for(let i=0;i<earGeo.attributes.position.count;i++) {
  const p=earGeo.attributes.position,y=p.getY(i);
  p.setX(i,p.getX(i)*(1-.54*y));
}
earGeo.computeVertexNormals();
const paws=[],ears=[];
const eyes={sleep:group(head),happy:group(head),awake:group(head)};
const ink='#482338';
for(const side of [-1,1]) {
  const ear=group(head,side*54,48,-5);
  ears.push(ear);
  ear.rotation.z=-side*.56;
  oval(ear,ginger,0,0,0,25,36,20,earGeo);
  oval(ear,velvet('#ff9183'),0,2,10,16,25,12,earGeo);
  const paw=group(cat,-27+side*45,6,73);
  oval(paw,cream,0,3,-6,22,16,20);
  for(let j=-1;j<=1;j++)oval(paw,cream,11*j,-2,6-Math.abs(j)*2,10,12-Math.abs(j)*1.8,13);
  paws.push(paw);
  for(let i=0;i<2;i++){
    arc(head,'#fff4d6',[[side*67,-13-i*6,39],[side*82,-10-i*10,34],[side*94,-7-i*15,29]],1);
  }
  // Raised eyelids and muzzle stay visible when the head turns to be petted.
  oval(head,cream,side*10,-17,55,15,11,8);
  arc(eyes.sleep,ink,[[side*22,-5,59],[side*29,-9,57],[side*37,-8,55],[side*46,-2,51]],2.8);
  arc(eyes.happy,ink,[[side*22,-7,59],[side*33,0,57],[side*45,-7,52]],2.8);
  const eye=group(eyes.awake,side*34,-2,55);
  eye.rotation.y=side*.32;
  oval(eye,ink,0,0,0,10,13,6);
  oval(eye,'#ffffff',-3,5,5,3.6,3.6,2);
  oval(eye,'#ffe1ca',4,-5,5,1.7,1.7,1.4);
}
const smile=group(head);
arc(smile,ink,[[-10,-21,62],[-6,-23.5,63],[0,-20,63],[6,-23.5,63],[10,-21,62]],1.4);
oval(eyes.awake,ink,0,-25,62,5,6,3);
const nose=oval(head,'#ba5352',0,-13,63,6,4.7,4,earGeo);
nose.rotation.z=Math.PI;
oval(head,'#ffddd1',-2,-11.8,66.6,1.5,.9,.6);

// Little stocking cap with a folded tip, a cream brim and a pompom.
const hat=group(head,-15,55,9);
hat.rotation.z=.22;
const capCloth=velvet('#7780dc');
const cap=oval(hat,capCloth,-1,13,-3,39,34,32,earGeo);
cap.rotation.z=.2;
const tip=oval(hat,capCloth,-26,30,4,16,30,15,earGeo);
tip.rotation.z=2.28;
oval(hat,cream,-51,14,12,13,13,13);
const brim=mesh(hat,new THREE.TorusGeometry(34,8,16,64),cream);
brim.rotation.x=Math.PI/2;
brim.scale.y=.85;
const catShade = shadow(world,0,0,0,224,145,.62);
for (const toy of [cat,bed])toy.traverse(obj=>{
  if(obj.isMesh && !obj.material.transparent)obj.castShadow=obj.receiveShadow=true;
});

// A rounded cuboid with face graphics and a soft contact gradient under the next layer.
function cushion(w,h,d,r) {
  const geo=new THREE.BoxGeometry(w,h,d,40,16,20);
  const p=geo.attributes.position;
  const bounds=new THREE.Vector3(w/2-r,h/2-r,d/2-r);
  const lo=bounds.clone().negate();
  const point=new THREE.Vector3(),base=new THREE.Vector3();
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i);
    base.copy(point).clamp(lo,bounds);
    point.sub(base).setLength(r).add(base);
    const swell = Math.max(0,1-(point.y*2/h)**2);
    p.setXYZ(i,point.x*(1+swell*.028),point.y,point.z*(1+swell*.12));
    geo.attributes.uv.setXY(i,point.x/w+.5,point.y/h+.5);
  }
  geo.computeVertexNormals();
  return geo;
}
const palette = [
  ['#ffc4e1','#ff639b','#de365f'],['#a9ffef','#46e3c4','#0c94b5'],
  ['#fff8a7','#ffc737','#ff8d16'],['#edd2ff','#b88cff','#7640d8'],
  ['#ffcfba','#ff8d75','#ef4556'],['#cdfbff','#7bd8ff','#548fdc']
];
function candy(i) {
  const map=texture(880,240,c=>{
    c.scale(4,4);
    const paint=c.createLinearGradient(0,0,0,60);
    const [top,mid,bottom]=palette[i];
    paint.addColorStop(0,mid);paint.addColorStop(.21,top);paint.addColorStop(.5,mid);
    paint.addColorStop(.85,bottom);paint.addColorStop(.95,mid);paint.addColorStop(1,top);
    c.fillStyle=paint;c.fillRect(0,0,220,60);
    const ink='#643446';
    function dot(x,y,w,h,color) {
      c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
    function line(d,color,w) {
      c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke(new Path2D(d));
    }
    for(let j=0;j<21;j++) {
      const x=12+((j*17+i*31)%53)+(j%2?139:0);
      const y=19+((j*29+i*7)%27),r=1+j%5*.6;
      dot(x,y,r,r,bottom+'45');
      dot(x,y+.65,r,r*.84,'#fffeee55');
      dot(x-.4*r,y-.5*r,r*.35,r*.28,'#ffffffe3');
    }
    line('M12 22Q14 12 29 12','#ffffffe5',5.4);
    line('M37 12h5M179 11h18','#ffffffbf',3);
    line('M21 51Q103 54 199 51','#ffffff66',1.5);
    for(const side of [-1,1]){
      const x=110+side*22;
      dot(x+side*8,35,7,3.8,'#ff717fa1');
      if(i===2 || i===4) line('M'+(x-5)+' 30q5 -8 10 0',ink,3.4);
      else {dot(x,28,3.8,5.2,ink);dot(x-1,26.3,1.2,1.2,'white');}
    }
    if(i===3)dot(110,33,3.2,4.1,ink);
    else if(i===1 || i===4)line('M103 32q3 6 7 0q4 6 7 0',ink,2.9);
    else line('M105 32q5 6 10 0',ink,3);
  });
  const mat=new THREE.MeshPhongMaterial({map,shininess:67,specular:0x563649});
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
      // Reflected window, bright edges and light scattered through the lower rim.
      vec3 jelly = diffuseColor.rgb;
      float edge = pow(1.0-max(0.0,normal.z),2.0);
      float glow = smoothstep(.0,.72,-normal.y);
      float strip = exp(-pow(abs(normal.y-.36)*15.0,2.0));
      outgoingLight = mix(outgoingLight,jelly,.26) + jelly*glow*.78;
      outgoingLight += edge*vec3(.42,.4,.6) + .13*strip;
      #include <opaque_fragment>`);
  };
  return mat;
}
const candyMats=palette.map((_,i)=>candy(i));
const candyGeo=cushion(220,height,124,21);
const layers=candyMats.map(mat=>{
  const block=group(world);
  const shape=mesh(block,candyGeo,mat);
  shape.castShadow=shape.receiveShadow=true;
  const shade=shadow(block,0,height/2+.7,0,244,142,.68);
  return {block,shape,shade};
});
const sparkShape = new THREE.Shape();
for(let i=0;i<10;i++){
  const r=i%2?.51:1;
  const a=i*Math.PI/5;
  const x=Math.sin(a)*r,y=Math.cos(a)*r;
  if(i===0) sparkShape.moveTo(x,y);else sparkShape.lineTo(x,y);
}
sparkShape.closePath();
const sparkGeo=new THREE.ExtrudeGeometry(sparkShape,{depth:.18,bevelThickness:.06,bevelSize:.1,bevelSegments:3});
const stars = Array.from({length:14},(_,i)=>mesh(world,sparkGeo,plush(['#fff1ab','#ff8a98','#ffcc49'][i%3])));
const gold = new THREE.MeshPhongMaterial({color:'#ffbb38',specular:'#fff095',shininess:16});
const starPin=mesh(hat,sparkGeo,gold,4,19,28);
starPin.scale.setScalar(8);
starPin.rotation.z=-.42;

const bell=group(world);
mesh(bell,new THREE.TorusGeometry(5,2.5,8,24),gold,0,15);
oval(bell,gold,0,0,0,15,15,15);
oval(bell,ink,0,-5,14,3.2,3.2,1.6);
arc(bell,ink,[[0,-5,15],[0,-10,11],[0,-14,6]],1.35);
mesh(bell,new THREE.TorusGeometry(15,1.35,8,40),gold,0,1).rotation.x=Math.PI/2;
for(const side of [-1,1]){
  oval(bell,'#fa4268',side*9,18,5,10,6,6).rotation.z=side*.34;
}
oval(bell,'#ff8e9a',0,17,7,5.5,5.5,5.5);
const bubble=group(world);
const film=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`
    varying vec3 n;
    void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`
    varying vec3 n;
    void main(){
      vec3 N=normalize(n);
      float f=pow(1.0-abs(N.z),1.75);
      vec3 hue=.72+.28*cos(vec3(0.,2.,4.)+8.*N.z+2.*N.x);
      float gleam=smoothstep(.99,1.,dot(N,normalize(vec3(-.55,.65,.52))));
      gl_FragColor=vec4(mix(hue,vec3(1.),gleam),clamp(.07+f+gleam,0.,1.));
    }`
});
oval(bubble,film,0,0,0,143,143,158);
