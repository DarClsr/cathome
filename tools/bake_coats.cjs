// Build the alternate coats from PixelLab sprites. Run with Node and pngjs 7.
const { PNG } = require('pngjs');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'ring');
const gallery = path.join(__dirname, 'roles');
const load = f => PNG.sync.read(fs.readFileSync(f));
const save = (f,a) => fs.writeFileSync(f, PNG.sync.write(a,{deflateLevel:6}));
const palettes = {
 橘糖:'ffbd6d f4a55a eb974f db8042 c26538 b95b32',
 银灰:'d6d4e0 afaec4 a39fb7 867e9a 534862 473b57',
 蜂蜜:'ffedc1 ffdda2 ecc48e c99d75 995d41 754934',
 可可:'c28b68 986148 8d553e 784534 5c352b 532b23',
 雾蓝:'c1d4dd 90aabd 829eb1 697f97 485970 3b485f',
 墨黑:'797482 514e5c 474351 3d3946 2a2633 211e27',
 玫瑰:'ffddd7 e9b0b0 e1a4a1 d58d90 b46d77 a75b68',
 青瓷:'c7e7d9 92c5b6 7db5a5 67978c 446f67 345e5e',
 奶霜:'fffdf5 f7ebd4 ebd7b7 dcc29e c9a686 b79275',
 丁香:'eae2fc cbb9df bda8d1 a687bc 805e96 614673',
};
const groups = {
 round:['雾蓝','奶霜','可可','玫瑰'],long:['墨黑','蜂蜜','雾蓝','橘糖'],
 short:['香草','雾蓝','橘糖','丁香'],fluff:['奶咖','银灰','蜂蜜','青瓷'],
 fold:['蜜桃','雾蓝','蜂蜜','可可'],siam:['重点色','银灰','玫瑰','青瓷'],
 bob:['三花','银灰','蜂蜜','丁香'],
 orange:['橘糖','银灰','蜂蜜','深灰'],kitten:['香草','雾蓝','玫瑰','橘糖'],
 angry:['赤橘','可可','雾蓝','墨黑'],turn:['灰褐','玫瑰','蜂蜜','银灰'],
 push:['栗棕','雾蓝','蜂蜜','墨黑'],twin:['紫灰','蜂蜜','青瓷','玫瑰']
};

for (const [k,base] of Object.entries({sleep:'fluff',awake:'fluff',shy:'fold',leap:'siam',mother:'bob'}))
 groups[k]=groups[base];
const ramps = {
 round:palettes.雾蓝,long:palettes.墨黑,
 short:'fff3dc feeacd f8d7ad ebb989 e4a875 a37454',
 fluff:'fffcf6 f7eee2 f4e4d6 dbbfa7 8d6a5b 563f38',
 fold:'fac7ad e8b49b dea78f cc8c76 d08d75 995949',
 siam:'ffe8d4 f8dfc2 eac7a4 c69877 7d5540 4b352a',
 bob:'ffffff fffcf6 efe2d5 dac6b7 424142 342731',
};
const parse=s=>s.split(' ').map(x=>parseInt(x,16));
function colors(key) {
 const direct=ramps[key]?parse(ramps[key]):[];
 const targets=groups[key].slice(1).map(n=>parse(palettes[n] || palettes.墨黑));
 const memo=new Map();
 return function(code) {
  if(memo.has(code))return memo.get(code);
  const r=code>>16,g=code>>8&255,b=code&255;
  const y=(r+2*g+b)/4;
  let m=direct.indexOf(code);
  // Keep ink, highlights, pink skin, ribbons, eyes, bells and collars.
  if(m<0 && y>78 && code!==0xfff5e6 && !(b>g+15) && !(g>r+5) &&
    !(r>g+44 && b>=g-11 && key!=='shy' && key!=='fold') && !(g>175&&b<95)){
   const warm=r-b>12 && g>=b && g-b>4;
   switch(key) {
    case 'round':case 'long':break;
    case 'bob':case 'mother':
     if(warm&&r-b>60)m=y>181?0:1;
     else if(y>222&&b<248&&r-b>8)m=y>240?0:1;
     break;
    case 'twin':case 'turn':
     if(Math.max(r,g,b)-Math.min(r,g,b)<26 && y<232)m=y>196?1:y>154?2:4;
     break;
    case 'push':case 'angry':
     if(warm&&g-b>18&&y<209)m=y>166?0:y>126?1:y>105?3:4;
     break;
    case 'fold':case 'shy':
     if(warm&&y<220)m=y>201?0:y>174?1:y>150?3:4;
     break;
    case 'sleep':case 'fluff':case 'awake':
     if(r>=g&&g>=b&&y>150&&y<251)m=y>242?0:y>221?1:y>196?2:3;
     break;
    default:
     if(warm&&y>144&&y<244)m=y>238?0:y>216?1:y>192?2:y>168?3:4;
   }
  }
  const values=targets.map(t=>m<0?code:t[m]);
  memo.set(code,values);
  return values;
 };
}
function bank(src,key,x,y,w,h) {
 const output=new PNG({width:w,height:h*4});
 PNG.bitblt(src,output,x,y,w,h,0,0);
 const convert=colors(key),data=output.data,stride=w*h*4;
 for(let p=0;p<stride;p+=4) {
  const alpha=data[p+3];
  if(!alpha)continue;
  const c=data.readUIntBE(p,3);
  const mapped=alpha===255?convert(c):[c,c,c];
  for(let i=1;i<=3;i++){
   data.writeUIntBE(mapped[i-1],p+i*stride,3);
   data[p+i*stride+3]=alpha;
  }
 }
 return output;
}
for(const key of Object.keys(groups)){
 const file=path.join(gallery,key+'.png');
 if(!fs.existsSync(file))continue;
 const sheet=bank(load(file),key,0,0,84,84);
 if(key==='orange'){
  const src=load(path.join(root,'cats.png'));
  for(let i=0;i<4;i++)PNG.bitblt(src,sheet,0,(i*24+4)*84,84,84,0,i*84);
 }
 save(path.join(gallery,key+'-coats.png'),sheet);
}
fs.writeFileSync(path.join(gallery,'swatches.js'),'const swatches = '+JSON.stringify(groups,null,2)+';\n');
if(process.argv.includes('--gallery'))process.exit(0);
const folder=path.join(root,'coats');
fs.mkdirSync(folder,{recursive:true});
for(const name of ['idle','cats']){
 const src=load(path.join(root,name+'-shapes.png'));
 Object.keys(ramps).forEach((id,i)=>{
  const w=src.width/2,h=24*84;
  const out=bank(src,id,Math.floor(i/4)*w,i%4*h,w,h);
  save(path.join(folder,name+'-'+(i+1)+'.png'),out);
  console.log(name,id);
 });
}
