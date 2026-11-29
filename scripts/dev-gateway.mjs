import express from 'express';
import { resolve } from 'node:path';
import assistantHandler from '../api/assistant.js';

const SUPABASE_FUNCTIONS_BASE = (
  process.env.SUPABASE_FUNCTIONS_BASE ||
  'https://qmyhjpjfcilngiijrjre.supabase.co/functions/v1'
).replace(/\/$/, '');
const PROXY_ORIGIN = (
  process.env.CAMPUSLOOP_PROXY_ORIGIN || 'https://campus-loop-staging.vercel.app'
).replace(/\/$/, '');
const WRITE_MODE = process.env.PREVIEW_WRITE_MODE === 'live' ? 'live' : 'auth-only';
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const ALLOWED_AUTH_POSTS = new Set([
  '/api/account/login',
  '/api/account/logout',
  '/api/account/switch',
  '/api/account/google',
  '/api/recovery/verify',
  '/api/recovery/confirm',
  '/api/admin/auth/login',
  '/api/admin/auth/logout',
]);

const app = express();
app.set('trust proxy', 1);

function getExpectedHost(req) {
  const forwarded = req.headers['x-forwarded-host'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return String(req.headers.host || '').trim();
}

function isHttpsRequest(req) {
  const host = getExpectedHost(req);
  return Boolean(
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    String(req.headers.origin || '').startsWith('https://') ||
    String(req.headers.referer || '').startsWith('https://') ||
    /(?:^|\.)run\.app(?::\d+)?$/i.test(host)
  );
}

function readRawBody(req, maxBytes = 26 * 1024 * 1024) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        rejectBody(Object.assign(new Error('Request is too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolveBody(Buffer.concat(chunks)));
    req.on('error', rejectBody);
  });
}

function rewriteSetCookie(cookieHeader, https) {
  let updated = cookieHeader.replace(/;\s*Domain=[^;]+/gi, '');
  if (https) {
    updated = updated.replace(/;\s*SameSite=(?:Lax|Strict)/gi, '; SameSite=None');
    if (!/;\s*SameSite=/i.test(updated)) updated += '; SameSite=None';
    if (!/;\s*Secure/i.test(updated)) updated += '; Secure';
    if (!/;\s*Partitioned/i.test(updated)) updated += '; Partitioned';
  } else {
    updated = updated.replace(/;\s*Secure/gi, '').replace(/;\s*Partitioned/gi, '');
  }
  return updated;
}

function cookieFlags(cookieHeader) {
  return {
    hasNonce: /(?:^|;\s*)campus_google_nonce=/.test(cookieHeader || ''),
    hasSession: /(?:^|;\s*)campus_session=/.test(cookieHeader || ''),
  };
}

function isAuthTraceRoute(pathname) {
  return (
    pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/api/account/') ||
    pathname.startsWith('/api/recovery/') ||
    pathname.startsWith('/api/admin/auth/') ||
    pathname === '/api/assistant' ||
    pathname === '/api/session'
  );
}

function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const expectedHost = getExpectedHost(req);
    return originHost === expectedHost || originHost === req.headers.host;
  } catch {
    return false;
  }
}

function proxySafeStatus(req, status) {
  if (!req.headers['x-forwarded-host']) return status;
  if (status === 403) return 423;
  if (status === 502 || status === 503 || status === 504) return 500;
  return status;
}

function filterCampusCookies(cookieHeader) {
  if (typeof cookieHeader !== 'string' || !cookieHeader) return '';
  return cookieHeader
    .split(';')
    .map(part => part.trim())
    .filter(part => /^campus_/i.test(part))
    .join('; ');
}

function isAllowedInAuthOnly(pathname, rawBody) {
  if (!ALLOWED_AUTH_POSTS.has(pathname)) return false;
  if (pathname === '/api/account/google') {
    try {
      const parsed = JSON.parse(rawBody.toString('utf8') || '{}');
      if (parsed.link === true || parsed.accountRole) return false;
    } catch {
      return false;
    }
  }
  return true;
}

app.post('/api/assistant', express.json({ limit: '1mb' }), (req, res) => {
  if (!isSameOrigin(req)) {
    return res.status(proxySafeStatus(req, 403)).json({ error: 'Invalid origin.' });
  }
  req.headers.host = getExpectedHost(req);
  const campusCookies = filterCampusCookies(req.headers.cookie);
  if (campusCookies) req.headers.cookie = campusCookies;
  else delete req.headers.cookie;

  const originalStatus = res.status.bind(res);
  res.status = code => originalStatus(proxySafeStatus(req, code));
  return assistantHandler(req, res);
});

app.use('/api', async (req, res) => {
  if (!isSameOrigin(req)) {
    return res.status(proxySafeStatus(req, 403)).json({ error: 'Invalid origin.' });
  }

  const pathname = req.originalUrl.split('?')[0];
  const method = req.method.toUpperCase();
  const hasBody = !['GET', 'HEAD'].includes(method);
  let rawBody;

  const campusCookies = filterCampusCookies(req.headers.cookie);
  const { hasNonce, hasSession } = cookieFlags(campusCookies);
  const https = isHttpsRequest(req);
  const trace = isAuthTraceRoute(pathname);

  if (hasBody) {
    try {
      rawBody = await readRawBody(req);
    } catch (error) {
      const outStatus = proxySafeStatus(req, error.status || 400);
      console.warn('[gateway]', method, pathname, { hasNonce, hasSession, https, outStatus, reason: 'body_error' });
      return res.status(outStatus).json({ error: error.message || 'Invalid request.' });
    }
    if (WRITE_MODE !== 'live' && (method !== 'POST' || !isAllowedInAuthOnly(pathname, rawBody))) {
      const outStatus = proxySafeStatus(req, 403);
      console.warn('[gateway]', method, pathname, { hasNonce, hasSession, https, outStatus, reason: 'auth_only_guard' });
      return res.status(outStatus).json({
        error: 'Preview is in safe read-only mode to protect live Campus Loop data. Set PREVIEW_WRITE_MODE=live to enable writes.',
      });
    }
  }

  const fnName = pathname.startsWith('/api/recovery/') ? 'campusloop-recovery' : 'campusloop-api';
  const targetUrl = `${SUPABASE_FUNCTIONS_BASE}/${fnName}${req.originalUrl}`;

  const upstreamHeaders = new Headers();
  if (campusCookies) upstreamHeaders.set('cookie', campusCookies);
  for (const name of ['content-type', 'accept', 'range']) {
    const val = req.headers[name];
    if (typeof val === 'string' && val) upstreamHeaders.set(name, val);
  }
  upstreamHeaders.set('origin', PROXY_ORIGIN);
  upstreamHeaders.set('referer', `${PROXY_ORIGIN}/`);

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers: upstreamHeaders,
      body: hasBody ? rawBody : undefined,
      redirect: 'manual',
      signal: AbortSignal.timeout(25000),
    });

    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
    const isMediaRoute =
      pathname.startsWith('/api/photos/') ||
      pathname.startsWith('/api/profile-photo/') ||
      pathname.startsWith('/api/admin/media/') ||
      pathname.startsWith('/api/content/media/');

    const bodyBuffer = Buffer.from(await upstream.arrayBuffer());
    const looksLikeHtml = !isMediaRoute && (
      contentType.includes('text/html') ||
      /^\s*<(?:!doctype|html)\b/i.test(bodyBuffer.subarray(0, 128).toString('utf8'))
    );
    if (looksLikeHtml) {
      const htmlSnippet = bodyBuffer.subarray(0, 200).toString('utf8');
      console.error('Unexpected HTML from upstream API:', upstream.status, pathname, htmlSnippet);
      return res.status(proxySafeStatus(req, 502)).json({
        error: 'Campus Loop API returned an unexpected response. Please try again.',
      });
    }

    const outStatus = isMediaRoute ? upstream.status : proxySafeStatus(req, upstream.status);
    res.status(outStatus);
    for (const name of ['content-type', 'cache-control', 'content-disposition', 'x-content-type-options', 'etag', 'location', 'content-range', 'accept-ranges']) {
      const val = upstream.headers.get(name);
      if (val) res.setHeader(name, val);
    }

    const cookies = (typeof upstream.headers.getSetCookie === 'function' ? upstream.headers.getSetCookie() : [])
      .filter(c => /^campus_/i.test(c.trim()));
    if (cookies.length) {
      res.setHeader('Set-Cookie', cookies.map(c => rewriteSetCookie(c, https)));
    }

    if (trace || outStatus >= 400 || cookies.length > 0) {
      const setCookieNames = cookies.map(c => c.split('=')[0].trim());
      console.log('[gateway]', method, pathname, {
        hasNonce,
        hasSession,
        https,
        upstreamStatus: upstream.status,
        outStatus,
        setCookieNames,
      });
    }

    return res.send(bodyBuffer);
  } catch (error) {
    console.error('Supabase Edge proxy error:', pathname, error?.message || error);
    return res.status(proxySafeStatus(req, 502)).json({ error: 'Unable to reach Campus Loop backend.' });
  }
});

const distDir = resolve('dist');
app.use(
  express.static(distDir, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-store');
      else if (filePath.endsWith('manifest.webmanifest') || filePath.endsWith('/sw.js') || filePath.endsWith('app-version.json')) {
        res.setHeader('Cache-Control', 'no-cache, max-age=0, must-revalidate');
      } else if (/\/icons\/loop-v[34]/.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }),
);

app.get(['/', '/welcome', '/signin', '/signup/customer', '/signup/provider'], (_req, res) => {
  res.set('Cache-Control', 'no-store').sendFile(resolve('dist/index.html'));
});
app.get(/^\/(?:app|admin)(?:\/.*)?$/, (_req, res) => {
  res.set('Cache-Control', 'no-store').sendFile(resolve('dist/index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Campus Loop preview gateway listening on http://${HOST}:${PORT} (mode: ${WRITE_MODE})`);
});
