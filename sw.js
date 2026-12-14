const CACHE = 'readaloud-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache:'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE && n !== 'shared').map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')){
    e.respondWith((async () => {
      const form = await e.request.formData();
      const box = await caches.open('shared');
      const files = form.getAll('files').filter(f => f.size);
      const text = [form.get('title'), form.get('text'), form.get('url')].filter(Boolean).join('\n\n');
      if (!files.length && text) files.push(new File([text], 'Shared text.txt', {type:'text/plain'}));
      await Promise.all(files.map((f,i) => box.put('item-' + i, new Response(f, {headers:{'content-type': f.type, 'x-name': encodeURIComponent(f.name)}}))));
      return Response.redirect('./?shared', 303);
    })());
    return;
  }
  if (e.request.method === 'GET' && url.origin === location.origin)
    e.respondWith(caches.match(e.request, {ignoreSearch:true}).then(r => r || fetch(e.request)));
});
