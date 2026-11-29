/* Inequality: fill the grid with 1..n, each once in every row and column. A < or > sign between two squares
   says which is smaller. p.hr[r*(n-1)+c]: sign between (r,c) and (r,c+1); p.vr[r*n+c]: between (r,c) and (r+1,c).
   1 = first is smaller, 2 = first is bigger, 0 = no sign. */
const IQ=(()=>{const L=typeof LT!=='undefined'?LT:require('./latin.js');
const RULES=[null,
 {id:'single',name:'Singles',text:'A square with only one number left gets it. A number that fits in only one square of a row or column goes there.'},
 {id:'sign',name:'Signs',text:'The smaller side of a sign must be less than the biggest number still possible on the other side, and the bigger side more than the smallest. Numbers outside that range are ruled out.'},
 {id:'pair',name:'Pairs',text:'Two squares in a line that can only be the same two numbers use them between them, so no other square in that line can.'},
 {id:'line',name:'Line options',text:'Think through every way to fill a row or column that fits its possible numbers and the signs along it. A number that never appears in a square is ruled out there.'},
 {id:'whatif',name:'What if…',text:'Suppose a square had a certain number and follow the easier rules. If something breaks, rule that number out.'}
];
// every sign as [smaller, bigger]
function rels(p){if(p._rel)return p._rel;const n=p.w,o=[];
 for(let r=0;r<n;r++)for(let c=0;c+1<n;c++){const s=p.hr[r*(n-1)+c];if(s)o.push(s===1?[r*n+c,r*n+c+1]:[r*n+c+1,r*n+c])}
 for(let r=0;r+1<n;r++)for(let c=0;c<n;c++){const s=p.vr[r*n+c];if(s)o.push(s===1?[r*n+c,(r+1)*n+c]:[(r+1)*n+c,r*n+c])}
 return p._rel=o}
function signs(p,g){const n=p.w,C=L.cands(p,g);let best=null;
 for(const[a,b]of rels(p)){const A=L.bits(C[a]),B=L.bits(C[b]);if(!A.length||!B.length)continue;const maxB=B[B.length-1],minA=A[0];
  let ma=0,mb=0;for(const d of A)if(d>=maxB)ma|=1<<d;for(const d of B)if(d<=minA)mb|=1<<d;if(g[a]>0)ma=0;if(g[b]>0)mb=0;if(!ma&&!mb)continue;
  const ch=[];if(ma)ch.push([a,L.ruleOut(g,a,ma)]);if(mb)ch.push([b,L.ruleOut(g,b,mb)]);
  const parts=[];if(ma)parts.push(`the bigger square can be at most ${maxB}, so the smaller one can't be ${L.orList(L.bits(ma))}`);if(mb)parts.push(`the smaller square is at least ${minA}, so the bigger one can't be ${L.orList(L.bits(mb))}`);
  const r={cells:ch,hl:[a,b],text:`The sign says the square at ${L.cn(n,a)} is smaller than the one at ${L.cn(n,b)}. ${L.cap(parts.join(', and '))}.`};if(!best||ch.length>best.cells.length)best=r}
 return best}
// signs along a line, as [position of smaller, position of bigger]
function lineRels(p,Ln){const at=new Map(Ln.cells.map((i,k)=>[i,k]));return rels(p).filter(([a,b])=>at.has(a)&&at.has(b)).map(([a,b])=>[at.get(a),at.get(b)])}
function lineOpts(p,g){const n=p.w,C=L.cands(p,g);let best=null;
 for(const Ln of L.lines(n)){const R=lineRels(p,Ln);if(!R.length||Ln.cells.every(i=>g[i]>0))continue;const cs=Ln.cells.map(i=>C[i]);let count=0;const seen=new Array(n).fill(0),cur=[],used=new Set();
  (function go(d){if(count>20000)return;if(d===n){count++;cur.forEach((v,k)=>seen[k]|=1<<v);return}
   for(const v of L.bits(cs[d])){if(used.has(v))continue;cur[d]=v;let ok=true;for(const[a,b]of R)if(a<=d&&b<=d&&cur[a]>=cur[b]){ok=false;break}if(!ok)continue;used.add(v);go(d+1);used.delete(v)}})(0);
  if(!count||count>20000)continue;const ch=[],gone=[];Ln.cells.forEach((i,k)=>{if(g[i]>0)return;const m=C[i]&~seen[k];if(m){ch.push([i,L.ruleOut(g,i,m)]);gone.push([k,L.bits(m)])}});if(!ch.length)continue;
  const det=gone.slice(0,3).map(([k,ds])=>`${L.orList(ds)} at ${Ln.pos} ${k+1}`).join('; ');
  const r={cells:ch,lines:[[Ln.kind,Ln.k]],text:`${L.cap(Ln.name)} can be filled in ${count===1?'only one way':count+' ways'} that fit${count===1?'s':''} its possible numbers and its ${R.length===1?'sign':R.length+' signs'}, and none of them ${count===1?'has':'have'} ${det}${gone.length>3?' (and more, marked)':''}. So ${L.plural(gone.length,'that is','those are')} ruled out.`};
  if(!best||ch.length>best.cells.length)best=r}
 return best}
function broken(p,g){const b=L.latinBroken(p,g);if(b)return b;const n=p.w,C=L.cands(p,g);
 for(const[a,c]of rels(p)){const A=L.bits(C[a]),B=L.bits(C[c]);if(A[0]>=B[B.length-1])return`the sign between ${L.cn(n,a)} and ${L.cn(n,c)} couldn't be kept`}
 return null}
const score=(p,c)=>{const s=(c[2]*0.15+c[3]*0.6+c[4]*0.8+c[5]*2.5)/p.w;return{score:s,stars:s<0.5?1:s<1?2:s<1.6?3:s<2.6?4:5}};
const S=L.makeSolver(RULES,[null,L.singles,signs,L.pairs,lineOpts],broken,score);
function make(n,sol,hr,vr,init){return{w:n,h:n,sol,hr,vr,init:init||new Array(n*n).fill(0)}}
function settle(p,rnd,maxLv){for(let k=0;k<p.w*p.w;k++){const r=S.rate(p,maxLv);if(r.solved)return true;const open=[];r.g.forEach((v,i)=>{if(v<=0&&!p.init[i])open.push(i)});if(!open.length)return false;const i=open[Math.floor(rnd()*open.length)];p.init[i]=p.sol[i]}return false}
function carve(p,rnd,maxLv){const keys=[];p.hr.forEach((s,k)=>{if(s)keys.push(['hr',k])});p.vr.forEach((s,k)=>{if(s)keys.push(['vr',k])});
 for(const[a,k]of L.shuffle(keys,rnd)){const v=p[a][k];p[a][k]=0;p._rel=null;if(!S.rate(p,maxLv).solved){p[a][k]=v;p._rel=null}}
 for(const i of L.shuffle([...p.init.keys()].filter(i=>p.init[i]),rnd)){const v=p.init[i];p.init[i]=0;if(!S.rate(p,maxLv).solved)p.init[i]=v}return p}
function randomPuzzle(n,rnd){const sol=L.latin(n,rnd),hr=new Array(n*(n-1)).fill(0),vr=new Array(n*(n-1)).fill(0);
 for(let r=0;r<n;r++)for(let c=0;c+1<n;c++)if(rnd()<0.55)hr[r*(n-1)+c]=sol[r*n+c]<sol[r*n+c+1]?1:2;
 for(let r=0;r+1<n;r++)for(let c=0;c<n;c++)if(rnd()<0.55)vr[r*n+c]=sol[r*n+c]<sol[(r+1)*n+c]?1:2;return make(n,sol,hr,vr)}
// answer digits . signs across . signs down . starting numbers (0/1 flags)
function enc(p){return p.sol.join('')+'.'+p.hr.join('')+'.'+p.vr.join('')+'.'+p.init.map(v=>v?1:0).join('')}
function dec(n,s){const[a,b,c,f]=s.split('.');const sol=a.split('').map(Number);return make(n,sol,b.split('').map(Number),c.split('').map(Number),sol.map((v,i)=>f&&f[i]==='1'?v:0))}
function capFor(level){return level<=1?2:level===2?3:level===3?4:5}
function generate(n,level,seed,tries=20){const rnd=L.seeded(seed||1),cap=capFor(level);let best=null,bd=9;
 for(let a=0;a<tries;a++){const p=randomPuzzle(n,rnd);if(!settle(p,rnd,level===4?4:cap))continue;carve(p,rnd,level===4?4:cap);
  if(level===4){const keys=[];p.hr.forEach((x,k)=>{if(x)keys.push(['hr',k])});p.vr.forEach((x,k)=>{if(x)keys.push(['vr',k])});for(const[q,k]of L.shuffle(keys,rnd)){const v=p[q][k];p[q][k]=0;p._rel=null;const z=S.rate(p,5);if(!z.solved){p[q][k]=v;p._rel=null;continue}if(z.stars>=4)break}}const r=S.rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep:S.findStep,rate:S.rate,generate,enc,dec,make,randomPuzzle,settle,carve,capFor,rels,seeded:L.seeded};
})();
if(typeof module!=='undefined')module.exports=IQ;
