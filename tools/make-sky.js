// Builds pack/sky-<level>.json: skyscrapers puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-sky.js <level> <count>
const fs=require('fs'),path=require('path');
const SK=require(path.join(__dirname,'..','sky.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[4,5],2:[5,6],3:[5,6,7],4:[5,6,6],5:[5,6,6]}[level],cap=level<=1?2:level<=3?4:5;
const rnd=SK.seeded(4000+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<5000){tries++;
  const n=SIZES[tries%SIZES.length],sol=SK.latin(n,rnd),p=SK.make(n,sol,SK.cluesFor(n,sol));if(!SK.settle(p,rnd,cap))continue;SK.carve(p,rnd,cap);const r=SK.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=SK.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','sky-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
