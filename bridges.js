/* Bridges: join every island with straight bridges across the water. The number on an island says how many bridges
   end there. At most two bridges join the same pair of islands, bridges never cross, and all the islands must end up joined.
   State per possible bridge: 0 none yet, 1 single, 2 double, 3 marked "no bridge". */
const BR=(()=>{
const RULES=[null,
 {id:'full',name:'Finished and crossing',text:'An island with all its bridges takes no more, and a bridge can\'t cross one already built. Those directions get no bridge.'},
 {id:'exact',name:'Just enough room',text:'When an island still needs exactly as many bridges as its free directions can take, every one of those is built to the full.'},
 {id:'least',name:'At least one',text:'If an island\'s other directions can\'t take all the bridges it still needs, the rest must go this way.'},
 {id:'isolate',name:"Don't cut off",text:'All the islands must join up. A bridge that would finish a small group of islands, shutting it off from the rest, can\'t be built.'},
 {id:'whatif',name:'What if…',text:'Suppose a bridge were built (or not) and follow the easier rules. If something breaks, it must be the other way.'}
];
const plural=(k,a,b)=>k===1?a:b;
function build(w,h,grid){ // grid: array of island numbers (0 = water)
 const isl=[],at=new Map();grid.forEach((n,i)=>{if(n){at.set(i,isl.length);isl.push({i,r:Math.floor(i/w),c:i%w,n,br:[]})}});
 const br=[];
 for(const I of isl){for(const[dr,dc,dir]of[[0,1,'h'],[1,0,'v']]){let r=I.r+dr,c=I.c+dc;const cells=[];while(r<h&&c<w&&!grid[r*w+c]){cells.push(r*w+c);r+=dr;c+=dc}
  if(r<h&&c<w&&cells.length){const b=br.length;br.push({a:at.get(I.i),b:at.get(r*w+c),dir,cells,cross:[]});I.br.push(b);isl[at.get(r*w+c)].br.push(b)}}}
 const cellOf=new Map();br.forEach((B,k)=>B.cells.forEach(x=>{if(!cellOf.has(x))cellOf.set(x,[]);cellOf.get(x).push(k)}));
 cellOf.forEach(list=>{for(const a of list)for(const b of list)if(a!==b&&br[a].dir!==br[b].dir&&!br[a].cross.includes(b))br[a].cross.push(b)});
 return{w,h,grid,isl,br}}
const nm=(p,k)=>{const I=p.isl[k];return`the ${I.n} at row ${I.r+1}, column ${I.c+1}`};
const cnt=(g,b)=>g[b]===1||g[b]===2?g[b]:0;
const used=(p,g,k)=>p.isl[k].br.reduce((a,b)=>a+cnt(g,b),0);
const rem=(p,g,k)=>p.isl[k].n-used(p,g,k);
const other=(p,b,k)=>p.br[b].a===k?p.br[b].b:p.br[b].a;
// islands joined so far (bridges built), as component ids
function comps(p,g,extra){const N=p.isl.length,par=[...Array(N).keys()],f=x=>par[x]===x?x:(par[x]=f(par[x]));
 p.br.forEach((B,b)=>{if(cnt(g,b)||(extra&&extra.has(b)))par[f(B.a)]=f(B.b)});return f}
// would adding k more bridges on b shut off a finished group?
function isolates(p,g,b,k){const B=p.br[b],f=comps(p,g,new Set([b])),root=f(B.a);let size=0,need=0;
 p.isl.forEach((I,x)=>{if(f(x)===root){size++;need+=rem(p,g,x)}});need-=2*k;return need===0&&size<p.isl.length}
function hiOf(p,g,b,why){const B=p.br[b],c=cnt(g,b);if(g[b]===3)return 0;
 if(B.cross.some(x=>cnt(g,x))){if(why)why.push('crossing');return c}
 let h=Math.min(2,c+rem(p,g,B.a),c+rem(p,g,B.b));
 while(h>c&&isolates(p,g,b,h-c)){h--;if(why)why.push('isolate')}
 return h}
function R1(p,g){
 for(let b=0;b<p.br.length;b++){if(g[b])continue;const B=p.br[b];
  const x=B.cross.find(y=>cnt(g,y));if(x!=null)return{cells:[[b,3]],hlI:[B.a,B.b],text:`A bridge from ${nm(p,B.a)} to ${nm(p,B.b)} would cross the bridge already built between ${nm(p,p.br[x].a)} and ${nm(p,p.br[x].b)}. Bridges never cross, so there's no bridge here.`};
  for(const k of[B.a,B.b])if(rem(p,g,k)===0)return{cells:p.isl[k].br.filter(y=>!g[y]).map(y=>[y,3]),hlI:[k],text:`${nm(p,k)[0].toUpperCase()+nm(p,k).slice(1)} already has ${p.isl[k].n===1?'its bridge':'all '+p.isl[k].n+' of its bridges'}, so no more bridges can go from it.`}}
 return null}
function caps(p,g,k){return p.isl[k].br.map(b=>{const why=[],h=hiOf(p,g,b,why);return{b,h,room:h-cnt(g,b),why}})}
function dirWord(p,b,k){const B=p.br[b],I=p.isl[k],J=p.isl[other(p,b,k)];return B.dir==='h'?(J.c>I.c?'right':'left'):(J.r>I.r?'down':'up')}
function R2(p,g){
 for(let k=0;k<p.isl.length;k++){const need=rem(p,g,k);if(need<=0)continue;const C=caps(p,g,k),room=C.reduce((a,x)=>a+x.room,0);if(room!==need)continue;
  const ch=C.filter(x=>x.room>0).map(x=>[x.b,x.h]);if(!ch.length)continue;
  const desc=C.filter(x=>x.room>0).map(x=>`${x.room} ${dirWord(p,x.b,k)}${x.why.includes('isolate')?' (a double would cut that pair off)':''}`).join(', ');
  return{cells:ch,hlI:[k],text:`${nm(p,k)[0].toUpperCase()+nm(p,k).slice(1)} still needs ${need} ${plural(need,'bridge','bridges')}, and its free directions can take exactly that many: ${desc}. So ${ch.length===1?'that bridge is':'all of those are'} built.`}}
 return null}
function R3(p,g){
 for(let k=0;k<p.isl.length;k++){const need=rem(p,g,k);if(need<=0)continue;const C=caps(p,g,k),room=C.reduce((a,x)=>a+x.room,0);
  for(const x of C){if(!x.room)continue;const must=need-(room-x.room);if(must<=0)continue;const to=cnt(g,x.b)+must;
   return{cells:[[x.b,to]],hlI:[k,other(p,x.b,k)],text:`${nm(p,k)[0].toUpperCase()+nm(p,k).slice(1)} still needs ${need} ${plural(need,'bridge','bridges')}, but its other directions can only take ${room-x.room}. So at least ${must} must go ${dirWord(p,x.b,k)}, to ${nm(p,other(p,x.b,k))}.`}}}
 return null}
function R4(p,g){
 for(let b=0;b<p.br.length;b++){if(g[b])continue;const B=p.br[b];if(B.cross.some(x=>cnt(g,x)))continue;const h=Math.min(2,rem(p,g,B.a),rem(p,g,B.b));if(h<=0)continue;
  let ok=false;for(let k=1;k<=h;k++)if(!isolates(p,g,b,k))ok=true;
  if(!ok)return{cells:[[b,3]],hlI:[B.a,B.b],text:`Joining ${nm(p,B.a)} to ${nm(p,B.b)} would finish both and shut that group off from the other islands. Every island has to join up, so there's no bridge between them.`}}
 return null}
const EASY=[null,R1,R2,R3,R4];
function broken(p,g){
 for(let k=0;k<p.isl.length;k++){const r=rem(p,g,k);if(r<0)return`${nm(p,k)} would have too many bridges`;
  const room=caps(p,g,k).reduce((a,x)=>a+Math.max(0,x.room),0);if(r>room)return`${nm(p,k)} couldn't get all ${p.isl[k].n} of its bridges`}
 for(let b=0;b<p.br.length;b++)if(cnt(g,b)&&p.br[b].cross.some(x=>cnt(g,x)))return'two bridges would cross';
 const f=comps(p,g),groups=new Map();p.isl.forEach((I,x)=>{const r=f(x);if(!groups.has(r))groups.set(r,{size:0,need:0});const G=groups.get(r);G.size++;G.need+=rem(p,g,x)});
 if(groups.size>1)for(const G of groups.values())if(G.need===0)return'a group of islands would be finished but cut off from the rest';
 // could everything still join up through bridges that are possible?
 const poss=new Set();p.br.forEach((B,b)=>{if(g[b]!==3&&!B.cross.some(x=>cnt(g,x))&&(cnt(g,b)||(rem(p,g,B.a)>0&&rem(p,g,B.b)>0)))poss.add(b)});
 const f2=comps(p,g,poss),r0=f2(0);if(p.isl.some((_,x)=>f2(x)!==r0))return'the islands could no longer all join up';
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<300;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=4&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R5(p,g){let best=null;
 for(let b=0;b<p.br.length;b++){if(g[b]===3||cnt(g,b)>=hiOf(p,g,b))continue;const B=p.br[b];
  for(const mode of['none','one']){if(mode==='none'&&cnt(g,b))continue;if(mode==='one'&&cnt(g,b))continue;const t=g.slice();t[b]=mode==='none'?3:cnt(g,b)+1;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
   const sup=mode==='none'?`there were no bridge between ${nm(p,B.a)} and ${nm(p,B.b)}`:`${cnt(g,b)?'a second':'a'} bridge joined ${nm(p,B.a)} and ${nm(p,B.b)}`;
   best={len,cells:[[b,mode==='none'?cnt(g,b)+1:3]],hlI:[B.a,B.b],text:`Suppose ${sup}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So ${mode==='none'?'at least one more bridge goes there':'there is no bridge there'}.`};
   if(!len)break}if(best&&!best.len)break}
 if(best)delete best.len;return best}
function findStep(p,g,maxLv=5){for(let lv=1;lv<=maxLv;lv++){const s=lv<5?EASY[lv](p,g):R5(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
const finished=(p,g)=>p.isl.every((_,k)=>rem(p,g,k)===0);
function rate(p,maxLv=5){const g=new Array(p.br.length).fill(0),cnt5=[0,0,0,0,0,0];let steps=0;
 for(;;){if(finished(p,g))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt:cnt5,steps};cnt5[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(broken(p,g))return{solved:false,cnt:cnt5,steps};if(p.sol&&p.sol.some((v,b)=>v!==cnt(g,b)))return{solved:false,cnt:cnt5,steps};
 const score=(cnt5[3]+cnt5[4]*2+cnt5[5]*4)/((p.w+p.h)/2),stars=score<0.05?1:score<0.25?2:score<0.6?3:score<1.2?4:5;
 return{solved:true,cnt:cnt5,steps,stars,score}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
/* a random answer: grow islands outwards with bridges, never crossing or touching, then add a few extra bridges */
function randomAnswer(w,h,rnd,extra=0.5){const N=w*h,grid=new Array(N).fill(0),water=new Set(),pts=[],links=[];
 const isIsl=i=>grid[i]>0||grid[i]===-1,first=Math.floor(rnd()*N);grid[first]=-1;pts.push(first);
 const target=Math.round(N*(0.2+rnd()*0.08));
 for(let guard=0;guard<N*40&&pts.length<target;guard++){const a=pts[Math.floor(rnd()*pts.length)],r=Math.floor(a/w),c=a%w,[dr,dc]=[[0,1],[0,-1],[1,0],[-1,0]][Math.floor(rnd()*4)];
  const len=2+Math.floor(rnd()*Math.min(5,Math.max(w,h)/2));const cells=[];let y=r,x=c,ok=true;
  for(let k=1;k<=len;k++){y+=dr;x+=dc;if(y<0||y>=h||x<0||x>=w){ok=false;break}const j=y*w+x;if(isIsl(j)||water.has(j)){ok=false;break}if(k<len)cells.push(j)}
  if(!ok)continue;const end=y*w+x;
  if([[0,1],[0,-1],[1,0],[-1,0]].some(([a2,b2])=>{const yy=y+a2,xx=x+b2;const j=yy*w+xx;return yy>=0&&yy<h&&xx>=0&&xx<w&&j!==cells[cells.length-1]&&j!==a&&isIsl(j)}))continue;
  if(cells.some(j=>[[0,1],[0,-1],[1,0],[-1,0]].some(([a2,b2])=>{const yy=Math.floor(j/w)+a2,xx=j%w+b2,q=yy*w+xx;return yy>=0&&yy<h&&xx>=0&&xx<w&&q!==a&&q!==end&&isIsl(q)&&!cells.includes(q)})))continue;
  grid[end]=-1;pts.push(end);cells.forEach(j=>water.add(j));links.push([a,end,1+(rnd()<0.35?1:0)])}
 if(pts.length<4)return null;
 // possible bridges between these islands; mark the ones grown, then add extra ones (making loops) where they cross nothing
 const g1=grid.map(v=>v?1:0),p0=build(w,h,g1),sol=new Array(p0.br.length).fill(0),idx=new Map(p0.isl.map((I,k)=>[I.i,k]));
 for(const[a,b,k]of links){const A=idx.get(a),B=idx.get(b);const bi=p0.br.findIndex(x=>(x.a===A&&x.b===B)||(x.a===B&&x.b===A));if(bi<0)return null;sol[bi]+=k}
 for(const b of [...sol.keys()].sort(()=>rnd()-.5)){if(sol[b]||p0.br[b].cross.some(x=>sol[x]))continue;if(rnd()<extra)sol[b]=rnd()<0.4?2:1}
 const deg=new Array(p0.isl.length).fill(0);p0.br.forEach((B,b)=>{deg[B.a]+=sol[b];deg[B.b]+=sol[b]});if(deg.some(d=>d>8||d===0))return null;
 const p=build(w,h,grid.map((v,i)=>v?deg[idx.get(i)]:0));
 if(sol.some(v=>v>2))return null;p.sol=sol;return p}
function enc(p){return p.grid.map(n=>n?String(n):'-').join('')+'_'+p.sol.join('')}
function dec(w,h,s){const[a,b]=s.split('_');const p=build(w,h,a.split('').map(ch=>ch==='-'?0:+ch));p.sol=b.split('').map(Number);return p}
function generate(n,level,seed,tries=300){const rnd=seeded(seed||1);let best=null,bd=9;
 for(let t=0;t<tries;t++){const p=randomAnswer(n,n,rnd,0.6);if(!p)continue;const r=rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,generate,enc,dec,build,seeded,randomAnswer,broken,rem,cnt};
})();
if(typeof module!=='undefined')module.exports=BR;
