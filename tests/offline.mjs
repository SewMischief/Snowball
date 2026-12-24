// An update clears Snowball's own old offline copies, and leaves the other games on the same site alone.
// Run: node tests/offline.mjs
import fs from'node:fs';import vm from'node:vm';
const src=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8'),now=/C='([^']+)'/.exec(src)[1],names=new Set(['snowball-v1','snowball-v28',now,'dodgy-v3','field-day-v2']),on={};
const self={addEventListener:(n,f)=>on[n]=f,skipWaiting(){},clients:{claim(){}}},caches={keys:async()=>[...names],delete:async k=>names.delete(k)};
vm.runInNewContext(src,{self,caches});let work;on.activate({waitUntil:p=>work=p});await work;
const got=[...names].join(),want=[now,'dodgy-v3','field-day-v2'].join(),good=got===want;
console.log(good?'all good':'FAIL kept '+got+', wanted '+want);process.exit(good?0:1);
