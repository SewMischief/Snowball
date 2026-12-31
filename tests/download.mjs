// The Download Snowball page: the right steps for each device, Chrome's own install pop-up, and icons that open the game, not this page.
// Run: node tests/download.mjs [folder for pictures]
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const{chromium,devices}=createRequire(import.meta.url)('playwright');const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),pics=process.argv[2];
const type={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url.split('?')[0].replace(/^\/snowball/,'').replace(/\/$/,'/index.html'));try{const b=fs.readFileSync(f);r.writeHead(200,{'content-type':type[path.extname(f)]||'text/plain'}).end(b)}catch{r.writeHead(404).end()}});
await new Promise(r=>srv.listen(0,r));const base='http://localhost:'+srv.address().port+'/snowball/',url=base+'download.html';
const br=await chromium.launch();let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+n,c?'':JSON.stringify(x))};
const mac='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15';
// a real iPad says 5 fingers; the pretend one here says 1
const kinds=[['android',devices['Pixel 7'],'android'],['small android',{...devices['Pixel 7'],viewport:{width:320,height:568}},'android'],['iphone',devices['iPhone 15'],'iphone'],['iphone sideways',devices['iPhone 15 landscape'],'iphone'],
  ['ipad',{...devices['iPad Pro 11'],userAgent:mac},'ipad'],['ipad sideways',{...devices['iPad Pro 11 landscape'],userAgent:mac},'ipad'],['computer',{viewport:{width:1280,height:800}},'iphone']];
const open=async(d,init)=>{const{defaultBrowserType,...o}=d,c=await br.newContext(o),p=await c.newPage();p.on('pageerror',e=>ok('no page error',false,e.message));await p.route(/fonts\.g/,r=>r.abort());if(init)await p.addInitScript(init);await p.goto(url);return p};
const seen=p=>p.evaluate(()=>[...document.querySelectorAll('section')].filter(s=>s.offsetHeight).map(s=>s.id).join());
for(const[n,d,want]of kinds){const p=await open(d,n.startsWith('ipad')&&(()=>Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5})));ok(n+': its own steps show',await seen(p)===want,await seen(p));
  const w=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);ok(n+': nothing sticks out',w[0]<=w[1],w);
  ok(n+': the "open on your phone" line is only for computers',await p.isVisible('#desk')===(n==='computer'));
  if(pics)await p.screenshot({path:path.join(pics,n.replace(' ','-')+'.png'),fullPage:true});
  for(const k of['android','iphone','ipad']){await p.click('#t-'+k);ok(`${n}: the ${k} tab`,await seen(p)===k&&await p.getAttribute('#t-'+k,'aria-selected')==='true')}await p.context().close()}
{const p=await open(devices['Pixel 7']);const fire=()=>p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});window.asked=window.asked||0;e.prompt=()=>{asked++};e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e);return e.defaultPrevented});
  await p.click('#get');ok('Install before Chrome is ready: points at the steps',/Do this/.test(await p.textContent('#say')));
  ok('the pop-up is kept for the button',await fire());ok('and says to tap again',/Tap Install again/.test(await p.textContent('#say')));
  await p.click('#get');ok('one tap opens the pop-up',await p.evaluate(()=>asked)===1);
  await p.click('#get');ok('a used pop-up is not asked for twice',await p.evaluate(()=>asked)===1);
  await p.evaluate(()=>dispatchEvent(new Event('appinstalled')));ok('after installing it says so',/Installed/.test(await p.textContent('#get'))&&await p.isDisabled('#get'));await p.context().close()}
// icons: Chrome's own reading of the manifest, then the safety net
{const p=await open(devices['Pixel 7']),cdp=await p.context().newCDPSession(p),m=await cdp.send('Page.getAppManifest'),j=JSON.parse(m.data);
  ok('manifest loads without errors',m.errors.length===0,m.errors);ok('the icon opens the game',new URL(j.start_url,m.url).href===base,[j.start_url,m.url]);
  const e=await cdp.send('Page.getInstallabilityErrors');ok('Chrome can install from this page',e.installabilityErrors.filter(x=>x.errorId!=='in-incognito').length===0,e.installabilityErrors);await p.context().close()}
{const{defaultBrowserType,...o}=devices['iPhone 15'],c=await br.newContext(o),p=await c.newPage();await p.addInitScript(()=>Object.defineProperty(navigator,'standalone',{get:()=>true}));
  await p.route(u=>u.pathname==='/snowball/',r=>r.fulfill({contentType:'text/html',body:'the game'}));await p.goto(url).catch(()=>{});await p.waitForURL(base,{timeout:5000}).catch(()=>{});ok('opened from an icon on this page: goes to the game',p.url()===base,p.url());await c.close()}
await br.close();srv.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0);
