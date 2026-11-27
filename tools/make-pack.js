// Builds pack/nonogram-<level>.json: nonograms solvable by line logic (so one solution), at one star level.
// Usage: node tools/make-pack.js <level> <count>
const fs=require('fs'),path=require('path');
const NG=require(path.join(__dirname,'..','engine.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[5,5,10],2:[5,10,10],3:[10,10,15],4:[10,15,15],5:[15,15,15]}[level];
const rnd=NG.seeded(1000+level*7919),out=[],seen=new Set();let tries=0;
while(out.length<count&&tries<200000){tries++;
  const n=SIZES[out.length%SIZES.length],g=NG.randomGrid(n,n,rnd),{rows,cols}=NG.cluesOf(g,n,n);
  if(g.every(v=>!v)||!NG.quickSolvable(n,n,rows,cols))continue;
  const r=NG.rate(n,n,rows,cols);if(r.stars!==level)continue;
  const s=g.join('');if(seen.has(s))continue;seen.add(s);
  out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps})}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','nonogram-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'puzzles from',tries,'tries');
