/* ============================ DATAMOD · la red ============================
   Pedir los datos, en el hilo principal. Un único servicio para todos los
   DataMod del proyecto: cada clave (fuente, lugar y modo) se pide UNA vez, y
   la serie se reparte a todos los que la usan, que la guardan en su
   instantánea. EN DIRECTO se vuelve a pedir cada `cada` segundos de la
   fuente; AL TEMPO, sólo si no hay serie o si se pulsa Actualizar.

   Todos los servicios se probaron desde una página web el 12-dic-2026:
   responden con `Access-Control-Allow-Origin` y sin clave. Si uno falla, el
   reintento espera cada vez el doble (de 30 s a 10 min) y mientras tanto
   suena la instantánea. Lo que sale de aquí son las direcciones de cada
   servicio y, en el tiempo (Open-Meteo), la latitud y la longitud del lugar
   elegido, que van en la dirección. No salen ni el nombre de la ciudad ni
   nada del usuario (corregido en la auditoría del 14-dic-2026).
   ========================================================================== */
(() => { // ── nombres propios (14-dic-2026): lo de esta parte que nadie más usa no es global; lo de abajo, sí ──
Object.assign(globalThis, { dmMseed, dmRejillaSismo, dmActualizar, dmArrancar });
const DM_ESPERA_MIN = 30, DM_ESPERA_MAX = 600;
const dmIso = s => new Date(s * 1000).toISOString().slice(0, 19);
async function dmJson(u) {
  const r = await fetch(u, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/* ---------------------------------------------------------- miniSEED
   Los sismógrafos sirven miniSEED: registros de 512 bytes con una cabecera
   fija de 48 y las muestras comprimidas en Steim. Se leen Steim 1 y 2 y los
   enteros y flotantes sin comprimir. Cada registro trae su constante de
   integración final (`xn`): si la última muestra descodificada no la iguala,
   el registro está mal leído, y se descarta en vez de meter un escalón. */
function dmSteim(dv, off, fin, nsamp, v2, le) {
  const out = new Float64Array(nsamp);
  let n = 0, x0 = 0, xn = 0, prev = 0, primero = true;
  const ext = (u, b) => (u << (32 - b)) >> (32 - b);
  for (let f = off; f + 64 <= fin && n < nsamp; f += 64) {
    const ctrl = dv.getUint32(f, le);
    for (let w = 1; w < 16 && n < nsamp; w++) {
      const c = (ctrl >>> (30 - 2 * w)) & 3, o = f + 4 * w;
      if (f === off && w === 1) { x0 = dv.getInt32(o, le); continue; }
      if (f === off && w === 2) { xn = dv.getInt32(o, le); continue; }
      if (!c) continue;
      const u = dv.getUint32(o, le);
      let d;
      if (c === 1) d = [ext(u >>> 24, 8), ext((u >>> 16) & 255, 8), ext((u >>> 8) & 255, 8), ext(u & 255, 8)];
      else if (!v2) d = c === 2 ? [ext(u >>> 16, 16), ext(u & 65535, 16)] : [u | 0];
      else {
        const dn = u >>> 30;
        if (c === 2) d = dn === 1 ? [ext(u & 0x3fffffff, 30)]
          : dn === 2 ? [ext((u >>> 15) & 0x7fff, 15), ext(u & 0x7fff, 15)]
          : [ext((u >>> 20) & 1023, 10), ext((u >>> 10) & 1023, 10), ext(u & 1023, 10)];
        else d = dn === 0 ? [24, 18, 12, 6, 0].map(s => ext((u >>> s) & 63, 6))
          : dn === 1 ? [25, 20, 15, 10, 5, 0].map(s => ext((u >>> s) & 31, 5))
          : [24, 20, 16, 12, 8, 4, 0].map(s => ext((u >>> s) & 15, 4));
      }
      for (let q = 0; q < d.length && n < nsamp; q++) {
        if (primero) { out[n++] = prev = x0; primero = false; }   // la primera diferencia es respecto al registro anterior
        else out[n++] = prev += d[q];
      }
    }
  }
  return { x: out.subarray(0, n), ok: n === nsamp && (n === 0 || prev === xn) };
}
function dmMseed(buf) {
  const dv = new DataView(buf), regs = [];
  let off = 0;
  while (off + 64 <= buf.byteLength) {
    const yb = dv.getUint16(off + 20, false);
    const le = !(yb >= 1900 && yb <= 2100);
    const year = dv.getUint16(off + 20, le), doy = dv.getUint16(off + 22, le);
    const t = Date.UTC(year, 0, 1) / 1000 + (doy - 1) * 86400 + dv.getUint8(off + 24) * 3600
      + dv.getUint8(off + 25) * 60 + dv.getUint8(off + 26) + dv.getUint16(off + 28, le) / 1e4;
    const ns = dv.getUint16(off + 30, le), fa = dv.getInt16(off + 32, le), mu = dv.getInt16(off + 34, le);
    const rate = fa > 0 ? (mu > 0 ? fa * mu : -fa / mu) : (mu > 0 ? -mu / fa : 1 / (fa * mu));
    const dat = dv.getUint16(off + 44, le);
    let bo = dv.getUint16(off + 46, le), enc = 11, len = 512, wle = le;
    while (bo && bo + 8 <= 4096 && off + bo + 8 <= buf.byteLength) {
      if (dv.getUint16(off + bo, le) === 1000) { enc = dv.getUint8(off + bo + 4); wle = dv.getUint8(off + bo + 5) === 0; len = 1 << dv.getUint8(off + bo + 6); break; }
      const sig = dv.getUint16(off + bo + 2, le); if (!sig || sig <= bo) break; bo = sig;
    }
    const fin = Math.min(buf.byteLength, off + len);
    let x = null, ok = true;
    if (enc === 10 || enc === 11) ({ x, ok } = dmSteim(dv, off + dat, fin, ns, enc === 11, wle));
    else if (enc === 3 || enc === 1 || enc === 4) {
      const tam = enc === 1 ? 2 : 4; x = new Float64Array(ns);
      for (let i = 0; i < ns && off + dat + (i + 1) * tam <= fin; i++)
        x[i] = enc === 1 ? dv.getInt16(off + dat + 2 * i, wle) : enc === 3 ? dv.getInt32(off + dat + 4 * i, wle) : dv.getFloat32(off + dat + 4 * i, wle);
    }
    if (x && ok && rate > 0) regs.push({ t, rate, x });
    off += len;
  }
  return regs;
}
/* Los registros, a una rejilla regular. Un hueco se rellena con la última
   muestra: un cero en medio de una onda con continua sería un golpe. */
function dmRejillaSismo(regs) {
  if (!regs.length) return null;
  regs.sort((a, b) => a.t - b.t);
  const sr = regs[0].rate, t0 = regs[0].t;
  const ult = regs[regs.length - 1], n = Math.round((ult.t - t0) * sr) + ult.x.length;
  if (!(n > 0) || n > 4e6) return null;
  const a = new Float32Array(n), puesto = new Uint8Array(n);
  regs.forEach(r => {
    const i0 = Math.round((r.t - t0) * sr);
    for (let i = 0; i < r.x.length; i++) { const j = i0 + i; if (j >= 0 && j < n) { a[j] = r.x[i]; puesto[j] = 1; } }
  });
  for (let i = 1; i < n; i++) if (!puesto[i]) a[i] = a[i - 1];
  return { t0, dt: 1 / sr, raw: a };
}

/* ---------------------------------------------------------- las fuentes
   Cada una devuelve una serie (`S`) con lo que guarda la instantánea en
   `base`. `prev` es la serie anterior de la misma clave, para EN DIRECTO:
   el sismógrafo añade lo nuevo en vez de pedirlo todo. */
const DM_PEDIR = {
  async sismo(L, modo, prev) {
    const [, host, net, sta, loc, cha] = L, ahora = Date.now() / 1000;
    /* Los datos llegan con unos minutos de retraso: se pide hasta hace dos. */
    const fin = ahora - 120;
    let ini = fin - (modo ? 300 : 900);
    const sigue = prev && prev.v && prev.v.raw && fin - prev.t1 < 1800;
    if (sigue) ini = prev.t1 - 5;
    const u = host + '/fdsnws/dataselect/1/query?net=' + net + '&sta=' + sta + (loc ? '&loc=' + loc : '') + '&cha=' + cha
      + '&starttime=' + dmIso(ini) + '&endtime=' + dmIso(fin);
    const r = await fetch(u, { cache: 'no-store' });
    if (r.status === 204) { if (sigue) return prev; throw new Error('sin datos'); }
    if (!r.ok) throw new Error('HTTP ' + r.status);
    let regs = dmMseed(await r.arrayBuffer());
    if (sigue) {
      /* Lo de antes como un registro más: la rejilla los junta. */
      regs = [{ t: prev.t0, rate: 1 / prev.dt, x: prev.v.raw }].concat(regs.filter(q => Math.abs(q.rate * prev.dt - 1) < 1e-6));
    }
    const g = dmRejillaSismo(regs);
    if (!g) throw new Error('sin datos');
    let raw = g.raw, t0 = g.t0;
    const tope = modo ? Math.round(1200 / g.dt) : raw.length;          // en directo, veinte minutos
    if (raw.length > Math.min(tope, DM_SNAP_MAX)) { const q = raw.length - Math.min(tope, DM_SNAP_MAX); raw = raw.slice(q); t0 += q * g.dt; }
    return { t0, dt: g.dt, t1: t0 + (raw.length - 1) * g.dt, v: { raw }, base: ['raw'] };
  },
  async sat(L) {
    const j = await dmJson('https://celestrak.org/NORAD/elements/gp.php?CATNR=' + L[1] + '&FORMAT=json');
    if (!Array.isArray(j) || !j[0]) throw new Error('sin datos');
    const ahora = Math.floor(Date.now() / 1000);
    /* Un día desde que se pide: AL TEMPO, el Tramo es una fracción de ese día. */
    return { el: dmElementos(j[0]), t0: ahora, t1: ahora + 86400, dt: 0 };
  },
  async tierra(L) {
    const ahora = Math.floor(Date.now() / 1000), t0 = ahora - 7 * 86400, b = L[2];
    /* EMSC y no USGS: en Europa y el Mediterráneo recoge los pequeños, que el
       de USGS no trae (medido: ni uno en la Península en una semana). */
    const u = 'https://www.seismicportal.eu/fdsnws/event/1/query?format=json&orderby=time-asc&limit=4000'
      + '&starttime=' + dmIso(t0) + '&minmagnitude=' + L[1]
      + (b ? '&minlatitude=' + b[0] + '&maxlatitude=' + b[1] + '&minlongitude=' + b[2] + '&maxlongitude=' + b[3] : '');
    const j = await dmJson(u);
    const ev = (j.features || []).map(f => {
      const q = f.properties || {};
      return [Date.parse(q.time) / 1000, +q.mag || 0, +q.depth || 0, +q.lat || 0, +q.lon || 0];
    }).filter(e => e[0] === e[0]).sort((a, c) => a[0] - c[0]);
    return { t0, t1: ahora, dt: 60, ev };
  },
  async mar(L) {
    const vs = DM_FUENTES[3].vars.map(v => v.k);
    const j = await dmJson('https://marine-api.open-meteo.com/v1/marine?latitude=' + L[1] + '&longitude=' + L[2]
      + '&hourly=' + vs.join(',') + '&past_days=7&forecast_days=7&timeformat=unixtime');
    const h = j.hourly; if (!h || !h.time || h.time.length < 2) throw new Error('sin datos');
    const v = {}, base = [];
    vs.forEach(k => {
      const src = h[k]; if (!src) return;
      const a = new Float32Array(h.time.length);
      let ant = null;
      for (let i = 0; i < a.length; i++) { const x = src[i]; if (x != null) ant = x; a[i] = ant != null ? ant : 0; }
      /* Lo que empieza vacío toma el primer valor que haya. */
      const pri = src.find(x => x != null);
      for (let i = 0; i < a.length && src[i] == null; i++) a[i] = pri != null ? pri : 0;
      v[k] = a; base.push(k);
    });
    if (!v.wave_height || !dmHayAlgo(h.wave_height)) throw new Error('sin datos');
    return { t0: h.time[0], dt: h.time[1] - h.time[0], t1: h.time[h.time.length - 1], v, base };
  },
  async sol() {
    const [w, m, k, x] = await Promise.all([
      dmJson('https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json'),
      dmJson('https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json'),
      dmJson('https://services.swpc.noaa.gov/json/planetary_k_index_1m.json').catch(() => []),
      dmJson('https://services.swpc.noaa.gov/json/goes/primary/xrays-1-day.json').catch(() => [])]);
    const tt = s => Math.floor(Date.parse(s + (/Z$/.test(s) ? '' : 'Z')) / 60000) * 60;
    /* De las dos sondas que mandan a la vez, la que está ACTIVA. */
    const ws = w.filter(e => e.active), ms = m.filter(e => e.active);
    if (!ws.length) throw new Error('sin datos');
    let t0 = Infinity, t1 = -Infinity;
    ws.forEach(e => { const t = tt(e.time_tag); if (t < t0) t0 = t; if (t > t1) t1 = t; });
    const n = Math.round((t1 - t0) / 60) + 1, ks = ['vel', 'dens', 'temp', 'bz', 'bt', 'kp', 'rx'];
    const v = {}; ks.forEach(q => { v[q] = new Float32Array(n).fill(NaN); });
    const pon = (q, t, x) => { const i = Math.round((t - t0) / 60); if (i >= 0 && i < n && x != null && x === x) v[q][i] = x; };
    ws.forEach(e => { const t = tt(e.time_tag); pon('vel', t, e.proton_speed); pon('dens', t, e.proton_density); pon('temp', t, e.proton_temperature); });
    ms.forEach(e => { const t = tt(e.time_tag); pon('bz', t, e.bz_gsm); pon('bt', t, e.bt); });
    k.forEach(e => pon('kp', tt(e.time_tag), e.estimated_kp));
    x.filter(e => e.energy === '0.1-0.8nm').forEach(e => pon('rx', tt(e.time_tag), e.flux));
    /* Los huecos, con el valor de antes; el principio, con el primero que haya. */
    ks.forEach(q => {
      const a = v[q]; let ant = NaN;
      for (let i = 0; i < n; i++) { if (a[i] === a[i]) ant = a[i]; else a[i] = ant; }
      let pri = NaN; for (let i = 0; i < n; i++) if (a[i] === a[i]) { pri = a[i]; break; }
      for (let i = 0; i < n && !(a[i] === a[i]); i++) a[i] = pri === pri ? pri : 0;
    });
    return { t0, dt: 60, t1, v, base: ks };
  },
  async tiempo(L) {
    /* Lo que el servicio da cada cuarto de hora, en esa rejilla; lo que da
       por horas —presión, nubes y el aire—, interpolado en ella. */
    const q15 = ['temperature_2m', 'wind_speed_10m', 'wind_gusts_10m', 'precipitation', 'relative_humidity_2m', 'shortwave_radiation', 'wind_direction_10m'];
    const qh = ['pressure_msl', 'cloud_cover'];
    const qa = ['uv_index', 'european_aqi', 'pm2_5', 'pm10', 'nitrogen_dioxide', 'ozone'];
    const pos = '?latitude=' + L[1] + '&longitude=' + L[2] + '&past_days=7&forecast_days=2&timeformat=unixtime';
    const [m, a] = await Promise.all([
      dmJson('https://api.open-meteo.com/v1/forecast' + pos + '&minutely_15=' + q15.join(',') + '&hourly=' + qh.join(',')),
      dmJson('https://air-quality-api.open-meteo.com/v1/air-quality' + pos + '&hourly=' + qa.join(',')).catch(() => ({}))]);
    const r = m.minutely_15;
    if (!r || !r.time || r.time.length < 2) throw new Error('sin datos');
    const tt = r.time, n = tt.length, t0 = tt[0], dt = tt[1] - tt[0];
    const v = {}, base = [];
    /* Un hueco toma el valor de antes; el principio, el primero que haya. */
    const llenar = a => {
      let ant = NaN;
      for (let i = 0; i < a.length; i++) { if (a[i] === a[i]) ant = a[i]; else a[i] = ant; }
      let pri = NaN; for (let i = 0; i < a.length; i++) if (a[i] === a[i]) { pri = a[i]; break; }
      for (let i = 0; i < a.length && !(a[i] === a[i]); i++) a[i] = pri === pri ? pri : 0;
      return a;
    };
    q15.forEach(k => { const src = r[k]; if (!src) return; v[k] = llenar(Float32Array.from(src, x => x == null ? NaN : x)); base.push(k); });
    const deHoras = (h, ks) => {
      if (!h || !h.time) return;
      ks.forEach(k => {
        const src = h[k]; if (!src) return;
        const out = new Float32Array(n).fill(NaN);
        for (let i = 0, j = 0; i < n; i++) {
          const t = t0 + i * dt;
          while (j < h.time.length - 2 && h.time[j + 1] <= t) j++;
          const x0 = src[j], x1 = src[j + 1], f = (t - h.time[j]) / (h.time[j + 1] - h.time[j]);
          if (x0 != null && x1 != null && f >= 0 && f <= 1) out[i] = x0 + (x1 - x0) * f;
          else if (x0 != null && f >= 0 && f < 1) out[i] = x0;
        }
        v[k] = llenar(out); base.push(k);
      });
    };
    deHoras(m.hourly, qh); deHoras(a.hourly, qa);
    return { t0, dt, t1: t0 + (n - 1) * dt, v, base };
  },
  async marea(L) {
    const B = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?application=web&units=metric&time_zone=gmt&format=json&range=72&station=' + L[1];
    const [w, p, vi] = await Promise.all([
      dmJson(B + '&product=water_level&datum=MLLW'),
      dmJson(B + '&product=predictions&datum=MLLW&interval=6').catch(() => ({})),
      dmJson(B + '&product=wind').catch(() => ({}))]);
    const tt = s => Date.parse(s.replace(' ', 'T') + 'Z') / 1000;
    const d = (w.data || []).filter(e => e.v !== '' && e.v != null);
    if (d.length < 2) throw new Error('sin datos');
    const t0 = tt(d[0].t), t1 = tt(d[d.length - 1].t), dt = 360, n = Math.round((t1 - t0) / dt) + 1;
    const v = {}; ['nivel', 'astro', 'viento', 'rachas'].forEach(k => { v[k] = new Float32Array(n).fill(NaN); });
    const pon = (k, s, x) => { const i = Math.round((tt(s) - t0) / dt); if (i >= 0 && i < n && x !== '' && x != null && +x === +x) v[k][i] = +x; };
    d.forEach(e => pon('nivel', e.t, e.v));
    (p.predictions || []).forEach(e => pon('astro', e.t, e.v));
    (vi.data || []).forEach(e => { pon('viento', e.t, e.s); pon('rachas', e.t, e.g); });
    Object.keys(v).forEach(k => {
      const a = v[k]; let ant = NaN;
      for (let i = 0; i < n; i++) { if (a[i] === a[i]) ant = a[i]; else a[i] = ant; }
      let pri = NaN; for (let i = 0; i < n; i++) if (a[i] === a[i]) { pri = a[i]; break; }
      for (let i = 0; i < n && !(a[i] === a[i]); i++) a[i] = pri === pri ? pri : 0;
    });
    return { t0, dt, t1, v, base: ['nivel', 'astro', 'viento', 'rachas'] };
  },
  async wiki(L, modo, prev) {
    const ahora = Date.now() / 1000;
    /* EN DIRECTO, lo que ya llegó por el flujo sigue: se completa con lo que
       vaya llegando (DATAMOD · Wikipedia en directo). */
    if (modo && prev && prev.ev && ahora - prev.t1 < 600) return Object.assign({}, prev, { t1: ahora });
    let ev = [];
    if (L[1]) {
      /* Las últimas mil ediciones del proyecto, en dos páginas. */
      let cont = '';
      for (let pg = 0; pg < 2; pg++) {
        const j = await dmJson('https://' + L[1] + '/w/api.php?action=query&list=recentchanges&rcprop=timestamp|sizes|flags&rctype=edit|new&rclimit=500&format=json&origin=*' + cont);
        ((j.query || {}).recentchanges || []).forEach(c => ev.push([Date.parse(c.timestamp) / 1000, (c.newlen || 0) - (c.oldlen || 0), c.type === 'new' ? 1 : 0, 'bot' in c ? 1 : 0]));
        if (!j.continue || !j.continue.rccontinue) break;
        cont = '&rccontinue=' + encodeURIComponent(j.continue.rccontinue);
      }
    } else {
      /* Todas las wikis: no hay historia común; se escuchan veinte segundos
         del flujo. */
      ev = await dmWikiEscuchar(null, 20000);
    }
    ev = ev.filter(e => e[0] === e[0]).sort((a, b) => a[0] - b[0]);
    if (!ev.length) throw new Error('sin datos');
    return { t0: ev[0][0], t1: modo ? ahora : ev[ev.length - 1][0], dt: 5, ev };
  },
  planetas(L) {
    /* Sin red: dos meses a cada lado de hoy. Cuatro lunas, y el retroceso de
       Mercurio casi siempre dentro; más, y la Elevación —un día por vuelta—
       pasaría tan deprisa que no se oiría la forma. */
    const ahora = Math.floor(Date.now() / 1000);
    return Promise.resolve({ el: { pl: L[1] }, t0: ahora - 60 * 86400, t1: ahora + 60 * 86400, dt: 0 });
  }
};
function dmHayAlgo(a) { return Array.isArray(a) && a.some(x => x != null); }

/* ---------------------------------------------------------- el servicio */
function dmTodos() {
  const out = [];
  if (typeof E === 'undefined' || !E || !E.autoCanales) return out;
  E.autoCanales().forEach(c => devsDe(c, 'audio').forEach(d => { if (d.type === 'datamod') out.push(d); }));
  return out;
}
/* Pide la serie de la clave de `dev`. `forzar`: Actualizar, o un cambio de
   fuente o de lugar. Devuelve la promesa de la petición en curso si ya hay
   una. */
function dmActualizar(dev, forzar) {
  const p = dev.params, cl = dmClave(p);
  if (DM.pend.has(cl)) return DM.pend.get(cl);
  const st = DM.estado.get(cl) || {};
  if (!forzar && st.espera && Date.now() < st.espera) return Promise.resolve(null);
  const F = dmFuente(p), L = dmLugar(p), modo = Math.round(+p.modo || 0);
  const prev = DM.cache.get(cl) || dmSerie(dev);
  DM.estado.set(cl, Object.assign({}, st, { e: 'pidiendo' }));
  const pr = DM_PEDIR[F.id](L, modo, prev).then(S => {
    S.f = DM_FUENTES.indexOf(F); S.l = Math.round(+p.lugar || 0); S.m = modo;
    /* EL RETRASO de EN DIRECTO se fija la primera vez y no se mueve: si
       cambiara con cada petición, el cabezal saltaría. */
    if (modo) {
      if (!DM.lag.has(cl) || S.el) DM.lag.set(cl, S.el ? 0 : Math.max(0, Date.now() / 1000 - S.t1) + (F.id === 'sismo' ? 30 : F.id === 'wiki' ? 5 : 0));
      S.lag = DM.lag.get(cl);
    }
    dmDerivar(S);
    DM.cache.set(cl, S);
    DM.estado.set(cl, { e: 'ok', ms: Date.now(), fallos: 0 });
    const txt = dmCodificar(S);
    dmTodos().forEach(d => { if (dmClave(d.params) === cl) { d.params.dms = txt; DM.porDev.set(d.id, { txt, S }); } });
    return S;
  }).catch(err => {
    const f = (st.fallos || 0) + 1;
    const espera = Math.min(DM_ESPERA_MAX, DM_ESPERA_MIN * Math.pow(2, f - 1));
    DM.estado.set(cl, { e: 'error', msg: String(err && err.message || err), ms: st.ms, fallos: f, espera: Date.now() + espera * 1000 });
    return null;
  }).finally(() => { DM.pend.delete(cl); });
  DM.pend.set(cl, pr);
  return pr;
}
/* Cada cinco segundos: lo que toca pedir, y los flujos de Wikipedia que
   tienen que estar abiertos. Arranca con el primer DataMod y se para solo cuando no
   queda ninguno. */
function dmArrancar() {
  if (DM.reloj) return;
  DM.reloj = setInterval(dmTic, 5000);
  setTimeout(dmTic, 50);
}
function dmTic() {
  const devs = dmTodos().filter(d => d.on !== false);
  if (!devs.length) { clearInterval(DM.reloj); DM.reloj = null; dmSseCerrar(new Set()); return; }
  const vistas = new Set(), sse = new Set();
  devs.forEach(d => {
    const p = d.params, cl = dmClave(p);
    if (vistas.has(cl)) return; vistas.add(cl);
    const F = dmFuente(p), st = DM.estado.get(cl) || {}, modo = Math.round(+p.modo || 0);
    const tiene = DM.cache.has(cl) || !!dmSerie(d);
    if (!tiene || (modo && (!st.ms || Date.now() - st.ms >= F.cada * 1000) && (!st.espera || Date.now() >= st.espera)))
      dmActualizar(d);
    if (modo && F.id === 'wiki') sse.add(cl);
  });
  dmSseCerrar(sse);
  sse.forEach(k => dmSseAbrir(k));
}

/* ---------------------------------------------------------- Wikipedia en directo
   El flujo público de cambios de Wikimedia (todas las wikis, unas treinta
   ediciones por segundo), filtrado aquí por dominio. Una conexión por clave;
   cada edición se añade a la serie y la rejilla se rehace una vez por
   segundo como mucho. */
const DM_WIKI_SSE = 'https://stream.wikimedia.org/v2/stream/recentchange';
const dmWikiEd = (m, dom) => {
  if (!m || (m.type !== 'edit' && m.type !== 'new')) return null;
  if (dom && m.server_name !== dom) return null;
  const l = m.length || {};
  return [(m.timestamp || Date.now() / 1000), (l.new || 0) - (l.old || 0), m.type === 'new' ? 1 : 0, m.bot ? 1 : 0];
};
function dmWikiEscuchar(dom, ms) {
  return new Promise((res, rej) => {
    const ev = [];
    let es;
    try { es = new EventSource(DM_WIKI_SSE); } catch (e) { rej(e); return; }
    es.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } const d = dmWikiEd(m, dom); if (d) ev.push(d); };
    setTimeout(() => { es.close(); ev.length ? res(ev) : rej(new Error('sin datos')); }, ms);
  });
}
function dmSseAbrir(cl) {
  if (DM.ws.has('sse|' + cl)) return;
  const [f, l] = cl.split('|').map(Number), dom = (DM_FUENTES[f].lugares[l] || [])[1] || null;
  const o = { es: null, der: 0 };
  DM.ws.set('sse|' + cl, o);
  try {
    o.es = new EventSource(DM_WIKI_SSE);
    o.es.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      const d = dmWikiEd(m, dom), S = DM.cache.get(cl);
      if (!d || !S || !S.ev) return;
      S.ev.push(d);
      if (S.ev.length > 40000) S.ev.splice(0, S.ev.length - 30000);
      const ahora = Date.now();
      if (ahora - o.der > 1000) {
        o.der = ahora;
        S.t1 = ahora / 1000; S.t0 = Math.max(S.t0, S.ev[0][0]);
        dmDerivar(S); S._rangos = null; S._cruces = null;
      }
    };
  } catch (e) { DM.ws.delete('sse|' + cl); }
}
function dmSseCerrar(quedan) {
  DM.ws.forEach((o, k) => { if (k.startsWith('sse|') && !quedan.has(k.slice(4))) { try { o.es && o.es.close(); } catch (e) { globalThis.calla?.(e) } DM.ws.delete(k); } });
}


})(); // ── fin de los nombres propios
