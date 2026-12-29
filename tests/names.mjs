// Girl gnomes and typed names: the choices, what friends see in Play together, odd names from other devices, and typing on a phone.
// Run: NODE_PATH=$(npm root -g) node tests/names.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`{const d=renderer.render.bind(renderer);window.draw=()=>{inkFlush();for(let i=0;i<3;i++)d(scene,cam)};renderer.render=(s,c)=>{if(s!==scene)d(s,c)}}window.E=x=>eval(x);window.requestAnimationFrame=()=>0;`;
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
const ctx=(width,height)=>br.newContext({viewport:{width,height},hasTouch:true,deviceScaleFactor:shots?2:1});
const load=p=>p.waitForFunction(()=>window.E&&!document.getElementById('load'),null,{timeout:90000,polling:100});
const open=async c=>{const p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));await p.addInitScript(()=>{window.SB_BOARDS=[]});await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await load(p);p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);p.till=(x,ms=15000)=>p.waitForFunction(x=>window.E(x),x,{polling:50,timeout:ms}).then(()=>true,()=>false);return p};
const pic=async(p,n)=>{if(shots)await p.screenshot({path:path.join(shots,n+'.png')})};

async function clean(p){
  const bad=JSON.stringify([['  Ann   Lee ','Ann Lee'],['abcdefghijklmnop','abcdefghijkl'],['','' ],['   ',''],['\u202Eevil\u200B','evil'],['a\n\tb','a b'],['{Us} win','Us win'],['e'+'\u0301'.repeat(30),'\u00e9\u0301\u0301'],['\u{1F984}'.repeat(20),'\u{1F984}'.repeat(12)],['\u5c0f\u96ea','\u5c0f\u96ea'],['\ud800x','x'],[7,''],[null,''],[{},''],[['a'],'']]);
  const wrong=await p.E(`return ${bad}.filter(([a,b])=>nameOk(a)!==b||nameOk(nameOk(a))!==nameOk(a)).map(([a])=>[a,nameOk(a)])`);ok('odd names are cleaned up',!wrong.length,wrong)}

const size=async(p,width,height)=>{await p.setViewportSize({width,height});await p.waitForFunction(h=>Math.abs(parseFloat(document.documentElement.style.getPropertyValue('--vvh'))-h)<1,height,{polling:50});await p.waitForTimeout(300)};

async function typing(name,w,h){const c=await ctx(w,h),p=await open(c);if(name==='iPhone')await clean(p);
  await p.tap('#crewBtn');ok(name+': no name to start with',await p.inputValue('#crName')==='');await p.tap('#crName');
  // the keyboard takes about half the screen: the box must still be in view
  await size(p,w,Math.round(h*(w>h?.42:.55)));const b=await p.locator('#crName').boundingBox();ok(name+': the box stays above the keyboard',b.y>=0&&b.y+b.height<=p.viewportSize().height,b);
  await p.E(`state='play';window.was=[player.y,camYaw,$('emoTray').hidden]`);await p.keyboard.type('Wes 1 E ');const g=await p.E(`const r={held:Object.keys(keys).filter(k=>keys[k]),scoop:player.scoopT,vy:player.vy,emo:embs.length,paused:state};state='menu';return r`);
  ok(name+': typing never plays the game',!g.held.length&&!(g.scoop>0)&&!g.vy&&!g.emo&&g.paused==='play',g);
  await p.keyboard.press('Enter');ok(name+': Done closes the keyboard and tidies the name',await p.evaluate(()=>document.activeElement!==document.getElementById('crName'))&&await p.inputValue('#crName')==='Wes 1 E');await size(p,w,h);
  for(const big of[0,1]){await p.E(`OPT.text=${big};optUI();for(const o of document.querySelectorAll('.ov'))o.hidden=o.id!=='crew';crewView('crHome')`);const r=await p.evaluate(()=>{const i=document.getElementById('crName'),c=i.closest('.card'),b=c.getBoundingClientRect();return{font:parseFloat(getComputedStyle(i).fontSize),select:getComputedStyle(i).webkitUserSelect,side:c.scrollWidth-c.clientWidth,top:b.top,bottom:innerHeight-b.bottom,scroll:c.scrollHeight-c.clientHeight}});
    ok(name+(big?' with big text':'')+': the card fits, and the box is big enough that iPhones do not zoom',r.font>=16&&r.select==='text'&&r.side<=0&&r.top>=0&&r.bottom>=0&&(big||r.scroll<=1),r)}
  await p.E(`OPT.text=0;optUI();crewView('crHome')`);await p.tap('#crFind');ok(name+': the 4 picture pad fits under the name',await p.evaluate(()=>{const c=document.querySelector('#crew .card');return c.scrollHeight<=c.clientHeight+1}));await pic(p,'join-'+name);
  await p.reload();await load(p);ok(name+': the name is remembered',await p.inputValue('#crName')==='Wes 1 E');await c.close()}

async function looks(){const c=await ctx(844,390),p=await open(c);await p.E(`ME.beard=1;ME.hair=3;gnUI();return 0`);await p.tap('#lookBtn');
  const rows=()=>p.evaluate(()=>[...document.querySelectorAll('.lk .lb')].map(e=>e.textContent).join());
  ok('a boy picks a beard',await rows()==='Team color,Hat,Coat,Beard,Beard color,Skin',await rows());ok('a boy looks as before',await p.E(`return !player.kid.skirt&&!KB.skirt.n`));
  await p.tap('#lkGirl button:nth-child(2)');ok('a girl picks hair',await rows()==='Team color,Hat,Coat,Hair,Hair color,Skin',await rows());ok('she is there right away',await p.E(`return !!player.kid.skirt&&KB.skirt.n===1`));
  for(const i of[1,2,3,4]){await p.tap(`#lkRows [data-k=hairdo] button:nth-child(${i})`);await p.E(`renderer.setRenderTarget(null);gnDraw(0)`);await pic(p,'girl-'+i)}
  ok('saved',await p.E(`const L=JSON.parse(localStorage.sbLook);return L.girl===1&&L.hairdo===3`));await p.tap('#lkGirl button:nth-child(1)');ok('back to a boy keeps his beard',await p.E(`return ME.beard===1&&ME.hair===3&&player.look.beardStyle===1&&!player.look.hairdo`));
  // old saves have no girl in them
  await p.E(`localStorage.sbLook='{"team":2,"hat":1}'`);await p.reload();await load(p);ok('older saves still work',await p.E(`return ME.girl===0&&ME.team===2&&ME.hat===1`));
  // the biggest crowd, with four girls in the busiest look: everybody's parts fit
  for(const[m,n]of[['siege',52],['war',60]]){const full=await p.E(`Object.assign(ME,{girl:1,hairdo:2,hat:3});LEV=10;mode='${m}';setMap(modeMap());start();$('story').hidden=true;storyOpen=false;for(let i=0;i<3;i++)npcs[i].look=myLook();kbReset();for(const c of chars){dress(c);syncKid(c)}gnBuild();for(let i=0;i<60;i++){update();render()}
    return[chars.length+BENCH.flat().length,...Object.keys(KB).filter(k=>KB[k].n>KB[k].m.instanceMatrix.count||KB[k].o&&KB[k].on>KB[k].o.instanceMatrix.count)]`);ok(m+' at level 10, with '+n+' gnomes: they all fit',full.length===1&&full[0]===n,full)}await p.E('LEV=0;return 0');
  // falling over, ducking, and snow angels keep the dress on
  const at=await p.E(`const o=[];for(const f of[()=>doDuck(),()=>{player.angel=.5},()=>{player.angel=0;player.inv=0;onHit(player,{p:player.pts[2].clone(),v:new V(9,0,0),owner:npcs.find(n=>n.team!==player.team)},'body')}]){f();for(let i=0;i<12;i++){update();render();o.push(player.kid.skirt.position.distanceTo(player.pts[2]))}}return Math.max(...o)`);ok('the dress stays on',at<.2,at);await c.close()}

async function together(){const c=await ctx(844,390),P=await Promise.all([0,1,2].map(()=>open(c))),[h,a,b]=P;
  await h.E(`NET.pic=NET.own='🐻';NET.name='Hostie'`);await a.E(`NET.pic=NET.own='🐧';NET.name='Ann';Object.assign(ME,{girl:1,hairdo:0,locks:1})`);await b.E(`NET.pic=NET.own='🦊';NET.name=''`);
  await h.tap('#crewBtn');await h.tap('#crStart');await h.till('!!NET.room');const code=await h.E('return NET.code');
  const knock=async p=>{await p.E(`NET.code=${JSON.stringify(code)};crewJoin()`);await h.till('[...NET.peers.values()].some(p=>!p.ok)')};
  await knock(a);ok('the host sees who is knocking',(await h.textContent('#crList')).includes('🐧 Ann is knocking'));ok('a stranger does not get the host\'s name',(await a.textContent('#crMsg')).includes('Waiting for 🐻 to let')&&await a.E(`return NET.hname`)==='');
  await a.tap('#crName');await a.fill('#crName','Annie');ok('a name can change while waiting at the door',await h.till(`$('crList').textContent.includes('🐧 Annie is knocking')`));await pic(h,'list');await pic(a,'door');ok('the way in is in view, no scrolling',await h.evaluate(()=>document.getElementById('crGo').getBoundingClientRect().bottom<document.querySelector('#crew .card').getBoundingClientRect().bottom)&&await a.evaluate(()=>{const c=document.querySelector('#crew .card');return c.scrollHeight<=c.clientHeight+1}));
  await h.tap('#crList button.go');await a.till('!!NET.host');ok('once in, the friend sees the host\'s name',(await a.textContent('#crMsg')).includes('Waiting for 🐻 Hostie to pick'));
  await knock(b);ok('no name: just the animal',(await h.textContent('#crList')).includes('🦊 is knocking'));await h.tap('#crList button.go');await b.till('!!NET.host');await pic(h,'crew');
  await h.E(`mode='fight';setMap('yard');start()`);for(const p of[a,b])await p.till("state==='play'&&!!player.pic");
  const tags=p=>p.E(`return tags.map(t=>t.d.textContent).sort().join()`),want=async(p,s)=>{for(let i=0;i<60;i++){if(await tags(p)===s)return true;await new Promise(r=>setTimeout(r,50))}return false};
  ok('names over friends, on every screen',await want(h,'🐧Annie,🦊')&&await want(a,'🐻Hostie,🦊')&&await want(b,'🐧Annie,🐻Hostie'),await Promise.all(P.map(tags)));
  const girls=await Promise.all(P.map(p=>p.E(`return chars.filter(c=>c.kid.skirt).map(c=>c.pic+c.look.hairdo+c.look.beard).join()`)));ok('everyone sees the girl, with her own hair',girls.every(g=>g==='🐧1#d9822b'),girls);
  if(shots)for(const[p,n]of[[b,'friend-sees']]){await p.E(`NET.at=performance.now();tipEl.style.opacity=0;const c=chars.find(c=>c.pic==='🐧'),o=player;for(const q of chars)q.hide=q!==o&&q!==c;o.x=0;o.z=26;camYaw=Math.PI;setPose(o,1);c.x=2;c.z=25.5;c.a=-.25;c.y=0;c.crouch=c.scoopT=c.duckT=0;c.state='up';setPose(c,1);for(let i=0;i<40;i++){camDt=.1;placeCamera()}cam.updateMatrixWorld(true);chars.forEach(syncKid);kbFlush();render();netTick(performance.now());draw()`);await pic(p,n)}
  // a changed game on the other side sends things that are not names
  await b.E(`window.hurt=0;NET.room.j({k:'name',n:'<img src=x onerror=hurt=1><b>big</b>'},NET.host)`);ok('code in a name is only ever letters',await want(h,'🐧Annie,🦊<img src=x o')&&await want(a,'🐻Hostie,🦊<img src=x o')&&!await a.E(`return document.querySelectorAll('.tag img,#crList img').length`));
  await b.E(`for(const n of[{},7,null,['x'],'x'.repeat(1e5)])NET.room.j({k:'name',n},NET.host)`);ok('a giant name is cut short',await want(h,'🐧Annie,🦊xxxxxxxxxxxx')&&await want(a,'🐻Hostie,🦊xxxxxxxxxxxx'));await b.E(`NET.room.j({k:'name',n:{}},NET.host)`);ok('nonsense counts as no name',await want(h,'🐧Annie,🦊'));
  await h.E(`$('crName').value='Boss';$('crName').dispatchEvent(new Event('input'))`);ok('a new name shows up in the middle of a match',await want(a,'🐻Boss,🦊')&&await a.till(`hostIs()==='🐻 Boss'`));
  await h.E(`$('pause').click();netTick(performance.now())`);await a.till('!!NET.pz');ok('who paused',await a.E(`netTick(performance.now());return tipEl.textContent`)==='🐻 Boss paused the game');await h.E(`$('play').click()`);
  await h.E(`netFriends().find(([,p])=>p.name==='Annie')[1].hits=3;endMatch()`);await a.till("state==='over'");
  for(const p of P)ok('the hits at the end have names',(await p.textContent('#board')).replace(/\u00a0/g,' ')==='Hits: 🐻 Boss: 0   🐧 Annie: 3   🦊 0',await p.textContent('#board'));ok('and who starts the next one',(await a.textContent('#waitHost')).includes('🐻 Boss'));await pic(a,'over');
  await h.E(`start()`);await a.till("state==='play'&&!!player.pic");await a.E(`netLeave()`);ok('goodbye by name',await h.till(`$('banner').textContent.startsWith('🐧 Annie went in for cocoa')`));ok('her gnome goes back to a computer look',await h.E(`return !chars.some(c=>c.kid.skirt||c.pic==='🐧')&&tags.length===1`));
  await h.E(`netLeave()`);ok('the host leaving is named too',await b.till(`$('crewNote').textContent==='🐻 Boss closed the game.'`));await c.close()}

await Promise.all([typing('iPhone',844,390),typing('small iPhone',667,375),typing('iPhone upright',390,844),typing('iPad',1180,820),looks(),together()]);
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
