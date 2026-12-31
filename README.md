# TypingTurbo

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

Settings, theme, last test and best scores are kept in localStorage (`src/scripts/storage.ts`), and so is every finished run
(`src/scripts/history.ts`, shown at `/my-results`),
which users can erase from Settings. `/my-results` can download all of it as a backup and restore it (`src/scripts/backup.ts`). Nothing is sent to a server.

Themes live in `src/config/themes.ts`; see `docs/ARTWORK.md` for the artwork specification.
Scoring formulas are documented at the top of `src/engine/Statistics.ts`.

## Pages

- `/programming-typing-test` and one `/<language>-typing-test` per language. To add one, put four snippets in `src/data/programming/<id>.txt` (each after a `=== Title` line) and an entry in `src/config/languages.ts`.
- `/daily-typing-challenge` picks its passage from `src/data/passages/daily.json` by date (`src/engine/Daily.ts`), so it needs no server.
- `/typing-lessons` and one page per lesson. Lessons are listed in `src/config/lessons.ts`; `src/engine/Lesson.ts` writes their text from the keys taught so far.
- `/typing-games` and one page per game. Games live in `src/games`; `play.ts` handles input, pausing and scores for all of them.
- `/sitemap.xml` is generated from the same lists.

## Motion

`src/config/scenes.ts` gives each theme its drifting shapes; `src/scripts/scene.ts` draws them in 3D on a canvas without a library.
Following a link in full screen opens the page in a frame, because browsers end full screen on every page load (`src/scripts/fullscreen.ts`).

## Sharing

"Challenge a friend" puts the seed of the text and the speed to beat in the link (`?race=`, see `src/config/modes.ts`), so it needs no server. Editing the stored passages changes the text behind older links.
Link preview pictures are in `public/og` (1200 x 630).

## Keys

Tab restarts everywhere, code and games included; Escape does too, or stops a game. In code, Enter also counts as the space after a finished word, because long lines can wrap on narrow screens.
A lesson counts as learnt at 95% accuracy (`src/scripts/lesson-progress.ts`).
