// Builds pack/stars-<level>.json: star battle puzzles with one solution that the hint rules can solve, at one star level.
// Usage: node tools/make-stars.js <level> <count>
const fs=require('fs'),path=require('path');
const SB=require(path.join(__dirname,'..','stars.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[5,6],2:[6,7],3:[7,8],4:[8,9],5:[10]}[level];
const rnd=SB.seeded(9000+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<20000){tries++;
  const n=SIZES[out.length%SIZES.length],k=SB.kFor(n),p=SB.randomPuzzle(n,k,rnd);if(!p||!SB.improve(p,rnd))continue;
  const r=k===1?SB.harden(p,rnd,level>=3?300:0,level):SB.rate(p);if(!r||!r.solved||r.stars!==level)continue;
  const s=SB.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','stars-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
