// Builds pack/galaxies-<level>.json: galaxies puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-galaxies.js <level> <count>
const fs=require('fs'),path=require('path');
const GX=require(path.join(__dirname,'..','galaxies.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[5,5,7],2:[5,7],3:[7,7,10],4:[7,10],5:[10]}[level];
const rnd=GX.seeded(9100+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<60000){tries++;
  const n=SIZES[tries%SIZES.length],p=GX.randomAnswer(n,n,rnd,Math.max(4,Math.floor(n*1.6)));if(!p)continue;const r=GX.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=GX.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','galaxies-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
