/* Cache hors-ligne. Changez VERSION à chaque mise en ligne pour forcer la mise à jour. */
const VERSION='turbo-islands-10';
const FILES=[
"./",
"./assets/car.txt",
"./assets/car_lod.txt",
"./assets/dirt.jpg",
"./assets/grass.jpg",
"./assets/grass_n.jpg",
"./assets/rock.jpg",
"./assets/rock_n.jpg",
"./assets/sand.jpg",
"./assets/sky_rgbe.png",
"./assets/water_n.jpg",
"./icons/icon-192.png",
"./icons/icon-512.png",
"./icons/maskable-512.png",
"./index.html",
"./manifest.webmanifest",
"./net.js",
"./vendor/fonts/exo-2-latin-500-normal.woff2",
"./vendor/fonts/exo-2-latin-700-normal.woff2",
"./vendor/fonts/exo-2-latin-800-normal.woff2",
"./vendor/fonts/russo-one-latin-400-normal.woff2",
"./vendor/peerjs.min.js",
"./vendor/three/build/three.module.js",
"./vendor/three/examples/jsm/environments/RoomEnvironment.js",
"./vendor/three/examples/jsm/loaders/GLTFLoader.js",
"./vendor/three/examples/jsm/objects/Sky.js",
"./vendor/three/examples/jsm/objects/Water.js",
"./vendor/three/examples/jsm/utils/BufferGeometryUtils.js"
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{const cl=r.clone();caches.open(VERSION).then(c=>c.put('./index.html',cl));return r}).catch(()=>caches.match('./index.html')));return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(res=>{if(res.ok&&e.request.url.includes('/sfx/')){const cl=res.clone();caches.open(VERSION).then(c=>c.put(e.request,cl))}return res})))});
