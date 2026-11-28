// Builds pack/binary-<level>.json: binary puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-binary.js <level> <count>
const fs=require('fs'),path=require('path');
const BN=require(path.join(__dirname,'..','binary.js'));
// carve gently first, then keep removing givens (allowing harder rules) until the puzzle reaches the level
function carveTo(n,full,rnd,target){const init=BN.carve(n,full,rnd,3);if(target<=1)return init;const cap=target>=4?6:4;
  for(const i of [...init.keys()].sort(()=>rnd()-.5)){if(!init[i])continue;const k=init[i];init[i]=0;const r=BN.rate(BN.make(n,full,init),cap);
    if(!r.solved){init[i]=k;continue}if(r.stars>=target)break}
  return init}
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[6,8],2:[8,10],3:[8,10,12],4:[10,12],5:[12,10,12]}[level],cap=level<=2?3:level===3?4:6;
const rnd=BN.seeded(3000+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<3000){tries++;
  const n=SIZES[tries%SIZES.length],full=BN.randomFull(n,rnd);if(!full)continue;const init=level===2?carveTo(n,full,rnd,2):BN.carve(n,full,rnd,cap),p=BN.make(n,full,init),r=BN.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=BN.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','binary-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
