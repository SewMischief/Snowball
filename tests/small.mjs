// Things that broke once: tips cut off on iPhone, houses in Street hiding your gnome, and, in Play together, two people being the same animal and a friend not getting back up.
// Run: node tests/small.mjs
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const HOOK=`renderer.render=()=>{};window.E=x=>eval(x);window.requestAnimationFrame=()=>0;`;
// stands in for link.js: the pages of one browser talk to each other, no internet needed
const LINK=`export function joinRoom(_,name){const me=Math.random().toString(36).slice(2),ch=new BroadcastChannel(name),acts={},seen=new Set();let join=()=>{},gone=()=>{};
 const post=m=>ch.postMessage({...m,from:me}),meet=id=>{if(!seen.has(id)){seen.add(id);join({peerId:id})}};
 ch.onmessage=({data:m})=>{if(m.to&&m.to!==me)return;if(m.t==='hi'){post({t:'yo',to:m.from});meet(m.from)}else if(m.t==='yo')meet(m.from);else if(m.t==='bye'){seen.delete(m.from);gone({peerId:m.from})}else acts[m.t](m.d,{peerId:m.from})};
 setTimeout(()=>post({t:'hi'}),50);
 return{makeAction:t=>({send:async(d,o)=>post({t,d,to:o&&o.target}),onMessage:f=>{acts[t]=f}}),onPeerJoin:f=>{join=f},onPeerLeave:f=>{gone=f},onError(){},leave:async()=>{post({t:'bye'});ch.close()}}}`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);if(f.endsWith('link.js'))b=LINK;r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(c,insets={})=>{const p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));await(await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets});
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:90000,polling:100});p.E=x=>p.evaluate(x=>window.E(x),x);return p};
const go=(m,k)=>`mode='${m}';setMap('${k}');start();pracOpen=storyOpen=false;$('pready').hidden=$('story').hidden=true;for(let i=0;i<20;i++){update();render()};0`;

// every tip shows all its words, and never sits on a button or the stick
async function tips(){
  const src=fs.readFileSync(path.join(root,'index.html'),'utf8'),fn=src.slice(src.indexOf('function updTip()'),src.indexOf('const pv=new V()')),T=[...fn.matchAll(/s='((?:[^'\\]|\\.)+)'/g)].map(m=>m[1]);ok('found the tips',T.length===4,T);T.push('🐻 paused the game');
  await Promise.all([['iPhone',844,390,{left:47,right:47,bottom:21}],['iPhone in Safari',750,342],['small iPhone',667,375],['iPhone upright',390,844,{top:47,bottom:34}],['iPad',1180,820,{top:24,bottom:20}],['iPad upright',820,1180,{top:24,bottom:20}]].map(async([name,width,height,ins])=>{
    const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await open(c,ins);await p.E(go('fight','yard'));
    const out=await p.evaluate(T=>{const out=[],q=document.getElementById('tip'),R=i=>document.getElementById(i).getBoundingClientRect();
      for(const text of[0,1])for(const hand of[0,1])for(const size of[0,1,2])for(const layout of[0,1]){window.E(`Object.assign(OPT,{text:${text},hand:${hand},size:${size},layout:${layout}});optUI();0`);
        const g=JSON.parse(window.E(`(()=>{for(let i=0;i<4;i++){camDt=1;placeCamera()}cam.updateMatrixWorld(true);const a=[0,1.7].map(h=>new V(player.x,player.y+h,player.z).project(cam)).map(v=>(1-v.y)/2*innerHeight);return JSON.stringify([innerWidth/2-15,a[1],innerWidth/2+15,a[0]])})()`));
        for(const s of T.filter(s=>!s.startsWith('W A S D'))){q.textContent=s;const b=R('tip'),on=['stick','bThrow','bScoop','bJump','ammo','score','me'].filter(i=>{const k=R(i);return k.width&&k.left<b.right-1&&k.right>b.left+1&&k.top<b.bottom-1&&k.bottom>b.top+1});
          if(g[1]<b.bottom&&g[3]>b.top)on.push('your gnome');if(q.scrollWidth>q.clientWidth||q.scrollHeight>q.clientHeight||b.left<0||b.right>innerWidth||b.bottom>innerHeight||on.length)out.push([s.slice(0,20),{text,hand,size,layout},on.join()||'cut off'])}}return out},T);
    ok(name+': tips show every word and cover nothing (24 setups)',!out.length,out.slice(0,6).concat(out.length));await c.close()}))}

// in Street, look at the gnome from the camera with real rays: no house (they are under 10 tall) may be in between
async function street(){const c=await br.newContext({viewport:{width:1180,height:820}}),p=await open(c);await p.E(go('street','alley'));
  const r=JSON.parse(await p.E(`(()=>{const R=new T.Raycaster(),tall=[];G_ALLEY.updateMatrixWorld(true);G_ALLEY.traverse(o=>{if(!o.isMesh||o.material===outM)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;if(b.max.y>5&&b.max.x-b.min.x<60)tall.push(o)});if(CC)CC.smoothTime=.0001;
   const seen=o=>{for(;o;o=o.parent)if(!o.visible||o.userData.thru)return false;return true};let hid=0,left=[];
   for(const zoom of[0,1])for(const x of[-8.6,-7.5,0,7.5,8.6])for(const z of[-52,-40,-20,-10,0,10,20,40,52])for(let a=0;a<12;a++){OPT.zoom=zoom*100;zoomNow=zoom;player.x=x;player.z=z;player.y=0;player.state='up';camYaw=a/6*Math.PI;setPose(player,1);for(let i=0;i<3;i++){camDt=1;placeCamera()}cam.updateMatrixWorld(true);
     const blocked=()=>{const L=tall.filter(seen);let n=0;for(const y of[.4,.9,1.5]){const d=new V(x,y,z).sub(cam.position),l=d.length();R.set(cam.position,d.normalize());R.far=l-.4;if(R.intersectObjects(L,false).some(q=>q.point.y<10&&(q.point.y>3||Math.abs(q.point.x)>9)))n++}return n>1};
     for(const h of AHOUSES)h.m.userData.thru=false;if(!blocked())continue;hid++;houseFade();if(blocked())left.push([zoom,x,z,a])}
   return JSON.stringify({hid,left})})()`));
  ok(`Street: a house never hides your gnome (${r.hid} spots where one stood in the way)`,r.hid>50&&!r.left.length,r);await c.close()}

// four people who all picked the bear end up as four different animals, everywhere it shows
async function animals(){const c=await br.newContext({viewport:{width:640,height:400}});await c.addInitScript(()=>localStorage.setItem('sbWho','🐻'));
  const P=await Promise.all([0,1,2,3].map(()=>open(c))),h=P[0],G=P.slice(1);await h.E(`crewHost();0`);await h.waitForFunction(()=>window.E('!!NET.room'),null,{polling:50});const code=await h.E('NET.code');
  for(const p of G){await p.E(`NET.code=${JSON.stringify(code)};crewJoin();0`);await h.waitForFunction(()=>window.E('[...NET.peers.values()].some(p=>!p.ok)'),null,{polling:50,timeout:15000});await h.E('netAdmit([...NET.peers].find(([,p])=>!p.ok)[0]);0');await p.waitForFunction(()=>window.E('!!NET.host'),null,{polling:50,timeout:15000})}
  const pics=await Promise.all(P.map(p=>p.E('NET.pic')));ok('four bears become four animals, and the host stays the bear',new Set(pics).size===4&&pics[0]==='🐻',pics);
  ok('the host lists the same animals',(await h.E('netFriends().map(([,p])=>p.pic).join()'))===pics.slice(1).join());ok('a friend is told',(await G[0].E(`$('crMsg').textContent`)).includes('🐻 was taken, so you are '+pics[1]),await G[0].E(`$('crMsg').textContent`));
  await h.E(`mode='fight';setMap('yard');start();0`);for(const p of G)await p.waitForFunction(()=>window.E("state==='play'&&!!player.pic"),null,{polling:50,timeout:15000});
  const seen=await Promise.all(P.map(p=>p.E(`[player.pic,...tags.map(t=>t.d.textContent)].sort().join()`)));ok('in the match, everyone sees four different animals',seen.every(s=>s===[...pics].sort().join()&&new Set(s.split(',')).size===4),seen);ok('each is their own animal',(await Promise.all(P.map(p=>p.E('player.pic')))).join()===pics.join());
  // a friend who drops out and comes back keeps the animal
  await G[0].E(`{const id=NET.host;NET.host=null;NET.cand=id;NET.lostT=performance.now();NET.room.j({k:'knock',v:NET_V,pic:NET.pic,look:lookPack(),tok:NET.tok},id)};0`);await G[0].waitForFunction(()=>window.E('!!NET.host'),null,{polling:50,timeout:15000});ok('coming back keeps the animal',await G[0].E('NET.pic')===pics[1]);
  await G[0].E('netLeave();0');ok('after leaving, your own pick is back',await G[0].E(`NET.pic+localStorage.sbWho`)==='🐻🐻');await c.close()}

// in Play together, a friend who gets knocked down gets back up on their own screen too, with the right words
async function friendUp(){const c=await br.newContext({viewport:{width:640,height:400}}),[h,g]=await Promise.all([open(c),open(c)]);await h.E('crewHost();0');await h.waitForFunction(()=>window.E('!!NET.room'),null,{polling:50});
  await g.E(`NET.code=${JSON.stringify(await h.E('NET.code'))};crewJoin();0`);await h.waitForFunction(()=>window.E('[...NET.peers.values()].some(p=>!p.ok)'),null,{polling:50,timeout:15000});await h.E('netAdmit([...NET.peers].find(([,p])=>!p.ok)[0]);0');await g.waitForFunction(()=>window.E('!!NET.host'),null,{polling:50,timeout:15000});
  for(const[m,k,words]of[['fight','yard','Back at your fort!'],['street','alley','Back in the snow!']]){await h.E(`mode='${m}';setMap('${k}');start();0`);await g.waitForFunction(m=>window.E(`state==='play'&&mode==='${m}'&&!!player.pic`),m,{polling:50,timeout:15000});
    const seen=[];let err='';const both=async()=>{await h.E('for(let i=0;i<6;i++)update();0');await new Promise(r=>setTimeout(r,40));try{await g.E('for(let i=0;i<6;i++)update();0')}catch(e){err=e.message.split('\n')[0]}const s=await g.E('player.state');if(s!==seen[seen.length-1])seen.push(s)};
    for(let i=0;i<5;i++)await both();await h.E(`{const c=chars.find(c=>c.peer);c.inv=0;onHit(c,{p:c.pts[2].clone(),v:new V(9,0,0),owner:npcs.find(n=>n.team!==c.team)},'body')};0`);
    for(let i=0;i<120&&!err&&!(seen.includes('down')&&seen[seen.length-1]==='up');i++)await both();const say=await g.E(`fts.map(f=>f.d.textContent).join('|')`);
    ok(`a friend knocked down gets back up on their own screen (${m})`,!err&&seen.join()==='up,down,up'&&say.includes(words),{err,seen,say})}await c.close()}
await Promise.all([tips(),street(),animals(),friendUp()]);
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
