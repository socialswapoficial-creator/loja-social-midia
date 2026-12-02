
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const mimeTypes = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function isOwner(request, env) {
  return Boolean(env.ADMIN_EMAIL && request.headers.get('oai-authenticated-user-email')?.toLowerCase() === env.ADMIN_EMAIL.toLowerCase());
}

function validPath(value) {
  return typeof value === 'string' && /^\/(?:assets|media)\/[a-zA-Z0-9_.-]+$/.test(value);
}

function validate(state) {
  if (!state || typeof state !== 'object') return false;
  const short = (value, max = 140) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
  if (!short(state.title) || !short(state.description, 1000) || !/^\d{10,15}$/.test(state.whatsapp) ||
      !validPath(state.bannerDesktop) || !validPath(state.bannerMobile) ||
      !Array.isArray(state.categories) || state.categories.length < 1 || state.categories.length > 60 ||
      !Array.isArray(state.products) || state.products.length > 500) return false;
  const names = new Set();
  for (const category of state.categories) {
    if (!short(category.name, 50) || names.has(category.name) || (category.icon && !validPath(category.icon)) ||
        typeof category.symbol !== 'string' || category.symbol.length > 12) return false;
    names.add(category.name);
  }
  const ids = new Set();
  for (const item of state.products) {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(item.id) || ids.has(item.id) || !short(item.name) ||
        !names.has(item.category) || !validPath(item.cover) ||
        !Number.isFinite(item.price) || item.price < 0 || item.price > 1000000 ||
        !Number.isFinite(item.oldPrice) || item.oldPrice < item.price || item.oldPrice > 1000000 ||
        !Array.isArray(item.gallery) || item.gallery.length > 60 || !item.gallery.every(validPath)) return false;
    ids.add(item.id);
  }
  return true;
}

async function readState(env) {
  const row = await env.DB.prepare('SELECT revision, data FROM catalog_state WHERE id = 1').first();
  return row ? { revision: row.revision, state: JSON.parse(row.data) } : { revision: 0, state: DEFAULT_CATALOG };
}

async function writeState(request, env) {
  const { revision, state } = await request.json();
  if (!Number.isSafeInteger(revision) || revision < 0 || !validate(state)) return json({ error: 'Confira os campos, os preços e as imagens.' }, 400);
  const result = revision === 0
    ? await env.DB.prepare('INSERT INTO catalog_state (id, revision, data) VALUES (1, 1, ?) ON CONFLICT(id) DO NOTHING').bind(JSON.stringify(state)).run()
    : await env.DB.prepare('UPDATE catalog_state SET revision = revision + 1, data = ? WHERE id = 1 AND revision = ?').bind(JSON.stringify(state), revision).run();
  if (!result.meta.changes) return json({ error: 'A vitrine foi alterada em outra sessão. Recarregue antes de salvar.' }, 409);
  return json({ revision: revision + 1, state });
}

async function upload(request, env) {
  const file = (await request.formData()).get('file');
  if (!(file instanceof File) || !mimeTypes[file.type] || file.size > MAX_IMAGE_BYTES || !file.size)
    return json({ error: 'Envie uma imagem JPG, PNG ou WebP de até 5 MB.' }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const signature = file.type === 'image/png' ? bytes[0]===137 && bytes[1]===80 && bytes[2]===78 && bytes[3]===71
    : file.type === 'image/jpeg' ? bytes[0]===255 && bytes[1]===216 && bytes[2]===255
    : String.fromCharCode(...bytes.slice(0,4))==='RIFF' && String.fromCharCode(...bytes.slice(8,12))==='WEBP';
  if (!signature) return json({ error: 'Formato de imagem inválido.' }, 400);
  const key = crypto.randomUUID() + '.' + mimeTypes[file.type];
  await env.BUCKET.put(key, bytes, { httpMetadata: { contentType: file.type } });
  return json({ url: '/media/' + key }, 201);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/api/catalog' && request.method === 'GET') return json(await readState(env));
      if (url.pathname.startsWith('/api/admin/')) {
        if (!isOwner(request, env)) return json({ error: 'Acesso restrito ao administrador da NUX.' }, 403);
        if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return json({ error: 'Origem inválida.' }, 403);
        if (url.pathname === '/api/admin/catalog' && request.method === 'GET') return json(await readState(env));
        if (url.pathname === '/api/admin/catalog' && request.method === 'PUT') return writeState(request, env);
        if (url.pathname === '/api/admin/upload' && request.method === 'POST') return upload(request, env);
        return json({error:'Operação indisponível.'},404);
      }
      if (url.pathname === '/admin' || url.pathname === '/admin/') {
        if (!isOwner(request, env)) return new Response('Acesso restrito ao administrador da NUX.', {status:403});
        return env.ASSETS.fetch(new Request(new URL('/admin.html',url),request));
      }
      if (url.pathname.startsWith('/media/') && request.method === 'GET') {
        const key = url.pathname.slice(7);
        if (!/^[a-z0-9-]+\.(png|jpg|webp)$/.test(key)) return new Response('Imagem não encontrada.', {status:404});
        const object = await env.BUCKET.get(key);
        if (!object) return new Response('Imagem não encontrada.', {status:404});
        return new Response(object.body, {headers:{'Content-Type':object.httpMetadata.contentType,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
      }
      return env.ASSETS.fetch(request);
    } catch {
      return json({ error: 'Não foi possível concluir a operação. Tente novamente.' }, 500);
    }
  }
};
