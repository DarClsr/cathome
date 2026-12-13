'use strict';
// Coordinates in the meadow use the same projected pixels as the path planner.
function createLandscape(T,root,canvas,riverAt,pitch,lift){
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=map.magFilter=T.NearestFilter;
  map.generateMipmaps=false;
  const clock={value:0};
  function channel(x){
    const r=riverAt(x/2);
    return [14+2*r.y,2*r.width];
  }
  function grassHeight(x,y){
    const margin=Math.max(Math.abs(x-216)-178,Math.abs(y-403)-178);
    const hill=Math.max(0,Math.min(1,margin/44));
    const wave=Math.sin(x*.034+y*.017)*Math.cos(y*.052);
    const flat=Math.min(1,Math.abs(x-216)/70,Math.abs(x-300)/48);
    return (1.6+wave*1.6)*Math.min(1,Math.abs(y-183)/54)+hill*flat*(5+4*wave);
  }
  function strip(rows,point,material){
    const positions=[],uv=[],indices=[];
    for(let i=0;i<=189;i++){
      const x=i*4-162,[mid,r]=channel(x);
      for(let j=0;j<rows;j++){
        const [y,h,u=(x+162)/756,v=1-y/950]=point(x,mid,r,j);
        positions.push(x-216,h,(y-400)/pitch);uv.push(u,v);
        const a=i*rows+j;
        if(i&&j)indices.push(a-rows-1,a-rows,a-1,a-1,a-rows,a);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;root.add(mesh);
  }
  const turf=new T.MeshLambertMaterial({map});
  for(const side of [-1,1]){
    const n=side<0?54:30;
    strip(n+1,(x,m,r,j)=>{
      const edge=m+side*r;
      const y=side<0?165+(edge-165)*j/n:edge+(950-edge)*j/n;
      return [y,grassHeight(x,y)];
    },turf);
    const strata=[0x769f4f,0x99754b,0x68563e];
    strata.forEach((color,k)=>{
      strip(2,(x,m,r,j)=>{
        const edge=m+side*r,t=k+(side<0?j:1-j);
        return [edge-side*[0,1,3,6][t],[grassHeight(x,edge),-1,-7,-18][t]];
      },new T.MeshLambertMaterial({color,side:T.DoubleSide}));
    });
  }
  strip(2,(x,m,r,j)=>[m+(2*j-1)*r,-17],new T.MeshLambertMaterial({color:0x548c85}));
  const water=new T.MeshLambertMaterial({color:0x69d9d6,transparent:true,opacity:.78,depthWrite:false});
  water.onBeforeCompile=shader=>{
    shader.uniforms.streamTime=clock;
    shader.vertexShader='varying vec2 flowUV; uniform float streamTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      flowUV=uv;
      transformed.y+=.52*sin(uv.x*.095-streamTime*2.2+uv.y*9.);
    `);
    shader.fragmentShader='varying vec2 flowUV; uniform float streamTime;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=floor(flowUV*vec2(.5,22.));
      float edge=abs(flowUV.y*2.-1.);
      float run=p.x-streamTime*10.;
      float ripple=sin(run*.31+p.y*4.)+sin(run*.15-p.y*1.7+streamTime);
      float reflected=sin(p.x*.12+streamTime+p.y*2.)*.055;
      float shade=smoothstep(.46,1.,edge+reflected);
      float bank=smoothstep(.67,.86,edge+reflected+ripple*.055);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.25,.30),shade*.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.32,.16),bank*.53);
      float pier=abs(flowUV.x-300.+ripple*2.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.16,.08),.32*(1.-smoothstep(38.,47.,pier)));
      diffuseColor.rgb+=vec3(.05,.095,.09)*smoothstep(.1,1.4,ripple);
      float glint=smoothstep(1.65,1.88,ripple);
      diffuseColor.rgb+=vec3(.86,.84,.72)*glint;
      diffuseColor.a=.59+.23*shade+.17*glint;
    `);
  };
  strip(12,(x,m,r,j)=>[m+(j/11*2-1)*r,-5,x,j/11],water);
  return {refresh(){map.needsUpdate=true;},update(t){clock.value=t;},
    elevation(x,y){return grassHeight(x,y)*lift;},channel};
}
