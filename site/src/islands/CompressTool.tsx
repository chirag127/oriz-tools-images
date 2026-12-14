import { useEffect, useRef, useState } from 'react';
import { encode, loadImage, supportsFormat } from '~/lib/canvas';
import { renameForOp, type Fmt } from '~/lib/imageMath';
import { fmtFromMime } from '~/lib/imageOps';
import { Busy, Dropzone, ErrorNote } from './kit';
import { Range, ResultList, type ResultItem, Select } from './parts';

type Out = 'same' | 'jpeg' | 'webp' | 'png';

export default function CompressTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(75);
  const [out, setOut] = useState<Out>('same');
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);

  useEffect(() => {
    if (files.length === 0) return;
    const id = ++run.current;
    const timer = setTimeout(async () => {
      setBusy(true);
      setError(null);
      const items: ResultItem[] = [];
      const problems: string[] = [];
      for (const file of files) {
        try {
          const img = await loadImage(file);
          let fmt: Fmt = out === 'same' ? (fmtFromMime(file.type) ?? 'jpeg') : out;
          if (!(await supportsFormat(fmt))) fmt = 'jpeg';
          const blob = await encode(img, { fmt }, quality / 100);
          img.bitmap.close();
          items.push({
            id: `${file.name}-${file.size}-${items.length}`,
            name: renameForOp(file.name, fmt, 'compressed'),
            blob,
            before: file.size,
          });
        } catch (e) {
          problems.push(e instanceof Error ? e.message : String(e));
        }
        if (id !== run.current) return;
      }
      setResults(items);
      setError(problems.length ? problems.join(' ') : null);
      setBusy(false);
    }, 250);
    return () => clearTimeout(timer);
  }, [files, quality, out]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone multiple onFiles={setFiles} hint="JPG, PNG, WebP, AVIF or HEIC. Add as many as you like." />
        <Range label="Quality" value={quality} min={5} max={100} onChange={setQuality} suffix="%" />
        <Select
          label="Output format"
          value={out}
          onChange={setOut}
          options={[
            { value: 'same', label: 'Same as the original' },
            { value: 'jpeg', label: 'JPG (smallest for photos)' },
            { value: 'webp', label: 'WebP (small, keeps transparency)' },
            { value: 'png', label: 'PNG (lossless, quality does not apply)' },
          ]}
        />
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error} />
        {busy && <Busy label="Compressing" />}
        <ResultList items={results} zipName="compressed-images.zip" />
      </div>
    </div>
  );
}
