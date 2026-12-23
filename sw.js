const V='dinar-diary-v10';
// only what the app needs to open; the big icons are fetched by the phone when it installs
const CORE=['./','index.html','manifest.webmanifest','icon-180.png'];
const FONT_CSS='https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&family=Vazirmatn:wght@400;600;700&display=swap';
// Save the fonts at install, so even a first launch with no internet looks right: the Latin letters of the English
// fonts, and the Arabic-script letters of Vazirmatn (Arabic and Kurdish). Best effort: never blocks install.
async function saveFonts(c){try{
 const res=await fetch(FONT_CSS,{mode:'cors'});if(!res.ok)return;const css=await res.clone().text();await c.put(FONT_CSS,res);
 const urls=[...css.matchAll(/\/\* (latin|arabic) \*\/[^}]*?font-family: '([^']+)'[^}]*?url\((https:[^)]+)\)/g)]
  .filter(m=>(m[1]==='arabic')===(m[2]==='Vazirmatn')).map(m=>m[3]);
 await Promise.all(urls.map(u=>fetch(u,{mode:'cors'}).then(r=>r.ok?c.put(u,r):0).catch(()=>0)))}catch(e){}}
// cache:'reload' goes past the browser's own copy, so an update never saves an older page
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(async c=>{await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));await saveFonts(c)}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Serve from the phone first, so the app opens with no internet; refresh the copy in the background.
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const same=u.origin===location.origin,font=u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com';
 if(!same&&!font)return;
 e.respondWith(caches.open(V).then(async c=>{
  const hit=await c.match(r,{ignoreSearch:same});
  const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  const res=await net;if(res)return res;
  if(r.mode==='navigate'){const idx=await c.match('index.html');if(idx)return idx}
  return Response.error()}))});
