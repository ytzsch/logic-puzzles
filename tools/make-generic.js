// Builds pack/<pack>-<level>.json from an engine's generate(), keeping only puzzles at exactly that star level.
// Usage: node tools/make-generic.js <engine.js> <pack> <level> <sizes, e.g. 5,7,9> [count]
const fs=require('fs'),path=require('path');
const E=require(path.join(__dirname,'..',process.argv[2])),pack=process.argv[3],level=+process.argv[4],sizes=process.argv[5].split(',').map(Number),count=+process.argv[6]||40;
const out=[],seen=new Set();let tries=0;const t0=Date.now();
while(out.length<count&&tries<count*30){tries++;const n=sizes[tries%sizes.length],r=E.generate(n,level,level*100003+tries*7919);
  if(!r||r.stars!==level||seen.has(r.s))continue;seen.add(r.s);out.push({w:r.w,h:r.h,s:r.s,cnt:r.cnt})}
out.sort((a,b)=>a.w-b.w||a.h-b.h);
fs.writeFileSync(path.join(__dirname,'..','pack',pack+'-'+level+'.json'),JSON.stringify(out));
console.log(pack,level,out.length,'from',tries,'tries',Math.round((Date.now()-t0)/1000)+'s');
