import { useState } from 'react';
import { encode } from '~/lib/canvas';
import { baseName, formatBytes } from '~/lib/format';
import { EXT, type Fmt } from '~/lib/imageMath';
import { fitToSize } from '~/lib/imageOps';
import { Busy, Button, Dropzone, ErrorNote, Field, inputClass } from './kit';
import { ResultList, type ResultItem, Select, useLoadedImage } from './parts';

const PRESETS = [20, 50, 100, 200, 500];

export default function CompressToKbTool() {
  const [file, setFile] = useState<File | null>(null);
  const [target, setTarget] = useState(100);
  const [unit, setUnit] = useState<'KB' | 'MB'>('KB');
  const [fmt, setFmt] = useState<Extract<Fmt, 'jpeg' | 'webp'>>('jpeg');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [results, setResults] = useState<ResultItem[]>([]);
  const { img, error: loadError } = useLoadedImage(file);

  const go = async () => {
    if (!img || !file) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const bytes = Math.max(1, target) * (unit === 'MB' ? 1024 * 1024 : 1024);
      const r = await fitToSize(
        (q, s) =>
          encode(
            img,
            { fmt, width: Math.max(1, Math.round(img.width * s)), height: Math.max(1, Math.round(img.height * s)) },
            q,
          ),
        bytes,
      );
      const blob = r.result;
      setResults([
        {
          id: 'out',
          name: `${baseName(file.name)}-${target}${unit.toLowerCase()}.${EXT[fmt]}`,
          blob,
          before: file.size,
        },
      ]);
      setNote(
        r.met
          ? `Done: ${formatBytes(blob.size)} at quality ${Math.round(r.quality * 100)}%${r.scale < 1 ? ` and ${Math.round(r.scale * 100)}% of the pixel size` : ''}.`
          : `The smallest result is ${formatBytes(blob.size)}, which is still above ${target} ${unit}. Try a larger limit.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone
          onFiles={f => {
            setFile(f[0] ?? null);
            setResults([]);
            setNote(null);
          }}
        />
        {img && (
          <p className="text-sm text-muted-foreground">
            {img.name}: {img.width} x {img.height}, {formatBytes(img.size)}
          </p>
        )}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Size presets">
          {PRESETS.map(p => (
            <Button
              key={p}
              size="sm"
              variant={target === p && unit === 'KB' ? 'default' : 'outline'}
              onClick={() => {
                setTarget(p);
                setUnit('KB');
              }}
            >
              {p} KB
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target size">
            <input
              className={inputClass}
              type="number"
              min={1}
              value={target}
              onChange={e => setTarget(Number(e.target.value))}
            />
          </Field>
          <Select
            label="Unit"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'KB', label: 'KB' },
              { value: 'MB', label: 'MB' },
            ]}
          />
        </div>
        <Select
          label="Format"
          value={fmt}
          onChange={setFmt}
          options={[
            { value: 'jpeg', label: 'JPG (accepted everywhere)' },
            { value: 'webp', label: 'WebP' },
          ]}
        />
        <Button onClick={go} disabled={!img || busy}>
          Compress to {target} {unit}
        </Button>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        {busy && <Busy label="Searching for the best quality" />}
        {note && <p className="text-sm">{note}</p>}
        <ResultList items={results} zipName="images.zip" />
      </div>
    </div>
  );
}
