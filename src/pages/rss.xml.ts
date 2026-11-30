import type { APIRoute } from 'astro';
import site from '../config/site';
import { href, journal, works } from '../config/content';
import { escapeHtml } from '../config/blocks';

const xml = (value: string) => escapeHtml(value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''));
function parseDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().startsWith(value) ? date : null;
}

export const GET: APIRoute = ({ site: origin }) => {
  if (!origin) return new Response(null, { status: 404 });
  const website = new URL(href(), origin).href;
  const items = [...journal.map((entry) => ({ ...entry, section: 'journal' })),
    ...works.map((entry) => ({ ...entry, section: 'works' }))]
    .map((entry) => ({ ...entry, timestamp: parseDate(entry.date) }))
    .sort((a, b) => (b.timestamp?.valueOf() ?? -Infinity) - (a.timestamp?.valueOf() ?? -Infinity))
    .slice(0, 30)
    .map(({ title, description, section, slug, timestamp }) => {
      const url = xml(new URL(href(section + '/' + slug), origin).href);
      return '<item><title>' + xml(title) + '</title><link>' + url + '</link><guid>' + url + '</guid>' +
        (description ? '<description>' + xml(description) + '</description>' : '') +
        (timestamp ? '<pubDate>' + timestamp.toUTCString() + '</pubDate>' : '') + '</item>';
    });
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>' + xml(site.name) +
    '</title><link>' + xml(website) + '</link><description>' + xml(site.description) +
    '</description><language>zh-TW</language>' + items.join('') + '</channel></rss>';
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
