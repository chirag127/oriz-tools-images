/**
 * Browser image work with canvas and createImageBitmap. Nothing here runs at build time.
 * Every re-encode drops EXIF and GPS data. Quality values are 0 to 1.
 */
import { EXT, type Fmt, MIME } from './imageMath';
import { cropForAspect, isHeic, rotatedSize } from './imageOps';
import { fontSizeFor, wrapText } from './textLayout';

export interface LoadedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  name: string;
  type: string;
  size: number;
}

/** Decode a file. HEIC and HEIF are converted first, the rest go straight to the browser decoder. */
export async function loadImage(file: File): Promise<LoadedImage> {
  let source: Blob = file;
  if (isHeic(file.name, file.type)) {
    const { default: heic2any } = await import('heic2any');
    const out = await heic2any({ blob: file, toType: 'image/png' });
    source = Array.isArray(out) ? (out[0] as Blob) : out;
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`${file.name} could not be read as an image.`);
  }
  return { bitmap, width: bitmap.width, height: bitmap.height, name: file.name, type: file.type, size: file.size };
}

export function drawCanvas(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not available in this browser.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  draw(ctx);
  return canvas;
}

function whiteFill(ctx: CanvasRenderingContext2D, fmt: Fmt, w: number, h: number): void {
  if (fmt === 'jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, fmt: Fmt, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => {
        if (!blob) reject(new Error('The image could not be saved.'));
        else if (blob.type !== MIME[fmt])
          reject(new Error(`This browser cannot save ${fmt.toUpperCase()} files. Pick another format.`));
        else resolve(blob);
      },
      MIME[fmt],
      fmt === 'png' ? undefined : Math.min(1, Math.max(0.01, quality)),
    );
  });
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RenderOpts {
  fmt: Fmt;
  width?: number;
  height?: number;
  src?: Rect;
}

export function renderToCanvas(img: LoadedImage, o: RenderOpts): HTMLCanvasElement {
  const src = o.src ?? { x: 0, y: 0, width: img.width, height: img.height };
  const w = o.width ?? src.width;
  const h = o.height ?? src.height;
  return drawCanvas(w, h, ctx => {
    whiteFill(ctx, o.fmt, w, h);
    ctx.drawImage(img.bitmap, src.x, src.y, src.width, src.height, 0, 0, w, h);
  });
}

export function encode(img: LoadedImage, o: RenderOpts, quality: number): Promise<Blob> {
  return canvasToBlob(renderToCanvas(img, o), o.fmt, quality);
}

export function renderRotated(
  img: LoadedImage,
  angle: number,
  flipH: boolean,
  flipV: boolean,
  fmt: Fmt,
  scale = 1,
): HTMLCanvasElement {
  const w = img.width * scale;
  const h = img.height * scale;
  const size = rotatedSize(w, h, angle);
  return drawCanvas(size.width, size.height, ctx => {
    whiteFill(ctx, fmt, size.width, size.height);
    ctx.translate(size.width / 2, size.height / 2);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img.bitmap, -w / 2, -h / 2, w, h);
  });
}

export interface MemeOpts {
  top: string;
  bottom: string;
  sizePct: number;
  color: string;
  outline: number;
  upper: boolean;
}

export function renderMeme(img: LoadedImage, o: MemeOpts, fmt: Fmt, scale = 1): HTMLCanvasElement {
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  return drawCanvas(w, h, ctx => {
    whiteFill(ctx, fmt, w, h);
    ctx.drawImage(img.bitmap, 0, 0, w, h);
    const fs = fontSizeFor(w, o.sizePct);
    ctx.font = `bold ${fs}px Impact, "Arial Black", "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineJoin = 'round';
    ctx.lineWidth = (fs * o.outline) / 50;
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = o.color;
    const measure = (s: string): number => ctx.measureText(s).width;
    const prep = (t: string): string => (o.upper ? t.toUpperCase() : t);
    const lineHeight = fs * 1.1;
    const pad = Math.round(fs * 0.3);
    const draw = (lines: string[], y0: number): void => {
      lines.forEach((line, i) => {
        const y = y0 + i * lineHeight;
        if (o.outline > 0) ctx.strokeText(line, w / 2, y);
        ctx.fillText(line, w / 2, y);
      });
    };
    if (o.top.trim()) draw(wrapText(prep(o.top), w * 0.94, measure), pad);
    if (o.bottom.trim()) {
      const lines = wrapText(prep(o.bottom), w * 0.94, measure);
      draw(lines, h - pad - lines.length * lineHeight);
    }
  });
}

/** Centered square crop scaled to size by size pixels. */
export function renderSquare(img: LoadedImage, size: number): HTMLCanvasElement {
  const r = cropForAspect(img.width, img.height, 1, 1);
  return drawCanvas(size, size, ctx => {
    ctx.drawImage(img.bitmap, r.x, r.y, r.width, r.height, 0, 0, size, size);
  });
}

const support = new Map<Fmt, boolean>();

/** Can this browser save the format? PNG always. JPEG and WebP almost always. AVIF in newer browsers. */
export async function supportsFormat(fmt: Fmt): Promise<boolean> {
  if (fmt === 'png') return true;
  const known = support.get(fmt);
  if (known !== undefined) return known;
  let ok = false;
  try {
    const blob = await canvasToBlob(
      drawCanvas(2, 2, () => {}),
      fmt,
      0.8,
    );
    ok = blob.type === MIME[fmt];
  } catch {
    ok = false;
  }
  support.set(fmt, ok);
  return ok;
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function bytesToBlob(bytes: Uint8Array, type: string): Blob {
  return new Blob([bytes as BlobPart], { type });
}

export async function blobToBytes(blob: Blob): Promise<Uint8Array> {
  return new Uint8Array(await blob.arrayBuffer());
}

export function fileNameFor(base: string, fmt: Fmt): string {
  return `${base}.${EXT[fmt]}`;
}
