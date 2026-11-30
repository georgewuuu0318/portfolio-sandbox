import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gitHub, runLabel, validPath } from '../src/admin/release.mjs';

const main = 'a'.repeat(40);
const prior = 'b'.repeat(40);
const file = 'content/pages/test.md';

test('restore creates a single-file PR with the prior contents without writing main', async () => {
  const mutations = [];
  const request = async (url, options) => {
    const path = new URL(url).pathname;
    const method = options.method;
    if (method !== 'GET') {
      mutations.push({ path, method, data: JSON.parse(options.body) });
      return Response.json({ number: 12 });
    }
    if (path.endsWith('/main')) return Response.json({ object: { sha: main } });
    if (path.includes('/compare/')) return Response.json({ status: 'ahead' });
    if (url.endsWith(prior)) return Response.json({ type: 'file', encoding: 'base64', content: 'YQ==', sha: 'old' });
    return Response.json({ sha: 'current' });
  };
  const github = gitHub('example/repo', { token: 'test', request, nonce: () => 'fixture' });
  assert.equal((await github.restore(file, prior, main)).number, 12);
  assert.deepEqual(mutations.map(({ method }) => method), ['POST', 'PUT', 'POST']);
  assert.equal(mutations[1].path, '/repos/example/repo/contents/' + file);
  assert.equal(mutations[1].data.branch, 'restore/fixture');
  assert.equal(mutations[1].data.sha, 'current');
  assert.equal(mutations[2].data.base, 'main');
});

test('restore refuses stale heads and unsafe paths', async () => {
  assert.equal(validPath('content/media/../secret'), false);
  assert.equal(validPath('.github/workflows/pages.yml'), false);
  const github = gitHub('example/repo', { token: 'test', request: async (_url, { method }) => {
    assert.equal(method, 'GET');
    return Response.json({ object: { sha: main } });
  } });
  await assert.rejects(github.restore(file, prior, prior), /main 已更新/);
  await assert.rejects(github.restore('../secret', prior, main), /路徑/);
});

test('deployment success requires a matching live marker', () => {
  const run = { head_sha: main, status: 'completed', conclusion: 'success' };
  assert.equal(runLabel(run, main), '目前上線');
  assert.notEqual(runLabel(run, prior), '目前上線');
  assert.notEqual(runLabel(run, null), '目前上線');
  assert.equal(runLabel({ ...run, conclusion: 'failure' }, main), '未完成部署');
});
