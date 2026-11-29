/* Colour link: join each pair of matching coloured dots with a path through the squares. Paths go across or down
   (not diagonally), never cross or branch, and between them they fill every square.
   State per link between two neighbouring squares: 0 unknown, 1 joined, 2 not joined.
   Links: across ones first, A(r,c) joins (r,c)-(r,c+1) = r*(w-1)+c; then down ones, D(r,c) joins (r,c)-(r+1,c). */
const FL=(()=>{
const RULES=[null,
 {id:'full',name:'Full squares',text:'A dot has exactly one path leaving it, and every other square has a path going in and out (two links). A square with all its links takes no more; one with only just enough free sides uses them all.'},
 {id:'mix',name:"Don't mix colours",text:'A link joining a path of one colour to a path of another colour can\'t be made.'},
 {id:'loop',name:'No loops',text:'A link that would join a path back onto itself would make a loop, which is never allowed.'},
 {id:'whatif',name:'What if…',text:'Suppose two squares were joined (or not) and follow the easier rules. If something breaks, it must be the other way.'}
];
const NAMES=['red','blue','green','yellow','orange','purple','pink','teal','brown','grey','lime','navy','maroon','olive'];
const plural=(k,a,b)=>k===1?a:b;
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
function geo(w,h){const key=w+'x'+h;if(geo[key])return geo[key];const A=h*(w-1),E=A+(h-1)*w,ends=[],cellE=Array.from({length:w*h},()=>[]);
 for(let r=0;r<h;r++)for(let c=0;c+1<w;c++){const e=r*(w-1)+c;ends[e]=[r*w+c,r*w+c+1]}
 for(let r=0;r+1<h;r++)for(let c=0;c<w;c++){const e=A+r*w+c;ends[e]=[r*w+c,(r+1)*w+c]}
 ends.forEach(([a,b],e)=>{cellE[a].push(e);cellE[b].push(e)});return geo[key]={A,E,ends,cellE}}
const need=(p,i)=>p.dot[i]?1:2;
const cnt=(g,es,v)=>es.filter(e=>g[e]===v).length;
// joined pieces: union-find over squares, with the dot colours each piece holds
function pieces(p,g){const G=p.G,par=[...Array(p.w*p.h).keys()],f=x=>par[x]===x?x:(par[x]=f(par[x]));
 for(let e=0;e<G.E;e++)if(g[e]===1){const[a,b]=G.ends[e];par[f(a)]=f(b)}
 const col=new Map();for(let i=0;i<p.dot.length;i++)if(p.dot[i]){const r=f(i);if(!col.has(r))col.set(r,new Set());col.get(r).add(p.dot[i])}
 return{f,col}}
const sideName=(p,e,i)=>{const[a,b]=p.G.ends[e],j=a===i?b:a;return j===i+1?'right':j===i-1?'left':j>i?'down':'up'};
function R1(p,g){const G=p.G;let best=null;
 for(let i=0;i<p.w*p.h;i++){const es=G.cellE[i],l=cnt(g,es,1),u=es.filter(e=>!g[e]),k=need(p,i);if(!u.length)continue;let r=null;const what=p.dot[i]?`the ${NAMES[p.dot[i]-1]} dot at ${cn(p.w,i)}`:`the square at ${cn(p.w,i)}`;
  if(l===k)r={cells:u.map(e=>[e,2]),text:`${what[0].toUpperCase()+what.slice(1)} already has ${k===1?'its path':'its path going in and out'}, so it joins nothing else.`};
  else if(l+u.length===k)r={cells:u.map(e=>[e,1]),text:p.dot[i]?`${what[0].toUpperCase()+what.slice(1)} needs one path leaving it, and the only way out is ${sideName(p,u[0],i)}. So the path goes that way.`:`${what[0].toUpperCase()+what.slice(1)} must have a path going in and out, and it has only ${u.length+l} open ${plural(u.length+l,'side','sides')}. So the path uses ${plural(u.length,'that side','both')}.`};
  if(r&&(!best||r.cells.length>best.cells.length)){r.hl=[i];best=r}}
 return best}
function R2(p,g){const{f,col}=pieces(p,g);
 for(let e=0;e<p.G.E;e++){if(g[e])continue;const[a,b]=p.G.ends[e],A=col.get(f(a)),B=col.get(f(b));if(!A||!B)continue;const ca=[...A][0],cb=[...B][0];if(ca===cb)continue;
  return{cells:[[e,2]],hl:[a,b],text:`The square at ${cn(p.w,a)} is on the ${NAMES[ca-1]} path and the one at ${cn(p.w,b)} is on the ${NAMES[cb-1]} path. Joining them would mix two colours, so they aren't joined.`}}
 return null}
function R3(p,g){const{f}=pieces(p,g);
 for(let e=0;e<p.G.E;e++){if(g[e])continue;const[a,b]=p.G.ends[e];if(f(a)!==f(b))continue;
  return{cells:[[e,2]],hl:[a,b],text:`The squares at ${cn(p.w,a)} and ${cn(p.w,b)} are already on the same path. Joining them would close it into a loop, so they aren't joined.`}}
 return null}
const EASY=[null,R1,R2,R3];
function broken(p,g){const G=p.G;
 for(let i=0;i<p.w*p.h;i++){const es=G.cellE[i],l=cnt(g,es,1),u=cnt(g,es,0),k=need(p,i);if(l>k)return`the square at ${cn(p.w,i)} would have the path branching`;if(l+u<k)return`the square at ${cn(p.w,i)} ${p.dot[i]?'would have no way out':'couldn\'t have a path through it'}`}
 const{f,col}=pieces(p,g);for(const s of col.values())if(s.size>1)return'two colours would be joined';
 // no loops: a piece with as many links as squares is a loop
 const sz=new Map(),lk=new Map();for(let i=0;i<p.w*p.h;i++){const r=f(i);sz.set(r,(sz.get(r)||0)+1)}for(let e=0;e<G.E;e++)if(g[e]===1){const r=f(G.ends[e][0]);lk.set(r,(lk.get(r)||0)+1)}
 for(const[r,n]of lk)if(n>=sz.get(r))return'a path would loop back on itself';
 // each colour's two dots must still be able to meet
 const colours=new Set(p.dot.filter(x=>x));for(const c of colours){const ds=[];p.dot.forEach((x,i)=>{if(x===c)ds.push(i)});if(f(ds[0])===f(ds[1]))continue;
  const seen=new Set([ds[0]]),q=[ds[0]];while(q.length){const x=q.pop();for(const e of G.cellE[x]){if(g[e]===2)continue;const[a,b]=G.ends[e],y=a===x?b:a;if(seen.has(y))continue;const cy=col.get(f(y));if(cy&&!cy.has(c))continue;if(g[e]!==1&&p.dot[y]&&p.dot[y]!==c)continue;seen.add(y);q.push(y)}}
  if(!seen.has(ds[1]))return`the two ${NAMES[c-1]} dots could no longer be joined`}
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<600;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=3&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R4(p,g){const G=p.G;let best=null;
 for(let e=0;e<G.E;e++){if(g[e])continue;for(const v of[1,2]){const t=g.slice();t[e]=v;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  const[a,b]=G.ends[e];best={len,cells:[[e,v===1?2:1]],hl:[a,b],text:`Suppose the squares at ${cn(p.w,a)} and ${cn(p.w,b)} were ${v===1?'joined':'not joined'}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So they ${v===1?"aren't joined":'are joined'}.`};if(!len)break}if(best&&!best.len)break}
 if(best)delete best.len;return best}
function findStep(p,g,maxLv=4){for(let lv=1;lv<=maxLv;lv++){const s=lv<4?EASY[lv](p,g):R4(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
const finished=(p,g)=>p.dot.every((_,i)=>cnt(g,p.G.cellE[i],1)===need(p,i));
function rate(p,maxLv=4){const g=new Array(p.G.E).fill(0),c=[0,0,0,0,0];let steps=0;
 for(;;){if(finished(p,g))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt:c,steps};c[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 if(broken(p,g))return{solved:false,cnt:c,steps};const sol=g.map(v=>v===1?1:0);if(p.sol&&sol.some((v,e)=>v!==p.sol[e]))return{solved:false,cnt:c,steps};
 const score=(c[2]*0.08+c[3]*0.4+c[4]*1.5)/((p.w+p.h)/2),stars=score<0.25?1:score<0.5?2:score<1?3:score<1.8?4:5;return{solved:true,cnt:c,steps,stars,score,sol}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
/* a random answer: start with every square as its own path and keep joining path ends that touch */
function randomAnswer(w,h,rnd,maxLen){const N=w*h,paths=[...Array(N).keys()].map(i=>[i]),of=[...Array(N).keys()];const adj=(a,b)=>Math.abs(a-b)===w||(Math.abs(a-b)===1&&Math.floor(a/w)===Math.floor(b/w));
 for(let guard=0;guard<N*60;guard++){const live=paths.filter(Boolean);const P=live[Math.floor(rnd()*live.length)],end=rnd()<.5?P[0]:P[P.length-1];
  const opts=[end-w,end+w,end-1,end+1].filter(j=>j>=0&&j<N&&adj(end,j)&&of[j]!==of[end]).filter(j=>{const Q=paths[of[j]];return Q[0]===j||Q[Q.length-1]===j}).filter(j=>P.length+paths[of[j]].length<=maxLen)
   .filter(j=>{const Q=paths[of[j]],setP=new Set(P);// the joined path must not run alongside itself (that would allow a shortcut)
     for(const x of Q){for(const y of[x-w,x+w,x-1,x+1]){if(y<0||y>=N||!adj(x,y)||!setP.has(y))continue;if(!(x===j&&y===end))return false}}return true});
  if(!opts.length)continue;const j=opts[Math.floor(rnd()*opts.length)],Q=paths[of[j]],qi=of[j];
  const a=end===P[0]?P.slice().reverse():P,b=Q[0]===j?Q:Q.slice().reverse(),M=a.concat(b),pi=of[end];paths[pi]=M;paths[qi]=null;M.forEach(x=>of[x]=pi)}
 const live=paths.filter(Boolean);if(live.some(P=>P.length<3))return null;
 const dot=new Array(N).fill(0);live.forEach((P,k)=>{dot[P[0]]=k+1;dot[P[P.length-1]]=k+1});
 const G=geo(w,h),sol=new Array(G.E).fill(0);live.forEach(P=>{for(let k=0;k+1<P.length;k++){const a=Math.min(P[k],P[k+1]),b=Math.max(P[k],P[k+1]);const e=b-a===1?Math.floor(a/w)*(w-1)+a%w:G.A+a;sol[e]=1}});
 return{w,h,dot,G,sol,colours:live.length}}
const B36='0123456789abcdefghijklmnopqrstuvwxyz';
function enc(p){let bits='';p.sol.forEach(v=>bits+=v);let hex='';for(let i=0;i<bits.length;i+=4)hex+=parseInt(bits.slice(i,i+4).padEnd(4,'0'),2).toString(16);return p.dot.map(x=>x?B36[x]:'.').join('')+'_'+hex}
function dec(w,h,s){const[a,b]=s.split('_'),G=geo(w,h);const dot=a.split('').map(ch=>ch==='.'?0:B36.indexOf(ch));const bits=b.split('').map(c=>parseInt(c,16).toString(2).padStart(4,'0')).join('');
 return{w,h,dot,G,sol:bits.slice(0,G.E).split('').map(Number),colours:Math.max(...dot)}}
function generate(n,level,seed,tries=300){const rnd=seeded(seed||1);let best=null,bd=9;
 for(let a=0;a<tries;a++){const p=randomAnswer(n,n,rnd,Math.round(n*(1.4+rnd())));if(!p)continue;const r=rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,NAMES,findStep,rate,generate,enc,dec,geo,seeded,randomAnswer,broken,pieces};
})();
if(typeof module!=='undefined')module.exports=FL;
