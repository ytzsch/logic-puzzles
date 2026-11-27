// Builds pack/tents-<level>.json: tents puzzles solvable by the hint rules (so one solution), at one star level.
// Usage: node tools/make-tents.js <level> <count>
const fs=require('fs'),path=require('path');
const TN=require(path.join(__dirname,'..','tents.js'));
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[6,6,8],2:[8,8,10],3:[10,10,12],4:[10,12,12],5:[12,12,12]}[level];
const rnd=TN.seeded(5000+level*7919),out=[],seen=new Set();let tries=0;
while(out.length<count&&tries<100000){tries++;
  const n=SIZES[out.length%SIZES.length],L=TN.randomLayout(n,n,rnd),p=TN.make(n,n,L.sol,L.tree),r=TN.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=TN.enc(p);if(seen.has(s))continue;seen.add(s);
  out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps})}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','tents-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries');
