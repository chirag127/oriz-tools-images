// Checks the built pages in out/ use the shared kit shell. Run `pnpm build` first.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { IMAGE_TOOLS } from '../src/lib/tools';

const out = join(import.meta.dirname, '..', 'out', 'tools', 'images');
const page = (path: string): string => {
  const file = join(out, path, 'index.html');
  if (!existsSync(file)) throw new Error(`Missing ${file}. Run pnpm build first.`);
  return readFileSync(file, 'utf8');
};
const headerOf = (html: string): string => html.match(/<header data-oriz-header[\s\S]*?<\/header>/)?.[0] ?? '';
const sidebarOf = (html: string): string => html.match(/<nav aria-label="Image tools"[\s\S]*?<\/nav>/)?.[0] ?? '';
const footerOf = (html: string): string => html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';

const pages = ['', ...IMAGE_TOOLS.map((t) => t.slug)];

describe('built pages use the kit shell', () => {
  it.each(pages)('page "%s": header, sidebar, frame and footer', (path) => {
    const html = page(path);
    const header = headerOf(html);
    expect(header).not.toBe('');
    expect(header).not.toContain('rounded-full');
    expect(html).not.toMatch(/\bsticky\b/);
    expect(html).toContain('data-oriz-frame-grid');
    const sidebar = sidebarOf(html);
    expect(sidebar).toContain('data-oriz-sidebar-heading');
    for (const t of IMAGE_TOOLS) expect(sidebar).toContain(`href="/tools/images/${t.slug}/"`);
    const footer = footerOf(html);
    expect(footer).toContain('AGPL-3.0-or-later');
    expect(footer).toContain('href="/legal/cookies/">Cookies<');
    expect(html).not.toMatch(/\bMIT\b/);
    expect(html).not.toContain('Cookie policy');
  });

  it('marks the current tool in the sidebar', () => {
    const sidebar = sidebarOf(page('resize'));
    expect(sidebar).toMatch(/<a href="\/tools\/images\/resize\/" aria-current="page"/);
  });

  it('home lists every tool as a kit link card with a description', () => {
    const html = page('');
    const cards = html.match(/<a href="\/tools\/images\/[^"]+\/" class="group\/card /g) ?? [];
    expect(cards.length).toBe(IMAGE_TOOLS.length);
    expect((html.match(/data-oriz-card-description/g) ?? []).length).toBe(IMAGE_TOOLS.length);
  });

  it('related tools on a tool page are kit link cards', () => {
    const html = page('resize');
    const related = html.match(/<section aria-labelledby="related"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(related).toContain('class="group/card ');
  });

  it('site CSS imports the kit shell.css and has no hand-written kit @source', () => {
    const css = readFileSync(join(import.meta.dirname, '..', 'src', 'styles', 'global.css'), 'utf8');
    expect(css).toContain("@import '@chirag127/oriz-shell/shell.css';");
    expect(css).not.toMatch(/@source[^;]*oriz-shell/);
  });

  it('the built CSS has the kit header nav classes', () => {
    const dir = join(out, '_astro');
    const css = readdirSync(dir)
      .filter((f) => f.endsWith('.css'))
      .map((f) => readFileSync(join(dir, f), 'utf8'))
      .join('\n');
    expect(css).toContain('.rounded-\\[0\\.5rem\\]');
  });
});
