// Makes new puzzles in the background so the page stays responsive.
importScripts('engine.js','tents.js','stars.js','binary.js','lightup.js','sky.js','islands.js','bridges.js','galaxies.js','loop.js','latin.js','ineq.js','cage.js','flow.js','rect.js','cross.js','lightsout.js','codebreak.js','words.js','wordfit.js');
const GEN={n:NG,t:TN,s:SB,b:BN,l:LU,k:SK,i:IS,h:BR,y:GX,o:LP,q:IQ,m:CG,f:FL,r:RC,x:XS,u:LO,v:CB,w:WF};
onmessage=e=>{const d=e.data;postMessage({result:(GEN[d.type]||NG).generate(d.n,d.level,d.seed)})};
