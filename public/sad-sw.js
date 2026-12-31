// Only game routes and known, public artwork go into this cache.
const version='sad-house-6'
const mir=['be','de','fr','es','yi','ar','hi','zh','ja','ko','id','th','vi','ms']
const pages=['/sad',...['ru','uk',...mir].map(l=>'/'+l+'/sad')]
const files=[...pages,'/crest-main.png','/favicon.svg',
  ...['play.js','words.js','rules.js','scene.js','live.js','games.js','sound.js','people.js','people.webp','spring-n.webp','summer-n.webp','autumn-n.webp','winter-d.webp','style.css','roman.woff2','cyrillic.woff2',
  'spring.webp','summer.webp','autumn.webp','winter.webp','bloom.webp','leaf.webp','apple.webp','bare.webp']
    .map(name=>'/garden/'+name),...mir.map(l=>'/garden/mir/'+l+'.js')]
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version)
  await cache.addAll(files.map(path=>new Request(path,{cache:'reload',credentials:'omit'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('sad-house-')&&k!==version) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if(e.request.method!=='GET'||u.origin!==location.origin||!files.includes(u.pathname))return
  e.respondWith((async()=>{
    const cached=await (await caches.open(version)).match(u.pathname)
    return cached||fetch(e.request)
  })())
})
