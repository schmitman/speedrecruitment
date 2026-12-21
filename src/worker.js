// Startup the Match: sirve el sitio estático y recibe las inscripciones de /proximo-evento.
// Escribe en la base de Airtable "Startup the Match" con el secreto AIRTABLE_TOKEN.
const BASE = 'appnrAX2Hky3e5yRP';
const T_CAND = 'tblKvf9Yueg47HXE5';
const T_EMP = 'tblqnxD92YwCqYV5N';
const SKILLS_BASE = ["JavaScript","TypeScript","React","Next.js","Angular","Node.js","Python","Java","C#",".NET","Go","SQL","PostgreSQL","MongoDB","AWS","Google Cloud","Azure","Docker","Kubernetes","LLMs","RAG","Agentes de IA","Análisis de datos","Power BI","Figma","UX research","Product management","Scrum","Ventas B2B","Growth"];
const ORIGINS = /^https:\/\/((www\.)?speedrecruitment\.events|[a-z0-9-]+-speedrecruitment\.mara-649\.workers\.dev)$/;

const s = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((x) => s(x, 80)).filter(Boolean);
const pick = (v, allowed) => (allowed.includes(v) ? v : undefined);
const email = (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s(v)) ? s(v).toLowerCase() : '');
const url = (v) => (/^https?:\/\/\S+$/i.test(s(v)) ? s(v) : '');
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)));
const json = (body, status = 200, origin = '') => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...(origin ? { 'access-control-allow-origin': origin } : {}) } });

const AREAS = ['Ingeniería','Data','Producto','Diseño','QA','Infraestructura','Marketing','Comercial','Otra'];
const SEN = ['Trainee','Junior','Semi senior','Senior','Lead / Staff','Manager o más'];
const ING = ['Básico (A1-A2)','Intermedio (B1)','Intermedio alto (B2)','Avanzado (C1)','Bilingüe o nativo (C2)'];
const ZONA = ['CABA','GBA','Otra provincia','Otro país'];
const PROV = ['Buenos Aires (interior)','Catamarca','Chaco','Chubut','Córdoba','Corrientes','Entre Ríos','Formosa','Jujuy','La Pampa','La Rioja','Mendoza','Misiones','Neuquén','Río Negro','Salta','San Juan','San Luis','Santa Cruz','Santa Fe','Santiago del Estero','Tierra del Fuego','Tucumán'];
const sinTilde = (v) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Provincia: si coincide con una de la lista usa esa; si no, la manda tal cual y Airtable la suma como opción nueva.
const provincia = (v) => { const t = s(v, 60).replace(/\s+/g, ' '); if (!t) return undefined; const hit = PROV.find((p) => sinTilde(p) === sinTilde(t) || (sinTilde(t) === 'buenos aires' && p.startsWith('Buenos Aires'))); return hit || t.charAt(0).toUpperCase() + t.slice(1); };
const MOD = ['Remoto','Híbrido','Presencial'];
const BUSQ = ['Busco activamente','Tengo trabajo, pero escucho propuestas','Solo quiero conocer startups'];
const FUE = ['Sí, fui','Me anoté pero no pude ir','No, es la primera vez'];
const COMO = ['LinkedIn','Me lo pasó alguien','Startups Argentina','Bondy','Una de las empresas','Otro'];
const TAM = ['1 a 10','11 a 50','51 a 200','Más de 200'];
const FUE_E = ['Sí, con mesa','Sí, como partner','No'];

function candidato(d) {
  const e = email(d.email);
  if (!e || !s(d.nombre) || !s(d.apellido) || !d.consentimiento) return null;
  const elegidas = list(d.skills);
  const enBase = elegidas.filter((x) => SKILLS_BASE.includes(x));
  const otras = [...new Set([...elegidas.filter((x) => !SKILLS_BASE.includes(x)), ...list(d.skills_nuevas)])].slice(0, 8);
  const ingles = ING.find((x) => s(d.ingles).startsWith(x));
  return clean({
    'Email': e, 'Nombre': s(d.nombre, 80), 'Apellido': s(d.apellido, 80), 'WhatsApp': s(d.telefono, 40), 'LinkedIn': url(d.linkedin),
    'Área': list(d.area).filter((x) => AREAS.includes(x)), 'Seniority': pick(s(d.seniority), SEN),
    'Años de experiencia': Number.isFinite(+d.anios_experiencia) && s(String(d.anios_experiencia)) !== '' ? Math.max(0, Math.min(60, Math.round(+d.anios_experiencia))) : undefined,
    'Skills': enBase.slice(0, 8), 'Skills nuevas': otras.join(', '), 'Nivel de inglés': ingles,
    'Dónde vive': pick(s(d.zona), ZONA), 'Provincia': s(d.zona) === 'Otra provincia' ? provincia(d.provincia) : undefined, 'Modalidad': list(d.modalidad).filter((x) => MOD.includes(x)),
    'Estado de búsqueda': pick(s(d.estado_busqueda), BUSQ), 'Startups que quiere ver': s(d.startups_deseadas, 500),
    'Fue el 15/12': pick(s(d.fue_edicion_1), FUE), 'Cómo se enteró': pick(s(d.como_se_entero), COMO),
    'Consentimiento': true, 'Inscripción': new Date().toISOString(),
  });
}

function empresa(d) {
  const e = email(d.email);
  if (!e || !s(d.empresa) || !s(d.contacto)) return null;
  return clean({
    'Empresa': s(d.empresa, 120), 'Sitio web': url(d.web), 'Contacto': s(d.contacto, 120), 'Cargo': s(d.cargo, 120), 'Email': e,
    'WhatsApp': s(d.telefono, 40), 'Personas en la empresa': pick(s(d.tamanio), TAM),
    'Búsquedas abiertas': Number.isFinite(+d.busquedas_abiertas) && s(String(d.busquedas_abiertas)) !== '' ? Math.max(0, Math.min(500, Math.round(+d.busquedas_abiertas))) : undefined,
    'Perfiles que buscan': s(d.perfiles, 2000), 'Modalidad': list(d.modalidad).filter((x) => MOD.includes(x)),
    'Estuvo el 15/12': pick(s(d.fue_edicion_1), FUE_E), 'Comentarios': s(d.comentarios, 2000), 'Estado': 'Nueva', 'Inscripción': new Date().toISOString(),
  });
}

async function inscripcion(request, env) {
  const origin = request.headers.get('origin') || '';
  if (!ORIGINS.test(origin)) return json({ ok: false, error: 'origen' }, 403);
  if (!env.AIRTABLE_TOKEN) return json({ ok: false, error: 'sin_token' }, 503, origin);
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'formato' }, 400, origin); }
  if (s(d.sitio_web_extra)) return json({ ok: true }, 200, origin); // trampa para bots
  const isCand = d.tipo === 'candidato';
  const fields = isCand ? candidato(d) : d.tipo === 'empresa' ? empresa(d) : null;
  if (!fields) return json({ ok: false, error: 'datos' }, 400, origin);
  const r = await fetch(`https://api.airtable.com/v0/${BASE}/${isCand ? T_CAND : T_EMP}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.AIRTABLE_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ records: [{ fields }], typecast: true }),
  });
  if (!r.ok) { console.log('airtable', r.status, await r.text()); return json({ ok: false, error: 'airtable' }, 502, origin); }
  return json({ ok: true }, 200, origin);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/inscripcion') {
      if (request.method === 'POST') return inscripcion(request, env);
      return new Response('Method Not Allowed', { status: 405 });
    }
    return env.ASSETS.fetch(request);
  },
};
