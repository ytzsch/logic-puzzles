// Builds pack/bridges-<level>.json: bridges puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-bridges.js <level> <count>
const fs=require('fs'),path=require('path');
const BR=require(path.join(__dirname,'..','bridges.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[7,7,9],2:[7,9],3:[9,11],4:[11,13],5:[11,13]}[level];
const rnd=BR.seeded(8000+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<400000&&Date.now()-t0<3600e3){tries++;
  const n=SIZES[tries%SIZES.length],p=BR.randomAnswer(n,n,rnd,0.6);if(!p)continue;const r=BR.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=BR.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','bridges-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
