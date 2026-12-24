import { describe, expect, it } from 'vitest';
import { buildIco, buildZip, crc32, faviconHtml, webManifest } from '../src/lib/archive';
import { isJpegBytes, readExif, stripJpegMetadata } from '../src/lib/exif';
import { baseName, formatBytes, percentSaved } from '../src/lib/format';
import { cropForAspect, exactDimensions, fitToSize, isHeic, rotatedSize } from '../src/lib/imageOps';
import { cleanOcrText, countWords } from '../src/lib/ocr';
import { mmToPx, PASSPORT_PRESETS, passportCrop, photoPixels, sheetLayout } from '../src/lib/passport';
import { classifyScan, parseWifi } from '../src/lib/qrScan';
import { progressInfo } from '../src/lib/removeBg';
import { fontSizeFor, wrapText } from '../src/lib/textLayout';
import { getTool, IMAGE_TOOLS, relatedFor, toolHref } from '../src/lib/tools';

describe('format', () => {
  it('formats bytes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1536)).toBe('1.50 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB');
  });
  it('percent saved', () => {
    expect(percentSaved(1000, 250)).toBe(75);
    expect(percentSaved(0, 10)).toBe(0);
  });
  it('base name', () => {
    expect(baseName('a.b.png')).toBe('a.b');
    expect(baseName('noext')).toBe('noext');
  });
});

describe('exactDimensions (resize)', () => {
  it('follows aspect when only width is set', () => {
    expect(exactDimensions(1000, 500, 200, null, true)).toEqual({ width: 200, height: 100 });
  });
  it('follows aspect when only height is set', () => {
    expect(exactDimensions(1000, 500, null, 100, true)).toEqual({ width: 200, height: 100 });
  });
  it('fits both sides into the box when locked', () => {
    expect(exactDimensions(1000, 500, 400, 400, true)).toEqual({ width: 400, height: 200 });
  });
  it('stretches when unlocked', () => {
    expect(exactDimensions(1000, 500, 300, 300, false)).toEqual({ width: 300, height: 300 });
  });
  it('handles empty input', () => {
    expect(exactDimensions(0, 0, 10, 10, true)).toEqual({ width: 0, height: 0 });
  });
});

describe('cropForAspect (crop)', () => {
  it('square crop of a wide image is centered', () => {
    expect(cropForAspect(400, 200, 1, 1)).toEqual({ x: 100, y: 0, width: 200, height: 200 });
  });
  it('16:9 crop of a tall image', () => {
    const r = cropForAspect(200, 400, 16, 9);
    expect(r.width).toBe(200);
    expect(r.height).toBe(113);
  });
  it('bad ratio returns the full image', () => {
    expect(cropForAspect(100, 50, 0, 1)).toEqual({ x: 0, y: 0, width: 100, height: 50 });
  });
});

describe('isHeic (convert)', () => {
  it('detects by extension and mime', () => {
    expect(isHeic('IMG_1.HEIC')).toBe(true);
    expect(isHeic('x.heif')).toBe(true);
    expect(isHeic('x', 'image/heic')).toBe(true);
    expect(isHeic('x.jpg', 'image/jpeg')).toBe(false);
  });
});

describe('rotatedSize (rotate)', () => {
  it('90 degrees swaps sides', () => {
    expect(rotatedSize(400, 200, 90)).toEqual({ width: 200, height: 400 });
  });
  it('0 and 180 keep the size', () => {
    expect(rotatedSize(400, 200, 0)).toEqual({ width: 400, height: 200 });
    expect(rotatedSize(400, 200, 180)).toEqual({ width: 400, height: 200 });
  });
  it('45 degrees grows the box', () => {
    const r = rotatedSize(100, 100, 45);
    expect(r.width).toBe(141);
    expect(r.height).toBe(141);
  });
});

describe('fitToSize (compress to KB)', () => {
  // Fake encoder: size grows with quality and with scale squared.
  const encode = async (q: number, s: number) => ({ size: Math.round(100000 * q * s * s) });
  it('finds the highest quality under the target', async () => {
    const r = await fitToSize(encode, 20000, [1]);
    expect(r.met).toBe(true);
    expect(r.result.size).toBeLessThanOrEqual(20000);
    expect(r.quality).toBeGreaterThan(0.15);
    expect(r.scale).toBe(1);
  });
  it('returns the top quality when it already fits', async () => {
    const r = await fitToSize(encode, 1_000_000, [1]);
    expect(r.quality).toBe(0.95);
    expect(r.met).toBe(true);
  });
  it('shrinks pixels when the lowest quality is still too big', async () => {
    const r = await fitToSize(encode, 1500, [1, 0.5, 0.25]);
    expect(r.met).toBe(true);
    expect(r.scale).toBeLessThan(1);
    expect(r.result.size).toBeLessThanOrEqual(1500);
  });
  it('reports met=false and the smallest result when nothing fits', async () => {
    const r = await fitToSize(encode, 1, [1, 0.5]);
    expect(r.met).toBe(false);
    expect(r.scale).toBe(0.5);
  });
});

describe('passport photo', () => {
  it('converts mm to pixels at 300 dpi', () => {
    expect(mmToPx(25.4, 300)).toBe(300);
    const p = PASSPORT_PRESETS.find(x => x.id === '35x45');
    expect(p).toBeDefined();
    expect(photoPixels(p as (typeof PASSPORT_PRESETS)[number], 300)).toEqual({ width: 413, height: 531 });
  });
  it('crops to the aspect and respects zoom and offset', () => {
    const base = passportCrop(1000, 1000, 35 / 45, 1, 0, 0);
    expect(base.height).toBe(1000);
    expect(base.width).toBe(778);
    const zoomed = passportCrop(1000, 1000, 35 / 45, 2, 0, 0);
    expect(zoomed.width).toBe(389);
    const left = passportCrop(1000, 1000, 35 / 45, 1, -1, 0);
    expect(left.x).toBe(0);
    const right = passportCrop(1000, 1000, 35 / 45, 1, 1, 0);
    expect(right.x + right.width).toBe(1000);
  });
  it('lays out photos on a 4x6 inch sheet', () => {
    const photo = photoPixels({ id: 'x', label: 'x', widthMm: 35, heightMm: 45 }, 300);
    const { slots, cols, rows } = sheetLayout(1200, 1800, photo.width, photo.height, 10, 20);
    expect(cols).toBe(2);
    expect(rows).toBe(3);
    expect(slots).toHaveLength(6);
    for (const s of slots) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x + photo.width).toBeLessThanOrEqual(1200);
      expect(s.y + photo.height).toBeLessThanOrEqual(1800);
    }
  });
  it('returns no slots when the photo does not fit', () => {
    expect(sheetLayout(100, 100, 500, 500, 0, 0).slots).toHaveLength(0);
  });
});

describe('remove background progress', () => {
  it('maps keys to labels and percent', () => {
    expect(progressInfo('fetch:/models/isnet', 50, 200)).toEqual({
      percent: 25,
      label: 'Downloading the model (first use only)',
    });
    expect(progressInfo('compute:inference', 1, 4).label).toBe('Finding the subject');
    expect(progressInfo('compute:encode', 4, 4).percent).toBe(100);
    expect(progressInfo('x', 1, 0).percent).toBe(0);
  });
});

function jpegWithExif(): Uint8Array {
  // SOI, APP1 Exif (little endian, 3 tags: Make, Orientation, GPS pointer), APP2 ICC, APP13, COM, DQT-ish, SOS, data, EOI
  const enc = new TextEncoder();
  const make = enc.encode('Canon\0');
  const tiff: number[] = [];
  const u16 = (n: number) => [n & 0xff, (n >> 8) & 0xff];
  const u32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff];
  tiff.push(0x49, 0x49, 0x2a, 0x00, ...u32(8));
  tiff.push(...u16(3));
  const dataAt = 8 + 2 + 3 * 12 + 4;
  tiff.push(...u16(0x010f), ...u16(2), ...u32(make.length), ...u32(dataAt));
  tiff.push(...u16(0x0112), ...u16(3), ...u32(1), ...u16(6), 0, 0);
  tiff.push(...u16(0x8825), ...u16(4), ...u32(1), ...u32(0));
  tiff.push(...u32(0));
  tiff.push(...make);
  const exifBody = [...enc.encode('Exif\0\0'), ...tiff];
  const seg = (marker: number, body: number[]) => [
    0xff,
    marker,
    ...[((body.length + 2) >> 8) & 0xff, (body.length + 2) & 0xff],
    ...body,
  ];
  const bytes = [
    0xff,
    0xd8,
    ...seg(0xe1, exifBody),
    ...seg(0xe2, [...enc.encode('ICC_PROFILE\0'), 1, 2, 3]),
    ...seg(0xed, [9, 9]),
    ...seg(0xfe, [...enc.encode('hello')]),
    ...seg(0xdb, [0, 1, 2, 3]),
    0xff,
    0xda,
    0,
    4,
    0,
    0,
    7,
    7,
    7,
    0xff,
    0xd9,
  ];
  return new Uint8Array(bytes);
}

describe('exif', () => {
  it('detects JPEG', () => {
    expect(isJpegBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(true);
    expect(isJpegBytes(new Uint8Array([1, 2, 3, 4]))).toBe(false);
  });
  it('reads make, orientation and GPS flag', () => {
    const info = readExif(jpegWithExif());
    expect(info.hasExif).toBe(true);
    expect(info.make).toBe('Canon');
    expect(info.orientation).toBe(6);
    expect(info.hasGps).toBe(true);
  });
  it('strips metadata but keeps pixel data and the ICC profile', () => {
    const input = jpegWithExif();
    const out = stripJpegMetadata(input);
    const info = readExif(out);
    expect(info.hasExif).toBe(false);
    expect(info.hasGps).toBe(false);
    expect(out.length).toBeLessThan(input.length);
    // scan data and EOI are intact
    expect(Array.from(out.subarray(out.length - 5))).toEqual([7, 7, 7, 0xff, 0xd9]);
    const text = new TextDecoder('latin1').decode(out);
    expect(text.includes('ICC_PROFILE')).toBe(true);
    expect(text.includes('hello')).toBe(false);
  });
  it('removes metadata between scans without changing entropy bytes', () => {
    const input = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xda, 0, 4, 0, 0,
      7, 0xff, 0, 8, 0xff, 0xd0, 9,
      0xff, 0xfe, 0, 8, ...new TextEncoder().encode('secret'),
      0xff, 0xda, 0, 4, 0, 0, 10, 11,
      0xff, 0xd9,
    ]);
    const output = stripJpegMetadata(input);
    expect(new TextDecoder().decode(output)).not.toContain('secret');
    expect(Array.from(output)).toEqual([
      0xff, 0xd8, 0xff, 0xda, 0, 4, 0, 0,
      7, 0xff, 0, 8, 0xff, 0xd0, 9,
      0xff, 0xda, 0, 4, 0, 0, 10, 11, 0xff, 0xd9,
    ]);
  });
  it.each([
    [0xff, 0xd8, 0xff, 0xe1, 0, 1],
    [0xff, 0xd8, 0xff, 0xe1, 0, 10, 1],
    [0xff, 0xd8, 0xff, 0xda, 0, 4, 0, 0, 7],
  ])('rejects malformed JPEG structure instead of returning a clean download (%j)', (...bytes) => {
    expect(() => stripJpegMetadata(new Uint8Array(bytes))).toThrow(/JPEG/);
  });
  it('can drop the ICC profile too', () => {
    const text = new TextDecoder('latin1').decode(stripJpegMetadata(jpegWithExif(), false));
    expect(text.includes('ICC_PROFILE')).toBe(false);
  });
  it('rejects non JPEG input', () => {
    expect(() => stripJpegMetadata(new Uint8Array([1, 2, 3, 4, 5]))).toThrow();
  });
});

describe('meme text layout', () => {
  const measure = (s: string) => s.length * 10;
  it('wraps words to the width', () => {
    expect(wrapText('one two three four', 90, measure)).toEqual(['one two', 'three', 'four']);
  });
  it('breaks a very long word by characters', () => {
    expect(wrapText('abcdefghij', 50, measure)).toEqual(['abcde', 'fghij']);
  });
  it('keeps blank lines', () => {
    expect(wrapText('a\n\nb', 100, measure)).toEqual(['a', '', 'b']);
  });
  it('font size is a clamped percent of width', () => {
    expect(fontSizeFor(1000, 10)).toBe(100);
    expect(fontSizeFor(1000, 90)).toBe(300);
    expect(fontSizeFor(100, 2)).toBe(8);
  });
});

describe('ocr helpers', () => {
  it('cleans text', () => {
    expect(cleanOcrText('a  \r\n\r\n\r\n\r\nb \n')).toBe('a\n\nb');
  });
  it('counts words', () => {
    expect(countWords('  one two\nthree ')).toBe(3);
    expect(countWords('')).toBe(0);
  });
});

describe('qr scan', () => {
  it('classifies content', () => {
    expect(classifyScan('https://oriz.in').kind).toBe('url');
    expect(classifyScan('https://oriz.in').href).toBe('https://oriz.in');
    expect(classifyScan('WIFI:T:WPA;S:x;P:y;;').kind).toBe('wifi');
    expect(classifyScan('upi://pay?pa=a@b').kind).toBe('upi');
    expect(classifyScan('javascript:alert(1)').href).toBeUndefined();
    expect(classifyScan('hello').kind).toBe('text');
  });
  it('parses wifi with escaped characters', () => {
    const w = parseWifi('WIFI:T:WPA;S:My\\;Net;P:pa\\:ss;H:true;;');
    expect(w?.ssid).toBe('My;Net');
    expect(w?.password).toBe('pa:ss');
    expect(w?.encryption).toBe('WPA');
    expect(w?.hidden).toBe(true);
    expect(parseWifi('hello')).toBeNull();
  });
});

describe('favicon archives', () => {
  it('crc32 matches the known value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });
  it('builds a valid ICO header', () => {
    const png = new Uint8Array([1, 2, 3, 4]);
    const ico = buildIco([
      { size: 16, png },
      { size: 256, png },
    ]);
    const dv = new DataView(ico.buffer);
    expect(dv.getUint16(2, true)).toBe(1);
    expect(dv.getUint16(4, true)).toBe(2);
    expect(ico[6]).toBe(16);
    expect(ico[6 + 16]).toBe(0);
    expect(dv.getUint32(6 + 12, true)).toBe(6 + 32);
    expect(ico.length).toBe(6 + 32 + 8);
  });
  it('builds a ZIP with the right entry count and offsets', () => {
    const zip = buildZip([
      { name: 'a.txt', data: new TextEncoder().encode('hi') },
      { name: 'b.txt', data: new TextEncoder().encode('there') },
    ]);
    const dv = new DataView(zip.buffer);
    expect(dv.getUint32(0, true)).toBe(0x04034b50);
    const eocd = zip.length - 22;
    expect(dv.getUint32(eocd, true)).toBe(0x06054b50);
    expect(dv.getUint16(eocd + 10, true)).toBe(2);
    const centralOffset = dv.getUint32(eocd + 16, true);
    expect(dv.getUint32(centralOffset, true)).toBe(0x02014b50);
    expect(dv.getUint32(centralOffset + 16, true)).toBe(crc32(new TextEncoder().encode('hi')));
  });
  it('gives HTML and a manifest', () => {
    expect(faviconHtml()).toContain('apple-touch-icon');
    expect(JSON.parse(webManifest('Shop')).name).toBe('Shop');
    expect(JSON.parse(webManifest('  ')).name).toBe('My site');
  });
});

describe('tool registry', () => {
  it('has the 13 tools from the plan with unique slugs', () => {
    const slugs = IMAGE_TOOLS.map(t => t.slug);
    expect(slugs).toEqual([
      'compress',
      'compress-to-kb',
      'resize',
      'crop',
      'convert',
      'passport-photo',
      'remove-background',
      'exif',
      'ocr',
      'rotate',
      'add-text',
      'qr',
      'qr-scan',
      'favicon',
    ]);
    expect(new Set(slugs).size).toBe(14);
  });
  it('every tool has steps, 4 faqs and valid related links', () => {
    for (const t of IMAGE_TOOLS) {
      expect(t.steps.length).toBeGreaterThanOrEqual(3);
      expect(t.faqs.length).toBeGreaterThanOrEqual(4);
      expect(t.title.length).toBeLessThanOrEqual(70);
      expect(t.description.length).toBeLessThanOrEqual(170);
      expect(relatedFor(t).length).toBeGreaterThanOrEqual(4);
      for (const r of relatedFor(t)) expect(r.href).toMatch(/^\/tools\/images\/[a-z-]+\/$/);
    }
  });
  it('builds hrefs and rejects unknown slugs', () => {
    expect(toolHref('qr')).toBe('/tools/images/qr/');
    expect(getTool('crop').name).toBe('Crop image');
    expect(() => getTool('nope')).toThrow();
    expect(toolHref('qr-scan')).toBe('/tools/images/qr-scan/');
    expect(getTool('qr-scan').related).toContain('qr');
  });
});
