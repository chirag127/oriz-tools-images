import { useEffect, useRef, useState } from 'react';
import { encode, loadImage, supportsFormat } from '~/lib/canvas';
import { renameForOp, type Fmt } from '~/lib/imageMath';
import { Busy, Dropzone, ErrorNote, FORMAT_OPTIONS } from './kit';
import { Range, ResultList, type ResultItem, Select } from './parts';

export default function ConvertTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [fmt, setFmt] = useState<Fmt>('jpeg');
  const [quality, setQuality] = useState(90);
  const [avif, setAvif] = useState(true);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);

  useEffect(() => {
    supportsFormat('avif').then(setAvif);
  }, []);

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
          const blob = await encode(img, { fmt }, quality / 100);
          img.bitmap.close();
          items.push({ id: `${file.name}-${items.length}`, name: renameForOp(file.name, fmt, 'converted'), blob });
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
  }, [files, fmt, quality]);

  const options = FORMAT_OPTIONS.filter(o => o.value !== 'avif' || avif);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone multiple hint="JPG, PNG, WebP, AVIF and HEIC (iPhone photos)." onFiles={setFiles} />
        <Select label="Convert to" value={fmt} onChange={setFmt} options={options} />
        {fmt !== 'png' && <Range label="Quality" value={quality} min={10} max={100} onChange={setQuality} suffix="%" />}
        {!avif && (
          <p className="text-sm text-muted-foreground">
            This browser cannot save AVIF files, so that choice is hidden.
          </p>
        )}
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error} />
        {busy && <Busy label="Converting" />}
        <ResultList items={results} zipName="converted-images.zip" />
      </div>
    </div>
  );
}
