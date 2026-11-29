// Builds pack/ineq-<level>.json: inequality puzzles the hint rules can solve (so one answer), at one star level.
// Usage: node tools/make-ineq.js <level> <count>
const fs=require('fs'),path=require('path');
const IQ=require(path.join(__dirname,'..','ineq.js'));
// level 4: carve with the rules up to Line options, then keep removing signs/numbers (allowing What if) only until it reaches 4 stars
function carveTo4(p,rnd){IQ.carve(p,rnd,4);const keys=[];p.hr.forEach((s,k)=>{if(s)keys.push(['hr',k])});p.vr.forEach((s,k)=>{if(s)keys.push(['vr',k])});p.init.forEach((v,i)=>{if(v)keys.push(['init',i])});
  for(const[a,k]of keys.sort(()=>rnd()-.5)){const v=p[a][k];p[a][k]=0;p._rel=null;const r=IQ.rate(p,5);if(!r.solved){p[a][k]=v;p._rel=null;continue}if(r.stars>=4)break}return p}
const level=+process.argv[2],count=+process.argv[3]||40;
const SIZES={1:[4,5],2:[5,6],3:[6,7],4:[6,7],5:[5,6]}[level],cap=IQ.capFor(level);
const rnd=IQ.seeded(5100+level*7919),out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<20000&&Date.now()-t0<5400e3){tries++;
  const n=SIZES[tries%SIZES.length],p=IQ.randomPuzzle(n,rnd);if(!IQ.settle(p,rnd,level===4?4:cap))continue;if(level===4)carveTo4(p,rnd);else IQ.carve(p,rnd,cap);const r=IQ.rate(p);
  if(!r.solved||r.stars!==level)continue;const s=IQ.enc(p);if(seen.has(s))continue;seen.add(s);out.push({w:n,h:n,s,cnt:r.cnt,steps:r.steps});
  if(out.length%10===0)console.log('level',level,out.length,Math.round((Date.now()-t0)/1000)+'s')}
out.sort((a,b)=>a.w-b.w||a.steps-b.steps);
fs.writeFileSync(path.join(__dirname,'..','pack','ineq-'+level+'.json'),JSON.stringify(out.map(({steps,...p})=>p)));
console.log('level',level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
