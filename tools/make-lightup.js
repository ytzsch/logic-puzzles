// Builds pack/lightup-<level>.json: light up puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-lightup.js <level> <count>
const fs=require('fs'),path=require('path');
const LU=require(path.join(__dirname,'..','lightup.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[7,10],2:[7,10],3:[7,10],4:[7,10],5:[10]}[level],cap=level<=2?2:level===3?3:5;
const rnd=LU.seeded(7000+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<6000){tries++;
  const n=SIZES[tries%SIZES.length],p=LU.randomLayout(n,rnd);if(!LU.rate(p,5).solved)continue;LU.carve(p,rnd,cap);const r=LU.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=LU.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','lightup-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
