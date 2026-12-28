// Story minimap: the map panel never covers a button, in either size, for both thumbs, all button sizes, both button layouts, and big text.
// Run: node tests/map.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.G={
 go(){mode='war';setMap('trench');start();pracOpen=storyOpen=false;$('pready').hidden=$('story').hidden=true;for(let i=0;i<60;i++){update();render()}$('emoTray').hidden=false},
 set(o,big){Object.assign(OPT,o);optUI();$('hud').classList.toggle('bigmap',big);drawMini()},
 move(id,x,y){if(x===undefined)delete LAYOUT[id];else LAYOUT[id]={x,y};placeEl(id)},
 draw(){for(let i=0;i<30;i++)placeCamera();draw(scene,cam)}};window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const DEV=[['iPhone',844,390,{left:47,right:47,bottom:21,top:0}],['iPhone in Safari',750,342,{}],['small iPhone',667,375,{}],['iPad',1180,820,{top:24,bottom:20,left:0,right:0}],['iPad in Safari',1133,680,{}]];
await Promise.all(DEV.map(async([name,width,height,insets])=>{
  const c=await br.newContext({viewport:{width,height},hasTouch:true,isMobile:true}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await(await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets});
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:60000,polling:100});await p.evaluate(()=>G.go());
  // how much of each button the panel covers, in percent, and whether the panel is on the screen
  const look=(o,big)=>p.evaluate(([o,big])=>{G.set(o,big);const R=i=>document.getElementById(i).getBoundingClientRect(),a=R('obj'),k=R('mini'),m={left:Math.min(a.left,k.left),right:Math.max(a.right,k.right),top:a.top,bottom:Math.max(a.bottom,k.bottom)},r=[];
    for(const i of['bThrow','bScoop','bJump','ammo','pause','emo','emoTray','score']){const b=R(i),w=Math.min(b.right,m.right)-Math.max(b.left,m.left),h=Math.min(b.bottom,m.bottom)-Math.max(b.top,m.top);if(w>1&&h>1)r.push(i+' '+Math.round(w*h/b.width/b.height*100)+'%')}
    if(m.left<0||m.top<0||m.right>innerWidth||m.bottom>innerHeight)r.push('panel leaves the screen');return r},[o,big]);
  for(const hand of[0,1])for(const big of[false,true]){const out={};
    for(const size of[0,1,2])for(const layout of[0,1])for(const text of[0,1]){const r=await look({hand,size,layout,text},big);if(r.length)out[['small','medium','big'][size]+(layout?' quick':'')+(text?' bigtext':'')]=r.join(', ')}
    ok(`${name}, moving thumb ${hand?'right':'left'}, ${big?'bigger':'normal'} map: covers nothing (12 setups)`,!Object.keys(out).length,out);
    if(shots){await look({hand,size:1,layout:0,text:0},big);await p.evaluate(()=>G.draw());await p.screenshot({path:`${shots}/${name}-${hand?'right':'left'}${big?'-bigger':''}.png`})}}
  // tapping the map makes it bigger, with normal and big text, and the longest words still leave it on the screen
  for(const text of[0,1])for(const hand of[0,1]){const r=await p.evaluate(([text,hand])=>{const H=()=>document.getElementById('mini').getBoundingClientRect().height,o={text,hand,size:1,layout:0};G.set(o,false);const a=H();G.set(o,true);const b=H();
      const A=document.getElementById('objA'),was=A.textContent;A.textContent='🏰 Claim Fort Frostbite! (we hold 3 posts)';const end=document.getElementById('obj').getBoundingClientRect().bottom;A.textContent=was;return{a,b,end,h:innerHeight}},[text,hand]);
    ok(`${name}${text?' big text':''}, moving thumb ${hand?'right':'left'}: a tap makes the map bigger, and it fits`,r.b>r.a*1.15&&r.end<=r.h,r)}
  // a button you moved onto the map yourself stays on top of it
  ok(name+': a moved button stays on top of the map',await p.evaluate(()=>{G.set({hand:0,size:1,layout:0,text:0,flick:2},true);const m=document.getElementById('mini').getBoundingClientRect();G.move('bJump',(m.left+10)/innerWidth,(m.top+10)/innerHeight);const b=document.getElementById('bJump').getBoundingClientRect(),h=document.elementsFromPoint(b.left+b.width/2,b.top+b.height/2);
    const pe=document.getElementById('obj');pe.style.pointerEvents='auto';const top=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);pe.style.pointerEvents='';G.move('bJump');return!!top.closest('#bJump')}));
  await c.close()}));
await br.close();srv.close();console.log(bad?bad+' failed':'all good');process.exit(bad?1:0);
