import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const origin = process.env.CMS_ORIGIN ?? 'http://127.0.0.1:4322';
const child = spawn(process.execPath, [require.resolve('decap-server')], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, GIT_REPO_DIRECTORY: root, PORT: process.env.CMS_PORT || '8081', MODE: process.env.CMS_MODE === 'git' ? 'git' : 'fs', BIND_HOST: '127.0.0.1', ORIGIN: origin },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => { process.exitCode = code ?? 0; });
