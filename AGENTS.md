# oriz-tools-images agent instructions

Repo `chirag127/oriz-tools-images`: the images sub of ORIZ tools at `/tools/images/`. Parent: `oriz-tools`.

- Layout: `site/` (Astro 7 static, React islands, Tailwind v4, shadcn/ui via `@chirag127/oriz-shell`) and `subs/` (empty).
- Static only. No server, no Next.js. Every tool runs in the browser. Free only.
- Logic goes in `site/src/lib/` as pure functions with a Vitest test in `site/tests/`. Browser code stays in `canvas.ts` and `islands/`.
- Each tool has a page at `site/src/pages/tools/images/<slug>/index.astro` using `ToolPageLayout` and an entry in `site/src/lib/tools.ts`.
- Run `pnpm test` and `pnpm build` inside `site/` before committing.
- Internal links end with `/`. Never commit secrets.
