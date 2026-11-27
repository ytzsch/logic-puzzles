// Makes new puzzles in the background so the page stays responsive.
importScripts('engine.js');
onmessage=e=>{const d=e.data;postMessage({result:NG.generate(d.n,d.level,d.seed)})};
