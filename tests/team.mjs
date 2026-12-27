// Team colors: every color in the picker, on every layout and in every game. The other teams never match it, the words name the right colors, and red looks the way it always did.
// Run: node tests/team.mjs [folder for screenshots]
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/','{const d=renderer.render.bind(renderer);window.__draw=()=>{inkFlush();d(scene,cam);d(scene,cam)};renderer.render=(s,c)=>{if(s!==scene)d(s,c)}}window.__E=x=>eval(x);const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;window.raf=raf;');
  r.writeHead(200,{'content-type':{'.html':'text/html','.js':'text/javascript'}[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(vp,o={})=>{const c=await br.newContext({viewport:vp,hasTouch:true,deviceScaleFactor:shots?2:1,...o}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.__E&&!document.getElementById('load'),null,{timeout:120000,polling:100});p.E=x=>p.evaluate(x=>__E(`(()=>{${x}})()`),x);p.c=c;return p};
const NAMES=['Red','Blue','Yellow','Orange','Pink','Purple','Green'];
const p=await open({width:1180,height:820});
const sum=()=>p.E(`let h=0;for(const g of TPAINT.filter(g=>!g.userData.gone))for(const v of g.attributes.color.array)h=(h*31+Math.round(v*1e5))|0;return[TPAINT.length,h,...TMATS.map(q=>q[0].color.getHexString())].join()`);
ok('How to play names the colors',/Red against Blue\..*Send the Blue gnomes home/s.test(await p.E(`return $('opts').textContent`)));ok('the game starts red against blue, yellow, and green',await p.E(`return TEAMS.map(t=>t.name).join()`)==='Red,Blue,Yellow,Green');
const all=()=>p.E(`for(const m of['yard','forest',...Object.keys(LAYOUTS)])setMap(m);mode='run';setMap('blocks');reset();return TPAINT.length`),n0=await all();ok('nothing piles up',n0===await all());const red=await sum();
for(const[i,n]of NAMES.entries()){
  await p.tap('#lookBtn');await p.tap(`#lkRows [data-k=team] button:nth-child(${i+1})`);await p.tap('#lookX');
  const r=await p.E(`const L=TEAMS.map(t=>t.name),near=(a,b)=>new T.Color(a).getHexString()===new T.Color(b).getHexString();const c=new T.Color(),odd=[];
    for(const g of TPAINT)if(!g.userData.gone)for(const[a,n,q]of g.userData.team){const C=g.attributes.color;c.set(tint(q));for(const k of[a,a+n-1])if(Math.abs(C.getX(k)-c.r)+Math.abs(C.getY(k)-c.g)+Math.abs(C.getZ(k)-c.b)>1e-4)odd.push(q)}
    return{L,uniq:new Set(L).size,odd,alike:L.slice(1).filter(x=>alike(PAL.findIndex(p=>p.name===x),${i})),saved:JSON.parse(localStorage.sbLook).team,mine:'#'+player.kid.ring.userData.c?.getHexString?.()}`);
  ok(n+': yours, with three others that are easy to tell apart',r.L[0]===n&&r.uniq===4&&!r.alike.length&&!r.odd.length&&r.saved===i,r);
  for(const m of['fight','ctf','koth','street','practice','war','siege','run','bowl','zom','build','ez']){
    const q=await p.E(`mode='${m}';pickUI();setMap(modeMap());$('banner').textContent='';start();$('story').hidden=true;storyOpen=false;const words=()=>document.body.innerText;let w='';for(let k=0;k<90;k++){update();render();if(k%30===0)w+=words()}
      w+=$('modeTip').textContent+(mode==='war'||mode==='siege'?$('stP').textContent:'')+$('opts').textContent;for(const c of CHAPTERS)w+=tw(c.intro+c.win+c.lost);
      say('{Them} took it!');w+=$('banner').textContent;soloOver(false,'x','All of Team {Them}');w+=$('resSub').textContent;$('over').hidden=true;state='menu';
      const kid=chars.filter(c=>KB.ring.m.instanceColor).map(c=>{const o=new T.Color();KB.ring.m.getColorAt(c.kid.ring.userData.s,o);return[c.team,o.getHexString()===new T.Color(TEAMS[c.team].col).getHexString()]});
      return{w,gn:kid.every(k=>k[1]),bar:getComputedStyle($('barB')).backgroundColor===getComputedStyle($('t0').querySelector('i')).backgroundColor,raw:/\\{(Us|Them)\\}|undefined/.test(w)}`);
    const wrong=NAMES.filter(x=>!r.L.includes(x)&&new RegExp('\\b'+x+'\\b').test(q.w.replace(/Team color.*/g,'')));
    ok(`${n} ${m}: gnomes, words, and the story bar match`,q.gn&&q.bar&&!q.raw&&!wrong.length,{gn:q.gn,raw:q.raw,wrong})}
  await p.E(`mode='run';setMap(modeMap());reset();document.querySelectorAll('.ov').forEach(o=>o.hidden=o.id!=='menu');$('hud').hidden=true`)}
await p.E(`ME.team=0;reset()`);ok('back to red looks exactly the same as before',await sum()===red);
// paused: the new color is there right away, and the match goes on
await p.E(`mode='siege';setMap('siege');start();document.querySelectorAll('.ov').forEach(o=>o.hidden=true);$('story').hidden=true;storyOpen=false;for(let i=0;i<30;i++)update()`);await p.E(`$('pause').click()`);await p.tap('#lookBtn');await p.tap('#lkRows [data-k=team] button:nth-child(5)');await p.tap('#lookX');await p.tap('#play');
ok('changed while paused',await p.E(`for(let i=0;i<10;i++){update();render()}return state==='play'&&!!GM&&TEAMS[0].name==='Pink'&&$('goal').textContent!==''`));
await p.reload();await p.waitForFunction(()=>window.__E&&!document.getElementById('load'),null,{timeout:120000,polling:100});ok('remembered after a restart',await p.E(`return TEAMS[0].name`)==='Pink');
// two people who want the same color
const L=await p.E(`const N=a=>teamLine(a).map(i=>PAL[i].name).join();return[N([[0,4],[1,4]]),N([[0,0],[1,0],[2,0],[3,0]]),N([[0,1],[1,0]]),N([[0,3],[0,5],[1,2]])]`);
ok('same pick twice: first come, first served',L[0].startsWith('Pink,Blue')&&L[1]==='Red,Blue,Yellow,Green'&&L[2].startsWith('Blue,Red')&&L[3].startsWith('Orange,Yellow'),L);
await p.c.close();
for(const[name,vp]of[['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}],['iPhone tall',{width:390,height:844}],['small iPhone',{width:667,height:375}]]){const q=await open(vp);await q.tap('#lookBtn');await q.E(`gnDraw(0)`);
  const r=await q.evaluate(()=>{const c=document.querySelector('#looks .card'),b=c.getBoundingClientRect(),B=[...document.querySelectorAll('#lkRows [data-k=team] button')].map(x=>x.getBoundingClientRect());return{scroll:c.scrollHeight-c.clientHeight,out:b.top<0||b.bottom>innerHeight,rows:new Set(B.map(x=>Math.round(x.top))).size,n:B.length}});
  ok(name+' picker fits',r.n===7&&r.scroll<=1&&!r.out,r);
  if(shots){await q.tap('#lkRows [data-k=team] button:nth-child(5)');await q.E(`renderer.setRenderTarget(null);gnDraw(0)`);await q.screenshot({path:`${shots}/pick-${name}.png`})}
  if(shots&&name==='iPad')for(const[m,i]of[['run',4],['siege',5],['street',2],['fight',3],['war',6],['ctf',1]]){await q.E(`document.querySelectorAll('.ov').forEach(o=>o.hidden=true);ME.team=${i};mode='${m}';setMap(modeMap());start();$('story').hidden=true;storyOpen=false;for(let k=0;k<200;k++){update();render()}__draw()`);await q.screenshot({path:`${shots}/${m}.png`})}
  await q.c.close()}
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
