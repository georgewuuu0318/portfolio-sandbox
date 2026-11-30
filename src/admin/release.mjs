const repositoryPattern = /^[\w.-]+\/[\w.-]+$/;
const shaPattern = /^[0-9a-f]{40}$/;
const editablePaths = /^(content\/(?:pages|works|journal)\/[^/]+\.md|content\/media\/.+|src\/config\/(?:site|appearance)\.json)$/;
export const validPath = (path) => typeof path === 'string' && editablePaths.test(path) &&
  path.split('/').every((part) => part && part !== '.' && part !== '..' && !/[\\\u0000-\u001f]/.test(part));

export function gitHub(repo, { token = '', request = fetch, nonce = () => crypto.randomUUID() } = {}) {
  if (!repositoryPattern.test(repo)) throw new Error('網站儲存庫設定無效。');
  const root = 'https://api.github.com/repos/' + repo;

  async function api(path, { method = 'GET', data, missing = false } = {}) {
    const response = await request(root + path, {
      method,
      headers: { Accept: 'application/vnd.github+json', ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(data ? { 'Content-Type': 'application/json' } : {}) },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
    if (response.status === 404 && missing) return null;
    if (!response.ok) throw new Error('GitHub API 回應 ' + response.status + '。請確認權限及請求限制。');
    return response.json();
  }

  async function head() {
    return (await api('/git/ref/heads/main')).object.sha;
  }

  function entryPath(path, ref) {
    if (!validPath(path) || !shaPattern.test(ref)) throw new Error('檔案路徑或版本不符合還原範圍。');
    return '/contents/' + path.split('/').map(encodeURIComponent).join('/');
  }

  async function history(path) {
    if (!validPath(path)) throw new Error('請指定作品、文章、自訂頁面、媒體或網站設定的檔案路徑。');
    const latest = await head();
    const commits = await api('/commits?' + new URLSearchParams({ sha: latest, path, per_page: '30' }));
    return { latest, commits };
  }

  async function restore(path, version, expectedHead) {
    if (!token) throw new Error('請先從管理後台以 GitHub 登入。');
    const currentHead = await head();
    if (currentHead !== expectedHead) throw new Error('main 已更新。請重新讀取歷程再還原。');
    const endpoint = entryPath(path, version);
    const comparison = await api('/compare/' + version + '...' + currentHead + '?per_page=1');
    if (!['ahead', 'identical'].includes(comparison.status)) throw new Error('指定版本不在 main 的歷史中。');
    const prior = await api(endpoint + '?ref=' + version, { missing: true });
    if (prior?.type !== 'file' || prior.encoding !== 'base64' || typeof prior.content !== 'string') {
      throw new Error('此版本無可還原的檔案，或檔案超過 GitHub Contents API 的 1 MB 檔案編輯上限。');
    }
    const current = await api(endpoint + '?ref=' + currentHead, { missing: true });
    if (current?.sha === prior.sha) throw new Error('目前檔案已是這個版本。');
    const branch = 'restore/' + nonce();
    const title = '還原 ' + path;
    await api('/git/refs', { method: 'POST', data: { ref: 'refs/heads/' + branch, sha: currentHead } });
    try {
      await api(endpoint, { method: 'PUT', data: {
        message: title, branch, content: prior.content.replace(/\s+/g, ''), ...(current ? { sha: current.sha } : {}),
      } });
      if (await head() !== currentHead) throw new Error('main 在還原過程中已更新。先重新檢查差異。');
      return await api('/pulls', { method: 'POST', data: { title, head: branch, base: 'main',
        body: '還原版本 ' + version + ' 的單一檔案。請檢查內容與附件，再合併。' } });
    } catch (error) {
      throw new Error(error.message + ' 已建立分支 ' + branch + '，可在 GitHub 檢查。');
    }
  }

  const runs = async () => (await api('/actions/workflows/pages.yml/runs?branch=main&per_page=8')).workflow_runs;
  return { history, restore, runs, head };
}

export function runLabel(run, deployed) {
  if (run.status !== 'completed') return '建置或部署中';
  if (run.conclusion !== 'success') return ({ cancelled: '已取消', skipped: '已略過' })[run.conclusion] || '未完成部署';
  if (!deployed) return '流程成功，公開版本待確認';
  return run.head_sha === deployed ? '目前上線' : '流程成功，現行版本另見上方';
}
