const repository = process.env.PORTFOLIO_REPO ?? '';
const worker = process.env.PORTFOLIO_OAUTH_URL ?? '';
const commit = process.env.PORTFOLIO_COMMIT ?? '';
function validOrigin(value: string) {
  try { return value.startsWith('https://') && new URL(value).origin === value; } catch { return false; }
}
export const repo = /^[\w.-]+\/[\w.-]+$/.test(repository) ? repository : '';
export const oauth = validOrigin(worker) ? worker : '';
export const sha = /^[0-9a-f]{40}$/.test(commit) ? commit : '';
