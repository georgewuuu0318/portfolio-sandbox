import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type { APIRoute, MarkdownInstance } from 'astro';
import site from '../../config/site';

const types: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', pdf: 'application/pdf', mp4: 'video/mp4',
  zip: 'application/zip', csv: 'text/csv', txt: 'text/plain',
};

function collect(value: unknown, paths: Set<string>) {
  if (typeof value === 'string') {
    for (const match of value.matchAll(/(?:^|[\s("'=])\/images\/([^\s"'<>()[\]?#]+)/g)) {
      const raw = match[1];
      try {
        const file = decodeURIComponent(raw);
        if (Object.hasOwn(types, file.split('.').at(-1)?.toLowerCase() ?? '') && file.split('/').every((part) => part && part !== '.' && part !== '..' && !/[\\\u0000-\u001f]/.test(part))) paths.add(file);
      } catch {}
    }
  } else if (Array.isArray(value)) {
    for (const item of value) collect(item, paths);
  } else if (value && typeof value === 'object' && !('visible' in value && value.visible === false)) {
    for (const item of Object.values(value)) collect(item, paths);
  }
}

export function getStaticPaths() {
  const paths = new Set<string>();
  collect(site.homeBlocks, paths);
  collect(site.cv.pdf, paths);
  const entries = import.meta.glob<MarkdownInstance<{ published?: boolean }>>('../../../content/{pages,works,journal}/*.md', { eager: true });
  for (const entry of Object.values(entries)) {
    if (entry.frontmatter.published !== true) continue;
    collect(entry.frontmatter, paths);
    collect(entry.rawContent(), paths);
  }
  return [...paths].map((file) => ({ params: { file } }));
}

export const GET: APIRoute = async ({ params }) => {
  const root = resolve('content/media');
  const file = params.file ?? '';
  const target = resolve(root, file);
  if (target !== root && target.startsWith(root + sep)) {
    try {
      const actualRoot = await realpath(root);
      const actualFile = await realpath(target);
      if (!actualFile.startsWith(actualRoot + sep)) return new Response(null, { status: 404 });
      const data = await readFile(actualFile);
      const type = types[file.split('.').at(-1)?.toLowerCase() ?? ''] ?? 'application/octet-stream';
      return new Response(new Uint8Array(data), { headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' } });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return new Response(null, { status: 404 });
};
