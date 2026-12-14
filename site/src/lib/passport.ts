/** Passport photo sizes and layout math. Pure functions. */

export interface PassportPreset {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

/** Common sizes. Always check the rules of the office that asks for the photo. */
export const PASSPORT_PRESETS: readonly PassportPreset[] = [
  { id: '35x45', label: '35 x 45 mm (UK, EU, Australia and many visas)', widthMm: 35, heightMm: 45 },
  { id: '51x51', label: '51 x 51 mm, 2 x 2 in (US, India passport)', widthMm: 51, heightMm: 51 },
  { id: '33x48', label: '33 x 48 mm (China)', widthMm: 33, heightMm: 48 },
  { id: '50x70', label: '50 x 70 mm (Canada)', widthMm: 50, heightMm: 70 },
  { id: '25x35', label: '25 x 35 mm (small ID photo)', widthMm: 25, heightMm: 35 },
];

export function mmToPx(mm: number, dpi: number): number {
  return Math.max(1, Math.round((mm / 25.4) * dpi));
}

export function photoPixels(preset: PassportPreset, dpi: number): { width: number; height: number } {
  return { width: mmToPx(preset.widthMm, dpi), height: mmToPx(preset.heightMm, dpi) };
}

/**
 * Source rectangle for a photo of the given aspect ratio.
 * zoom 1 uses the largest fitting rectangle. Higher zoom crops tighter.
 * offsetX and offsetY (-1 to 1) move the rectangle inside the free space.
 */
export function passportCrop(
  imgW: number,
  imgH: number,
  aspect: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
): { x: number; y: number; width: number; height: number } {
  const z = Math.max(1, zoom);
  let baseW: number;
  let baseH: number;
  if (imgW / imgH > aspect) {
    baseH = imgH;
    baseW = imgH * aspect;
  } else {
    baseW = imgW;
    baseH = imgW / aspect;
  }
  const width = baseW / z;
  const height = baseH / z;
  const slackX = imgW - width;
  const slackY = imgH - height;
  const ox = Math.min(1, Math.max(-1, offsetX));
  const oy = Math.min(1, Math.max(-1, offsetY));
  return {
    x: Math.round((slackX / 2) * (1 + ox)),
    y: Math.round((slackY / 2) * (1 + oy)),
    width: Math.round(width),
    height: Math.round(height),
  };
}

export interface SheetSlot {
  x: number;
  y: number;
}

/** Grid of photos on a print sheet. Returns top-left positions in pixels. */
export function sheetLayout(
  sheetW: number,
  sheetH: number,
  photoW: number,
  photoH: number,
  gap: number,
  margin: number,
): { slots: SheetSlot[]; cols: number; rows: number } {
  const usableW = sheetW - margin * 2;
  const usableH = sheetH - margin * 2;
  const cols = Math.max(0, Math.floor((usableW + gap) / (photoW + gap)));
  const rows = Math.max(0, Math.floor((usableH + gap) / (photoH + gap)));
  const gridW = cols * photoW + Math.max(0, cols - 1) * gap;
  const gridH = rows * photoH + Math.max(0, rows - 1) * gap;
  const startX = Math.round((sheetW - gridW) / 2);
  const startY = Math.round((sheetH - gridH) / 2);
  const slots: SheetSlot[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      slots.push({ x: startX + c * (photoW + gap), y: startY + r * (photoH + gap) });
    }
  }
  return { slots, cols, rows };
}
