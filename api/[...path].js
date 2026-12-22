const API_PREFIX = '/api/v1';

async function apiProxy(req, res) {
  const configuredBase = process.env.VITE_API_URL?.replace(/\/+$/, '');
  if (!configuredBase) {
    res.status(500).json({ error: { code: 'API_URL_MISSING', message: 'VITE_API_URL must point to the deployed API.' } });
    return;
  }

  let backend;
  try {
    backend = new URL(configuredBase);
  } catch {
    res.status(500).json({ error: { code: 'API_URL_INVALID', message: 'VITE_API_URL must be an absolute API URL.' } });
    return;
  }

  const incoming = new URL(req.url, 'http://vercel.local');
  if (!incoming.pathname.startsWith(`${API_PREFIX}/`)) {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } });
    return;
  }

  const basePath = backend.pathname.replace(/\/+$/, '').endsWith(API_PREFIX)
    ? backend.pathname.replace(/\/+$/, '')
    : `${backend.pathname.replace(/\/+$/, '')}${API_PREFIX}`;
  backend.pathname = `${basePath}${incoming.pathname.slice(API_PREFIX.length)}`;
  backend.search = incoming.search;

  const headers = {};
  for (const name of ['accept', 'content-type', 'cookie', 'authorization']) {
    const value = req.headers[name];
    if (value) headers[name] = value;
  }

  try {
    const method = req.method || 'GET';
    const upstream = await fetch(backend, {
      method,
      headers,
      ...(method === 'GET' || method === 'HEAD' ? {} : { body: req, duplex: 'half' }),
    });

    res.statusCode = upstream.status;
    for (const name of ['content-type', 'cache-control']) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    const cookies = upstream.headers.getSetCookie?.() || [];
    if (cookies.length) res.setHeader('set-cookie', cookies);
    res.setHeader('cache-control', 'no-store');
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    res.status(502).json({ error: { code: 'API_UNAVAILABLE', message: 'Unable to reach the API service.' } });
  }
}

apiProxy.config = { api: { bodyParser: false } };
module.exports = apiProxy;
