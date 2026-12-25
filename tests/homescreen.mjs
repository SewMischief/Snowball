// The Home Screen app on iOS: no blur over the top, and no empty strip at the bottom. Chromium has neither problem, so this checks the
// rules that iOS goes by (see #bar in index.html). ?app makes the page act as if it was opened from its icon.
// Run: node tests/homescreen.mjs
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const HOOK=`renderer.render=()=>{};window.G={go(){mode='fight';setMap('yard');start();for(let i=0;i<30;i++){update();render()}}};window.requestAnimationFrame=()=>0;`;
const APP='@media (display-mode:standalone),(display-mode:fullscreen){#bar';
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url.split('?')[0].replace(/\/$/,'/index.html'));let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);if(q.url.includes('?app'))b=b.replace(APP,'@media all{#bar');if(q.url.includes('?app=old'))b=b.replace('min(100vh,','min(874px,');r.writeHead(200,{'content-type':f.endsWith('.js')?'text/javascript':'text/html'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
ok('only the installed app gets the fix',html.split(APP).length===2);
ok('no see-through status bar asked for (iOS blurs it)',!/<meta[^>]*apple-mobile-web-app-status-bar-style/.test(html));
for(const[name,vp]of[['iPhone tall',{width:402,height:812}],['iPhone',{width:874,height:402}],['iPad',{width:1180,height:788}],['iPad tall',{width:820,height:1148}]]){
  const c=await br.newContext({viewport:vp,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());const open=async u=>{await p.goto(u);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100})};await open(url);
  const look=()=>p.evaluate(()=>{const e=document.getElementById('bar'),s=getComputedStyle(e),b=e.getBoundingClientRect();e.style.pointerEvents='auto';const top=document.elementFromPoint(innerWidth/2,4)===e;e.style.pointerEvents='';
    return{shown:s.display!=='none',pos:s.position,top,w:b.width/innerWidth,h:b.height,y:b.top,color:s.backgroundColor,clip:s.backgroundClip||s.webkitBackgroundClip,through:document.elementFromPoint(innerWidth/2,4)!==e,
      root:document.documentElement.getBoundingClientRect().height,body:document.body.getBoundingClientRect().height,vh:innerHeight,cv:document.querySelector('canvas').getBoundingClientRect().height,scroll:scrollY}});
  let r=await look();ok(name+' browser tab: nothing changes',!r.shown&&r.root===r.vh,r);
  await open(url+'?app');
  for(const n of['menu','match']){if(n==='match')await p.evaluate(()=>{document.querySelectorAll('.ov').forEach(o=>o.hidden=true);G.go()});r=await look();
    ok(`${name} ${n}: iOS finds a plain color at the top, and taps go through`,r.shown&&r.pos==='fixed'&&r.top&&r.w===1&&r.h>10&&r.y===0&&r.color==='rgb(191, 227, 255)'&&r.through,r);
    const clip={x:0,y:0,width:vp.width,height:30},a=await p.screenshot({clip,animations:'disabled'});await p.evaluate(()=>document.getElementById('bar').style.visibility='hidden');const b=await p.screenshot({clip,animations:'disabled'});await p.evaluate(()=>document.getElementById('bar').style.visibility='');
    ok(`${name} ${n}: the bar paints nothing over the game`,a.equals(b))}
  ok(`${name}: page and game are exactly the screen`,r.root===r.vh&&r.body===r.vh&&r.cv===r.vh,r);
  await c.close()}
// an icon from before: the page starts one status bar short, so it has to be taller than its window, but never taller than the screen
// (on iOS 100vh is the whole screen there and 100dvh is not, so ?app=old fakes that)
{const css=/html,body\{min-height:(min\(.*?\)\))\)?\}/.exec(html);ok('old icons: the page asks for the whole screen',css&&/100vh/.test(css[1])&&/100dvh \+ env\(safe-area-inset-top/.test(css[1]),css&&css[0]);
  const c=await br.newContext({viewport:{width:402,height:812},hasTouch:true}),p=await c.newPage(),cdp=await c.newCDPSession(p);await p.route(/jsdelivr|fonts\.g/,r=>r.abort());
  await p.goto(url+'?app=old');await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:62,bottom:34}});
  const h=await p.evaluate(()=>document.documentElement.getBoundingClientRect().height);ok('old icon, 812 of 874: the page is 874 tall',h===874,h);
  await p.setViewportSize({width:402,height:874});const g=await p.evaluate(()=>[document.documentElement.getBoundingClientRect().height,document.querySelector('canvas').getBoundingClientRect().height]);ok('old icon after iOS grows it: still 874',g.join()==='874,874',g);await c.close()}
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
