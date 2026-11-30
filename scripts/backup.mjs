import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const destination = process.argv[2];
if (!destination || !destination.endsWith('.bundle') || existsSync(resolve(destination))) {
  console.error('請指定尚不存在的 .bundle 檔案路徑。');
  process.exit(1);
}

function git(args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error || result.status !== 0) throw new Error(result.stderr?.trim() || String(result.error));
  return result.stdout;
}

try {
  if (git(['status', '--porcelain', '--untracked-files=normal']).trim()) {
    throw new Error('工作樹有未提交的資料。請先確認並提交要備份的檔案。');
  }
  git(['bundle', 'create', resolve(destination), '--all']);
  git(['bundle', 'verify', resolve(destination)]);
  console.log('已驗證完整 Git 備份：' + resolve(destination));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
