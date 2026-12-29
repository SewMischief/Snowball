// Story and Castle siege: you start with 5 friends, and more join. The other team is all there from the start, but only 6 go for the goal, and the same number joins them each time, as long as there are any left.
// Run: node tests/join.mjs [folder for screenshots]
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname,shots=process.argv[2];
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.E=x=>eval(x);window.D=()=>draw(scene,cam);window.requestAnimationFrame=()=>0;');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const open=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:shots?2:1}),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));await p.route(/jsdelivr|fonts\.g/,r=>r.abort());
  await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);
  await p.E(`window.go=(m,ch=2)=>{CH=ch;mode=m;setMap(modeMap());start();storyOpen=false;$('story').hidden=true;$('menu').hidden=true;if(m==='siege')sgOpen()};window.n=()=>[0,1].map(T=>chars.filter(c=>c.team===T&&!c.loose).length).join();window.w=()=>[0,1].map(T=>waiting(T).length).join();window.run=s=>{for(let i=0;i<60*s&&state==='play';i++){for(const c of chars)c.inv=9;if(GM)GM.v=[0,0];else for(const q of POSTS){q.v=q.own===0?1:-1}update()}}`);
  p.shot=async f=>{if(!shots)return;await p.E('for(let i=0;i<40;i++){update();placeCamera();render()}');await p.evaluate(()=>D());await p.waitForTimeout(400);await p.screenshot({path:`${shots}/${f}.png`})};return p};
const mode=async(m,name,full,foes,gap,each)=>{const p=await open(1180,820);let r=await p.E(`go('${m}');const a=n(),all=chars.filter(c=>c.team===1).length;run(${gap-1});const b=n();run(1.5);return[a,b,n(),w(),all]`);
  ok(name+': 6 of each team go for the goal at the start, and the same number joins both',r.slice(0,4).join('|')===`6,6|6,6|${6+each},${6+each}|${full-6-each},${foes-6-each}`,r);ok(name+': the other team is all there from the start',r[4]===foes,r);
  r=await p.E(`const L=[];for(let i=0;i<200&&BENCH[0].length;i++){run(1);L.push(n())}run(3);return{all:n(),near:[...new Set(L)].every(q=>{const[a,b]=q.split(',').map(Number);return b===Math.min(a,${foes})}),ids:new Set(chars.map(c=>c.id)).size,npc:npcs.length,odd:chars.filter(c=>!isFinite(c.x+c.y+c.z)).length,ord:mode==='war'?npcs.every(c=>c.ord):true,said:$('banner').textContent,want:GM?GM.left.join():''}`);
  ok(name+`: it grows to ${full} against ${foes}, always even until then`,r.all===full+','+foes&&r.near&&r.ids===full+foes&&r.npc===full+foes-1&&!r.odd&&r.ord&&/Everybody is here/.test(r.said),r);
  // a new look in a paused game redraws the ones who wait too, and nobody who waits can be seen
  r=await p.E(`go('${m}');const vis=c=>c.kid.parts.some(o=>{const a=KB[o.userData.kind].m.instanceMatrix.array,i=o.userData.s*16;return a[i]||a[i+1]||a[i+2]});chars.forEach(syncKid);const a=BENCH.flat().filter(vis).length;$('pause').click();$('lookBtn').click();document.querySelector('#lkRows .ch button:not(.on)').click();const b=BENCH.flat().filter(vis).length,s=chars.flatMap(c=>c.kid.parts).concat(BENCH.flat().flatMap(c=>c.kid.parts)).map(o=>o.userData.kind+o.userData.s);$('lookX').click();$('menu').hidden=true;state='play';run(${gap+1});return{a,b,twice:s.length-new Set(s).size,n:n()}`);
  ok(name+': the ones who wait stay out of sight, also after a new look',!r.a&&!r.b&&!r.twice&&r.n===`${6+each},${6+each}`,r);
  // How to play in the middle keeps the bench
  r=await p.E(`const a=[n(),w()];$('pause').click();tuneOn(true,true);for(let i=0;i<60*20;i++)update();tuneOn(false);$('menu').hidden=true;state='play';return[...a,n(),w()]`);
  ok(name+': How to play in the middle changes nothing',r[0]===r[2]&&r[1]===r[3],r);
  r=await p.E(`$('pause').click();$('menu').hidden=true;mode='fight';setMap('yard');start();for(let i=0;i<60;i++)update();return[BENCH.flat().length,npcs.length-15]`);ok(name+': nobody is left waiting in the next game',!r[0]&&!r[1],r);
  if(shots){await p.E(`go('${m}',0);run(1)`);await p.shot(m+'-start')}
  await p.context().close()};
const early=async()=>{const p=await open(844,390);
  const r=await p.E(`go('siege');for(const c of chars.filter(c=>c.team===0&&c!==player).slice(0,3)){c.lives=0;sgHome(c)}run(.2);const a=chars.filter(c=>c.team===0&&!c.leaving).length,b=chars.filter(c=>c.team===1&&!c.loose).length;
    for(const c of chars.filter(c=>c.team===0)){c.lives=0;if(!c.leaving)sgHome(c)}let k=0;while(GM&&GM.pick===null&&k++<60)update();run(9);return{a,b,over:state!=='play',me:player.lives,out:player.leaving}`);
  ok('siege: a team that is almost all home gets its next two right away',r.a===5&&r.b===6,r);ok('siege: and you can go on as one of them, with everybody else home',!r.over&&r.me===2&&!r.out,r);await p.context().close()};
await Promise.all([mode('war','Story',24,20,14,3),mode('siege','Castle siege',20,16,12,2),early()].map(q=>q.catch(e=>ok('ran to the end',false,e.message))));
await b.close();srv.close();console.log(bad?bad+' FAILED':'all good');process.exit(bad?1:0);
