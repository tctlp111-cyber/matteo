/* Matteo-Helfer: holt Beschreibung, Titelbild und Video eines TikTok- oder Instagram-Beitrags
   und lädt das Video direkt zu Google Gemini hoch, damit die KI es ansehen kann.
   Läuft als Cloudflare Worker (Gratis-Tarif). Speichert nichts.

   Optional (zum Teilen der App): In Cloudflare unter Einstellungen → Variablen und Geheimnisse zwei Geheimnisse anlegen:
     GEMINI_KEY   = dein Gemini-Schlüssel – dann brauchen eingeladene Personen keinen eigenen
     ZUGANGSCODE  = ein Wort deiner Wahl – nur wer es kennt (über deinen Einladungslink), darf den Helfer nutzen
   Ohne GEMINI_KEY schickt die App ihren eigenen Schlüssel im Header x-goog-api-key mit. */

const VERSION = '2';
const GB = 'https://generativelanguage.googleapis.com';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ORIGINS = [/^https:\/\/tctlp111-cyber\.github\.io$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const MAX_VIDEO = 80 * 1024 * 1024;

export default {
  async fetch(req, env) {
    env = env || {};
    const origin = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGINS.some(r => r.test(origin)) ? origin : 'https://tctlp111-cyber.github.io',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, x-goog-api-key, x-matteo-code, X-Goog-Upload-Protocol, X-Goog-Upload-Command, X-Goog-Upload-Header-Content-Length, X-Goog-Upload-Header-Content-Type',
      'Access-Control-Expose-Headers': 'x-goog-upload-url, x-goog-upload-status',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const out = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
    const u = new URL(req.url);
    const shared = !!env.GEMINI_KEY, needCode = !!env.ZUGANGSCODE;
    const codeOk = !needCode || (req.headers.get('x-matteo-code') || u.searchParams.get('code') || '') === String(env.ZUGANGSCODE);
    if (u.pathname === '/' || u.pathname === '/ping') return out({ ok: true, name: 'matteo-helfer', version: VERSION, ai: shared, code: needCode });
    if (origin && !ORIGINS.some(r => r.test(origin))) return out({ ok: false, error: 'Nicht erlaubt' }, 403);
    if (u.pathname === '/check') return out({ ok: codeOk, ai: shared && codeOk, error: codeOk ? '' : 'Zugangscode stimmt nicht' }, codeOk ? 200 : 401);

    /* shared AI: pass Gemini requests through with the owner's key (only a few safe paths) */
    if (u.pathname.startsWith('/gemini/')) {
      if (!shared) return out({ error: { message: 'Für diesen Helfer ist keine gemeinsame KI eingerichtet.' } }, 403);
      if (!codeOk) return out({ error: { message: 'Zugangscode fehlt oder stimmt nicht – bitte den Einladungslink noch einmal öffnen.' } }, 401);
      const path = u.pathname.slice('/gemini'.length);
      const okPath = /^\/v1beta\/models$/.test(path) || /^\/v1beta\/models\/[\w.\-]+:generateContent$/.test(path) || /^\/upload\/v1beta\/files$/.test(path) || /^\/v1beta\/files\/[\w\-]+$/.test(path);
      if (!okPath) return out({ error: { message: 'Nicht erlaubt' } }, 403);
      const h = new Headers();
      for (const k of ['content-type', 'x-goog-upload-protocol', 'x-goog-upload-command', 'x-goog-upload-header-content-length', 'x-goog-upload-header-content-type']) { const v = req.headers.get(k); if (v) h.set(k, v); }
      h.set('x-goog-api-key', env.GEMINI_KEY);
      const q = new URLSearchParams(u.search); q.delete('code'); q.delete('key');
      const r = await fetch(GB + path + (q.toString() ? '?' + q : ''), { method: req.method, headers: h, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : req.body });
      const rh = new Headers(cors);
      for (const k of ['content-type', 'x-goog-upload-url', 'x-goog-upload-status']) { const v = r.headers.get(k); if (v) rh.set(k, v); }
      rh.set('Cache-Control', 'no-store');
      return new Response(r.body, { status: r.status, headers: rh });
    }

    if (u.pathname !== '/media') return out({ ok: false, error: 'Unbekannte Adresse' }, 404);

    let body = {};
    try { body = req.method === 'POST' ? await req.json() : { url: u.searchParams.get('url') }; } catch (e) { }
    const link = String(body.url || '').trim();
    const key = req.headers.get('x-goog-api-key') || (shared && codeOk ? env.GEMINI_KEY : '');
    if (needCode && !codeOk && !req.headers.get('x-goog-api-key')) return out({ ok: false, error: 'Zugangscode fehlt oder stimmt nicht – bitte den Einladungslink noch einmal öffnen.' }, 401);
    const log = [];
    if (!/^https:\/\//i.test(link)) return out({ ok: false, error: 'Kein gültiger Link' }, 400);
    let host = '';
    try { host = new URL(link).hostname.replace(/^www\./, ''); } catch (e) { }
    try {
      let m = null;
      if (/(^|\.)tiktok\.com$/i.test(host)) m = await tiktok(link, log);
      else if (/(^|\.)instagram\.com$/i.test(host) || host === 'instagr.am') m = await instagram(link, log);
      else return out({ ok: false, error: 'Nur TikTok- und Instagram-Links', log }, 400);
      if (!m || (!m.caption && !m.videoUrl && !(m.images || []).length)) return out({ ok: false, error: 'Der Beitrag konnte nicht gelesen werden (privat, gelöscht oder gesperrt).', log });

      const res = { ok: true, platform: m.platform, url: m.url, author: m.author || '', title: m.title || '', caption: m.caption || '', thumb: m.thumb || '', thumbData: '', video: null, images: [], log };
      if (m.thumb) res.thumbData = await toDataUrl(m.thumb, m.headers, log);
      if (key) {
        if (m.videoUrl) {
          try {
            const v = await download(m.videoUrl, m.headers, log, MAX_VIDEO);
            if (v) res.video = await toGemini(key, v.buf, v.mime.startsWith('video/') ? v.mime : 'video/mp4', 'matteo-' + m.platform, log);
          } catch (e) { log.push('video: ' + (e.message || e)); }
        }
        for (const img of (m.images || []).slice(0, 8)) {
          try {
            const v = await download(img, m.headers, log, 15 * 1024 * 1024);
            if (v) { const f = await toGemini(key, v.buf, /image\//.test(v.mime) ? v.mime : 'image/jpeg', 'matteo-bild', log); if (f) res.images.push(f); }
          } catch (e) { log.push('bild: ' + (e.message || e)); }
        }
      }
      return out(res);
    } catch (e) {
      log.push('fehler: ' + (e.message || e));
      return out({ ok: false, error: 'Der Beitrag konnte nicht geladen werden.', log });
    }
  }
};

/* ---------- TikTok ---------- */
async function tiktok(link, log) {
  const H = { 'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml', 'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8' };
  let url = link, id = '', html = '', jar = '';
  // short links (vm.tiktok.com / tiktok.com/t/…) redirect to the real video page
  try {
    let r = await fetch(link, { headers: H, redirect: 'follow' });
    url = r.url || link; jar = cookies(r);
    html = await r.text();
    log.push('tiktok seite ' + r.status + ' ' + url.slice(0, 80));
  } catch (e) { log.push('tiktok seite: ' + e.message); }
  id = (url.match(/\/(?:video|photo)\/(\d{8,})/) || link.match(/\/(?:video|photo)\/(\d{8,})/) || [])[1] || '';
  if (id && !/\/(video|photo)\//.test(url)) url = 'https://www.tiktok.com/@/video/' + id;
  if (id && !html.includes('__UNIVERSAL_DATA_FOR_REHYDRATION__')) {
    try { const r = await fetch('https://www.tiktok.com/@/video/' + id, { headers: H }); jar = cookies(r) || jar; html = await r.text(); log.push('tiktok zweiter versuch ' + r.status); } catch (e) { }
  }
  const out = { platform: 'tiktok', url, headers: { 'User-Agent': UA, 'Referer': 'https://www.tiktok.com/', 'Cookie': jar } };
  const item = rehydrate(html, log);
  if (item) {
    out.caption = item.desc || '';
    out.author = item.author?.nickname || item.author?.uniqueId || '';
    out.thumb = item.video?.originCover || item.video?.cover || item.video?.dynamicCover || '';
    out.videoUrl = item.video?.playAddr || item.video?.downloadAddr || (item.video?.bitrateInfo || [])[0]?.PlayAddr?.UrlList?.[0] || '';
    out.images = (item.imagePost?.images || []).map(i => i.imageURL?.urlList?.[0]).filter(Boolean);
    if (!out.thumb && out.images.length) out.thumb = out.images[0];
    log.push('tiktok daten: video ' + !!out.videoUrl + ', bilder ' + out.images.length);
  }
  // the video file often refuses data-centre requests: try the public mirror tikwm as a second source
  let ok = false;
  if (out.videoUrl) { try { const h = await fetch(out.videoUrl, { method: 'GET', headers: { ...out.headers, Range: 'bytes=0-1' } }); ok = h.ok || h.status === 206; log.push('tiktok video test ' + h.status); } catch (e) { } }
  if (!ok && !(out.images || []).length) {
    try {
      const r = await fetch('https://www.tikwm.com/api/?hd=1&url=' + encodeURIComponent(url || link), { headers: { 'User-Agent': UA } });
      const j = await r.json(); log.push('tikwm ' + r.status + ' code ' + j?.code);
      const d = j?.data;
      if (d) {
        out.caption = out.caption || d.title || '';
        out.author = out.author || d.author?.nickname || '';
        out.thumb = out.thumb || d.origin_cover || d.cover || '';
        const abs = s => !s ? '' : /^https?:/.test(s) ? s : 'https://www.tikwm.com' + s;
        if (Array.isArray(d.images) && d.images.length) out.images = d.images;
        else out.videoUrl = abs(d.play || d.hdplay || d.wmplay);
        out.headers = { 'User-Agent': UA };
      }
    } catch (e) { log.push('tikwm: ' + e.message); }
  }
  if (!out.caption) {
    try {
      const r = await fetch('https://www.tiktok.com/oembed?url=' + encodeURIComponent(url || link), { headers: { 'User-Agent': UA } });
      if (r.ok) { const j = await r.json(); out.caption = j.title || ''; out.author = out.author || j.author_name || ''; out.thumb = out.thumb || j.thumbnail_url || ''; }
      log.push('oembed ' + r.status);
    } catch (e) { }
  }
  return out;
}
function rehydrate(html, log) {
  const tag = '<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">';
  const i = html.indexOf(tag);
  if (i < 0) { log.push('tiktok: keine daten in der seite'); return null; }
  const e = html.indexOf('</script>', i);
  try {
    const d = JSON.parse(html.slice(i + tag.length, e));
    const s = d?.__DEFAULT_SCOPE__?.['webapp.video-detail'];
    if (s?.statusCode && s.statusCode !== 0) log.push('tiktok status ' + s.statusCode);
    return s?.itemInfo?.itemStruct || null;
  } catch (er) { log.push('tiktok json: ' + er.message); return null; }
}

/* ---------- Instagram ---------- */
async function instagram(link, log) {
  const code = (link.match(/instagram\.com\/(?:[^/?#]+\/)?(?:p|reel|reels|tv)\/([A-Za-z0-9_-]{5,})/) || [])[1];
  if (!code) { log.push('instagram: kein beitrags-code'); return null; }
  const url = 'https://www.instagram.com/reel/' + code + '/';
  const out = { platform: 'instagram', url, headers: { 'User-Agent': IOS, 'Referer': 'https://www.instagram.com/' } };
  // 1) the public web GraphQL endpoint (works without login for most public posts)
  try {
    const vars = JSON.stringify({ shortcode: code, fetch_tagged_user_count: null, hoisted_comment_id: null, hoisted_reply_id: null });
    const r = await fetch('https://www.instagram.com/graphql/query', {
      method: 'POST',
      headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded', 'X-IG-App-ID': '936619743392459', 'X-FB-LSD': 'AVqbxe3J_YA', 'X-ASBD-ID': '129477', 'Sec-Fetch-Site': 'same-origin', 'Origin': 'https://www.instagram.com', 'Referer': url },
      body: 'av=0&__d=www&__user=0&__a=1&lsd=AVqbxe3J_YA&doc_id=8845758582119845&variables=' + encodeURIComponent(vars)
    });
    const t = await r.text(); log.push('instagram graphql ' + r.status);
    const j = JSON.parse(t.replace(/^for \(;;\);/, ''));
    const m = j?.data?.xdt_shortcode_media || j?.data?.shortcode_media;
    if (m) {
      out.caption = m.edge_media_to_caption?.edges?.[0]?.node?.text || '';
      out.author = m.owner?.full_name || m.owner?.username || '';
      out.thumb = m.display_url || m.thumbnail_src || '';
      out.videoUrl = m.video_url || '';
      const kids = m.edge_sidecar_to_children?.edges || [];
      if (!out.videoUrl && kids.length) {
        const v = kids.find(k => k.node?.is_video);
        if (v) out.videoUrl = v.node.video_url; else out.images = kids.map(k => k.node?.display_url).filter(Boolean);
      }
      if (!out.videoUrl && !(out.images || []).length && out.thumb) out.images = [out.thumb];
    }
  } catch (e) { log.push('instagram graphql: ' + e.message); }
  // 2) the embed page (caption, and sometimes the video address)
  if (!out.caption || !out.videoUrl) {
    try {
      const r = await fetch('https://www.instagram.com/p/' + code + '/embed/captioned/', { headers: { 'User-Agent': IOS, 'Accept-Language': 'de-DE,de;q=0.9' } });
      const h = await r.text(); log.push('instagram embed ' + r.status);
      if (!out.caption) {
        const c = (h.match(/<div class="Caption">([\s\S]*?)<div class="CaptionComments">/) || [])[1];
        if (c) out.caption = decode(c.replace(/<br\s*\/?>/g, '\n').replace(/<a class="CaptionUsername"[\s\S]*?<\/a>/, '').replace(/<[^>]+>/g, '')).trim();
      }
      if (!out.videoUrl) { const v = (h.match(/\\?"video_url\\?":\s*\\?"([^"\\]+(?:\\\\\/[^"\\]*)*)/) || [])[1]; if (v) out.videoUrl = unesc(v); }
      if (!out.thumb) { const im = (h.match(/class="EmbeddedMediaImage"[^>]*src="([^"]+)"/) || [])[1]; if (im) out.thumb = decode(im); }
      if (!out.author) out.author = decode((h.match(/class="UsernameText">([^<]+)</) || [])[1] || '');
    } catch (e) { log.push('instagram embed: ' + e.message); }
  }
  // 3) the post page's preview tags
  if (!out.caption || !out.thumb) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'facebookexternalhit/1.1', 'Accept-Language': 'de-DE' } });
      const h = await r.text(); log.push('instagram seite ' + r.status);
      const og = p => decode((h.match(new RegExp('<meta[^>]+property="og:' + p + '"[^>]+content="([^"]*)"')) || [])[1] || '');
      if (!out.caption) out.caption = og('description').replace(/^[^:]*:\s*/, '').replace(/^"|"\.?$/g, '');
      if (!out.thumb) out.thumb = og('image');
      if (!out.videoUrl) out.videoUrl = og('video');
    } catch (e) { log.push('instagram seite: ' + e.message); }
  }
  log.push('instagram: text ' + !!out.caption + ', video ' + !!out.videoUrl);
  return out;
}

/* ---------- helpers ---------- */
function cookies(r) {
  try {
    const list = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : (r.headers.getAll ? r.headers.getAll('Set-Cookie') : []);
    return list.map(c => c.split(';')[0]).join('; ');
  } catch (e) { return ''; }
}
const decode = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const unesc = s => String(s).replace(/\\\\\//g, '/').replace(/\\\//g, '/').replace(/\\u0026/g, '&').replace(/\\/g, '');

async function download(src, headers, log, max) {
  const r = await fetch(src, { headers: headers || { 'User-Agent': UA } });
  const len = +r.headers.get('content-length') || 0;
  log.push('download ' + r.status + ' ' + Math.round(len / 1024) + ' KB');
  if (!r.ok) return null;
  if (len > max) { log.push('zu groß'); return null; }
  const buf = await r.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > max) return null;
  return { buf, mime: (r.headers.get('content-type') || '').split(';')[0].trim() };
}
async function toDataUrl(src, headers, log) {
  try {
    const v = await download(src, headers, log, 600 * 1024);
    if (!v || !/^image\//.test(v.mime)) return '';
    let s = ''; const b = new Uint8Array(v.buf);
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return 'data:' + v.mime + ';base64,' + btoa(s);
  } catch (e) { return ''; }
}
async function toGemini(key, buf, mime, name, log) {
  const st = await fetch(GB + '/upload/v1beta/files', {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(buf.byteLength), 'X-Goog-Upload-Header-Content-Type': mime, 'Content-Type': 'application/json' },
    body: JSON.stringify({ file: { display_name: name } })
  });
  const up = st.headers.get('x-goog-upload-url');
  log.push('gemini start ' + st.status);
  if (!st.ok || !up) return null;
  const r = await fetch(up, { method: 'POST', headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' }, body: buf });
  const j = await r.json().catch(() => ({}));
  log.push('gemini upload ' + r.status);
  const f = j.file;
  return f ? { name: f.name, uri: f.uri, mime: f.mimeType || mime, state: f.state || 'ACTIVE' } : null;
}
