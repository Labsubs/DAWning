/* TouchDAWn · la señalización
   =============================================================================
   DAWning y TouchDAWn hablan por un canal de datos de WebRTC que va directo
   por la wifi de casa: el sonido, los faders y las notas no pasan por aquí.
   Lo único que pasa por esta función es el saludo —la OFERTA de DAWning y la
   RESPUESTA del iPad, dos textos SDP de un par de kilobytes— guardado unos
   minutos con el código de la sala.

   POST /api/senal   {sala, tipo: 'oferta'|'respuesta', sdp}   → guarda
   GET  /api/senal?sala=XXXXXX&tipo=oferta                      → lee (404 si no hay)
   DELETE /api/senal?sala=XXXXXX                                 → borra las dos

   Sin cuentas ni sesiones: el código de seis letras ES la llave, y lo que se
   guarda caduca a los quince minutos. CORS abierto, porque DAWning se abre
   como archivo (origen «null») o desde localhost.

   Topes (auditoría, 14-dic-2026): 240 peticiones por minuto y por IP
   (Netlify contesta 429 a las de más; una conexión normal gasta unas 60 por
   minuto entre DAWning y el iPad, que salen por la misma IP de casa); sólo se
   guarda un SDP de verdad (`valeSdp`: «v=0…», o el JSON del iPad con su
   SDP dentro, sin caracteres de control y de menos de TOPE_SDP); y lo caducado se
   borra al leerlo.
   ============================================================================= */
import { getStore } from '@netlify/blobs';

const CADUCA_MS = 15 * 60 * 1000;
const TOPE_SDP = 20000;
const SALA = /^[A-Z2-9]{6}$/;
const TIPOS = new Set(['oferta', 'respuesta']);
/* Lo que se guarda: la oferta es un SDP («v=0…»); la respuesta, el JSON del
   iPad con su SDP dentro ({"v":2,"sdp":"v=0…",…}) o un SDP suelto. Texto sin
   caracteres de control salvo CR, LF y tabulador. */
const SIN_CONTROL = /^[^\x00-\x08\x0B\x0C\x0E-\x1F\x7F]*$/;
function valeSdp(tipo, t) {
  if (!SIN_CONTROL.test(t)) return false;
  if (t.startsWith('v=0')) return true;
  if (tipo !== 'respuesta' || t[0] !== '{') return false;
  try { const o = JSON.parse(t); return !!o && typeof o.sdp === 'string' && o.sdp.startsWith('v=0'); } catch (e) { return false; }
}

const cabeceras = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
};
const responder = (cuerpo, estado = 200) =>
  new Response(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    { status: estado, headers: { ...cabeceras, 'Content-Type': 'application/json; charset=utf-8' } });

export default async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabeceras });
  const store = getStore({ name: 'touchdawn-senal', consistency: 'strong' });
  const url = new URL(req.url);

  if (req.method === 'POST') {
    let m;
    try { m = JSON.parse(await req.text()); } catch (e) { return responder({ error: 'json' }, 400); }
    const sala = String(m.sala || '').toUpperCase();
    if (!m || !SALA.test(sala) || !TIPOS.has(m.tipo) || typeof m.sdp !== 'string' || m.sdp.length > TOPE_SDP || !valeSdp(m.tipo, m.sdp))
      return responder({ error: 'datos' }, 400);
    const n = Number.isFinite(+m.n) ? Math.max(0, Math.min(1e9, Math.floor(+m.n))) : 0;
    await store.setJSON(sala + '/' + m.tipo, { sdp: m.sdp, n, t: Date.now() });
    /* Una oferta nueva deja vieja la respuesta que hubiera. */
    if (m.tipo === 'oferta') await store.delete(sala + '/respuesta');
    return responder({ ok: true });
  }

  const sala = String(url.searchParams.get('sala') || '').toUpperCase();
  if (!SALA.test(sala)) return responder({ error: 'sala' }, 400);

  if (req.method === 'GET') {
    const tipo = url.searchParams.get('tipo');
    if (!TIPOS.has(tipo)) return responder({ error: 'tipo' }, 400);
    const v = await store.get(sala + '/' + tipo, { type: 'json' });
    if (v && !(Date.now() - v.t <= CADUCA_MS)) await store.delete(sala + '/' + tipo);   // caducado: fuera
    if (!v || !(Date.now() - v.t <= CADUCA_MS)) return responder({ error: 'nada' }, 404);
    return responder(v);
  }

  if (req.method === 'DELETE') {
    await store.delete(sala + '/oferta');
    await store.delete(sala + '/respuesta');
    return responder({ ok: true });
  }
  return responder({ error: 'metodo' }, 405);
};

export const config = {
  path: '/api/senal',
  /* Números escritos aquí: Netlify lee este objeto sin ejecutar el archivo. */
  rateLimit: { windowLimit: 240, windowSize: 60, aggregateBy: ['ip', 'domain'] }
};
