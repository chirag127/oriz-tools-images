/** JPEG metadata reading and lossless stripping. Pure byte work, no DOM. */

export interface ExifInfo {
  isJpeg: boolean;
  hasExif: boolean;
  hasXmp: boolean;
  hasGps: boolean;
  make?: string;
  model?: string;
  software?: string;
  dateTime?: string;
  orientation?: number;
}

interface Segment {
  marker: number;
  start: number;
  end: number;
}

export function isJpegBytes(d: Uint8Array): boolean {
  return d.length > 3 && d[0] === 0xff && d[1] === 0xd8;
}

function* segments(d: Uint8Array): Generator<Segment> {
  let i = 2;
  while (i + 1 < d.length) {
    if (d[i] !== 0xff) throw new Error('Invalid JPEG marker.');
    const start = i;
    while (d[i + 1] === 0xff) i += 1;
    const marker = d[i + 1];
    if (marker === undefined || marker === 0 || marker === 0xd8) throw new Error('Invalid JPEG marker.');
    if (marker === 0xd9) {
      yield { marker, start, end: i + 2 };
      return;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      yield { marker, start, end: i + 2 };
      i += 2;
      continue;
    }
    if (i + 3 >= d.length) throw new Error('Truncated JPEG segment.');
    const len = ((d[i + 2] as number) << 8) | (d[i + 3] as number);
    let end = i + 2 + len;
    if (len < 2 || end > d.length) throw new Error('Invalid JPEG segment length.');
    if (marker === 0xda) {
      // Entropy data can contain escaped FF bytes and restart markers. Other
      // markers end this scan; keep walking so later metadata is removed too.
      while (end < d.length) {
        if (d[end] !== 0xff) { end += 1; continue; }
        let next = end + 1;
        while (d[next] === 0xff) next += 1;
        const code = d[next];
        if (code === 0 || (code !== undefined && code >= 0xd0 && code <= 0xd7)) {
          end = next + 1;
          continue;
        }
        break;
      }
    }
    yield { marker, start, end };
    i = end;
  }
  throw new Error('JPEG end marker is missing.');
}

function ascii(d: Uint8Array, start: number, length: number): string {
  let s = '';
  for (let i = start; i < start + length && i < d.length; i += 1) s += String.fromCharCode(d[i] as number);
  return s;
}

function startsWith(d: Uint8Array, at: number, text: string): boolean {
  return ascii(d, at, text.length) === text;
}

/** Read the few tags people care about before they share a photo. */
export function readExif(d: Uint8Array): ExifInfo {
  const info: ExifInfo = { isJpeg: isJpegBytes(d), hasExif: false, hasXmp: false, hasGps: false };
  if (!info.isJpeg) return info;
  for (const seg of segments(d)) {
    if (seg.marker !== 0xe1) continue;
    if (startsWith(d, seg.start + 4, 'http://ns.adobe.com/xap/1.0/')) {
      info.hasXmp = true;
      continue;
    }
    if (!startsWith(d, seg.start + 4, 'Exif\0\0')) continue;
    info.hasExif = true;
    try {
      parseTiff(d, seg.start + 10, seg.end, info);
    } catch {
      // A broken tag table still counts as EXIF present.
    }
  }
  return info;
}

function parseTiff(d: Uint8Array, tiff: number, limit: number, info: ExifInfo): void {
  const dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
  const little = dv.getUint16(tiff) === 0x4949;
  const u16 = (o: number): number => dv.getUint16(o, little);
  const u32 = (o: number): number => dv.getUint32(o, little);
  const ifd = tiff + u32(tiff + 4);
  const count = u16(ifd);
  const text = (e: number): string => {
    const n = u32(e + 4);
    const at = n <= 4 ? e + 8 : tiff + u32(e + 8);
    if (at + n > limit) return '';
    return ascii(d, at, n).replace(/\0+$/, '').trim();
  };
  for (let k = 0; k < count; k += 1) {
    const e = ifd + 2 + 12 * k;
    if (e + 12 > limit) break;
    const tag = u16(e);
    if (tag === 0x010f) info.make = text(e);
    else if (tag === 0x0110) info.model = text(e);
    else if (tag === 0x0131) info.software = text(e);
    else if (tag === 0x0132) info.dateTime = text(e);
    else if (tag === 0x0112) info.orientation = u16(e + 8);
    else if (tag === 0x8825) info.hasGps = true;
  }
}

function shouldDrop(d: Uint8Array, seg: Segment, keepIcc: boolean): boolean {
  const m = seg.marker;
  if (m === 0xe1 || m === 0xed || m === 0xfe) return true;
  if (m >= 0xe3 && m <= 0xec) return true;
  if (m === 0xe2) return !(keepIcc && startsWith(d, seg.start + 4, 'ICC_PROFILE'));
  return false;
}

/**
 * Remove EXIF, XMP, IPTC, comments and other metadata segments from a JPEG.
 * Pixel data is not touched, so there is no quality loss. The ICC colour profile is kept by default.
 */
export function stripJpegMetadata(d: Uint8Array, keepIcc = true): Uint8Array {
  if (!isJpegBytes(d)) throw new Error('Not a JPEG file');
  const parts: Uint8Array[] = [d.subarray(0, 2)];
  for (const seg of segments(d)) {
    if (!shouldDrop(d, seg, keepIcc)) parts.push(d.subarray(seg.start, seg.end));
  }
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
