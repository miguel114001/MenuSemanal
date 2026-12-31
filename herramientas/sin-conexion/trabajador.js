/**
 * Guarda en el dispositivo los archivos de la web, para poder abrirla sin conexión.
 *
 * El navegador lo ejecuta aparte de la página. Los datos del menú no pasan por aquí: de ellos se
 * ocupa la copia local de Firestore. `plugin.ts` rellena la lista de archivos al generar la web.
 */
const { version, archivos } = __DATOS__;
const PREFIJO = 'menu-semanal-';
const COPIA = PREFIJO + version;
const PAGINA = './';
/** Con mala conexión, pasado este tiempo se abre la copia guardada. */
const ESPERA_MS = 4000;

self.addEventListener('install', (evento) => {
  // Sin «reload» podría guardarse una página antigua que el navegador aún recuerda.
  const pedidos = [PAGINA, ...archivos].map((uno) => new Request(uno, { cache: 'reload' }));
  evento.waitUntil(
    caches
      .open(COPIA)
      .then((copia) => copia.addAll(pedidos))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(borrarAnteriores().then(() => self.clients.claim()));
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.mode === 'navigate') {
    evento.respondWith(abrirPagina(request));
  } else if (archivos.some((uno) => new URL(uno, self.location.href).href === request.url)) {
    evento.respondWith(buscarGuardado(request).then((guardado) => guardado ?? fetch(request)));
  }
});

/** El nombre ya identifica cada archivo, así que no importa con qué cabeceras se pidió. */
function buscarGuardado(pedido) {
  return caches.match(pedido, { ignoreVary: true });
}

/** Con conexión se abre siempre la última versión publicada. */
async function abrirPagina(pedido) {
  const guardada = await buscarGuardado(PAGINA);
  try {
    return await fetch(pedido, guardada ? { signal: AbortSignal.timeout(ESPERA_MS) } : undefined);
  } catch (error) {
    if (guardada) return guardada;
    throw error;
  }
}

/** Solo las de esta web: otras páginas del mismo dominio comparten el almacén. */
async function borrarAnteriores() {
  const nombres = await caches.keys();
  const viejas = nombres.filter((nombre) => nombre.startsWith(PREFIJO) && nombre !== COPIA);
  await Promise.all(viejas.map((nombre) => caches.delete(nombre)));
}
