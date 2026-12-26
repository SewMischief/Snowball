// Checks the Christmas lights on the houses: on in evening rounds only, on every house, gentle twinkle, and hidden along with a hidden house.
// Run: node tests/lights.mjs   (needs Playwright with Chromium; set NODE_PATH or install it globally)
import{createRequire}from'module';import{execSync}from'child_process';import http from'http';import fs from'fs';
const{chromium}=createRequire(execSync('npm root -g').toString().trim()+'/')('playwright');
const root=new URL('..',import.meta.url).pathname;
const page0=fs.readFileSync(root+'index.html','utf8').replace('/*HOOK*/','window.__E=x=>eval(x);requestAnimationFrame=()=>0;').replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/,'three.min.js').replace(/'https:\/\/cdn\.jsdelivr\.net\/npm\/camera-controls[^']*',/,'');
const srv=http.createServer((q,r)=>{const f=q.url.split('?')[0].slice(1);if(!f){r.setHeader('content-type','text/html');return r.end(page0)}
  if(!/^[\w.-]+\.js$/.test(f)||!fs.existsSync(root+f)){r.statusCode=404;return r.end()}r.setHeader('content-type','text/javascript');r.end(fs.readFileSync(root+f))}).listen(0);
await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});let failed=0;
const ok=(t,name,more)=>{if(!t)failed++;console.log(t?'ok  ':'FAIL',name,more??'')};
const p=await b.newPage();p.on('pageerror',e=>ok(false,'page error',e.message));
await p.goto(`http://localhost:${srv.address().port}/`);await p.waitForSelector('#load',{state:'detached',timeout:60000});
const run=js=>p.evaluate(js=>window.__E(`(()=>{${js}})()`),js);
// how many houses each layout has (Neighborhood and the small field have none)
const homes={yard:8,forest:8,park:8,alley:0,chaos:16,field:0,trench:0,siege:0,pond:17,market:21,castle:12,train:13,bowl:4,zed:8,road:8,build:7,blocks:53};
for(const k in homes){
  const r=await run(`setEvening(0);setMap('${k}');render();const day=EVE.${k}&&EVE.${k}.house.pts.visible;setEvening(1);update();render();const H=EVE.${k}.house,P=H.at,W=WORLDS.${k};let bad=0;
    for(let i=0;i<P.count;i++)if(!isFinite(P.getX(i)+P.getY(i)+P.getZ(i)))bad++;
    // the old ring around a wall's top must not come back on houses: it floated in the air
    const E=EVE.${k}.pts.geometry.attributes.position,ring=W.walls.filter(w=>w.house).some(w=>{for(let i=0;i<E.count;i++)if(Math.abs(E.getY(i)-w.h-.06)<.001&&(Math.abs(Math.abs(E.getX(i)-w.x)-w.hx-.06)<.001&&Math.abs(E.getZ(i)-w.z)<=w.hz+.07))return true;return false});
    return{day:!!day,on:H.pts.visible,homes:H.homes.length,dark:H.homes.filter(h=>h.to-h.from<5).length,n:H.n,bad,ring}`);
  ok(!r.day&&r.on&&!r.dark&&!r.bad&&!r.ring&&(k==='alley'?r.homes>30:r.homes===homes[k]),k,JSON.stringify(r))}
// a house that hides takes its lights along, and brings them back
const h=await run(`setEvening(1);setMap('zed');const L=EVE.zed.house,o=L.homes.find(h=>WORLDS.zed.hide.some(q=>q.m===h.m)),y=()=>L.at.getY(o.from),a=y();o.m.visible=false;houseLightsFade();const b=y();o.m.visible=true;houseLightsFade();return[a,b,y()]`);
ok(h[1]<-900&&Math.abs(h[0]-h[2])<.01,'hidden house',h.join(' '));
// twinkle: some bulbs dim, never below 60%, and never in jumps
const t=await run(`setMap('yard');const H=EVE.yard.house;let low=1,jump=0,most=0,was=null;for(let i=0;i<900;i++){eveStep();const f=H.base.map((c,i)=>H.col[i*3+1]/c.g);for(let j=0;j<f.length;j++){low=Math.min(low,f[j]);if(was)jump=Math.max(jump,Math.abs(f[j]-was[j]))}most=Math.max(most,H.dim.length/H.n);was=f}return{low,jump,most}`);
ok(t.low>.59&&t.low<.7&&t.jump<.05&&t.most<.1,'twinkle',JSON.stringify(t));
await b.close();srv.close();process.exit(failed?1:0);
