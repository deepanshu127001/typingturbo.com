# keytempo

A static, private typing test built with Astro, TypeScript and Tailwind CSS v4.

```
npm install
npm run dev      # http://localhost:4321
npm test         # engine, statistics, URL and theme checks
npm run check    # types
npm run build    # static output in dist/
```

Deploy to Cloudflare Pages with build command `npm run build` and output directory `dist`.
The production domain is set in `astro.config.mjs` and `src/config/site.ts`.

Settings, theme, last test and best scores are kept in one localStorage entry (`src/scripts/storage.ts`),
which users can erase from Settings. Nothing is sent to a server.

Themes live in `src/config/themes.ts`; see `docs/ARTWORK.md` for the artwork specification.
Scoring formulas are documented at the top of `src/engine/Statistics.ts`.

## Pages

- `/programming-typing-test` and one `/<language>-typing-test` per language. To add one, put four snippets in `src/data/programming/<id>.txt` (each after a `=== Title` line) and an entry in `src/config/languages.ts`.
- `/daily-typing-challenge` picks its passage from `src/data/passages/daily.json` by date (`src/engine/Daily.ts`), so it needs no server.
- `/typing-games` and one page per game. Games live in `src/games`; `play.ts` handles input, pausing and scores for all of them.
- `/sitemap.xml` is generated from the same lists.
