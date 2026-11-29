// Builds pack/flow-<level>.json: colour link puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-flow.js <level> <count>
const fs=require('fs'),path=require('path');
const FL=require(path.join(__dirname,'..','flow.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[5,6],2:[6,7],3:[7,8],4:[8,9],5:[8,9]}[level];
const rnd=FL.seeded(7700+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<300000&&Date.now()-t0<3600e3){tries++;
  const n=SIZES[tries%SIZES.length],p=FL.randomAnswer(n,n,rnd,Math.round(n*(1.4+rnd())));if(!p)continue;const r=FL.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=FL.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','flow-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
