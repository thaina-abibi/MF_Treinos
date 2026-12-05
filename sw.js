// MF Treinos — guarda o app no celular para abrir mesmo sem internet.
// Ao publicar uma versão nova do index.html, troque o número da VERSAO.
const VERSAO = 'mf-treinos-v11';
const GUARDAR = ['mf-ex-imgs']; // imagens dos exercícios: ficam no celular entre versões
const ESSENCIAIS = [
  './', './index.html', './manifest.json',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js',
  'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&display=swap'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSAO)
      .then((c) => Promise.all(ESSENCIAIS.map((u) => c.add(u).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSAO && GUARDAR.indexOf(k) < 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Página: tenta a internet primeiro (versão mais nova); sem sinal, abre a guardada.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put('./index.html', cp)); return r; })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./')))
    );
    return;
  }

  // Arquivos do app, do Firebase e fontes: usa o guardado e atualiza em segundo plano.
  const estatico = url.origin === self.location.origin || url.hostname === 'www.gstatic.com' ||
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!estatico) return; // banco de dados e login seguem direto para o Firebase

  e.respondWith(
    caches.match(req).then((guardado) => {
      const rede = fetch(req).then((r) => {
        if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSAO).then((c) => c.put(req, cp)); }
        return r;
      }).catch(() => guardado);
      return guardado || rede;
    })
  );
});
