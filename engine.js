const NG=(()=>{
const RULES=[
 null,
 {id:'count',name:'Counting',text:'A 0 clue, a clue that fills the whole line, a line that already has all its filled squares, or one with only just enough room left.'},
 {id:'overlap',name:'Overlap',text:'Slide each block as far one way as it goes, then the other way. Squares it covers both times must be filled.'},
 {id:'finished',name:'Finished block',text:'A run of filled squares that can only be one block, already at its full length, gets a cross at each end.'},
 {id:'reach',name:'Reach',text:'Using the marks already in the line, work out how far each block can slide. Squares no block can reach are empty, and squares a block covers wherever it sits are filled.'},
 {id:'every',name:'Every arrangement',text:'Think through every way the clue fits the line as marked. A square that is filled in all of them, or empty in all of them, is certain.'}
];
function analyse(cl,cells){
 const n=cells.length,k=cl.length,cp=new Int32Array(n+1);
 for(let i=0;i<n;i++)cp[i+1]=cp[i]+(cells[i]===2?1:0);
 const noX=(a,b)=>cp[b]-cp[a]===0;
 const F=[];for(let i=0;i<=k;i++)F.push(new Float64Array(n+1));
 F[0][0]=1;for(let p=1;p<=n;p++)F[0][p]=cells[p-1]!==1?F[0][p-1]:0;
 for(let i=1;i<=k;i++){const L=cl[i-1];for(let p=1;p<=n;p++){let v=cells[p-1]!==1?F[i][p-1]:0;const s=p-L;
  if(s>=0&&noX(s,p)){if(s===0){if(i===1)v+=1}else if(cells[s-1]!==1)v+=F[i-1][s-1]}F[i][p]=v}}
 const B=[];for(let i=0;i<=k;i++)B.push(new Float64Array(n+2));
 B[k][n]=1;for(let p=n-1;p>=0;p--)B[k][p]=cells[p]!==1?B[k][p+1]:0;
 for(let i=k-1;i>=0;i--){const L=cl[i];for(let p=n-1;p>=0;p--){let v=cells[p]!==1?B[i][p+1]:0;const e=p+L;
  if(e<=n&&noX(p,e)){if(e===n){if(i===k-1)v+=1}else if(cells[e]!==1)v+=B[i+1][e+1]}B[i][p]=v}}
 const ways=[],canF=new Float64Array(n),canE=new Float64Array(n);
 for(let i=0;i<k;i++){const L=cl[i],w=new Float64Array(n);
  for(let s=0;s+L<=n;s++){if(!noX(s,s+L))continue;const l=s===0?(i===0?1:0):(cells[s-1]!==1?F[i][s-1]:0);if(!l)continue;
   const e=s+L,r=e===n?(i===k-1?1:0):(cells[e]!==1?B[i+1][e+1]:0);w[s]=l*r;if(w[s])for(let c=s;c<e;c++)canF[c]+=w[s]}
  ways.push(w)}
 for(let c=0;c<n;c++){if(cells[c]===1)continue;let v=0;for(let i=0;i<=k;i++)v+=F[i][c]*B[i][c+1];canE[c]=v}
 return{total:B[0][0],ways,canF,canE};
}
function sq(pos){
 pos=[...pos].sort((a,b)=>a-b);const r=[];
 for(const p of pos){const l=r[r.length-1];if(l&&l[1]===p-1)l[1]=p;else r.push([p,p])}
 if(pos.length===1)return'square '+(pos[0]+1);
 if(r.length===1&&r[0][1]===r[0][0]+1)return'squares '+(r[0][0]+1)+' and '+(r[0][1]+1);
 const parts=[];r.forEach(([a,b])=>{if(b-a>=2)parts.push((a+1)+' to '+(b+1));else for(let c=a;c<=b;c++)parts.push(''+(c+1))});
 return'squares '+(parts.length===1?parts[0]:parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]);
}
const isAre=p=>p.length===1?'it is':'they are';
function L1(ln){
 const{cl,cells,n,name}=ln,k=cl.length,unk=[];cells.forEach((v,i)=>{if(!v)unk.push(i)});
 const sum=cl.reduce((a,b)=>a+b,0),filled=cells.filter(v=>v===1).length;
 if(!k)return{ch:unk.map(i=>[i,2]),text:`${name} has a 0 clue, so every square in it is empty.`};
 if(sum+k-1===n){const ch=[];let p=0;cl.forEach((L,j)=>{for(let t=0;t<L;t++,p++)if(!cells[p])ch.push([p,1]);if(j<k-1){if(!cells[p])ch.push([p,2]);p++}});
  return{ch,text:k===1?`${name}'s clue is ${sum}, the full length of the line, so every square is filled.`:`${name}'s clue ${cl.join(' ')} needs ${sum} filled squares plus ${k-1} one-square gap${k>2?'s':''}: ${n} in all, exactly the length of the line. There is only one way to place it.`}}
 if(filled===sum)return{ch:unk.map(i=>[i,2]),text:`${name} needs ${sum} filled square${sum>1?'s':''}${k>1?' in total ('+cl.join(' + ')+')':''} and already has ${sum}, so every other square is empty.`};
 if(filled+unk.length===sum)return{ch:unk.map(i=>[i,1]),text:`${name} needs ${sum} filled squares${k>1?' in total':''}, and only ${sum} squares are left that are not crossed out, so they must all be filled.`};
 return null;
}
function L2(ln){
 const{cl,cells,n,name,dirs}=ln,k=cl.length;if(!k)return null;const ch=[],parts=[];let before=0;const sum=cl.reduce((a,b)=>a+b,0);
 cl.forEach((L,i)=>{const ls=before+i,after=sum-before-L,rs=n-after-(k-1-i)-L;const nw=[];
  for(let c=rs;c<=ls+L-1;c++)if(!cells[c])nw.push(c);
  if(nw.length){nw.forEach(c=>ch.push([c,1]));parts.push(`the ${L}${k>1&&cl.filter(x=>x===L).length>1?' ('+ord(i)+' block)':''} always covers ${sq(nw)}`)}
  before+=L});
 if(!ch.length)return null;
 return{ch,text:`Slide ${k>1?'the blocks of '+name.toLowerCase()+' ('+cl.join(' ')+')':'the '+cl[0]+' in '+name.toLowerCase()} as far ${dirs[0]} as ${k>1?'they':'it'} will go, then as far ${dirs[1]}. Wherever ${k>1?'they sit':'it sits'}, ${parts.join(', and ')}, so fill ${ch.length===1?'it':'them'} in.`};
}
const ORD=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'];
const ord=i=>ORD[i]||(i+1)+'th';
function ranges(an,cl){return cl.map((L,i)=>{let a=-1,b=-1;an.ways[i].forEach((w,s)=>{if(w){if(a<0)a=s;b=s}});return[a,b]})}
function L3(ln){
 const{cl,cells,n,name}=ln,an=ln.an();if(!an.total||!cl.length)return null;
 for(let a=0;a<n;a++){if(cells[a]!==1||(a>0&&cells[a-1]===1))continue;let b=a;while(b+1<n&&cells[b+1]===1)b++;
  const len=b-a+1,ends=[a-1,b+1].filter(c=>c>=0&&c<n&&!cells[c]);if(!ends.length){a=b;continue}
  const cand=[];cl.forEach((L,i)=>{for(let s=Math.max(0,b-L+1);s<=a&&s+L<=n;s++)if(an.ways[i][s]){cand.push(i);break}});
  if(cand.length&&cand.every(i=>cl[i]===len)){
   const one=cand.length===1;
   return{ch:ends.map(c=>[c,2]),hi:range(a,b),text:`${cap(sq(range(a,b)))} of ${name.toLowerCase()} ${len>1?'are':'is'} filled. ${one?`The only block that can cover ${len>1?'them':'it'} is the ${ord(cand[0])} block, a ${len}`:`Whichever block ${len>1?'they belong':'it belongs'} to, it is a ${len}`}, so it is already complete and the square${ends.length>1?'s':''} ${ends.length>1?'either side are':'next to it is'} empty.`}}
  a=b}
 return null;
}
const range=(a,b)=>{const r=[];for(let i=a;i<=b;i++)r.push(i);return r};
const cap=s=>s[0].toUpperCase()+s.slice(1);
function L4(ln){
 const{cl,cells,n,name}=ln,an=ln.an();if(!an.total||!cl.length)return null;
 const R=ranges(an,cl),fills=[],parts=[],bn=i=>cl.filter(x=>x===cl[i]).length>1?`the ${ord(i)} ${cl[i]}`:`the ${cl[i]}`;
 cl.forEach((L,i)=>{const[a,b]=R[i],nw=[];for(let c=b;c<=a+L-1;c++)if(!cells[c])nw.push(c);
  if(nw.length){fills.push(...nw);parts.push(`${bn(i)} always covers ${sq(nw)}`)}});
 const emp=[];for(let c=0;c<n;c++){if(cells[c])continue;if(!R.some(([a,b],i)=>c>=a&&c<=b+cl[i]-1))emp.push(c)}
 if(!fills.length&&!emp.length)return null;
 let t=`Given the marks already in ${name.toLowerCase()}, each block can now only sit in a limited stretch: ${cl.map((L,i)=>`${bn(i)} within squares ${R[i][0]+1} to ${R[i][1]+L}`).join(', ')}.`;
 if(parts.length)t+=` Wherever ${parts.length>1?'they go':'it goes'}, ${parts.join(', and ')}, so fill ${fills.length>1?'them':'it'} in.`;
 if(emp.length)t+=` No block can reach ${sq(emp)}, so ${isAre(emp)} empty.`;
 return{ch:[...fills.map(c=>[c,1]),...emp.map(c=>[c,2])],text:t,ranges:R};
}
function L5(ln){
 const{cl,cells,n,name}=ln,an=ln.an();if(!an.total)return null;
 const f=[],e=[];for(let c=0;c<n;c++){if(cells[c])continue;if(!an.canE[c])f.push(c);else if(!an.canF[c])e.push(c)}
 if(!f.length&&!e.length)return null;
 const t=an.total,ways=t===1?'there is only one way':`there are ${t>999?'over 1,000':t} ways`;
 let s=`Taking the marks already in ${name.toLowerCase()} into account, ${ways} to fit ${cl.join(' ')} into it. In ${t===1?'it':'every one of them'}`;
 const bits=[];if(f.length)bits.push(`${sq(f)} ${f.length>1?'are':'is'} filled`);if(e.length)bits.push(`${sq(e)} ${e.length>1?'are':'is'} empty`);
 return{ch:[...f.map(c=>[c,1]),...e.map(c=>[c,2])],text:s+' '+bits.join(', and ')+'.'};
}
const TECH=[null,L1,L2,L3,L4,L5];
function line(p,kind,i){
 const{w,h}=p,n=kind==='r'?w:h,cells=new Array(n);
 for(let j=0;j<n;j++)cells[j]=kind==='r'?p.g[i*w+j]:p.g[j*w+i];
 return cells;
}
function idxOf(p,kind,i,j){return kind==='r'?i*p.w+j:j*p.w+i}
function findStep(p,maxLv=5){ // p:{w,h,rows,cols,g}
 const lines=[];
 for(let i=0;i<p.h;i++)lines.push(['r',i]);for(let i=0;i<p.w;i++)lines.push(['c',i]);
 const L=lines.map(([kind,i])=>{const cells=line(p,kind,i),cl=kind==='r'?p.rows[i]:p.cols[i];let a=null;
  return{kind,i,cells,cl,n:cells.length,name:(kind==='r'?'Row ':'Column ')+(i+1),dirs:kind==='r'?['left','right']:['up','down'],from:kind==='r'?'from the left':'from the top',an:()=>a||(a=analyse(cl,cells))}}).filter(l=>l.cells.includes(0));
 for(let lv=1;lv<=maxLv;lv++){let best=null;
  for(const l of L){const r=TECH[lv](l);if(r&&r.ch.length&&(!best||r.ch.length>best.ch.length))best={...r,kind:l.kind,i:l.i,lv,from:l.from,name:l.name}}
  if(best){best.cells=best.ch.map(([j,v])=>[idxOf(p,best.kind,best.i,j),v]);if(best.hi)best.hi=best.hi.map(j=>idxOf(p,best.kind,best.i,j));return best}}
 return null;
}
function cluesOf(sol,w,h){
 const run=a=>{const r=[];let c=0;for(const v of a){if(v)c++;else if(c){r.push(c);c=0}}if(c)r.push(c);return r};
 const rows=[],cols=[];
 for(let i=0;i<h;i++)rows.push(run(sol.slice(i*w,i*w+w)));
 for(let j=0;j<w;j++){const c=[];for(let i=0;i<h;i++)c.push(sol[i*w+j]);cols.push(run(c))}
 return{rows,cols};
}
function rate(w,h,rows,cols){
 const p={w,h,rows,cols,g:new Array(w*h).fill(0)},cnt=[0,0,0,0,0,0];let steps=0;
 for(;;){if(!p.g.includes(0))break;const s=findStep(p);if(!s)return{solved:false,cnt,steps};cnt[s.lv]++;steps++;for(const[ix,v]of s.cells)p.g[ix]=v}
 const score=(cnt[3]+2*cnt[4]+4*cnt[5])/((w+h)/2),stars=score<0.35?1:score<1?2:score<2?3:score<3.5?4:5;
 return{solved:true,cnt,steps,stars};
}
function quickSolvable(w,h,rows,cols){
 const g=new Array(w*h).fill(0);let changed=true;
 while(changed){changed=false;
  for(let pass=0;pass<2;pass++){const n=pass?h:w,m=pass?w:h;
   for(let i=0;i<m;i++){const cells=[];for(let j=0;j<n;j++)cells.push(pass?g[j*w+i]:g[i*w+j]);if(!cells.includes(0))continue;
    const an=analyse(pass?cols[i]:rows[i],cells);if(!an.total)return false;
    for(let j=0;j<n;j++){if(cells[j])continue;let v=0;if(!an.canE[j])v=1;else if(!an.canF[j])v=2;if(v){g[pass?j*w+i:i*w+j]=v;changed=true}}}}}
 return!g.includes(0);
}
function seeded(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function randomGrid(w,h,rnd){
 const d=0.5+rnd()*0.15;let g=Array.from({length:w*h},()=>rnd()<d?1:0);
 const passes=rnd()<0.6?1:0;
 for(let t=0;t<passes;t++){const ng=g.slice();
  for(let i=0;i<h;i++)for(let j=0;j<w;j++){let c=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const y=i+a,x=j+b;if(y>=0&&y<h&&x>=0&&x<w)c+=g[y*w+x]}
   if(c>=5)ng[i*w+j]=1;else if(c<=2)ng[i*w+j]=0}g=ng}
 return g;
}
// Make an n x n puzzle at a star level (or the closest found): solvable by line logic, so one solution.
function generate(n,level,seed,tries=400){
 const rnd=seeded(seed||1);let best=null,bd=9;
 for(let a=0;a<tries;a++){const g=randomGrid(n,n,rnd);if(g.every(v=>!v))continue;const{rows,cols}=cluesOf(g,n,n);if(!quickSolvable(n,n,rows,cols))continue;
  const r=rate(n,n,rows,cols),p={w:n,h:n,s:g.join(''),stars:r.stars,cnt:r.cnt},d=Math.abs(r.stars-level);
  if(!d)return p;if(d<bd){bd=d;best=p}}
 return best;
}
return{RULES,analyse,findStep,cluesOf,rate,quickSolvable,seeded,randomGrid,generate};
})();
if(typeof module!=='undefined')module.exports=NG;
