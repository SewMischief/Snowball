/* The backup way to play together, for when a Wi-Fi or router won't let two devices talk directly.
   The match goes, encrypted, through free public message boards (MQTT brokers) that need no account and no card.
   Slower than a direct link: news goes out up to 10 times a second, and takes the trip over the internet.
   Used by netOpen() in index.html: the host listens here while a game is open, a friend comes here only when the direct link did not work. */
export const BOARDS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const GAP=100,AGAIN=1200,ALIVE=3000,GONE=12000,ROUNDS=200000,te=new TextEncoder(),td=new TextDecoder();
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join('');
const cat=(...L)=>{const o=new Uint8Array(L.reduce((n,a)=>n+a.length,0));let i=0;for(const a of L){o.set(a,i);i+=a.length}return o};

/* ---- the direct link's connection: counts the addresses it had to work with (only the counts are ever shown), and makes sure they arrive ---- */
export const seen={me:{home:0,net:0},them:{home:0,net:0}};
const had=new Set();
export function seenReset(){had.clear();for(const s of[seen.me,seen.them])s.home=s.net=0}
const count=(who,line)=>{const t=/ typ (\w+)/.exec(line||''),k=(who===seen.me)+String(line).trim().replace(/^a=/,'').replace(/ typ .*/,'');if(t&&!had.has(k)&&had.add(k))who[t[1]==='host'?'home':'net']++};
export const watchedPeer=()=>globalThis.RTCPeerConnection&&function(...a){const pc=new RTCPeerConnection(...a),sd=pc.setRemoteDescription,ic=pc.addIceCandidate;
  // Trystero 0.27 sends its first address right behind its hello, and the other side drops it when it is still busy with that hello.
  // The first one is the same-Wi-Fi address, the one we want most. So hand each address over a moment later, and once more after that.
  let hand=null;Object.defineProperty(pc,'onicecandidate',{get:()=>hand,set:f=>{hand=f}});
  pc.addEventListener('icecandidate',e=>{if(e.candidate)count(seen.me,e.candidate.candidate);const give=()=>{if(hand&&pc.signalingState!=='closed')hand.call(pc,e)};for(const ms of e.candidate?[300,1500]:[0])setTimeout(give,ms)});
  pc.setRemoteDescription=function(d,...r){for(const l of String(d&&d.sdp||'').split('\n'))if(l.startsWith('a=candidate'))count(seen.them,l);return sd.call(pc,d,...r)};
  pc.addIceCandidate=function(c,...r){count(seen.them,c&&c.candidate);return ic.call(pc,c,...r)};return pc};

/* ---- the smallest MQTT 3.1.1 client that does the job: connect, listen to one topic, publish ---- */
function board(url,hear,on){
  let ws,buf=new Uint8Array(0),ping,again,wait=1000,shut=false;const me={url,open:false,send(topic,data){if(me.open&&ws.bufferedAmount<200000)ws.send(pack(0x30,cat(str(topic),data)))},close(){shut=true;me.open=false;clearInterval(ping);clearTimeout(again);if(ws&&ws.readyState<2){try{if(ws.readyState===1)ws.send(pack(0xe0,new Uint8Array(0)))}catch(e){}ws.close()}}};
  const str=s=>{const b=te.encode(s);return cat([b.length>>8,b.length&255],b)};
  const pack=(type,body)=>{const h=[type];let n=body.length;do{h.push(n%128|(n>127?128:0));n=n>>7}while(n);return cat(h,body)};
  const start=()=>{try{ws=new WebSocket(url,'mqtt')}catch(e){return}ws.binaryType='arraybuffer';buf=new Uint8Array(0);
    ws.onopen=()=>ws.send(pack(0x10,cat(str('MQTT'),[4,2,0,60],str('sb'+id()))));
    ws.onmessage=e=>{buf=cat(buf,new Uint8Array(e.data));for(;;){let n=0,i=1,b=128;while(b&128){if(i>=buf.length)return;if(i>4){ws.close();return}b=buf[i];n+=(b&127)*128**(i-1);i++}if(n>100000){ws.close();return}if(buf.length<i+n)return;
      const type=buf[0]>>4,body=buf.slice(i,i+n);buf=buf.slice(i+n);
      if(type===2){if(body[1]!==0){ws.close();return}ws.send(pack(0x82,cat([0,1],str(on),[0])))}
      else if(type===9){if(body[2]===128){ws.close();return}me.open=true;wait=1000;clearInterval(ping);ping=setInterval(()=>{if(ws.readyState===1)ws.send(pack(0xc0,new Uint8Array(0)))},30000)}
      else if(type===3)hear(me,body.slice(2+(body[0]<<8|body[1])))}};
    ws.onclose=()=>{me.open=false;clearInterval(ping);if(!shut){again=setTimeout(start,wait);wait=Math.min(30000,wait*2)}}};
  start();return me}

/* ---- one game: join(id), leave(id), and msg(kind,data,id) tell the game what happens ----
   Messages are numbered and sent again until the other side has them, in order. Snapshots and input are only ever the newest one.
   A friend's hello starts a "go" (a random id); the host answers with its own, so both notice when the other one starts over. */
export async function backup(name,{host,join,leave,msg}){
  // slow to work out on purpose, so strangers can't quickly try every set of 4 pictures
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:te.encode('snowball-backup-1'),iterations:ROUNDS},await crypto.subtle.importKey('raw',te.encode(name),'PBKDF2',false,['deriveBits']),384));
  const key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']),topic='snowball/'+Array.from(bits.slice(32),b=>b.toString(16).padStart(2,'0')).join('')+'/';
  const mine='~'+id(),peers=new Map(),boards=BOARDS_NOW().map(u=>board(u,hear,topic+(host?'h':'g')));
  let looking=null,news=null,n=0,sentAt=0,timer=0,on=true,last=Date.now(),chain=Promise.resolve(),busy=false;
  const add=(id,go)=>{const p={go,back:host?rand():null,out:[],next:1,got:0,owe:true,news:0,at:Date.now(),via:null};peers.set(id,p);return p};
  const drop=id=>{if(peers.delete(id))leave(id)};
  function hear(b,data){chain=chain.then(async()=>{if(!on||data.length<30)return;let k,bin;
    try{const d=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12))),l=d[0]<<8|d[1];k=JSON.parse(td.decode(d.subarray(2,2+l)));bin=d.slice(2+l)}catch(e){return}
    if(on&&k&&typeof k==='object'&&typeof k.f==='string'&&k.f[0]==='~')take(b,k,bin)}).catch(()=>{})}
  function take(b,k,bin){const t=host?k.to:k.to&&k.to[mine];if(!Array.isArray(t)||!Array.isArray(t[3]))return;const[go,back,got,L]=t;let p=peers.get(k.f);
    if(host){if(p&&p.go!==go){if(back)return;drop(k.f);p=null}if(p&&back&&back!==p.back)return;if(!p){if(back||peers.size>7)return;p=add(k.f,go);p.via=b;join(k.f)}}
    else{if(p&&(go!==p.go||back!==p.back)){if(go===p.go)drop(k.f);return}if(!p){if(!looking||go!==looking)return;p=add(k.f,go);p.back=back;p.via=b;looking=null;join(k.f)}}
    p.at=Date.now();if(k.n>p.news)p.via=b;p.out=p.out.filter(o=>!o.i||o.i>got);
    for(const[i,m]of L){p.owe=true;if(i===p.got+1){p.got=i;msg('j',m,k.f);if(peers.get(k.f)!==p)return}}
    if(k.n>p.news){p.news=k.n;if(bin.length&&(!k.st||k.st.includes(mine)))msg(host?'i':'s',bin.buffer,k.f)}
    if(p.owe)soon()}
  const rand=()=>id();
  function soon(){if(!timer&&on)timer=setTimeout(()=>{timer=0;flush()},Math.max(0,sentAt+GAP-Date.now()))}
  async function flush(){if(!on)return;if(busy){soon();return}busy=true;sentAt=Date.now();try{await send()}catch(e){}busy=false}
  async function send(){const now=Date.now(),k={f:mine,n:++n},to={};let where=new Set(),all=!!looking;
    for(const[id,p]of peers){const L=[];let size=0;for(const o of p.out){if(o.i&&now-o.at<AGAIN)continue;if(size>9000)break;if(!o.i)o.i=p.next++;o.at=now;L.push([o.i,o.m]);size+=o.z}
      to[id]=[p.go,p.back,p.got,L];p.owe=false;if(p.via&&p.via.open&&now-p.at<ALIVE+1500)where.add(p.via);else all=true;if(p.out.some(o=>!o.i))soon()}
    if(host){k.to=to;if(!peers.size)return}else k.to=looking?[looking,null,0,[]]:Object.values(to)[0];if(!k.to)return;
    let bin=new Uint8Array(0);if(news){bin=news.d;if(host)k.st=[...news.to];news=null}
    const h=te.encode(JSON.stringify(k)),iv=crypto.getRandomValues(new Uint8Array(12)),data=cat(iv,new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,cat([h.length>>8,h.length&255],h,bin))));
    for(const b of all?boards:where)b.send(topic+(host?'g':'h'),data)}
  const beat=setInterval(()=>{const now=Date.now();if(now-last>3000)for(const p of peers.values())p.at+=now-last; // this device was asleep, not the others
    last=now;for(const[id,p]of[...peers]){if(now-p.at>GONE)drop(id);else if(p.owe||p.out.some(o=>!o.i||now-o.at>=AGAIN))soon()}
    if(looking?now-sentAt>1000:peers.size&&now-sentAt>ALIVE)soon()},250);
  return{
    look(yes){looking=yes&&!peers.size?id():null;if(looking)soon()},
    j(m,to){const p=peers.get(to);if(!p)return;if(m.k==='st'||m.k==='piles')p.out=p.out.filter(o=>o.i||o.m.k!==m.k); // newer totals replace ones that never left
      p.out.push({m,z:JSON.stringify(m).length});if(p.out.length>800)drop(to);else soon()},
    news(d,to){if(!peers.has(to))return;if(!news||news.src!==d)news={src:d,d:new Uint8Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)),to:new Set()};news.to.add(to);soon()},
    boards:()=>[boards.filter(b=>b.open).length,boards.length],
    async leave(){while(busy)await new Promise(r=>setTimeout(r,10));if([...peers.values()].some(p=>p.out.length)){busy=true;try{await send()}catch(e){}}on=false;clearInterval(beat);clearTimeout(timer);for(const b of boards)b.close()}}}
const BOARDS_NOW=()=>globalThis.SB_BOARDS||BOARDS;
