/** Pure image helpers with no DOM access. Browser work lives in canvas.ts. */

const max1 = (n: number): number => Math.max(1, Math.round(n));

/** Target size for a resize. With keepAspect and only one side given, the other follows. */
export function exactDimensions(
  origW: number,
  origH: number,
  w: number | null,
  h: number | null,
  keepAspect: boolean,
): { width: number; height: number } {
  if (origW <= 0 || origH <= 0) return { width: 0, height: 0 };
  const cw = w && w > 0 ? Math.round(w) : null;
  const ch = h && h > 0 ? Math.round(h) : null;
  if (!keepAspect) return { width: cw ?? origW, height: ch ?? origH };
  if (cw && ch) {
    const s = Math.min(cw / origW, ch / origH);
    return { width: max1(origW * s), height: max1(origH * s) };
  }
  if (cw) return { width: cw, height: max1((origH * cw) / origW) };
  if (ch) return { width: max1((origW * ch) / origH), height: ch };
  return { width: origW, height: origH };
}

/** Largest centered rectangle with the given aspect ratio inside the image. */
export function cropForAspect(
  imgW: number,
  imgH: number,
  ratioW: number,
  ratioH: number,
): { x: number; y: number; width: number; height: number } {
  if (imgW <= 0 || imgH <= 0 || ratioW <= 0 || ratioH <= 0) return { x: 0, y: 0, width: imgW, height: imgH };
  const ratio = ratioW / ratioH;
  let width: number;
  let height: number;
  if (imgW / imgH > ratio) {
    height = imgH;
    width = Math.round(imgH * ratio);
  } else {
    width = imgW;
    height = Math.round(imgW / ratio);
  }
  return { x: Math.floor((imgW - width) / 2), y: Math.floor((imgH - height) / 2), width, height };
}

/** HEIC and HEIF files need a decoder before the canvas can read them. */
export function isHeic(name: string, type = ''): boolean {
  return /\.(heic|heif)$/i.test(name) || /^image\/hei[cf]$/i.test(type);
}

/** Size of the box that holds a w by h image rotated by deg degrees. */
export function rotatedSize(w: number, h: number, deg: number): { width: number; height: number } {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return { width: max1(w * cos + h * sin), height: max1(w * sin + h * cos) };
}

export const MIN_QUALITY = 0.05;
export const MAX_QUALITY = 0.95;
export const DEFAULT_SCALES: readonly number[] = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2];

export interface FitResult<T> {
  result: T;
  quality: number;
  scale: number;
  /** True when the result is at or under the target size. */
  met: boolean;
}

/**
 * Find the best quality whose encoded size stays at or under targetBytes.
 * If even the lowest quality is too big, the image is scaled down step by step.
 * When nothing fits, the smallest result seen is returned with met = false.
 */
export async function fitToSize<T extends { size: number }>(
  encode: (quality: number, scale: number) => Promise<T>,
  targetBytes: number,
  scales: readonly number[] = DEFAULT_SCALES,
): Promise<FitResult<T>> {
  let smallest: FitResult<T> | null = null;
  for (const scale of scales) {
    const low = await encode(MIN_QUALITY, scale);
    if (!smallest || low.size < smallest.result.size) {
      smallest = { result: low, quality: MIN_QUALITY, scale, met: false };
    }
    if (low.size > targetBytes) continue;
    const high = await encode(MAX_QUALITY, scale);
    if (high.size <= targetBytes) return { result: high, quality: MAX_QUALITY, scale, met: true };
    let best = { result: low, quality: MIN_QUALITY };
    let lo = MIN_QUALITY;
    let hi = MAX_QUALITY;
    for (let i = 0; i < 7; i += 1) {
      const mid = (lo + hi) / 2;
      const r = await encode(mid, scale);
      if (r.size <= targetBytes) {
        best = { result: r, quality: mid };
        lo = mid;
      } else {
        hi = mid;
      }
    }
    return { ...best, scale, met: true };
  }
  if (!smallest) throw new Error('No scales to try');
  return smallest;
}

/** Map a MIME type to an output format we can write. Returns null for others. */
export function fmtFromMime(type: string): 'png' | 'jpeg' | 'webp' | 'avif' | null {
  const t = type.toLowerCase();
  if (t === 'image/png') return 'png';
  if (t === 'image/jpeg' || t === 'image/jpg') return 'jpeg';
  if (t === 'image/webp') return 'webp';
  if (t === 'image/avif') return 'avif';
  return null;
}
