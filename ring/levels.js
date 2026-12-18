'use strict';
// Direction order matches demo.js: down, left, up, right.
const RingLevels = (() => {
  const dx=[0,-1,0,1],dy=[1,0,-1,0];
  const first=[0,2,3,0,3,2,3,3,1,1,1,1,3,2,3,0];
  const cache=new Map();
  function next(i,d,cols,rows) {
    const x=i%cols+dx[d],y=Math.floor(i/cols)+dy[d];
    return x<0||x>=cols||y<0||y>=rows?-1:y*cols+x;
  }
  // The entire forward ray must be clear; only adjacent followers behind join.
  function run(i,dirs,occupied,cols,rows) {
    if(!occupied[i])return null;
    const d=dirs[i];
    for(let j=next(i,d,cols,rows);j!==-1;j=next(j,d,cols,rows))if(occupied[j])return null;
    const group=[i],back=(d+2)%4;
    for(let j=next(i,back,cols,rows);j!==-1;j=next(j,back,cols,rows)) {
      if(!occupied[j]||dirs[j]!==d)break;
      group.push(j);
    }
    return group;
  }
  function solve(level) {
    const {cols,rows,dirs}=level,occupied=dirs.map(()=>true),moves=[];
    let remaining=dirs.length;
    while(remaining) {
      let moved=false;
      for(let i=0;i<dirs.length;i++) {
        const group=run(i,dirs,occupied,cols,rows);
        if(!group)continue;
        moves.push({index:i,removed:group});
        for(const j of group){occupied[j]=false;remaining--;}
        moved=true;
      }
      if(!moved)return {solvable:false,moves,remaining};
    }
    return {solvable:true,moves,remaining:0};
  }
  function exits(level) {
    const occupied=level.dirs.map(()=>true);
    return level.dirs.reduce((n,_,i)=>n+(run(i,level.dirs,occupied,level.cols,level.rows)?1:0),0);
  }
  function generate(cols,rows,seed) {
    let state=seed>>>0;
    function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
    const dirs=Array(cols*rows).fill(-1),occupied=dirs.map(()=>true);
    // Seed a few distinct outward exits, then grow into their cleared rays.
    const boundary=[];
    for(let i=0;i<dirs.length;i++)for(let d=0;d<4;d++)
      if(next(i,d,cols,rows)===-1)boundary.push([i,d]);
    const desired=3+Math.floor(random()*3);
    for(let count=0;count<desired;count++) {
      const options=boundary.filter(([i])=>occupied[i]);
      const [i,d]=options[Math.floor(random()*options.length)];
      dirs[i]=d;occupied[i]=false;
    }
    for(let count=desired;count<dirs.length;count++) {
      let candidates=[],newExits=[];
      for(let i=0;i<dirs.length;i++)if(occupied[i])for(let d=0;d<4;d++) {
        const first=next(i,d,cols,rows);
        if(first===-1){newExits.push([i,d]);continue;}
        let clear=true,length=0;
        for(let j=first;j!==-1;j=next(j,d,cols,rows)) {
          if(occupied[j]){clear=false;break;}length++;
        }
        if(clear)candidates.push([i,d,length]);
      }
      if(!candidates.length)candidates=newExits;
      // Favor longer cleared rays modestly without forcing a repeated sweep.
      const weights=candidates.map(c=>1+Math.sqrt(c[2]||0));
      let pick=random()*weights.reduce((a,b)=>a+b,0),selected=candidates.length-1;
      for(let k=0;k<candidates.length;k++){pick-=weights[k];if(pick<=0){selected=k;break;}}
      const [i,d]=candidates[selected];dirs[i]=d;occupied[i]=false;
    }
    return {cols,rows,dirs};
  }
  function get(number) {
    if(!Number.isInteger(number)||number<1)throw new RangeError('Level must be a positive integer');
    if(!cache.has(number)) {
      let level;
      if(number===1)level={cols:4,rows:4,dirs:first.slice()};
      else {
        const size=number<4?4:number<8?5:6;
        const desired=number===2?5:number<4?4:number<8?4:3;
        let best=null,bestDistance=Infinity;
        for(let attempt=0;attempt<8;attempt++) {
          const candidate=generate(size,size,Math.imul(number,2654435761)+attempt*7919);
          const distance=Math.abs(exits(candidate)-desired);
          if(distance<bestDistance){best=candidate;bestDistance=distance;}
          if(distance===0)break;
        }
        level=best;
      }
      if(!solve(level).solvable)throw new Error('Generated level failed solver verification');
      cache.clear();
      cache.set(number,level);
    }
    const level=cache.get(number);
    return {cols:level.cols,rows:level.rows,dirs:level.dirs.slice()};
  }
  // Sprite banks only. Leave the tutorial and both board-size changes clear.
  const introductions = [
    [5, 3],   // cream shorthair
    [9, 5],   // fold
    [13, 4],  // ragdoll
    [17, 1],  // round
    [21, 2],  // long
    [25, 6],  // Siamese
    [29, 7],  // bobtail
  ];
  function shapes(number, dirs) {
    const result = dirs.map(() => 0);
    // Prefer a clear side silhouette on debut. Stable ordering on restart.
    const cells = dirs.map((_, i) => i);
    let seed = Math.imul(number, 2654435761);
    for (let i = cells.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    for (const [first, shape] of introductions) {
      if (number < first) break;
      const count = Math.min(4, number - first + 1);
      for (let j = 0; j < count && cells.length; j++) {
        const side = first === number ? cells.findIndex(i => dirs[i] % 2) : -1;
        const [cell] = cells.splice(Math.max(0, side), 1);
        result[cell] = shape;
      }
    }
    return result;
  }
  function coats(shapes) {
    const seen = Array(8).fill(0);
    const ordinary = [0, 2, 1, 3, 2, 0, 3, 1, 1, 3, 0, 2, 3, 1, 2, 0];
    return shapes.map(shape => {
      const n = seen[shape]++;
      return shape ? n % 4 : ordinary[n % ordinary.length];
    });
  }
  return {get,solve,exits,shapes,coats};
})();
if(typeof module!=='undefined')module.exports=RingLevels;
