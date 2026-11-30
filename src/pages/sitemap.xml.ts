import type { APIRoute } from 'astro';
import { href, works, journal, pages } from '../config/content';

export const GET: APIRoute = ({ site: origin }) => {
  if (!origin) return new Response(null, { status: 404 });
  const paths = [
    ...['home', 'about', 'works', 'journal', 'cv'].map((id) => href(id === 'home' ? '' : id)),
    ...pages.map(({ slug }) => href('pages/' + slug)),
    ...works.map(({ slug }) => href('works/' + slug)),
    ...journal.map(({ slug }) => href('journal/' + slug)),
  ];
  const tags = paths.map((path) => '<url><loc>' + new URL(path, origin).href.replaceAll('&', '&amp;') + '</loc></url>');
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + tags.join('') + '</urlset>', {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
