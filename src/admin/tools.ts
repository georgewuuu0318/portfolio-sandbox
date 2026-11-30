import { gitHub, runLabel } from './release.mjs';

const panel = document.querySelector<HTMLElement>('#release-tools');
if (panel?.dataset.repo) {
  const repo = panel.dataset.repo;
  const status = document.querySelector<HTMLElement>('#deployment-status')!;
  const runList = document.querySelector<HTMLUListElement>('#deployment-runs')!;
  const historyStatus = document.querySelector<HTMLElement>('#history-status')!;
  const versions = document.querySelector<HTMLUListElement>('#history-versions')!;
  const archive = document.querySelector<HTMLAnchorElement>('#backup-download')!;
  const publicRepo = gitHub(repo);

  function token() {
    try {
      const user = JSON.parse(localStorage.getItem('decap-cms-user') ?? 'null');
      return typeof user?.token === 'string' ? user.token : '';
    } catch { return ''; }
  }

  function link(url: string, text: string) {
    const element = document.createElement('a');
    element.href = url;
    element.className = 'plain-link';
    element.textContent = text;
    return element;
  }

  function message(error: unknown) {
    return error instanceof Error ? error.message : '操作失敗，請稍後再試。';
  }

  async function refresh() {
    runList.replaceChildren();
    status.textContent = '讀取部署狀態…';
    const [marker, runs, head] = await Promise.allSettled([
      fetch(panel!.dataset.marker!, { cache: 'no-store' }).then(async (response) => response.ok ? (await response.json()).commit : null),
      publicRepo.runs(),
      publicRepo.head(),
    ]);
    const deployed = marker.status === 'fulfilled' && /^[a-f0-9]{40}$/.test(marker.value ?? '') ? marker.value : null;
    status.textContent = deployed ? '目前公開版本 ' + deployed.slice(0, 10) : '目前公開版本尚無法確認。';
    if (head.status === 'fulfilled') {
      archive.href = 'https://github.com/' + repo + '/archive/' + head.value + '.zip';
      archive.textContent = '下載 ' + head.value.slice(0, 10) + ' 快照 ZIP';
    }
    if (runs.status === 'rejected') {
      status.append(' ', message(runs.reason), ' ', link('https://github.com/' + repo + '/actions/workflows/pages.yml', '查看 GitHub Actions'));
      return;
    }
    for (const run of runs.value.filter((run: any) => run.event !== 'pull_request')) {
      const li = document.createElement('li');
      li.append(run.head_sha.slice(0, 10) + '　' + runLabel(run, deployed) + '　',
        link('https://github.com/' + repo + '/actions/runs/' + run.id, '查看紀錄'));
      runList.append(li);
    }
  }

  document.querySelector('#refresh-runs')!.addEventListener('click', refresh);
  document.querySelector<HTMLFormElement>('#history-form')!.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const submit = form.querySelector<HTMLButtonElement>('button')!;
    const path = new FormData(form).get('path')?.toString().trim() ?? '';
    versions.replaceChildren();
    historyStatus.textContent = '讀取檔案歷程…';
    submit.disabled = true;
    try {
      const github = gitHub(repo, { token: token() });
      const { latest, commits } = await github.history(path);
      historyStatus.textContent = commits.length ? '選擇版本後，可建立還原 PR。合併前可檢查差異。' : '找不到這個路徑的歷程。';
      for (const commit of commits) {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = '建立還原 PR';
        button.disabled = !token();
        button.addEventListener('click', async () => {
          if (!confirm('將 ' + path + ' 還原至 ' + commit.sha.slice(0, 10) + ' 並建立 PR？')) return;
          for (const action of versions.querySelectorAll('button')) action.disabled = true;
          historyStatus.textContent = '正在建立還原 PR…';
          try {
            const pull = await github.restore(path, commit.sha, latest);
            historyStatus.replaceChildren('已建立還原 PR。', link('https://github.com/' + repo + '/pull/' + pull.number, '在 GitHub 查看差異'));
          } catch (error) {
            historyStatus.textContent = message(error);
          } finally {
            for (const action of versions.querySelectorAll('button')) action.disabled = !token();
          }
        });
        li.append(link('https://github.com/' + repo + '/commit/' + commit.sha,
          commit.sha.slice(0, 10) + '　' + commit.commit.message.split('\n')[0]), ' ', button);
        versions.append(li);
      }
      if (commits.length && !token()) historyStatus.append(' 建立 PR 前，請先回管理後台登入。');
    } catch (error) {
      historyStatus.textContent = message(error);
    } finally {
      submit.disabled = false;
    }
  });
  void refresh();
}
