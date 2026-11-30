const cookie = 'portfolio_oauth_';
const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
const encode = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
const validRandom = (value) => /^[A-Za-z0-9_-]{43}$/.test(value ?? '');
const cookieAttributes = '; Path=/callback; HttpOnly; Secure; SameSite=Lax';
const json = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
const reply = (message, status, extra = {}) => new Response(message, { status, headers: { ...headers, ...extra } });

function popup(origin, result, clearCookie) {
  const nonce = random();
  const html = `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><title>GitHub 登入</title>
  <body><p>${result.token ? '授權完成，可以關閉視窗。' : '授權未完成，請返回管理後台。'}</p>
  <script nonce="${nonce}">
  const origin = ${json(origin)};
  const openerWindow = window.opener;
  const handshake = 'authorizing:github';
  window.addEventListener('message', function receive(event) {
    if (event.origin !== origin || event.source !== openerWindow || event.data !== handshake) return;
    window.removeEventListener('message', receive);
    openerWindow.postMessage(${json('authorization:github:' + (result.token ? 'success:' : 'error:') + JSON.stringify(result))}, origin);
    window.close();
  });
  if (openerWindow) openerWindow.postMessage(handshake, origin);
  </script></body></html>`;
  return reply(html, 200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; script-src 'nonce-" + nonce + "'; frame-ancestors 'none'; base-uri 'none'",
    ...(clearCookie ? { 'Set-Cookie': clearCookie } : {}),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET') return reply('Method not allowed', 405);
    if (url.pathname !== '/auth' && url.pathname !== '/callback') return reply('Not found', 404);
    const { CMS_ORIGIN, WORKER_ORIGIN, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GITHUB_REPOSITORY } = env;
    const httpsOrigin = (value) => {
      try { return value.startsWith('https://') && new URL(value).origin === value; } catch { return false; }
    };
    if (!httpsOrigin(CMS_ORIGIN) || !httpsOrigin(WORKER_ORIGIN) || url.origin !== WORKER_ORIGIN ||
        !GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !/^[a-z\d_.-]+\/[a-z\d_.-]+$/i.test(GITHUB_REPOSITORY ?? '')) {
      return reply('OAuth configuration unavailable', 503);
    }
    const callback = WORKER_ORIGIN + '/callback';
    if (url.pathname === '/auth') {
      if (url.searchParams.get('provider') !== 'github') return reply('Unsupported provider', 400);
      const state = random();
      const verifier = random();
      const challenge = encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
      const target = new URL('https://github.com/login/oauth/authorize');
      target.search = new URLSearchParams({
        client_id: GITHUB_CLIENT_ID, redirect_uri: callback, scope: 'public_repo',
        state, code_challenge: challenge, code_challenge_method: 'S256',
      });
      return reply(null, 302, {
        Location: target.href,
        'Set-Cookie': cookie + state + '=' + verifier + cookieAttributes + '; Max-Age=300',
      });
    }

    const state = url.searchParams.get('state');
    const code = url.searchParams.get('code');
    if (!validRandom(state)) return reply('Invalid OAuth state', 400);
    const name = cookie + state;
    const verifier = (request.headers.get('Cookie') ?? '').split(/;\s*/).find((item) => item.startsWith(name + '='))?.slice(name.length + 1);
    if (!validRandom(verifier)) return reply('Invalid OAuth session', 400);
    const clear = name + '=;' + cookieAttributes.slice(1) + '; Max-Age=0';
    if (!code || url.searchParams.has('error')) return popup(CMS_ORIGIN, { message: 'GitHub 授權已取消。' }, clear);
    try {
      const exchange = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({
          client_id: GITHUB_CLIENT_ID, client_secret: GITHUB_CLIENT_SECRET, redirect_uri: callback, code, code_verifier: verifier,
        }),
      });
      const access = await exchange.json();
      if (!exchange.ok || typeof access.access_token !== 'string') return popup(CMS_ORIGIN, { message: 'GitHub 授權無效或已使用。' }, clear);
      const repo = await fetch('https://api.github.com/repos/' + GITHUB_REPOSITORY, {
        headers: { Authorization: 'Bearer ' + access.access_token, Accept: 'application/vnd.github+json', 'User-Agent': 'Portfolio-Decap-OAuth' },
      });
      const metadata = await repo.json();
      if (!repo.ok || metadata.private !== false || metadata.permissions?.push !== true) {
        return popup(CMS_ORIGIN, { message: '帳號沒有網站儲存庫的寫入權限。' }, clear);
      }
      return popup(CMS_ORIGIN, { token: access.access_token, provider: 'github' }, clear);
    } catch {
      return popup(CMS_ORIGIN, { message: '無法連線到 GitHub，請稍後再試。' }, clear);
    }
  },
};
