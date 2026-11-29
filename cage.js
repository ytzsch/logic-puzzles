/* Cage maths: fill the grid with 1..n, each once in every row and column. Each outlined cage shows a target and
   a sum: its numbers must make the target with that operation (+ add, − take away, × multiply, ÷ divide; a cage of
   one square just holds its number). Numbers may repeat in a cage if they are in different rows and columns. */
const CG=(()=>{const L=typeof LT!=='undefined'?LT:require('./latin.js');
const RULES=[null,
 {id:'single',name:'Singles',text:'A square with only one number left gets it. A number that fits in only one square of a row or column goes there. A cage of one square just holds its number.'},
 {id:'cage',name:'Cage options',text:'Think through every way to fill a cage that makes its target and fits the numbers still possible. A number that never appears in a square is ruled out there.'},
 {id:'pair',name:'Pairs',text:'Two squares in a line that can only be the same two numbers use them between them, so no other square in that line can.'},
 {id:'whatif',name:'What if…',text:'Suppose a square had a certain number and follow the easier rules. If something breaks, rule that number out.'}
];
const SYM={'+':'+','-':'−','x':'×','/':'÷','=':''};
const label=c=>`${c.t}${SYM[c.op]}`;
function fits(op,t,vals){if(op==='=')return vals[0]===t;if(op==='+')return vals.reduce((a,b)=>a+b,0)===t;if(op==='x')return vals.reduce((a,b)=>a*b,1)===t;
 const[a,b]=vals,hi=Math.max(a,b),lo=Math.min(a,b);return op==='-'?hi-lo===t:lo*t===hi}
// every way to fill a cage with the candidates (no repeats within a row or column), up to a cap
function cageWays(p,C,cage,cap=5000){const n=p.w,cells=cage.cells,cur=[],out=[];
 (function go(k,acc){if(out.length>=cap)return;if(k===cells.length){if(fits(cage.op,cage.t,cur))out.push(cur.slice());return}
  const i=cells[k],r=Math.floor(i/n),c=i%n;
  for(const v of L.bits(C[i])){let ok=true;for(let j=0;j<k;j++){const q=cells[j];if(cur[j]===v&&(Math.floor(q/n)===r||q%n===c)){ok=false;break}}if(!ok)continue;
   if(cage.op==='+'&&acc+v>cage.t)continue;if(cage.op==="x"&&cage.t%(accP(cur.slice(0,k))*v)!==0)continue;
   cur[k]=v;go(k+1,acc+v)}})(0,0);
 return out}
const accP=a=>a.reduce((x,y)=>x*y,1);
function cageOpts(p,g){const n=p.w,C=L.cands(p,g);let best=null;
 for(const cage of p.cages){if(cage.cells.every(i=>g[i]>0))continue;const W=cageWays(p,C,cage);if(!W.length||W.length>=5000)continue;
  const ch=[],gone=[],fixed=[];cage.cells.forEach((i,k)=>{if(g[i]>0)return;let seen=0;for(const w of W)seen|=1<<w[k];const m=C[i]&~seen;
   if(L.bits(seen).length===1){ch.push([i,L.bits(seen)[0]]);fixed.push([i,L.bits(seen)[0]])}else if(m){ch.push([i,L.ruleOut(g,i,m)]);gone.push([i,L.bits(m)])}});
  if(!ch.length)continue;
  const sets=[...new Set(W.map(w=>w.slice().sort((a,b)=>a-b).join(cage.op==='x'?'×':cage.op==='+'?'+':cage.op==='-'?' and ':cage.op==='/'?' and ':'')))];
  const where=`the ${label(cage)} cage at ${L.cn(n,cage.cells[0])}`;
  let t;if(cage.op==='=')t=`${L.cap(where)} is a single square, so it holds ${cage.t}.`;
  else{const bits=[...fixed.slice(0,3).map(([i,v])=>`the square at ${L.cn(n,i)} must be ${v}`),...gone.slice(0,Math.max(0,3-fixed.length)).map(([i,ds])=>`${L.orList(ds)} ${ds.length===1?'is':'are'} ruled out at ${L.cn(n,i)}`)];
   t=`${L.cap(where)} can only be made with ${sets.length>4?sets.length+' different sets of numbers':sets.join(', or ')}${cage.cells.length>2?' (in some order)':''}, given the numbers still possible. So ${bits.join('; ')}${fixed.length+gone.length>3?' (and more, marked)':''}.`}
  const r={cells:ch,hl:cage.cells,text:t};if(!best||ch.length>best.cells.length)best=r}
 return best}
function broken(p,g){const b=L.latinBroken(p,g);if(b)return b;const C=L.cands(p,g);for(const cage of p.cages)if(!cageWays(p,C,cage,1).length)return`the ${label(cage)} cage at ${L.cn(p.w,cage.cells[0])} could no longer make its target`;return null}
// stars come from how the cages were built (set when the puzzle is made); this score is kept for reference
const score=(p,c)=>({score:(c[2]*0.12+c[3]*0.8+c[4]*2.5)/p.w,stars:p.level||1});
const S=L.makeSolver(RULES,[null,L.singles,cageOpts,L.pairs],broken,score);
/* random cages: grow pieces of 1 to 4 squares; pick an operation and work out its target from the answer */
// level settings: biggest cage, whether one-square cages may stay, and how often big cages use + (harder than ×)
const LEVEL={1:{max:2,singles:true,plus:0.5,wi:0},2:{max:3,singles:true,plus:0.5,wi:0},3:{max:3,singles:false,plus:0.6,wi:0},4:{max:3,singles:false,plus:0.75,wi:0.5},5:{max:4,singles:false,plus:0.7,wi:1.5}};
function randomPuzzle(n,rnd,level=3){const{max:maxSize,singles,plus}=LEVEL[level];const sol=L.latin(n,rnd),N=n*n,of=new Array(N).fill(-1),cages=[];
 for(const s of L.shuffle([...Array(N).keys()],rnd)){if(of[s]>=0)continue;const want=1+Math.floor(rnd()*maxSize),cells=[s];of[s]=cages.length;
  for(let t=0;t<20&&cells.length<want;t++){const x=cells[Math.floor(rnd()*cells.length)],r=Math.floor(x/n),c=x%n;const nb=[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([y,z])=>y>=0&&y<n&&z>=0&&z<n&&of[y*n+z]<0);if(!nb.length)continue;const[y,z]=nb[Math.floor(rnd()*nb.length)];of[y*n+z]=cages.length;cells.push(y*n+z)}
  cells.sort((a,b)=>a-b);cages.push({cells})}
 // harder levels: fold one-square cages into a neighbouring cage
 if(!singles)for(let k=0;k<cages.length;k++){const cg=cages[k];if(cg.cells.length!==1||!cg.cells.length)continue;const i=cg.cells[0],r=Math.floor(i/n),c=i%n;
  const nb=[[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([y,z])=>y>=0&&y<n&&z>=0&&z<n).map(([y,z])=>of[y*n+z]).filter(j=>j!==k&&cages[j].cells.length&&cages[j].cells.length<maxSize+1);
  if(!nb.length)continue;const j=nb[Math.floor(rnd()*nb.length)];cages[j].cells.push(i);cages[j].cells.sort((a,b)=>a-b);of[i]=j;cg.cells=[]}
 for(let k=cages.length-1;k>=0;k--)if(!cages[k].cells.length)cages.splice(k,1);
 for(const cg of cages){const vals=cg.cells.map(i=>sol[i]);if(cg.cells.length===1){cg.op='=';cg.t=vals[0];continue}
  if(cg.cells.length===2){const[a,b]=vals,hi=Math.max(a,b),lo=Math.min(a,b),opts=['-','+','x'];if(hi%lo===0)opts.push('/','/');cg.op=opts[Math.floor(rnd()*opts.length)]}
  else cg.op=rnd()<plus?'+':'x';
  cg.t=cg.op==='+'?vals.reduce((a,b)=>a+b,0):cg.op==='x'?vals.reduce((a,b)=>a*b,1):cg.op==='-'?Math.abs(vals[0]-vals[1]):Math.max(...vals)/Math.min(...vals)}
  return make(n,sol,cages,level)}
function make(n,sol,cages,level){const of=new Array(n*n).fill(-1);cages.forEach((c,k)=>c.cells.forEach(i=>of[i]=k));return{w:n,h:n,sol,cages,of,level,init:new Array(n*n).fill(0)}}
// answer digits . cage number per square (base 36, two characters) . each cage's operation (a + / s − / m × / d ÷ / e single)
const OPC={'+':'a','-':'s','x':'m','/':'d','=':'e'},COP={a:'+',s:'-',m:'x',d:'/',e:'='};
const B36='0123456789abcdefghijklmnopqrstuvwxyz';
function enc(p){return p.sol.join('')+'.'+p.of.map(k=>B36[Math.floor(k/36)]+B36[k%36]).join('')+'.'+p.cages.map(c=>OPC[c.op]).join('')}
function dec(n,s){const[a,b,c,lv]=s.split('.');const sol=a.split('').map(Number),of=[];for(let k=0;k<b.length;k+=2)of.push(B36.indexOf(b[k])*36+B36.indexOf(b[k+1]));
 const cages=c.split('').map(ch=>({cells:[],op:COP[ch]}));of.forEach((k,i)=>cages[k].cells.push(i));
 for(const cg of cages){const v=cg.cells.map(i=>sol[i]);cg.t=cg.op==='='?v[0]:cg.op==='+'?v.reduce((x,y)=>x+y,0):cg.op==='x'?v.reduce((x,y)=>x*y,1):cg.op==='-'?Math.abs(v[0]-v[1]):Math.max(...v)/Math.min(...v)}
 return make(n,sol,cages,lv?+lv:undefined)}
// a puzzle fits its level if the rules solve it with no more What if… steps than the level allows (and level 5 needs some)
function fitsLevel(r,n,level){const wi=r.cnt[4],lim=LEVEL[level].wi*n;return r.solved&&wi<=lim&&(level<5||wi>0||r.cnt[3]>0)}
function generate(n,level,seed,tries=60){const rnd=L.seeded(seed||1);
 for(let a=0;a<tries;a++){const p=randomPuzzle(n,rnd,level);const r=S.rate(p);if(!fitsLevel(r,n,level))continue;return{w:n,h:n,s:enc(p)+'.'+level,stars:level,cnt:r.cnt}}
 return null}
return{RULES,LEVEL,fitsLevel,findStep:S.findStep,rate:S.rate,generate,enc,dec,make,randomPuzzle,label,seeded:L.seeded};
})();
if(typeof module!=='undefined')module.exports=CG;
