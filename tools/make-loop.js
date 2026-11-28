// Builds pack/loop-<level>.json: loop puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-loop.js <level> <count>
const fs=require('fs'),path=require('path');
const LP=require(path.join(__dirname,'..','loop.js'));
// level 4: carve gently, then keep removing numbers (allowing What if) only until the puzzle reaches 4 stars
function carveTo4(p,rnd){LP.carve(p,rnd,4);for(const i of [...p.num.keys()].sort(()=>rnd()-.5)){if(p.num[i]<0)continue;const k=p.num[i];p.num[i]=-1;const r=LP.rate(p,5);if(!r.solved){p.num[i]=k;continue}if(r.stars>=4)break}return p}
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[5,7],2:[5,7],3:[7,7,10],4:[7,10],5:[7,10]}[level],cap=level<=1?2:level===2?3:level===3?4:5;
const rnd=LP.seeded(9900+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<20000){tries++;
  const n=SIZES[tries%SIZES.length],p=LP.randomAnswer(n,n,rnd);if(level===4)carveTo4(p,rnd);else LP.carve(p,rnd,cap);const r=LP.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=LP.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','loop-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
