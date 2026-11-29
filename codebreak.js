/* Code breaker: a secret code of p.w pegs, each a different colour from p.h colours. Each clue is a guess with its score:
   black = right colour in the right place, white = right colour in the wrong place. Exactly one code fits every clue.
   Notes grid: g[col*w + pos] = 1 (that position is that colour), 2 (it isn't), 0 (not decided). */
const CB=(()=>{
const NAMES=['red','blue','green','yellow','orange','purple','pink','teal'];
const RULES=[null,
 {id:'grid',name:'One colour each',text:'Every position has exactly one colour, and no colour is used twice. When a position has a colour, cross out the rest of its column and that colour\'s row. When only one colour is left for a position, that\'s its colour.'},
 {id:'zero',name:'Scored nothing',text:'A guess that scored no pegs at all has none of its colours in the code, anywhere.'},
 {id:'noblack',name:'None in place',text:'A guess with no black pegs has none of its colours in the place it put them.'},
 {id:'one',name:'One clue',text:'Suppose a position had a certain colour. If, with what you know already, no code could then give one of the clues its score, that colour is crossed out there.'},
 {id:'two',name:'Two clues together',text:'The same, but checking two clues at once: a colour is crossed out if no code could give both clues their scores.'},
 {id:'all',name:'All the clues',text:'The same, checking every clue at once. If no code fits all of them with that colour there, cross it out.'}
];
const plural=(k,a,b)=>k===1?a:b;
const andList=a=>a.length===1?''+a[0]:a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const pos=c=>`position ${c+1}`;
function score(code,guess){let b=0,w=0;const n=code.length;for(let i=0;i<n;i++){if(code[i]===guess[i])b++;else if(code.includes(guess[i]))w++}return[b,w]}
const pegs=(b,w)=>b+w?[b?`${b} black`:'',w?`${w} white`:''].filter(Boolean).join(' and '):'nothing';
const gname=(p,k)=>`clue ${k+1} (${p.clues[k].g.map(c=>NAMES[c]).join(', ')}: ${pegs(p.clues[k].b,p.clues[k].w)})`;
// all codes allowed by the notes grid
function codes(p,g){const n=p.w,K=p.h,out=[],cur=[],used=new Array(K).fill(false);
 (function go(i){if(i===n){out.push(cur.slice());return}for(let c=0;c<K;c++){if(used[c]||g[c*n+i]===2)continue;let forced=-1;for(let x=0;x<K;x++)if(g[x*n+i]===1)forced=x;if(forced>=0&&forced!==c)continue;
  // a colour placed elsewhere can't be here
  let elsewhere=false;for(let j=0;j<n;j++)if(j!==i&&g[c*n+j]===1)elsewhere=true;if(elsewhere)continue;used[c]=true;cur[i]=c;go(i+1);used[c]=false}})(0);
 return out}
function grid(p,g){const n=p.w,K=p.h,ch=[];
 for(let i=0;i<n;i++)for(let c=0;c<K;c++){if(g[c*n+i]!==1)continue;const x=[];for(let d=0;d<K;d++)if(d!==c&&g[d*n+i]!==2)x.push(d*n+i);for(let j=0;j<n;j++)if(j!==i&&g[c*n+j]!==2)x.push(c*n+j);
  if(x.length)return{cells:x.map(j=>[j,2]),hl:[c*n+i],text:`${pos(i)[0].toUpperCase()+pos(i).slice(1)} is ${NAMES[c]}. So it isn't any other colour, and ${NAMES[c]} isn't anywhere else.`}}
 for(let i=0;i<n;i++){let has=false;const left=[];for(let c=0;c<K;c++){if(g[c*n+i]===1)has=true;if(g[c*n+i]!==2)left.push(c)}if(!has&&left.length===1)return{cells:[[left[0]*n+i,1]],hl:[left[0]*n+i],text:`Every colour but ${NAMES[left[0]]} is crossed out for ${pos(i)}, so it is ${NAMES[left[0]]}.`}}
 // a colour known to be in the code with only one place left
 return null}
function zero(p,g){const n=p.w;for(let k=0;k<p.clues.length;k++){const C=p.clues[k];if(C.b||C.w)continue;const x=[];for(const c of C.g)for(let i=0;i<n;i++)if(g[c*n+i]!==2)x.push(c*n+i);
  if(x.length)return{cells:x.map(j=>[j,2]),hlI:[k],text:`${gname(p,k)[0].toUpperCase()+gname(p,k).slice(1)} scored nothing, so none of ${andList(C.g.map(c=>NAMES[c]))} is in the code. Cross out their rows.`}}return null}
function noblack(p,g){const n=p.w;for(let k=0;k<p.clues.length;k++){const C=p.clues[k];if(C.b)continue;const x=[];C.g.forEach((c,i)=>{if(g[c*n+i]!==2)x.push(c*n+i)});
  if(x.length)return{cells:x.map(j=>[j,2]),hlI:[k],text:`${gname(p,k)[0].toUpperCase()+gname(p,k).slice(1)} has no black pegs, so none of its colours is in the place it was put: ${C.g.map((c,i)=>`${NAMES[c]} isn't in ${pos(i)}`).filter((_,i)=>x.includes(C.g[i]*n+i)).join(', ')}.`}}return null}
// rules 4-6: cross out a colour at a position if no allowed code with it there fits the chosen clues
function check(p,g,size){const n=p.w,K=p.h,all=codes(p,g),m=p.clues.length;if(!all.length)return null;
 const fits=all.map(cd=>p.clues.map(C=>{const[b,w]=score(cd,C.g);return b===C.b&&w===C.w}));
 const sets=[];if(size===1)for(let a=0;a<m;a++)sets.push([a]);else if(size===2)for(let a=0;a<m;a++)for(let b=a+1;b<m;b++)sets.push([a,b]);else sets.push([...Array(m).keys()]);
 for(const S of sets){const x=[];for(let i=0;i<n;i++)for(let c=0;c<K;c++){if(g[c*n+i])continue;let any=false,seen=false;
   for(let t=0;t<all.length;t++){if(all[t][i]!==c)continue;seen=true;if(S.every(k=>fits[t][k])){any=true;break}}if(seen&&!any)x.push([c*n+i,c,i])}
  if(!x.length)continue;const ex=x.slice(0,3).map(([,c,i])=>`${NAMES[c]} in ${pos(i)}`),more=x.length>3?` (and ${x.length-3} more, marked)`:'';
  const what=size===1?`${gname(p,S[0])} couldn't get its score`:size===2?`${gname(p,S[0])} and ${gname(p,S[1])} couldn't both get their scores`:'no code would fit every clue';
  return{cells:x.map(([j])=>[j,2]),hlI:S,hl:x.map(([j])=>j),text:`With ${andList(ex)}${more}, ${what}, even allowing for everything still possible. So ${plural(x.length,'that colour is','those colours are')} crossed out there.`}}
 return null}
const EASY=[null,grid,zero,noblack,(p,g)=>check(p,g,1),(p,g)=>check(p,g,2),(p,g)=>check(p,g,3)];
function findStep(p,g,maxLv=6){for(let lv=1;lv<=maxLv;lv++){const s=EASY[lv](p,g);if(s&&s.cells.length){s.lv=lv;return s}}return null}
const done=(p,g)=>{const n=p.w;for(let i=0;i<n;i++){let k=0;for(let c=0;c<p.h;c++)if(g[c*n+i]===1)k++;if(k!==1)return false}return true};
function solve(p,maxLv=6){const g=new Array(p.w*p.h).fill(0),cnt=[0,0,0,0,0,0,0];let steps=0;
 for(let guard=0;guard<400;guard++){if(done(p,g))break;const s=findStep(p,g,maxLv);if(!s)return{solved:false,cnt,steps,g};cnt[s.lv]++;steps++;for(const[i,v]of s.cells)g[i]=v}
 const code=[];for(let i=0;i<p.w;i++)for(let c=0;c<p.h;c++)if(g[c*p.w+i]===1)code[i]=c;
 const ok=done(p,g)&&p.clues.every(C=>{const[b,w]=score(code,C.g);return b===C.b&&w===C.w});return{solved:ok,cnt,steps,g,code}}
function rate(p){const r=solve(p);if(!r.solved)return r;const c=r.cnt;
 const sc=c[4]*0.5+c[5]*1.4+c[6]*2.6+(p.w-4)*0.6+(p.h-6)*0.3,stars=sc<1.2?1:sc<2.4?2:sc<3.8?3:sc<5.5?4:5;return{...r,stars,score:sc}}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
const shuffle=(a,rnd)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function randomCode(n,K,rnd){return shuffle([...Array(K).keys()],rnd).slice(0,n)}
function allCodes(n,K){return codes({w:n,h:K},new Array(n*K).fill(0))}
/* guesses until one code is left, then drop any guess that isn't needed */
function randomPuzzle(n,K,rnd){const sol=randomCode(n,K,rnd),ALL=allCodes(n,K);let left=ALL,clues=[];
 for(let t=0;t<14&&left.length>1;t++){let g=null;
  // mostly guesses that could still be right (like a real game), sometimes any guess
  g=rnd()<0.6?left[Math.floor(rnd()*left.length)]:randomCode(n,K,rnd);if(g.join()===sol.join())continue;const[b,w]=score(sol,g);clues.push({g,b,w});left=left.filter(cd=>{const[x,y]=score(cd,g);return x===b&&y===w})}
 if(left.length!==1)return null;
 const fit=cl=>ALL.filter(cd=>cl.every(C=>{const[x,y]=score(cd,C.g);return x===C.b&&y===C.w})).length;
 for(const k of shuffle([...clues.keys()],rnd).sort((a,b)=>b-a)){const t=clues.filter((_,j)=>j!==k);if(fit(t)===1)clues=t}
 return{w:n,h:K,clues,sol}}
function enc(p){return p.clues.map(C=>C.g.join('')+C.b+C.w).join('.')}
function dec(w,h,s){return{w,h,clues:s.split('.').map(x=>({g:x.slice(0,w).split('').map(Number),b:+x[w],w:+x[w+1]}))}}
const SIZES={4:6,5:7,6:8};
function generate(n,level,seed,tries=200){const rnd=seeded(seed||1);let best=null,bd=9;const K=n===4?(level<=2?6:7):n===5?(level<=3?7:8):8;
 for(let a=0;a<tries;a++){const p=randomPuzzle(n,K,rnd);if(!p)continue;const r=rate(p);if(!r.solved)continue;const out={w:n,h:K,s:enc(p),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);if(!d)return out;if(d<bd){bd=d;best=out}}
 return best}
return{NAMES,RULES,findStep,rate,solve,generate,enc,dec,seeded,score,codes,randomPuzzle};
})();
if(typeof module!=='undefined')module.exports=CB;
