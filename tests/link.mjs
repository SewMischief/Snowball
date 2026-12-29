// Play together, linking: a direct link when it works, the backup when it doesn't, dropouts, and the on-screen reason.
// Run: node tests/link.mjs [folder for screenshots]   (about a minute; the relays and message boards are stand-ins, nothing leaves the computer)
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/','{const d=renderer.render.bind(renderer);window.__draw=()=>d(scene,cam);renderer.render=()=>{}}window.__E=x=>eval(x);');r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-features=WebRtcHideLocalIpsWithMdns']});
let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,x)},sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return(Date.now()-t)/1000||.01;await sleep(100)}return 0};

// one little world: a stand-in nostr relay and two stand-in MQTT boards that can be switched off
function world(){const W={relay:new Set(),boards:[0,1].map(()=>({up:true,all:new Set(),n:0,bytes:0,big:0}))};
  W.nostr=ws=>{const o={ws,q:new Map()};W.relay.add(o);ws.onClose(()=>W.relay.delete(o));ws.onMessage(d=>{const m=JSON.parse(d);if(m[0]==='REQ'){o.q.set(m[1],m.slice(2));ws.send(JSON.stringify(['EOSE',m[1]]))}else if(m[0]==='CLOSE')o.q.delete(m[1]);
    else if(m[0]==='EVENT'){const e=m[1],t=e.tags.filter(t=>t[0]==='x').map(t=>t[1]);ws.send(JSON.stringify(['OK',e.id,true,'']));for(const s of W.relay)for(const[i,F]of s.q)if(F.some(f=>(!f.kinds||f.kinds.includes(e.kind))&&(!f['#x']||f['#x'].some(x=>t.includes(x)))))s.ws.send(JSON.stringify(['EVENT',i,e]))}})};
  W.mqtt=i=>ws=>{const B=W.boards[i];if(!B.up){ws.close();return}const o={ws,t:null};B.all.add(o);ws.onClose(()=>B.all.delete(o));
    ws.onMessage(d=>{const b=Buffer.from(d);let n=0,k=1,m=1;for(;;){n+=(b[k]&127)*m;m*=128;if(!(b[k++]&128))break}const body=b.subarray(k,k+n),type=b[0]>>4;
      if(type===1)ws.send(Buffer.from([0x20,2,0,0]));else if(type===8){o.t=body.subarray(4,4+body.readUInt16BE(2)).toString();ws.send(Buffer.from([0x90,3,body[0],body[1],0]))}
      else if(type===3){B.n++;B.bytes+=b.length;B.big=Math.max(B.big,b.length);const t=body.subarray(2,2+body.readUInt16BE(0)).toString();for(const s of B.all)if(s.t===t){const c=Buffer.from(b);setTimeout(()=>{try{s.ws.send(c)}catch{}},80)}}})};
  W.off=i=>{const B=W.boards[i];B.up=false;for(const o of[...B.all])o.ws.close();B.all.clear()};W.on=i=>{W.boards[i].up=true};return W}
const open=async(W,blocked,i)=>{const c=await br.newContext({viewport:{width:844,height:480},deviceScaleFactor:shots?2:1,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.routeWebSocket('ws://relay.test/',W.nostr);for(const i of[0,1])await p.routeWebSocket('ws://board'+i+'.test/',W.mqtt(i));
  await p.addInitScript(([blocked,i])=>{window.SB_RELAYS=['ws://relay.test/'];window.SB_BOARDS=['ws://board0.test/','ws://board1.test/'];localStorage.setItem('sbWho',['🐻','🐧','🦊'][i]);window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),16);
    // a router that keeps devices apart: they swap messages through the relay, but no address ever leads anywhere
    if(blocked){const O=RTCPeerConnection;window.RTCPeerConnection=class extends O{setRemoteDescription(d){return super.setRemoteDescription({type:d.type,sdp:d.sdp.split('\n').filter(l=>!l.startsWith('a=candidate')).join('\n')})}addIceCandidate(){return Promise.resolve()}}}},[blocked,i]);
  await p.goto(url);await p.waitForFunction(()=>window.__E&&!document.getElementById('load'),null,{timeout:60000,polling:100});p.E=x=>p.evaluate(x=>__E(x),x);return p};
const join=async(h,p)=>{const code=await h.E('NET.code');await p.click('#crewBtn');await p.click('#crFind');for(const i of code)await p.click(`#crPad button[data-i="${i}"]`)};
const host=async h=>{await h.click('#crewBtn');await h.click('#crStart')};
const letIn=async h=>{await h.waitForSelector('#crList button.go',{timeout:40000});await h.click('#crList button.go')};
const pic=async(p,n)=>{if(shots)await p.screenshot({path:path.join(shots,n+'.png')})};

await Promise.all([
(async()=>{ // the direct link works: use it, and don't bother the message boards
  const W=world(),[h,a]=await Promise.all([open(W,false,0),open(W,false,1)]);await host(h);await join(h,a);await letIn(h);
  ok('open Wi-Fi: links directly',await until(()=>a.E("NET.way==='direct'&&!!NET.host"),9000));ok('says it is a direct link',(await a.textContent('#crWhy')).startsWith('Direct link'));await sleep(8000);
  ok('both sides got the other\'s same-Wi-Fi address',(await Promise.all([h,a].map(p=>p.E('NET.room.why()')))).every(t=>/Them [1-9]\d* home/.test(t)));ok('nothing went through the backup',W.boards.every(b=>b.n===0));
  // team colors: the host's pick first, the same colors on every device, and no two teams alike
  const cols=p=>p.E("TEAMS.map(t=>t.name).join()"),go=async()=>{ok('a match starts',await until(()=>a.E("state==='play'&&NET.on&&chars.some(c=>c.pic)"),8000));const[x,y]=[await cols(h),await cols(a)];ok('same team colors on both devices',x===y,x);return x};
  const paint=p=>p.E("(()=>{const o=new T.Color();return chars.every(c=>{KB.ring.m.getColorAt(c.kid.ring.userData.s,o);return o.getHexString()===new T.Color(TEAMS[c.team].col).getHexString()})})()");
  await h.E('ME.team=4');await a.E('ME.team=4;netMyLook()');await sleep(500);await h.click('#crGo');await h.click('#modes [data-g=fight]');await h.click('#pickGo');
  ok('both picked pink: the host keeps it, the friend gets blue',(await go()).startsWith('Pink,Blue')&&await a.E("player.team")===1);ok('and the friend is told',await until(()=>a.E("$('banner').textContent.includes('Team Blue')"),3000));ok('gnomes wear them',await paint(h)&&await paint(a));
  await a.E("document.querySelector('#lookBtn').click();document.querySelector('#lkRows [data-k=team] button:nth-child(6)').click();$('lookX').click();$('menu').hidden=true");await sleep(500);ok('a new pick waits for the next match',await cols(h)===await cols(a)&&(await cols(a)).startsWith('Pink,Blue'));
  await h.E('start()');ok('then it is there',(await go()).startsWith('Pink,Purple'));await h.E('NET.sides=1;start()');await sleep(500);ok('on one team: the host\'s color for both',(await go()).startsWith('Pink,Blue')&&await a.E('player.team')===0);
  // the host's level brings its bad guys to every device, and they stay for the whole match
  const many=()=>Promise.all([h,a].map(p=>p.E('chars.length')));await h.E('LEV=2;start()');await sleep(700);const few=await many();await h.E('LEV=10;start()');ok('level 10 brings more bad guys, as many on both devices',await until(async()=>{const m=await many();return m[0]===m[1]&&m[0]>few[0]+9&&few[0]===few[1]},5000),[few,await many()].join(' '));
  await h.E('setLev(3)');await sleep(700);const m2=await many();ok('and another level in the middle keeps them',m2[0]===m2[1]&&m2[0]>few[0]+9,m2.join());await h.E('LEV=0');
  await h.E('netLeave()');ok('alone again: back to your own color',await until(()=>a.E("!NET.role&&TEAMS[0].name==='Purple'"),4000));await h.close();await a.close()})(),
(async()=>{ // direct links blocked: the backup carries a whole match, and survives a board going away
  const W=world(),[h,a,b]=await Promise.all([open(W,true,0),open(W,true,1),open(W,true,2)]);await host(h);await join(h,a);const t0=Date.now();await letIn(h);
  ok('blocked Wi-Fi: gets in through the backup',await until(()=>a.E("NET.way==='backup'&&!!NET.host"),20000),((Date.now()-t0)/1000).toFixed(1)+' s');ok('says it is the backup',(await a.textContent('#crWhy')).startsWith('Backup link'));await pic(a,'backup');
  await join(h,b);await letIn(h);ok('a second friend too',await until(()=>b.E('!!NET.host'),20000));
  await h.click('#crGo');await h.click('#modes [data-g=fight]');await h.click('#pickGo');ok('match starts for everyone',await until(async()=>await a.E("state==='play'")&&await b.E("state==='play'"),8000));
  await a.E("window.__n=0;{const o=NET.snaps.push;}window.__p=setInterval(()=>{const s=__E('NET.snaps.length&&NET.snaps[NET.snaps.length-1].t');if(s!==window.__s){window.__s=s;__n++}},10)");
  for(const w of W.boards)w.n=w.bytes=0;await sleep(5000);const n=await a.E('__n')/5,all=W.boards.reduce((s,b)=>s+b.n,0)/5,kb=W.boards.reduce((s,b)=>s+b.bytes,0)/5/1024;
  ok('updates keep coming',n>4,n.toFixed(1)+' a second');ok('polite to the boards',all<36&&kb<60,all.toFixed(0)+' messages and '+kb.toFixed(0)+' KB a second for 3 players in a Fight, biggest '+(Math.max(...W.boards.map(b=>b.big))/1024).toFixed(1)+' KB');
  ok('clocks agree',Math.abs(await a.E('matchT')-await h.E('matchT'))<1);
  W.off(0);W.on(0);const t=await h.E('matchT');await sleep(500);ok('one board going away does not end it',await until(()=>a.E("!NET.lostT&&!!NET.host&&performance.now()-NET.at<400"),8000)&&!await a.E('NET.lostT'));
  W.off(0);W.off(1);ok('both gone: friend hears about it',await until(()=>a.E('!!NET.lostT'),20000));W.on(0);W.on(1);
  ok('and gets back in without asking',await until(async()=>await a.E("!NET.lostT&&!!NET.host&&state==='play'&&performance.now()-NET.at<400"),24000));ok('host has both friends back',await until(()=>h.E("netFriends().length===2&&chars.filter(c=>c.peer).length===2"),20000));
  await h.E('netLeave()');ok('host closes: friends hear right away',await until(()=>a.E('!NET.role'),3000));await Promise.all([h,a,b].map(p=>p.close()))})(),
(async()=>{ // nothing works: a small readable reason, and no advice about the same Wi-Fi
  const W=world();W.off(0);W.off(1);const[h,a]=await Promise.all([open(W,true,0),open(W,true,1)]);await host(h);await join(h,a);
  ok('nothing works: shows a reason',await until(()=>a.E("!$('crWhy').hidden"),30000),await a.textContent('#crWhy'));const t=await a.textContent('#crJoin');ok('counts addresses and boards',/you \d+ home, \d+ net\. Them [1-9]\d* home, \d+ net\. Backup 0 of 2/.test(t),t.length);ok('no same Wi-Fi advice',!/wi-?fi/i.test(t));await pic(a,'reason');
  W.on(0);W.on(1);ok('keeps trying, and gets in once it can',await until(()=>h.E("!$('knock').hidden||[...NET.peers].length>0"),40000));await h.close();await a.close()})(),
]);
await br.close();srv.close();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
