# CLAUDE.md

Personal IT portfolio, know-how base and blog. **Read [docs/requirements.md](docs/requirements.md) before larger changes** — it is the source of truth for features, design and privacy rules.

## Commands

- `npm run dev` — Vite dev server (portfolio pages work without env vars; `/api` does not run)
- `vercel dev` — dev server including `/api` serverless functions
- `npm run validate:content` — content checks (front matter, slugs, dates, tags, skill ids, internal links)
- `npm run build` — validate → `tsc -b` → client build → SSR build → `scripts/prerender.ts`
- `npm run emulators` + `npm run seed:feed` — local Firebase with sample posts (see README)
- `npm run test:smoke` — Playwright + axe smoke/accessibility tests against the built `dist/` (CI also runs Lighthouse, see `.github/workflows/ci.yml`)

Always run `npm run build` before committing; fix all errors.

## Architecture

- `content/` → parsed and validated by the pure `src/lib/content-core/` (no Node APIs). `scripts/lib/content.ts` feeds it files from disk (+ highlight.js) for the Vite plugin `virtual:content`, the validator and the prerenderer; the admin content editor (`src/pages/admin/`) runs the same validation in the browser before committing through `api/content.ts` (GitHub API).
- `src/config/navigation.ts` — fixed menu data (paths, icons, sides); labels/order/visibility come from `content/navigation.json`, identity from `content/profile.json` (`src/config/site.ts` merges them).
- Pages read content via `useContent()` (`src/lib/content.ts`): static bundle for visitors/prerendering, the live draft in edit mode. Edit-mode UI (`ItemTools`, `AddButton`, `EditButton` from `src/lib/edit.tsx`) renders nothing for visitors; the editor itself (`src/edit/EditProvider.tsx`) is lazy-loaded for the owner only. New editable things need an `EditTarget` kind plus a form in `FormFor`. Project cards can be dragged into order (`src/components/Sortable.tsx`); the order is saved to `content/project-order.json` (optional; unlisted projects follow, featured first). `side` only switches fonts/accents; the theme is dark everywhere unless the visitor picks light with the toggle (saved), so it never flips on navigation.
- Design: Kaffee-Konstellation (after mos.caldis.me): near-black ground, Syne display / Space Grotesk text / IBM Plex Mono labels (all `@fontsource`), coffee accents. `SiteHeader.tsx` (floating bar: section chips, search, language, theme, edit, menu with every page), `ConstellationBackground.tsx` (canvas network of points; pauses in hidden tabs, still with reduced motion / data saver), `src/lib/magnetic.ts` (magnetic hover for `.btn-primary` 22 px, `.btn-ghost`/`.nav-chip`/`.icon-btn`/`[data-magnetic]` 14 px; eases 18 %/frame via CSS `translate`; fine pointers only). Cards and page bodies: `.material*`, `.card`, `.sheet` (index.css). The previous Liquid Glass design lives on branch `design/liquid-glass` (tag `liquid-glass-live`). Pages outside the header chips are in the menu and the footer page list (plain links for search engines). `/projects` opens with `ProjectCarousel` (scroll-driven 3D ring; only `--spin` is set from JS; no `preserve-3d`, which Safari flattens). Target browsers: Chrome and Safari — the smoke tests run in both (Chromium + WebKit, desktop + phone).
- Languages (EN default, DE, JA): interface strings live in `src/i18n/{en,de,ja}.ts` (use `useT()`, never hard-code visitor-facing text); short content texts are translated by `content/i18n/{de,ja}.json` (English text → translation, applied in `useContent()` via `src/lib/content-core/localize.ts`, editable in edit mode → "languages"). Know-how, projects and blog stay English. The URL decides the language: `/de/…` and `/ja/…` (router basename via `src/lib/locale-router.tsx`, so plain `<Link to="/skills">` stays correct) are prerendered in that language with hreflang alternates; DE/JA packs are lazy chunks loaded before hydrating such a page. Japanese pages use IBM Plex Sans JP, subset at build time to the characters the site uses (`scripts/lib/japanese-font.ts` → `dist/fonts/`).
- `src/lib/firebase.ts` loads Firebase lazily; never import `firebase/*` statically in components (keeps it out of the main bundle and out of prerendering).
- Feed (`src/lib/feed.ts`): public queries **must** filter `where('published', '==', true)` or the rules reject them.
- `api/` — Vercel functions; imports use `.js` extensions (NodeNext). Admin check: `api/_lib/auth.ts` (`verifyIdToken` + `ADMIN_UID`).
- Prerender: every portfolio page and article becomes `dist/<path>.html`; `spa.html` is the fallback for runtime routes (`/blog/p/:id`, `/admin`). Components must render the same on server and client (no `localStorage`/`window` during render — use effects or `useSyncExternalStore` with a server snapshot; see `useTheme`).

## Rules

- Keep skill ids and slugs stable (they are URLs and references).
- No AI features at runtime, no paid APIs, no tracking, no external requests before consent (embeds are click-to-load; fonts self-hosted).
- Never commit `.env.local`, service-account JSON or Cloudinary secrets; server secrets never get a `VITE_` prefix.
- If `firestore.rules` or `firestore.indexes.json` change: republish them in Firebase.
- Colors only via the tokens in `src/styles/tokens.css` / Tailwind names; keep WCAG AA contrast.
- Bigger changes on a branch → Vercel preview → merge to `main`.
