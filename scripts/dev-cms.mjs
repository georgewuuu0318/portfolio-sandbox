import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const astro = fileURLToPath(new URL('node_modules/astro/astro.js', root));
const cms = fileURLToPath(new URL('scripts/cms.mjs', root));
const port = process.env.PORTFOLIO_PORT || '4322';
const env = { ...process.env, CMS_ORIGIN: 'http://127.0.0.1:' + port };
const options = { cwd: fileURLToPath(root), stdio: 'inherit', env };
const processes = [
  spawn(process.execPath, [cms], options),
  spawn(process.execPath, [astro, 'dev', '--host', '127.0.0.1', '--port', port], options),
];
function stop() {
  for (const child of processes) if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop);
for (const child of processes) child.on('exit', (code) => {
  if (code) process.exitCode = code;
  stop();
});
