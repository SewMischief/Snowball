// The version number in the lower left matches the offline cache in sw.js, shows on every screen, and never blocks a tap.
// Run: node tests/version.mjs [folder for screenshots]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium}=createRequire(import.meta.url)('playwright');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.argv[2];
const want=/C='snowball-(v\d+)'/.exec(fs.readFileSync(path.join(root,'sw.js'),'utf8'))[1];
const HOOK=`const draw=renderer.render.bind(renderer);renderer.render=()=>{};window.G={go(){mode='fight';setMap('yard');start();for(let i=0;i<60;i++){update();render()}},draw(){for(let i=0;i<3;i++)draw(scene,cam)}};window.requestAnimationFrame=()=>0;`;
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);let b;try{b=fs.readFileSync(f)}catch{r.writeHead(404).end();return}
  if(f.endsWith('index.html'))b=b.toString().replace('/*HOOK*/',HOOK);r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'}).end(b)});
await new Promise(r=>srv.listen(0,r));const url='http://localhost:'+srv.address().port+'/';
const br=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let bad=0;
const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
for(const[name,vp]of[['iPad',{width:1180,height:820}],['iPhone',{width:844,height:390}],['iPhone tall',{width:390,height:844}]]){
  const c=await br.newContext({viewport:vp,hasTouch:true,deviceScaleFactor:shots?2:1}),p=await c.newPage();p.on('pageerror',e=>ok(name+' no page error',false,e.message));
  await p.route(/jsdelivr|fonts\.g/,r=>r.abort());await p.goto(url);await p.waitForFunction(()=>window.G&&!document.getElementById('load'),null,{timeout:120000,polling:100});
  const check=async n=>{const r=await p.evaluate(()=>{const e=document.getElementById('ver'),b=e.getBoundingClientRect(),R=i=>document.getElementById(i).getBoundingClientRect(),x=(b.left+b.right)/2,y=(b.top+b.bottom)/2,hit=q=>q.width&&b.left<q.right&&b.right>q.left&&b.top<q.bottom&&b.bottom>q.top;
      const over=[...document.querySelectorAll('button,.btn,#stick')].filter(q=>q.checkVisibility()&&hit(q.getBoundingClientRect())).map(q=>q.id||q.textContent);
      e.style.pointerEvents='auto';const top=document.elementFromPoint(x,y)===e;e.style.pointerEvents='';
      return{text:e.textContent,corner:b.left>=0&&b.left<20&&innerHeight-b.bottom>=0&&innerHeight-b.bottom<20,top,through:document.elementFromPoint(x,y)!==e,over}});
    ok(`${name} ${n}: ${want} shows in the lower left, on top, clear of buttons, and taps go through`,r.text===want&&r.corner&&r.top&&r.through&&!r.over.length,r);
    if(shots){await p.evaluate(()=>G.draw());await p.screenshot({path:`${shots}/${name}-${n}.png`})}};
  await check('menu');
  await p.evaluate(()=>{document.querySelectorAll('.ov').forEach(o=>o.hidden=true);G.go()});await check('match');
  await p.click('#pause');await check('pause');
  await p.evaluate(()=>document.querySelectorAll('.ov').forEach(o=>o.hidden=o.id!=='menu'));await p.click('#optBtn');await p.waitForTimeout(320);await check('settings');
  await c.close()}
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
