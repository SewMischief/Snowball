// The test bench: opens the game in a page with helpers for real fingers, quick starts, and time that only moves when you say so. See tests/thumbs.mjs.
// open({w,h,index,loop,draw,init,ctx}): index = another index.html, loop = the game runs by itself, draw = pictures are really drawn
import{createRequire}from'node:module';import{execSync}from'node:child_process';import http from'node:http';import fs from'node:fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
let bad=0;export const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
export const SIZES={phoneUp:[390,844],phoneSide:[844,390],smallUp:[375,667],smallSide:[667,375],padUp:[820,1180],padSide:[1180,820]};
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x'),f=u.pathname.slice(1),ix=u.searchParams.get('ix');
  if(!f||f==='index.html'){const loop=u.searchParams.get('loop')==='1',draw=u.searchParams.get('draw')==='1';
    const hook=`window.E=x=>eval(x);window.DRAWN=0;${draw?'':'renderer.render=()=>{DRAWN++};'}${loop?'':'window.requestAnimationFrame=()=>0;'}`;
    let h=fs.readFileSync(ix||root+'index.html','utf8').replace('/*HOOK*/',hook).replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/g,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*'/,"'./camera-controls.module.min.js'");
    r.setHeader('content-type','text/html');return r.end(h)}
  if(!/^[\w.-]+$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}
  r.setHeader('content-type',f.endsWith('.js')?'text/javascript':'application/octet-stream');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
let br=null;
export const open=async(o={})=>{br=br||await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const w=o.w||844,h=o.h||390,c=await br.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,...o.ctx}),p=await c.newPage(),s=await c.newCDPSession(p);
  p.errs=[];p.on('pageerror',e=>{p.errs.push(e.message);console.log('PAGE ERROR',e.message,(e.stack||'').split('\n').slice(1,4).join(' | '))});p.on('dialog',d=>d.dismiss());
  if(o.init)await p.addInitScript(o.init);await p.route(/jsdelivr|fonts\.g|emqx|hivemq|wss:/,r=>r.abort());
  await p.goto(`http://localhost:${srv.address().port}/?loop=${o.loop?1:0}&draw=${o.draw?1:0}${o.index?'&ix='+encodeURIComponent(o.index):''}`);
  await p.waitForSelector('#load',{state:'detached',timeout:120000});
  // p.E(code): runs a function body inside the game's own scope and gives back its result
  p.E=x=>p.evaluate(x=>window.E(`(()=>{${x}})()`),x);
  // real fingers, by id. Every event lists all fingers that are down, like a real screen
  const F=new Map(),send=(type,pts)=>s.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
  p.down=async(id,x,y)=>{F.set(id,{id,x,y});await send('touchStart',[...F.values()]);await wait(o.gap??15)};
  p.move=async(id,x,y,n=1)=>{const a={...F.get(id)};for(let i=1;i<=n;i++){F.set(id,{id,x:a.x+(x-a.x)*i/n,y:a.y+(y-a.y)*i/n});await send('touchMove',[...F.values()]);await wait(o.gap??12)}};
  p.up=async id=>{const a=F.get(id);F.delete(id);if(a)await send('touchEnd',[a]);await wait(o.gap??15)}; // in CDP touchEnd lists the fingers that LIFT
  p.cancel=async()=>{F.clear();await send('touchCancel',[]);await wait(15)};
  p.fingers=F;
  p.mid=q=>p.evaluate(q=>{const e=document.querySelector(q);if(!e)return null;const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,t=document.elementFromPoint(x,y);return{x,y,w:b.width,h:b.height,seen:!!b.width&&(t===e||e.contains(t)),cover:t&&t!==e&&!e.contains(t)?(t.id||t.className||t.tagName):''}},q);
  p.tapAt=async(x,y,id=9,ms=40)=>{await p.down(id,x,y);await wait(ms);await p.up(id);await wait(40)};
  // a real tap on a button. Scrolls it into view first; gives back whether a finger could really reach it
  p.tap=async(q,id=9,ms=40)=>{await p.evaluate(q=>{const e=document.querySelector(q);if(e&&e.closest('.card'))e.scrollIntoView({block:'nearest'})},q);const m=await p.mid(q);if(!m||!m.w)return{hit:false,why:'not shown'};await p.tapAt(m.x,m.y,id,ms);return{hit:m.seen,why:m.cover}};
  // n steps of the game (60 a second of play time), only when loop is off
  p.steps=n=>p.E(`for(let i=0;i<${n};i++)update();return state`);
  // n whole frames, with drawing code (words, camera, badges)
  p.frames=n=>p.E(`for(let i=0;i<${n};i++)frame(last+1000/60);return state`);
  p.turn=async(w,h)=>{await p.setViewportSize({width:w,height:h});await wait(60)};
  p.hide=()=>p.E(`Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new Event('blur'))`);
  p.show=()=>p.E(`delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new Event('focus'));dispatchEvent(new Event('pageshow'))`);
  // quick start without the menu: p.go('fight'), p.go('run'), p.go('run','ez'|'dad'|'sis'|'bro'), p.go('war',null,'CH=1;')
  p.go=(m,kind,x='')=>p.E(`$('menu').hidden=$('over').hidden=$('pick').hidden=true;${kind==='ez'?"$('ezBtn').click()":kind?`$('${kind}Btn').click()`:`ezOff();dadOff();kinOff();mode='${m}';${x}setMap(modeMap());start()`};if(!$('pready').hidden)$('prGo').click();if(!$('story').hidden)$('stGo').click();return state`);
  // anything broken in the world right now?
  p.sane=()=>p.E(`const out=[];for(const c of chars){if(![c.x,c.y,c.z,c.vx,c.vy,c.vz].every(isFinite))out.push('not a number: '+(c.id??''));if(c.pts.some(q=>!isFinite(q.x+q.y+q.z)))out.push('bad body '+(c.id??''))}if(!isFinite(cam.position.x+cam.position.y+cam.position.z+camYaw+aimDist))out.push('bad camera');return out`);
  p.shot=async f=>{await p.E('render();render();return 0');await p.screenshot({path:f,type:f.endsWith('png')?'png':'jpeg'})};
  p.close2=()=>c.close();return p};
export const done=async()=>{if(br)await br.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0)};
