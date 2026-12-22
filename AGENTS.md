# oriz-tools-images agent instructions

## Commands

Run in `site`; commands come from `site/package.json`.

- Install: `pnpm install`.
- dev: `pnpm run dev`.
- build: `pnpm run build`.
- typecheck: `pnpm run typecheck`.
- test: `pnpm run test`.
- preview: `pnpm run preview`.

## Ownership

- This scope is `subs/oriz-tools/subs/oriz-tools-images` inside the ORIZ family.
- Repository knowledge: [okf/index.md](./okf/index.md).
- Family instructions: [oriz-site AGENTS.md](../../../../AGENTS.md).
- Workspace standards: [C:/ws/AGENTS.md](../../../../../../../../AGENTS.md).
- Parent bundle: [okf/index.md](../../okf/index.md).
- Put implementation details and review lessons in the owning repository bundle. Work in the child first, then update parent Git pointers bottom-up.

## Rules

- Keep pure logic in site/src/lib and UI thin. Do not upload files when the page promises on-device processing.
- Use the existing tool registry and generation scripts; do not hand-maintain duplicate page metadata.
- Keep credentials out of tracked files. Preserve existing child work. Do not create CLAUDE.md or log.md.
