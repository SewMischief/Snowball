// The end card of every game: the level row for the next game, and your best result at that level.
// Run: node tests/best.mjs [fit|thumb|row|best|rules|all] [folder for pictures]. FONT=Fredoka.woff2 measures the cards with the game's real font, which tests can't load by themselves
import{open,ok,done,wait,SIZES}from'./bench.mjs';import fs from'node:fs';
const only=process.argv[2]||'all',shots=process.argv[3];
// every game that ends: [how to start it, how it ends with the result v, a first result, a better one, and how those two look]
const END={
  fight:["fight",'',v=>`myPts=${v};teamScore=[${v},131,117,109];endMatch()`,12,123,'12','123'],
  ctf:["ctf",'',v=>`myPts=${v};teamScore=[3,2,1,0];endMatch()`,1,3,'1 🚩','3 🚩'],
  koth:["koth",'',v=>`myPts=${v};teamScore=[20,31,17,9];endMatch()`,20,41,'20','41'],
  street:["street",'',v=>`myPts=${v};teamScore=[12,31,0,0];endMatch()`,8,9,'8','9'],
  war0:["war",'CH=0;',v=>`myPts=${v};warEnd(true)`,17,21,'17','21'],
  war1:["war",'CH=1;',v=>`myPts=${v};warEnd(true)`,11,15,'11','15'],
  war2:["war",'CH=2;',v=>`myPts=${v};warEnd(false)`,30,44,'30','44'],
  siege:["siege",'',v=>`myPts=${v};sgOver(true,'time')`,17,19,'17','19'],
  bowl:["bowl",'',v=>`GM.pts=${v};GM.done=[10,8,9,10,8];bowlOver()`,31,45,'31','45'],
  zom:["zom",'',v=>`GM.cook=${v};myPts=31;zomOver(true)`,4,9,'4 🍪','9 🍪'],
  build:["build",'',v=>`GM.score={all:${v},size:20,neat:10,wish:2,parts:5};GM.win=true;buildOver()`,70,84,'70','84'],
  run:["run",'',v=>`GM.time=${v};GM.houses=8;rnOver()`,203.2,185.5,'3:24','3:06'],
  yeti:["yeti",'',v=>`playTime=${v};myPts=30;yetiOver(true)`,92,71.3,'1:32','1:12'],
  globe:["globe",'',v=>`myPts=${v};GM.pts=[24,20];GM.left=0;lbDuelStep()`,9,12,'9','12'],
  table:["table",'',v=>`myPts=${v};GM.pts=[14,20];GM.left=0;lbDuelStep()`,8,11,'8','11'],
  moon:["moon",'',v=>`myPts=${v};GM.pts=[24,20];GM.left=0;lbDuelStep()`,7,10,'7','10'],
  sling:["sling",'',v=>`GM.first=0;GM.stars=[3,3,3,1,${v}];slingOver(true)`,1,3,'11 ⭐','13 ⭐'],
  roll:["roll",'',v=>`GM.n=${v};GM.caught=12;rollOver(true)`,140,155,'140','155'],
  dad:["run",'dad',v=>`GM.time=${v};GM.houses=8;rnOver()`,260,250,'4:20','4:10'],
  bro:["run",'bro',v=>`GM.time=${v};GM.houses=8;rnOver()`,300,299,'5:00','4:59'],
  sis:["hop",'sis',v=>`GM.mugs.forEach((m,i)=>m.got=i<${v});GM.time=250.3;hpOver()`,3,11,'3 ☕ 4:11','11 ☕ 4:11','']};
const start=(g,L,x='')=>{const[m,k]=END[g];return`$('over').hidden=$('menu').hidden=$('pick').hidden=true;${END[g][1]&&!/=/.test(k)?`FAM.${k}=${L};$('${k}Btn').click()`:`ezOff();dadOff();kinOff();mode='${m}';${k}LEV=${L};setMap(modeMap());start();$('story').hidden=true;storyOpen=false`};${x};`};
const end=(g,v)=>END[g][2](v)+';';
// the words on the row: Sister mode's cocoas and time leave no room for Best
const say=(g,x)=>'🏆 '+(g==='sis'?'':'Best ')+x;
// what the row on the end card says: level, best, and whether it is a new one
const row=`const row=()=>{const r=$('overLv'),e=r.querySelector('em');return r.hidden||$('over').hidden?'no row':r.querySelector('b').textContent+' '+(e.hidden?'-':e.textContent)+(e.classList.contains('got')?' !':'')};`;
const font=process.env.FONT?`@font-face{font-family:Fredoka;font-weight:300 700;src:url(data:font/woff2;base64,${fs.readFileSync(process.env.FONT).toString('base64')})}`:'';
const still=font+'.card,#over,#over .card,.lvls i{animation:none!important;transition:none!important}';
const T={
  // the card fits on every screen without scrolling (big text may scroll), nothing lies on top of anything else, and nothing moves when you pick another level
  async fit(){await Promise.all([Object.entries(SIZES).slice(0,2),Object.entries(SIZES).slice(2,4),[...Object.entries(SIZES).slice(4),['tiny',[360,640]]]].map(async L=>{for(const[name,[w,h]]of L){const p=await open({w,h,ctx:{deviceScaleFactor:shots?2:1}});await p.addStyleTag({content:still});await p.evaluate(()=>Promise.all(['500 16px Fredoka','700 16px Fredoka'].map(f=>document.fonts.load(f))));const bad=[];
    for(const big of[false,true])for(const g of[...Object.keys(END),'mom','lost']){
      const r=await p.E(`document.body.classList.toggle('big',${big});if(state!=='menu')$('toMenu').click();for(const k in STKS)delete STKS[k];${g==='mom'?`$('over').hidden=$('menu').hidden=true;$('ezBtn').click();GM.time=250;GM.houses=6;rnOver()`:g==='lost'?`${start('run',7)}GM.houses=3;GM.next=2;rnLost()`:`${start(g,7)}teamSet([5,3,2,1]);for(let i=1;i<11;i++)BESTS[bestKey(i)]=isTime()?1234:mode==='hop'?15e4-1234:150;BESTS[bestKey(7)]=isTime()?9999:1;${end(g,END[g][4])}`};
        const k=document.querySelector('#over .card'),R=$('overLv'),o=[],box=e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]},c=box(k);let was='';
        if(k.scrollHeight>k.clientHeight+1&&!${big})o.push('scrolls '+(k.scrollHeight-k.clientHeight));for(const e of k.querySelectorAll('.rank>div:not(.frames)'))if(e.offsetHeight>42)o.push('a team on two lines: '+e.textContent);
        for(const L of ${g==='mom'||g==='dad'?'[1,3,5]':'[1,2,5,7,8,10]'}){lvPaint(R,L,FAMTOP[famKey()]);bestPaint(R);k.scrollTop=1e4;
          const P=[...k.querySelectorAll('button,#overLv p,#overLv em,#res,#resSub,#newStk,#rank>div')].filter(e=>e.checkVisibility()).map(e=>[e.id||e.textContent.trim(),box(e),e]);
          for(const[n,b,e]of P){if(b[0]<c[0]-1||b[2]>c[2]+1)o.push(L+' '+n+' sticks out');if(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&e.tagName!=='DIV')o.push(L+' '+n+' is cut off')}
          for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){const a=P[i][1],b=P[j][1];if(a[0]<b[2]-1&&a[2]>b[0]+1&&a[1]<b[3]-1&&a[3]>b[1]+1)o.push(L+' '+P[i][0]+' over '+P[j][0])}
          const B=[...R.querySelectorAll('button')].filter(b=>b.checkVisibility()).map(box);if(B.some(b=>b[2]-b[0]<26||b[3]-b[1]<44||b[1]!==B[0][1]))o.push(L+' balls');
          const now=[...k.querySelectorAll('button,h1,.rank')].filter(e=>e.checkVisibility()).map(e=>box(e).map(Math.round).join()).join(' ');if(was&&was!==now)o.push(L+' something moves');was=now}
        k.scrollTop=0;const q=$('again').getBoundingClientRect();if(!${big}&&(q.bottom>innerHeight||q.top<0))o.push('Snow more! is off the screen');lvOver();return o`);
      if(r.length)bad.push(g+(big?' big':'')+': '+[...new Set(r)].slice(0,3).join(', '));if(shots&&!big)await p.screenshot({path:`${shots}/${name}-${g}.png`})}
    ok(`${name}: every end card fits, and nothing moves`,!bad.length&&!p.errs.length,bad);await p.close2()}}))},
  // a thumb that is still tapping where Throw was presses nothing on the card. With big text the card may reach there, but not with a level (only with a new sticker on the smallest iPhone, by 17 px)
  async thumb(){const bad=[];for(const[name,[w,h]]of Object.entries(SIZES)){const p=await open({w,h});await p.addStyleTag({content:still});
    for(const cls of['','lefty','quick','quick lefty','big','big lefty'])for(const g of['fight','ctf','bowl','war1','sis']){const r=await p.E(`document.body.classList.remove('lefty','quick','big');for(const c of'${cls}'.split(' '))if(c)document.body.classList.add(c);if(state!=='menu')$('toMenu').click();${start(g,5)}const t=$('bThrow').getBoundingClientRect(),R=t.width/2,X=t.left+R,Y=t.top+R;for(const s of STK){if(${cls.includes('big')})STKS[s[0]]=1;else delete STKS[s[0]]}${end(g,END[g][3])}
      return[...document.querySelectorAll('#over button')].filter(b=>b.checkVisibility()&&(${!cls.includes('big')}||b.closest('.lvls'))).filter(b=>{const q=b.getBoundingClientRect();return Math.hypot(Math.max(q.left-X,0,X-q.right),Math.max(q.top-Y,0,Y-q.bottom))<R-1}).map(b=>b.id||'level '+b.textContent)`);if(r.length)bad.push([name,cls,g,r.join()].join(' '))}await p.close2()}
    ok('a thumb still tapping Throw presses nothing on the end card',!bad.length,bad)},
  // real fingers: a tap or a slide on the end card picks the level of the next game
  async row(){for(const n of['phoneUp','phoneSide','padSide']){const[w,h]=SIZES[n],p=await open({w,h});await p.addStyleTag({content:still});let r;const s=`return[LEV,localStorage.sbLevel,state,mode,level()].join()`;
    for(const g of['bowl','fight','run','war1']){await p.E(`${start(g,3)}${end(g,END[g][3])}return 0`);r=[await p.E(`${row}return row()`)];
      const t=await p.tap('#overLv button:nth-child(8)');r.push(t.hit,await p.E(s),await p.E(`${row}return row()`));
      const a=await p.mid('#overLv button:nth-child(8)'),b=await p.mid('#overLv button:nth-child(6)');await p.down(3,a.x,a.y);await p.move(3,b.x,b.y,12);await p.up(3);await wait(250);r.push(await p.E(s));
      const go=await p.tap('#again');await p.waitForFunction(()=>window.E('state')==='play',null,{timeout:5000,polling:30}).catch(()=>0);r.push(go.hit,await p.E(s+`+' '+CH`));const m=END[g][0];
      ok(`${n}, ${g}: tap 8, slide to 6, and play on at 6`,r.join(' | ')===`3 🏆 Best ${END[g][5]} | true | 8,8,over,${m},8 | 8 - | 6,6,over,${m},6 | true | 6,6,play,${m},6 ${g==='war1'?2:0}`,r)}
    await p.E(`$('story').hidden=true;storyOpen=false;${start('bowl',6)}${end('bowl',31)}return 0`);await p.tap('#overLv button:nth-child(9)');await p.tap('#toMenu');await p.waitForFunction(()=>window.E('state')==='menu',null,{timeout:5000,polling:30}).catch(()=>0);r=await p.E(`return[state,LEV,localStorage.sbLevel,picked().LEV].join()`);ok(n+': Cocoa break keeps the pick, too',r==='menu,9,9,9',r);
    // not picked yet: the card shows the level you just played, and the next game still climbs by itself
    r=await p.E(`${row}localStorage.removeItem('sbLevel');LVS={bowl:.2};BESTS={};${start('bowl',0)}const a=level();${end('bowl',50)}const o=[a.toFixed(1),row(),LEV,LVS.bowl];$('again').click();o.push(level().toFixed(1),lvLow,LEV);return o.join()`);ok(n+': without a pick',r==='2.4,2 🏆 Best 50,0,0.3,2.6,3,0',r);
    ok(n+': no errors',!p.errs.length,p.errs);await p.close2()}},
  // every game keeps its own best at every level
  async best(){const p=await open();const G=Object.keys(END);let r;
    for(const g of G){const[,,,a,b,A,B]=END[g],top=g==='dad'?4:9;
      r=await p.E(`${row}const o=[];for(const[L,v]of[[5,${a}],[5,${a}],[5,${b}],[5,${a}],[${top},${a}],[5,${a}]]){${start(g,'L')}${end(g,'v').replace(/\$\{v\}|\bv\b/g,'v')}o.push(row());$('toMenu').click()}return o`);
      ok(`${g}: first ${A}, then ${B}, and another best at level ${top}`,r.join(' | ')===`5 ${say(g,A)} | 5 ${say(g,A)} | 5 🏆 New best! ! | 5 ${say(g,B)} | ${top} ${say(g,A)} | 5 ${say(g,B)}`,r);
      r=await p.E(`${row}${start(g,5)}${end(g,a)}const o=[],t=n=>{$('overLv').querySelectorAll('button')[n-1].click();o.push(row())};t(${top});t(3);t(5);return o`);ok(`${g}: a tap on a level shows the best there`,r.join(' | ')===`${top} ${say(g,A)} | 3 - | 5 ${say(g,B)}`,r)}
    const save=await p.E(`return localStorage.sbBest`);ok('one entry for every game and level',Object.keys(JSON.parse(save)).length===G.length*2,save);
    const q=await open({init:`localStorage.sbBest=${JSON.stringify(save)}`});r=[];for(const g of G){const x=await q.E(`${row}${start(g,5)}${end(g,END[g][3])}return row()`);if(x!==`5 ${say(g,END[g][6])}`)r.push([g,x])}ok('all of them are still there after closing the game',!r.length,r);
    r=await q.E(`$('toMenu').click();tuneOn(true);$('oreset').click();tuneOn(false);return Object.keys(BESTS).length+' '+Object.keys(JSON.parse(localStorage.sbBest)).length`);ok('Reset in the settings keeps them',r===`${G.length*2} ${G.length*2}`,r);
    ok('no errors',!p.errs.length&&!q.errs.length,[p.errs,q.errs]);await p.close2();await q.close2()},
  // what counts, and what doesn't
  async rules(){const p=await open();let r;const to=L=>`$('pause').click();setLev(${L});$('play').click();`;
    r=await p.E(`${row}const o=[],keys=()=>{const k=Object.entries(BESTS).join(' ');BESTS={};$('toMenu').click();return k};
      ${start('bowl',5)}${to(9)}${end('bowl',45)}o.push(row(),keys());
      ${start('bowl',5)}${to(2)}${to(8)}${end('bowl',45)}o.push(row(),keys());
      ${start('bowl',5)}$('pause').click();setLev(1);setLev(5);$('play').click();${end('bowl',45)}o.push(row(),keys());return o`);
    ok('a new level in the middle: the game counts for the lowest one, but not when you change your mind',r.join(' | ')==='9 - | bowl-5,45 | 8 - | bowl-2,45 | 5 🏆 Best 45 | bowl-5,45',r);
    r=await p.E(`${row}const o=[],k=()=>Object.keys(BESTS).join();$('menu').hidden=true;FAM.mom=4;$('ezBtn').click();GM.time=99;rnOver();o.push(row(),k());$('toMenu').click();
      ${start('run',8)}GM.time=99;rnLost();o.push(row(),k());${start('zom',5)}GM.cook=0;zomOver(false);o.push(row(),k());${start('yeti',5)}yetiOver(false);o.push(row(),k());${start('roll',5)}rollOver(false);o.push(row(),k());
      ${start('sling',5)}GM.first=2;GM.stars=[3,3,3];slingOver(true);o.push(row(),k());${start('fight',5)}${end('fight',0)}o.push(row(),k());return o`);
    ok('Mom mode, a lost run, a slingshot game that began at castle 3, and no points at all: no best',r.join('|')==='4 -||8 -||5 -||5 -||5 -||5 -||5 -|',r);
    r=await p.E(`${row}BESTS={};const o=[];${start('run',7)}${end('run',200)}o.push(row());${start('run',7)}${end('run',150)}o.push(row());${start('run',7)}rnLost();o.push(row());return o`);ok('New best! is gone when the next game is lost',r.join(' | ')==='7 🏆 Best 3:20 | 7 🏆 New best! ! | 7 🏆 Best 2:30',r);
    r=await p.E(`${row}BESTS={'fight-5':3};const o=[];${start('fight',5)}NET.role=1;${end('fight',23)}NET.on=false;o.push(row(),$('overLv').hidden);NET.role=2;lvOver();o.push(row());NET.role=0;o.push(BESTS['fight-5']);return o.join()`);ok('with friends: the host picks the level, friends have no row, and nobody gets a best',r==='5 -,false,no row,3',r);
    ok('no errors',!p.errs.length,p.errs);await p.close2();
    r=[];await Promise.all(['null','7','[1,2]','nope','""','{"bowl-5":"abc"}','{"bowl-5":-3}','{"bowl-5":null}'].map(async v=>{const q=await open({init:`if(!window.once){window.once=1;localStorage.sbBest=${JSON.stringify(v)}}`}),x=await q.E(`${row}${start('bowl',5)}lvOver();const a=$('overLv').querySelector('em').hidden;${end('bowl',45)}return[a,row(),JSON.parse(localStorage.sbBest)['bowl-5']].join()`);if(x!=='true,5 🏆 Best 45,45'||q.errs.length)r.push([v,x,q.errs]);await q.close2()}));ok('broken saves are fine',!r.length,r)}};
await Promise.all(Object.keys(T).filter(k=>only==='all'||k===only).map(k=>T[k]()));
await done();
