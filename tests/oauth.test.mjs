import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../workers/decap-oauth/worker.mjs';

const env = {
  CMS_ORIGIN: 'https://site.example',
  WORKER_ORIGIN: 'https://login.example',
  GITHUB_CLIENT_ID: 'test-client',
  GITHUB_CLIENT_SECRET: 'synthetic-secret',
  GITHUB_REPOSITORY: 'example/portfolio',
};

test('OAuth rejects missing and mismatched state before network, and binds callback to session', async () => {
  const start = await worker.fetch(new Request(env.WORKER_ORIGIN + '/auth?provider=github'), env);
  assert.equal(start.status, 302);
  const authorize = new URL(start.headers.get('location'));
  const state = authorize.searchParams.get('state');
  const setCookie = start.headers.get('set-cookie');
  assert.equal(authorize.searchParams.get('code_challenge_method'), 'S256');
  assert.equal(authorize.searchParams.get('scope'), 'public_repo');
  assert.match(setCookie, /HttpOnly; Secure; SameSite=Lax; Max-Age=300/);
  const callback = env.WORKER_ORIGIN + '/callback?state=';
  assert.equal((await worker.fetch(new Request(callback + state), env)).status, 400);
  const result = await worker.fetch(new Request(callback + state + '&error=access_denied', {
    headers: { Cookie: setCookie.split(';')[0] },
  }), env);
  assert.match(result.headers.get('set-cookie'), /Max-Age=0/);
  const body = await result.text();
  assert.match(body, /authorizing:github/);
  assert.match(body, /authorization:github:error:/);
  assert.match(body, /event.source !== openerWindow/);
  assert.doesNotMatch(body, /synthetic-secret/);
});

test('OAuth exchanges code and checks repository rights before returning token', async (t) => {
  let push = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.includes('access_token')) {
      assert.equal(options.body.get('code'), 'approved-code');
      assert.equal(options.body.get('code_verifier').length, 43);
      return Response.json({ access_token: 'synthetic-access' });
    }
    assert.equal(url, 'https://api.github.com/repos/example/portfolio');
    return Response.json({ private: false, permissions: { push } });
  });
  async function finish() {
    const start = await worker.fetch(new Request(env.WORKER_ORIGIN + '/auth?provider=github'), env);
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    return worker.fetch(new Request(env.WORKER_ORIGIN + '/callback?state=' + state + '&code=approved-code', {
      headers: { Cookie: start.headers.get('set-cookie').split(';')[0] },
    }), env);
  }
  const denied = await finish();
  assert.doesNotMatch(await denied.text(), /synthetic-access/);
  push = true;
  const approved = await finish();
  assert.match(approved.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(await approved.text(), /authorization:github:success:.*synthetic-access/);
});
