/* Binary: fill the grid with 0s and 1s. No three the same in a row or column, each row and column half 0s and half 1s,
   and no two rows (or two columns) the same. Cells: 0 unknown, 1 = "1", 2 = "0". */
const BN=(()=>{
const RULES=[null,
 {id:'pair',name:'Pairs',text:'Two the same side by side: the squares either side must be the other digit, or there would be three in a row.'},
 {id:'gap',name:'Gaps',text:'Two the same with one square between them: the square in the gap must be the other digit.'},
 {id:'count',name:'Counting',text:'Each row and column is half 0s and half 1s. Once a line has all of one digit, the rest are the other.'},
 {id:'every',name:'Every option',text:'Think through every way to finish a line without three in a row and with equal 0s and 1s. A square that is the same in all of them is certain.'},
 {id:'twins',name:'No twins',text:'No two rows, and no two columns, may be the same. If one way to finish a line would copy a line that is already full, it must be finished another way.'},
 {id:'whatif',name:'What if…',text:'Suppose a square were 0 (or 1) and follow the easier rules. If something breaks, it must be the other digit.'}
];
const D=v=>v===1?'1':'0',other=v=>v===1?2:1;
const plural=(n,a,b)=>n===1?a:b;
function lines(n){const L=[];for(let r=0;r<n;r++){const c=[];for(let j=0;j<n;j++)c.push(r*n+j);L.push({kind:'r',k:r,cells:c,name:'Row '+(r+1),pos:'column'})}
 for(let j=0;j<n;j++){const c=[];for(let r=0;r<n;r++)c.push(r*n+j);L.push({kind:'c',k:j,cells:c,name:'Column '+(j+1),pos:'row'})}return L}
const posList=(L,idx)=>{idx=[...idx].sort((a,b)=>a-b).map(x=>x+1);return(idx.length===1?L.pos+' ':L.pos+'s ')+(idx.length===1?idx[0]:idx.slice(0,-1).join(', ')+' and '+idx[idx.length-1])};
function R1(p,g){for(const L of lines(p.w)){const v=L.cells.map(i=>g[i]);
 for(let a=0;a+1<v.length;a++){if(!v[a]||v[a]!==v[a+1])continue;const ends=[a-1,a+2].filter(x=>x>=0&&x<v.length&&!v[x]);if(!ends.length)continue;
  return{cells:ends.map(x=>[L.cells[x],other(v[a])]),lines:[[L.kind,L.k]],text:`${L.name} has two ${D(v[a])}s side by side (${posList(L,[a,a+1])}). A third would make three in a row, so the ${plural(ends.length,'square','squares')} next to them ${plural(ends.length,'is','are')} ${D(other(v[a]))}.`}}}
 return null}
function R2(p,g){for(const L of lines(p.w)){const v=L.cells.map(i=>g[i]);
 for(let a=0;a+2<v.length;a++){if(!v[a]||v[a]!==v[a+2]||v[a+1])continue;
  return{cells:[[L.cells[a+1],other(v[a])]],lines:[[L.kind,L.k]],text:`${L.name} has ${D(v[a])}s at ${posList(L,[a,a+2])}. The square between them can't be ${D(v[a])} too, or there would be three in a row, so it is ${D(other(v[a]))}.`}}}
 return null}
function R3(p,g){const h=p.w/2;let best=null;for(const L of lines(p.w)){const v=L.cells.map(i=>g[i]),u=L.cells.filter(i=>!g[i]);if(!u.length)continue;
 for(const d of[1,2]){if(v.filter(x=>x===d).length===h){const r={cells:u.map(i=>[i,other(d)]),lines:[[L.kind,L.k]],text:`${L.name} already has its ${h} ${D(d)}s (half of ${p.w}), so the rest of it is ${D(other(d))}s.`};if(!best||r.cells.length>best.cells.length)best=r}}}
 return best}
// every valid way to finish a line: no three in a row, half and half
function options(n,v){const h=n/2,out=[],cur=v.slice();let c1=v.filter(x=>x===1).length,c2=v.filter(x=>x===2).length;
 (function go(i){if(i===n){out.push(cur.slice());return}if(v[i]){if(i>=2&&cur[i-1]===cur[i]&&cur[i-2]===cur[i])return;go(i+1);return}
  for(const d of[1,2]){if(d===1?c1>=h:c2>=h)continue;if(i>=2&&cur[i-1]===d&&cur[i-2]===d)continue;if(i+1<n&&v[i+1]===d&&i>=1&&cur[i-1]===d)continue;
   cur[i]=d;d===1?c1++:c2++;go(i+1);d===1?c1--:c2--;cur[i]=0}})(0);
 return out}
function full(g,L){return L.cells.every(i=>g[i])}
function R4(p,g,twins){const n=p.w;let best=null;const LL=lines(n);
 for(const L of LL){const v=L.cells.map(i=>g[i]);if(v.every(x=>x))continue;const u=v.filter(x=>!x).length;if(u>14)continue;
  let opts=options(n,v);if(!opts.length)continue;let removed=0,twin=null;
  if(twins){const others=LL.filter(M=>M.kind===L.kind&&M!==L&&full(g,M)).map(M=>[M,M.cells.map(i=>g[i]).join('')]);
   const keep=opts.filter(o=>{const t=others.find(([,s])=>s===o.join(''));if(t){removed++;twin=twin||t[0];return false}return true});if(!removed||!keep.length)continue;opts=keep}
  const f=[],e=[];v.forEach((x,j)=>{if(x)return;if(opts.every(o=>o[j]===1))f.push(j);else if(opts.every(o=>o[j]===2))e.push(j)});
  if(!f.length&&!e.length)continue;
  const bits=[];if(f.length)bits.push(`${posList(L,f)} ${plural(f.length,'is','are')} 1`);if(e.length)bits.push(`${posList(L,e)} ${plural(e.length,'is','are')} 0`);
  const how=opts.length===1?'there is only one way':`there are ${opts.length} ways`;
  const text=twins?`Finishing ${L.name.toLowerCase()} one way would make it a copy of ${twin.name.toLowerCase()}, and no two ${L.kind==='r'?'rows':'columns'} may be the same. Leaving that out, ${how} to finish it, and in ${opts.length===1?'it':'all of them'} ${bits.join(' and ')}.`
   :`${L.name} can be finished in ${opts.length===1?'only one way':opts.length+' ways'} without three in a row and with equal 0s and 1s. In ${opts.length===1?'it':'every one'}, ${bits.join(' and ')}.`;
  const r={cells:[...f.map(j=>[L.cells[j],1]),...e.map(j=>[L.cells[j],2])],lines:[[L.kind,L.k]].concat(twins?[[twin.kind,twin.k]]:[]),text};
  if(!best||r.cells.length>best.cells.length)best=r}
 return best}
const R5=(p,g)=>R4(p,g,true);
const EASY=[null,R1,R2,R3,(p,g)=>R4(p,g,false),R5];
function broken(p,g){const n=p.w,h=n/2,LL=lines(n);
 for(const L of LL){const v=L.cells.map(i=>g[i]);
  for(let a=0;a+2<n;a++)if(v[a]&&v[a]===v[a+1]&&v[a]===v[a+2])return`${L.name.toLowerCase()} would have three ${D(v[a])}s in a row`;
  for(const d of[1,2])if(v.filter(x=>x===d).length>h)return`${L.name.toLowerCase()} would have more than ${h} ${D(d)}s`;
  if(!v.every(x=>x)&&!options(n,v).length)return`${L.name.toLowerCase()} could no longer be finished`}
 for(const kind of['r','c']){const F=LL.filter(L=>L.kind===kind&&full(g,L));const seen=new Map();for(const L of F){const s=L.cells.map(i=>g[i]).join('');if(seen.has(s))return`${L.name.toLowerCase()} would be the same as ${seen.get(s).name.toLowerCase()}`;seen.set(s,L)}}
 return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<400;guard++){const b=broken(p,g);if(b)return{broken:b,steps};let s=null;
 for(let lv=1;lv<=5&&!s;lv++){s=EASY[lv](p,g);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R6(p,g){const n=p.w;let best=null;
 for(let i=0;i<n*n;i++){if(g[i])continue;for(const v of[2,1]){const t=g.slice();t[i]=v;const r=propagate(p,t);if(!r.broken)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
  best={len,cells:[[i,other(v)]],hl:[i],text:`Suppose the square at row ${Math.floor(i/n)+1}, column ${i%n+1} were ${D(v)}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So it must be ${D(other(v))}.`};if(!len)break}}
 if(best)delete best.len;return best}
function findStep(p,g,maxLv=6){for(let lv=1;lv<=maxLv;lv++){const s=lv<6?EASY[lv](p,g):R6(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
function rate(p,maxLv=6){const g=p.init.slice(),cnt=[0,0,0,0,0,0,0];let steps=0;
 for(;;){if(!g.includes(0))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 const score=(cnt[4]*0.6+cnt[5]*1.5+cnt[6]*3)/p.w,stars=score<0.1?1:score<0.4?2:score<0.9?3:score<1.6?4:5;
 return{solved:true,cnt,steps,stars,score}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function randomFull(n,rnd){const g=new Array(n*n).fill(0),h=n/2;let budget=200000;
 const ok=(i,d)=>{const r=Math.floor(i/n),c=i%n;g[i]=d;let good=true;
  if(c>=2&&g[i-1]===d&&g[i-2]===d)good=false;if(r>=2&&g[i-n]===d&&g[i-2*n]===d)good=false;
  if(good){let rc=0;for(let j=0;j<=c;j++)rc+=g[r*n+j]===d;let cc=0;for(let k=0;k<=r;k++)cc+=g[k*n+c]===d;if(rc>h||cc>h)good=false}
  if(good&&c===n-1){const row=g.slice(r*n,r*n+n).join('');for(let k=0;k<r;k++)if(g.slice(k*n,k*n+n).join('')===row)good=false}
  if(good&&r===n-1){const col=[];for(let k=0;k<n;k++)col.push(g[k*n+c]);const cs=col.join('');for(let j=0;j<c;j++){const o=[];for(let k=0;k<n;k++)o.push(g[k*n+j]);if(o.join('')===cs)good=false}}
  g[i]=0;return good};
 function go(i){if(--budget<0)return false;if(i===n*n)return true;const ds=rnd()<.5?[1,2]:[2,1];for(const d of ds){if(!ok(i,d))continue;g[i]=d;if(go(i+1))return true;g[i]=0}return false}
 return go(0)?g:null}
function make(n,sol,init){return{w:n,h:n,sol,init}}
// remove givens one by one while the hint rules (up to maxLv) can still solve it: that also proves one answer
function carve(n,full,rnd,maxLv){const init=full.slice(),order=[...init.keys()].sort(()=>rnd()-.5);
 for(const i of order){const keep=init[i];init[i]=0;const r=rate(make(n,full,init),maxLv);if(!r.solved)init[i]=keep}
 return init}
function enc(p){return p.sol.map((v,i)=>p.init[i]?(v===1?'1':'0'):(v===1?'b':'a')).join('')}
function dec(n,s){const sol=[],init=[];for(const ch of s){const one=ch==='1'||ch==='b';sol.push(one?1:2);init.push(ch==='1'?1:ch==='0'?2:0)}return make(n,sol,init)}
function generate(n,level,seed,tries=8){const rnd=seeded(seed||1),cap=level<=2?3:level===3?4:6;let best=null,bd=9;
 for(let a=0;a<tries;a++){const full=randomFull(n,rnd);if(!full)continue;const init=carve(n,full,rnd,cap),p=make(n,full,init),r=rate(p);if(!r.solved)continue;
  const out={w:n,h:n,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,generate,enc,dec,seeded,randomFull,carve,make,broken};
})();
if(typeof module!=='undefined')module.exports=BN;
