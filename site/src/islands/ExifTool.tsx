import { useEffect, useState } from 'react';
import { blobToBytes, bytesToBlob, encode, loadImage } from '~/lib/canvas';
import { type ExifInfo, isJpegBytes, readExif, stripJpegMetadata } from '~/lib/exif';
import { renameForOp } from '~/lib/imageMath';
import { fmtFromMime } from '~/lib/imageOps';
import { Busy, Dropzone, ErrorNote } from './kit';
import { ResultList, type ResultItem } from './parts';

interface Row {
  name: string;
  info: ExifInfo;
}

function describe(info: ExifInfo): string {
  if (!info.isJpeg) return 'Not a JPEG. Metadata cannot be read here, but it will be removed on save.';
  const bits: string[] = [];
  if (info.hasGps) bits.push('GPS location');
  if (info.make || info.model) bits.push(`camera ${[info.make, info.model].filter(Boolean).join(' ')}`);
  if (info.software) bits.push(`software ${info.software}`);
  if (info.dateTime) bits.push(`taken ${info.dateTime}`);
  if (info.hasXmp) bits.push('XMP data');
  if (bits.length === 0 && info.hasExif) bits.push('EXIF block present');
  return bits.length ? `Found: ${bits.join(', ')}.` : 'No metadata found.';
}

export default function ExifTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (files.length === 0) return;
    let dead = false;
    (async () => {
      setBusy(true);
      setError(null);
      const nextRows: Row[] = [];
      const items: ResultItem[] = [];
      const problems: string[] = [];
      for (const file of files) {
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          nextRows.push({ name: file.name, info: readExif(bytes) });
          if (isJpegBytes(bytes)) {
            const clean = stripJpegMetadata(bytes);
            items.push({
              id: `${file.name}-${items.length}`,
              name: renameForOp(file.name, 'jpeg', 'clean'),
              blob: bytesToBlob(clean, 'image/jpeg'),
              before: file.size,
            });
          } else {
            const img = await loadImage(file);
            const fmt = fmtFromMime(file.type) ?? 'png';
            const blob = await encode(img, { fmt }, 0.95);
            img.bitmap.close();
            items.push({
              id: `${file.name}-${items.length}`,
              name: renameForOp(file.name, fmt, 'clean'),
              blob,
              before: file.size,
            });
            await blobToBytes(blob);
          }
        } catch (e) {
          problems.push(`${file.name}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      if (dead) return;
      setRows(nextRows);
      setResults(items);
      setError(problems.length ? problems.join(' ') : null);
      setBusy(false);
    })();
    return () => {
      dead = true;
    };
  }, [files]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone multiple onFiles={setFiles} hint="JPG, PNG or WebP. Add as many as you like." />
        {rows.length > 0 && (
          <ul className="grid gap-2 text-sm">
            {rows.map((r, i) => (
              <li key={`${r.name}-${i}`} className="rounded-lg border p-3">
                <p className="font-medium">{r.name}</p>
                <p className="text-muted-foreground">{describe(r.info)}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error} />
        {busy && <Busy label="Reading and cleaning" />}
        <ResultList items={results} zipName="clean-photos.zip" />
      </div>
    </div>
  );
}
