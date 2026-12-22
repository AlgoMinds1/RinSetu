const API_PREFIX = '/api/v1';

async function readRequestBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (Buffer.isBuffer(req.body)) return req.body;
    if (typeof req.body === 'string') return Buffer.from(req.body);
    return Buffer.from(JSON.stringify(req.body));
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  return chunks.length ? Buffer.concat(chunks) : undefined;
}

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

  const incoming = new URL(req.url || '/', 'http://vercel.local');
  const forwardParams = new URLSearchParams();
  for (const [key, value] of incoming.searchParams.entries()) {
    if (key !== '__proxyPath') {
      forwardParams.append(key, value);
    }
  }

  const rawProxyPath = req.query?.__proxyPath ?? incoming.searchParams.get('__proxyPath');
  let apiSubPath = '';
  if (rawProxyPath !== undefined && rawProxyPath !== null && rawProxyPath !== '') {
    const joined = Array.isArray(rawProxyPath) ? rawProxyPath.join('/') : String(rawProxyPath);
    apiSubPath = `/${joined.replace(/^\/+/, '')}`;
  } else if (incoming.pathname.startsWith(`${API_PREFIX}/`)) {
    apiSubPath = incoming.pathname.slice(API_PREFIX.length);
  } else if (incoming.pathname === API_PREFIX) {
    apiSubPath = '';
  } else {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found.' } });
    return;
  }

  const normalizedBasePath = backend.pathname.replace(/\/+$/, '');
  const basePath = normalizedBasePath.endsWith(API_PREFIX)
    ? normalizedBasePath
    : `${normalizedBasePath}${API_PREFIX}`;
  backend.pathname = `${basePath}${apiSubPath}`;
  backend.search = forwardParams.toString() ? `?${forwardParams.toString()}` : '';

  const headers = {};
  for (const name of ['accept', 'content-type', 'cookie', 'authorization']) {
    const value = req.headers[name];
    if (value) headers[name] = value;
  }

  try {
    const method = req.method || 'GET';
    const body = method === 'GET' || method === 'HEAD' ? undefined : await readRequestBody(req);
    const upstream = await fetch(backend, {
      method,
      headers,
      ...(body ? { body } : {}),
    });

    res.statusCode = upstream.status;
    for (const name of ['content-type', 'content-disposition']) {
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
