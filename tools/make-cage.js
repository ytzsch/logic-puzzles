// Builds pack/cage-<level>.json: cage maths puzzles the hint rules can solve (so one answer), built to one level.
// Usage: node tools/make-cage.js <level> <count>
const fs=require('fs'),path=require('path');
const CG=require(path.join(__dirname,'..','cage.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[4,4,5],2:[5],3:[5,6],4:[6],5:[5,6]}[level];
const rnd=CG.seeded(6600+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<20000&&Date.now()-t0<5400e3){tries++;
  const n=SIZES[tries%SIZES.length],p=CG.randomPuzzle(n,rnd,level);const r=CG.rate(p);if(!CG.fitsLevel(r,n,level))continue;
  const s=CG.enc(p)+'.'+level;if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','cage-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
