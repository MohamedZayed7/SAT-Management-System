// Reads how many points public Google Forms are worth, so the homework max score fills itself in.
// GET /api/form-points?u=<form link> <form link>  (separated by spaces)  →  { "<form link>": {points:13} | {points:null, why:"..."} }
// Google blocks browsers from reading forms directly, so this small Vercel function does it.
// It only ever opens Google Forms pages, sends no data about the site or its users, and stores nothing.
const MAX_LINKS = 40, MAX_HOPS = 4, TIMEOUT = 7000;

function formUrl(raw) {
  let u; try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.port || u.username || u.password) return null;
  if (u.hostname === 'forms.gle') return /^\/[\w-]+$/.test(u.pathname) ? u.href : null;
  const m = u.hostname === 'docs.google.com' && u.pathname.match(/^\/forms\/(?:u\/\d+\/)?d\/((?:e\/)?[\w-]+)(?:\/|$)/);
  return m ? `https://docs.google.com/forms/d/${m[1]}/viewform?hl=en` : null;
}

function parse(html) {
  const m = html.match(/FB_PUBLIC_LOAD_DATA_\s*=\s*(\[[\s\S]*?\])\s*;\s*<\/script>/);
  let items; try { items = JSON.parse(m[1])[1][1] || []; } catch { return { points: null, why: 'unreadable' }; }
  // item[3] is the type: 8 = new page, 6/11/12 = text, picture, video
  if (items.some(i => i[3] === 8)) return { points: null, why: 'pages' }; // only page 1 is visible to us
  const questions = items.filter(i => ![6, 8, 11, 12].includes(i[3])).length;
  const labels = [...html.matchAll(/>\s*(\d+)\s+points?\s*</gi)].map(x => +x[1]);
  if (!labels.length) return { points: null, why: 'no_points' };
  if (labels.length > questions) return { points: null, why: 'unreadable' }; // never guess
  const points = labels.reduce((a, b) => a + b, 0);
  return points > 0 ? { points } : { points: null, why: 'no_points' };
}

async function read(raw) {
  let url = formUrl(raw);
  if (!url) return { points: null, why: 'not_a_form' };
  try {
    const signal = AbortSignal.timeout(TIMEOUT);
    for (let i = 0; i <= MAX_HOPS; i++) {
      const r = await fetch(url, { redirect: 'manual', signal, headers: { 'Accept-Language': 'en' } });
      if (r.status >= 300 && r.status < 400) {
        url = formUrl(new URL(r.headers.get('location') || '', url).href);
        if (!url) return { points: null, why: 'private' }; // sent to a sign-in page
        continue;
      }
      if (!r.ok) return { points: null, why: r.status === 429 || r.status >= 500 ? 'busy' : 'private' };
      return parse(await r.text());
    }
    return { points: null, why: 'unreadable' };
  } catch { return { points: null, why: 'busy' }; }
}

module.exports = async (req, res) => {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  const links = [...new Set((new URL(req.url, 'http://x').searchParams.get('u') || '').split(/\s+/).filter(Boolean))].slice(0, MAX_LINKS);
  const out = {}, queue = links.slice();
  await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) { const l = queue.shift(); out[l] = await read(l); } }));
  const busy = Object.values(out).some(o => o.why === 'busy');
  res.setHeader('Cache-Control', busy ? 'no-store' : 'public, max-age=0, s-maxage=120');
  return res.status(200).json(out);
};
module.exports._parse = parse; module.exports._formUrl = formUrl;
