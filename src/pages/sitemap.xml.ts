import type { APIRoute } from 'astro';
import { GAMES, gamePath } from '../config/games';
import { CODE_LANGUAGES, languagePath } from '../config/languages';
import { LESSONS, lessonPath } from '../config/lessons';
import { SITE } from '../config/site';

/** Theme pages are left out: they hold the same test in other colours. */
const paths = [
  '/',
  '/programming-typing-test',
  ...CODE_LANGUAGES.map(({ id }) => languagePath(id)),
  '/daily-typing-challenge',
  '/typing-lessons',
  ...LESSONS.map(({ id }) => lessonPath(id)),
  '/typing-games',
  ...GAMES.map(({ id }) => gamePath(id)),
];

export const GET: APIRoute = () => {
  const urls = paths.map((path) => `  <url><loc>${new URL(path, SITE.url).href}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
