import { useEffect, useState } from 'react';
import { encode, supportsFormat } from '~/lib/canvas';
import { baseName } from '~/lib/format';
import { renameForOp, scaleByPercent, type Fmt } from '~/lib/imageMath';
import { exactDimensions } from '~/lib/imageOps';
import { Busy, Button, Dropzone, ErrorNote, Field, inputClass } from './kit';
import { Range, ResultList, type ResultItem, Select, useLoadedImage } from './parts';

export default function ResizeTool() {
  const [file, setFile] = useState<File | null>(null);
  const { img, error: loadError } = useLoadedImage(file);
  const [mode, setMode] = useState<'pixels' | 'percent'>('pixels');
  const [w, setW] = useState<number | null>(null);
  const [h, setH] = useState<number | null>(null);
  const [lock, setLock] = useState(true);
  const [percent, setPercent] = useState(50);
  const [fmt, setFmt] = useState<Fmt>('jpeg');
  const [quality, setQuality] = useState(90);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (img) {
      setW(img.width);
      setH(img.height);
      setResults([]);
    }
  }, [img]);

  const target = img
    ? mode === 'percent'
      ? scaleByPercent(img.width, img.height, percent)
      : exactDimensions(img.width, img.height, w, h, lock)
    : { width: 0, height: 0 };

  const onW = (v: number) => {
    setW(v);
    if (lock && img && v > 0) setH(Math.max(1, Math.round((img.height * v) / img.width)));
  };
  const onH = (v: number) => {
    setH(v);
    if (lock && img && v > 0) setW(Math.max(1, Math.round((img.width * v) / img.height)));
  };

  const go = async () => {
    if (!img || !file) return;
    setBusy(true);
    setError(null);
    try {
      let f = fmt;
      if (!(await supportsFormat(f))) f = 'jpeg';
      const blob = await encode(img, { fmt: f, width: target.width, height: target.height }, quality / 100);
      setResults([
        {
          id: 'out',
          name: renameForOp(file.name || `${baseName('image')}.png`, f, `${target.width}x${target.height}`),
          blob,
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="grid min-w-0 grid-cols-1 content-start gap-4">
        <Dropzone onFiles={f => setFile(f[0] ?? null)} />
        {img && (
          <p className="text-sm text-muted-foreground">
            Original: {img.width} x {img.height} pixels
          </p>
        )}
        <Select
          label="Resize by"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'pixels', label: 'Pixels' },
            { value: 'percent', label: 'Percent' },
          ]}
        />
        {mode === 'pixels' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Width (px)">
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  value={w ?? ''}
                  onChange={e => onW(Number(e.target.value))}
                />
              </Field>
              <Field label="Height (px)">
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  value={h ?? ''}
                  onChange={e => onH(Number(e.target.value))}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={lock} onChange={e => setLock(e.target.checked)} /> Lock aspect ratio
            </label>
          </>
        ) : (
          <Range label="Scale" value={percent} min={1} max={400} onChange={setPercent} suffix="%" />
        )}
        <p className="text-sm">
          New size: {target.width} x {target.height} pixels
        </p>
        <Select
          label="Format"
          value={fmt}
          onChange={setFmt}
          options={[
            { value: 'jpeg', label: 'JPG' },
            { value: 'png', label: 'PNG' },
            { value: 'webp', label: 'WebP' },
          ]}
        />
        {fmt !== 'png' && <Range label="Quality" value={quality} min={10} max={100} onChange={setQuality} suffix="%" />}
        <Button onClick={go} disabled={!img || busy || target.width < 1}>
          Resize image
        </Button>
      </div>
      <div className="grid min-w-0 grid-cols-1 content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        {busy && <Busy label="Resizing" />}
        <ResultList items={results} zipName="resized.zip" />
      </div>
    </div>
  );
}
