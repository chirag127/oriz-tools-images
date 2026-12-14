# oriz-tools-images

The images sub of ORIZ tools, served at `/tools/images/`. Thirteen free image tools that run in the browser. Files never leave the device.

Tools: compress, compress to size (KB), resize, crop, convert (JPG, PNG, WebP, AVIF, HEIC), passport photo, remove background, remove EXIF, OCR, rotate and flip, add text (meme), QR maker and scanner, favicon maker.

## Layout

- `site/` Astro 7 static site with React islands, Tailwind v4, shadcn/ui from `@chirag127/oriz-shell`.
- `site/src/lib/` pure logic with unit tests in `site/tests/`.
- `site/src/islands/` React islands, one per tool.
- `site/src/pages/tools/images/<tool>/` one page per tool using the kit `ToolPage` layout.
- `subs/` reserved for child repos (empty).

## Commands

Run inside `site/`:

| Job | Command |
| --- | --- |
| Install | `pnpm install` |
| Test | `pnpm test` |
| Build | `pnpm build` (output in `site/out/`) |
| Preview | `pnpm preview` |

## Network use

Image work happens locally. Three tools fetch open model or language data once, from a CDN, and cache it in the browser: OCR (tesseract language data), remove background (ONNX model) and HEIC conversion (bundled, no fetch). No image is ever uploaded.
