/* Kriss Kross: fit every word in the list into the grid, one letter per square, across or down where words cross.
   p.sol[i] = the letter in square i ('' for no square). State: g[i] = letter code 1-26, or 0. */
const WF=(()=>{
const DICT=typeof WORDS!=='undefined'?WORDS:require('./words.js');
const RULES=[null,
 {id:'len',name:'Only one that long',text:'Count the words of each length still to place. If only one word of a length is left, it goes in the only space of that length that is left.'},
 {id:'fit',name:'Only word that fits',text:'Look at a space and the letters already in it from crossing words. If only one word left in the list has the right length and those letters, it goes there.'},
 {id:'place',name:'Only place it fits',text:'Take a word from the list. If only one empty space is the right length and agrees with the letters already there, that\'s where it goes.'},
 {id:'whatif',name:'What if…',text:'Suppose a word went in a certain space and follow the easier rules. If some space or word ends up with nowhere to go, it doesn\'t go there.'}
];
const plural=(k,a,b)=>k===1?a:b;
const cn=(w,i)=>`row ${Math.floor(i/w)+1}, column ${i%w+1}`;
const L=ch=>ch.charCodeAt(0)-96,C=v=>String.fromCharCode(96+v);
const up=w=>w.toUpperCase();
function slots(p){if(p._sl)return p._sl;const w=p.w,h=p.h,S=[],on=i=>!!p.sol[i];
 for(let r=0;r<h;r++)for(let c=0;c<w;c++){const i=r*w+c;if(!on(i))continue;
  if((c===0||!on(i-1))&&c+1<w&&on(i+1)){const cells=[];for(let k=c;k<w&&on(r*w+k);k++)cells.push(r*w+k);S.push({dir:'a',cells,len:cells.length})}
  if((r===0||!on(i-w))&&r+1<h&&on(i+w)){const cells=[];for(let k=r;k<h&&on(k*w+c);k++)cells.push(k*w+c);S.push({dir:'d',cells,len:cells.length})}}
 S.forEach(s=>{s.word=s.cells.map(i=>p.sol[i]).join('');s.name=`the ${s.len}-letter space ${s.dir==='a'?'across':'down'} from ${cn(w,s.cells[0])}`});
 p.words=S.map(s=>s.word).sort((a,b)=>a.length-b.length||(a<b?-1:1));return p._sl=S}
const text=(g,s)=>s.cells.map(i=>g[i]?C(g[i]):'.').join('');
// what is left: words not yet in a full space, spaces not yet full, and each space's possible words
function state(p,g,excl){const S=slots(p),left=p.words.slice(),open=[];
 for(let k=0;k<S.length;k++){const t=text(g,S[k]);if(!t.includes('.')){const j=left.indexOf(t);if(j>=0)left.splice(j,1);else return{bad:`${S[k].name} would spell ${up(t)}, which isn't in the list`}}else open.push(k)}
 const uniq=[...new Set(left)],cand=new Map();
 for(const k of open){const t=text(g,S[k]);cand.set(k,uniq.filter(wd=>wd.length===t.length&&[...t].every((ch,x)=>ch==='.'||ch===wd[x])&&!(excl&&excl.has(k+':'+wd))))}
 return{left,open,uniq,cand}}
const put=(p,g,k,wd)=>slots(p)[k].cells.map((i,x)=>[i,L(wd[x])]).filter(([i,v])=>g[i]!==v);
function R1(p,g,st){const S=slots(p);for(const k of st.open){const len=S[k].len,ws=st.left.filter(w=>w.length===len),ss=st.open.filter(j=>S[j].len===len);
  if(ws.length===1&&ss.length===1&&st.cand.get(k).includes(ws[0]))return{cells:put(p,g,k,ws[0]),hl:S[k].cells,text:`${up(ws[0])} is the only ${len}-letter word left, and ${S[k].name} is the only ${len}-letter space left. So it goes there.`}}return null}
function R2(p,g,st){const S=slots(p);for(const k of st.open){const c=st.cand.get(k);if(c.length!==1)continue;const t=text(g,S[k]),known=[...t].filter(x=>x!=='.').length;
  const n=st.left.filter(w=>w.length===S[k].len).length;
  return{cells:put(p,g,k,c[0]),hl:S[k].cells,text:known?`${S[k].name[0].toUpperCase()+S[k].name.slice(1)} already has ${[...t].map((x,j)=>x==='.'?'':`${up(x)} as letter ${j+1}`).filter(Boolean).join(' and ')}. Of the ${n} ${S[k].len}-letter words left, only ${up(c[0])} fits.`:`Only ${up(c[0])} fits ${S[k].name}.`}}return null}
function R3(p,g,st){const S=slots(p);for(const wd of st.uniq){const where=st.open.filter(k=>st.cand.get(k).includes(wd));if(where.length!==1)continue;const k=where[0],others=st.open.filter(j=>S[j].len===wd.length&&j!==k).length;
  return{cells:put(p,g,k,wd),hl:S[k].cells,text:`${up(wd)} has to go somewhere. ${others?`The other ${others} empty ${wd.length}-letter space${others===1?'':'s'} ${others===1?'has':'have'} letters that don't fit it`:`There is no other ${wd.length}-letter space`}, so it goes in ${S[k].name}.`}}return null}
const EASY=[null,R1,R2,R3];
function broken(p,g,excl){const st=state(p,g,excl);if(st.bad)return st.bad;const S=slots(p);
 for(const k of st.open)if(!st.cand.get(k).length)return`no word would fit ${S[k].name}`;
 for(const wd of st.uniq)if(!st.open.some(k=>st.cand.get(k).includes(wd)))return`${up(wd)} would have nowhere to go`;return null}
function propagate(p,g){const steps=[];for(let guard=0;guard<200;guard++){const b=broken(p,g);if(b)return{broken:b,steps};const st=state(p,g);let s=null;
 for(let lv=1;lv<=3&&!s;lv++){s=EASY[lv](p,g,st);if(s)s.lv=lv}if(!s)return{broken:null,steps};for(const[i,v]of s.cells)g[i]=v;steps.push(s.lv)}return{broken:null,steps}}
function R4(p,g){const st=state(p,g);if(st.bad)return null;const S=slots(p);let best=null;
 for(const k of st.open){const c=st.cand.get(k);if(c.length<2)continue;
  for(const wd of c){const t=g.slice();for(const[i,v]of put(p,g,k,wd))t[i]=v;const r=propagate(p,t);if(!r.broken)continue;
   const excl=new Set([k+':'+wd]),st2=state(p,g,excl);let s=null;for(let lv=1;lv<=3&&!s;lv++)s=EASY[lv](p,g,st2);if(!s)continue;const len=r.steps.length;if(best&&len>=best.len)continue;
   best={len,cells:s.cells,hl:S[k].cells,text:`Suppose ${up(wd)} went in ${S[k].name}. ${len?`Following on with ${[...new Set(r.steps)].sort().map(l=>RULES[l].name).join(', ')} (${len} ${plural(len,'step','steps')}), `:'Straight away, '}${r.broken}. So ${up(wd)} doesn't go there. ${s.text}`};if(len<2)break}if(best&&best.len<2)break}
 if(best)delete best.len;return best}
function findStep(p,g,maxLv=4){const st=state(p,g);if(st.bad)return null;for(let lv=1;lv<=maxLv;lv++){const s=lv<4?EASY[lv](p,g,st):R4(p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
function solve(p,maxLv=4){const g=new Array(p.w*p.h).fill(0),cnt=[0,0,0,0,0];let steps=0;
 for(let guard=0;guard<200;guard++){if(p.sol.every((x,i)=>!x||g[i]))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps,g};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 const ok=p.sol.every((x,i)=>!x||g[i]===L(x));return{solved:ok,cnt,steps,g}}
function rate(p){const r=solve(p);if(!r.solved)return r;const c=r.cnt,n=slots(p).length;
 const score=(c[2]*0.35+c[3]*0.9+c[4]*3)/Math.sqrt(n)+n/40,stars=score<0.75?1:score<1.4?2:score<2.1?3:score<3?4:5;return{...r,stars,score}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
/* build a crossword shape: one word, then words crossing ones already there, with no other letters touching */
function build(w,h,target,rnd,lens){const N=w*h,g=new Array(N).fill(''),used=new Set(),dirAt=new Array(N).fill(0),pool=DICT.filter(x=>x.length>=3&&x.length<=Math.min(lens,Math.max(w,h)));
 const ok=(r,c)=>r>=0&&c>=0&&r<h&&c<w;
 function fits(wd,r,c,d){const dr=d==='d'?1:0,dc=d==='a'?1:0,n=wd.length;let cross=0;
  if(!ok(r,c)||!ok(r+dr*(n-1),c+dc*(n-1)))return-1;if(ok(r-dr,c-dc)&&g[(r-dr)*w+c-dc])return-1;if(ok(r+dr*n,c+dc*n)&&g[(r+dr*n)*w+c+dc*n])return-1;
  for(let k=0;k<n;k++){const rr=r+dr*k,cc=c+dc*k,i=rr*w+cc;if(g[i]){if(g[i]!==wd[k]||dirAt[i]&(d==='a'?1:2))return-1;cross++;continue}
   // side neighbours of a new letter must be empty
   const s1=[rr+dc,cc+dr],s2=[rr-dc,cc-dr];if(ok(...s1)&&g[s1[0]*w+s1[1]])return-1;if(ok(...s2)&&g[s2[0]*w+s2[1]])return-1}
  return cross}
 function place(wd,r,c,d){const dr=d==='d'?1:0,dc=d==='a'?1:0;for(let k=0;k<wd.length;k++){const i=(r+dr*k)*w+c+dc*k;g[i]=wd[k];dirAt[i]|=d==='a'?1:2}used.add(wd)}
 const first=pool.filter(x=>x.length>=Math.min(5,w-1)&&x.length<=w);const f=first[Math.floor(rnd()*first.length)];if(!f)return null;place(f,Math.floor(h/2),Math.floor((w-f.length)*rnd()),'a');let count=1;
 for(let t=0;t<target*60&&count<target;t++){const filled=[];for(let i=0;i<N;i++)if(g[i]&&dirAt[i]!==3)filled.push(i);const i=filled[Math.floor(rnd()*filled.length)],r=Math.floor(i/w),c=i%w,d=dirAt[i]&1?'d':'a',ch=g[i];
  for(let a=0;a<25;a++){const wd=pool[Math.floor(rnd()*pool.length)];if(used.has(wd))continue;const at=[];for(let k=0;k<wd.length;k++)if(wd[k]===ch)at.push(k);if(!at.length)continue;const k=at[Math.floor(rnd()*at.length)],r0=d==='d'?r-k:r,c0=d==='a'?c-k:c;
   if(fits(wd,r0,c0,d)>=1){place(wd,r0,c0,d);count++;break}}}
 // trim to the letters used
 let r0=h,r1=-1,c0=w,c1=-1;for(let i=0;i<N;i++)if(g[i]){const r=Math.floor(i/w),c=i%w;r0=Math.min(r0,r);r1=Math.max(r1,r);c0=Math.min(c0,c);c1=Math.max(c1,c)}
 const W=c1-c0+1,H=r1-r0+1,sol=[];for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)sol.push(g[r*w+c]);const p={w:W,h:H,sol};
 const S=slots(p);if(S.length!==count||new Set(p.words).size!==p.words.length)return null;return p}
function enc(p){return p.sol.map(x=>x||'.').join('')}
function dec(w,h,s){const p={w,h,sol:s.split('').map(x=>x==='.'?'':x)};slots(p);return p}
const SET={1:{n:7,words:7,lens:6},2:{n:9,words:10,lens:7},3:{n:11,words:14,lens:8},4:{n:12,words:18,lens:8},5:{n:13,words:22,lens:8}};
function generate(n,level,seed,tries=60){const rnd=seeded(seed||1);let best=null,bd=9;const S=SET[level]||SET[3],words=Math.round(S.words*(n/S.n)**1.5);
 for(let a=0;a<tries;a++){const p=build(n,n,words,rnd,S.lens);if(!p)continue;const r=rate(p);if(!r.solved)continue;const out={w:p.w,h:p.h,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{RULES,findStep,rate,solve,generate,enc,dec,seeded,slots,state,broken,build,letter:C,code:L};
})();
if(typeof module!=='undefined')module.exports=WF;
