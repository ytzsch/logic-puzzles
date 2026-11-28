// Builds pack/islands-<level>.json: islands puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-islands.js <level> <count>
const fs=require('fs'),path=require('path');
const IS=require(path.join(__dirname,'..','islands.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[5,7],2:[7,7,9],3:[7,9],4:[9,10],5:[10,10,9]}[level];
const rnd=IS.seeded(6000+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<40000){tries++;
  const n=SIZES[tries%SIZES.length],p=IS.randomAnswer(n,rnd,Math.min(9,2+Math.floor(n*0.8)));if(!p)continue;const r=IS.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=IS.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','islands-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
