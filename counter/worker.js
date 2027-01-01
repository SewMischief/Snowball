// The play counter: a Cloudflare Worker on the free plan that adds 1 to a daily total. See README.md in this folder.
// It never reads or keeps an address, a cookie, a browser name, or an ID, and it writes no logs.
const SITE='https://sewmischief.com',MAX=1000; // no total goes past MAX in a day, so nobody can use up the free daily writes
const DEVICES=['iphone','ipad','android','computer'];
const GAMES=['mom','dad','sis','bro','fight','ctf','koth','street','practice','war','bowl','zom','build','siege','run','hop','yeti','globe','table','sling','roll','moon'];
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'});
const say=(status,h)=>new Response(null,{status,headers:{'access-control-allow-origin':SITE,'cache-control':'no-store',...h}});
export default{async fetch(q,env){
  if(q.method!=='POST')return say(405,{allow:'POST'});
  if(q.headers.get('origin')!==SITE)return say(403);
  if(+q.headers.get('content-length')>200)return say(413);
  let m;try{const t=await q.text();if(t.length>200)return say(413);m=JSON.parse(t)}catch(e){return say(400)}
  if(!m||!DEVICES.includes(m.d)||m.g!==undefined&&!GAMES.includes(m.g))return say(400);
  const rows=[];if(m.o===1)rows.push(['open',m.d]);if(m.p===1)rows.push(['player',m.d]);if(m.g)rows.push(['game',m.g]);
  if(!rows.length)return say(400);
  const day=today(),add=env.DB.prepare('INSERT INTO plays(day,kind,name,n) VALUES(?,?,?,1) ON CONFLICT(day,kind,name) DO UPDATE SET n=n+1 WHERE n<'+MAX);
  try{await env.DB.batch(rows.map(r=>add.bind(day,...r)))}catch(e){return say(503)}
  return say(204)}};
