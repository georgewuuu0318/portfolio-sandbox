import settings from './site.json';
import { categoryConflicts, categoryError } from './categories.mjs';

interface Entry {
  url?: string;
  frontmatter: {
    title: string;
    description?: string;
    date?: string;
    published?: boolean;
    pinned?: boolean;
    category?: string;
    cover?: string;
    coverAlt?: string;
    tags?: string[];
  };
}
const pageFiles = import.meta.glob<Entry>('../../content/pages/*.md', { eager: true });
const workFiles = import.meta.glob<Entry>('../../content/works/*.md', { eager: true });
const journalFiles = import.meta.glob<Entry>('../../content/journal/*.md', { eager: true });

function publishedEntries(files: Record<string, Entry>) {
  return Object.entries(files)
    .filter(([, entry]) => entry.frontmatter.published === true)
    .map(([file, entry]) => ({
      ...entry.frontmatter,
      date: displayDate(entry.frontmatter.date),
      slug: file.split('/').at(-1)!.replace(/\.md$/, ''),
    }))
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))
      || (b.date ?? '').localeCompare(a.date ?? ''));
}

export function displayDate(value?: string) {
  return typeof value === 'string' ? value.replace(/^(\d{4}-\d{2}-\d{2})T.*$/, '$1') : '';
}

export const pages = publishedEntries(pageFiles);
export const works = publishedEntries(workFiles);
export const journal = publishedEntries(journalFiles);
export const publicCategoryReferences = works.flatMap(({ title, category }) => category ? [{ title, category }] : []);

if (import.meta.env.PROD) {
  const conflicts = categoryConflicts(settings.categories, Object.values(workFiles).map(({ frontmatter }) => frontmatter));
  if (conflicts.length) throw new Error(categoryError(conflicts));
}
export function href(path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return path ? base + '/' + path.replace(/^\/+|\/+$/g, '') + '/' : base + '/';
}
export function asset(path: string) {
  if (/^(https?:\/\/)/i.test(path)) return path;
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(path)) return '';
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\/+/, '');
}
