import { useEffect, useMemo, useState } from 'react';
import { canvasToBlob, renderToCanvas } from '~/lib/canvas';
import { clampCrop, renameForOp, type Fmt } from '~/lib/imageMath';
import { passportCrop } from '~/lib/passport';
import { Busy, Button, Dropzone, ErrorNote, Field, inputClass } from './kit';
import { CanvasPreview, Range, ResultList, type ResultItem, Select, useLoadedImage } from './parts';

const RATIOS = [
  { value: 'free', label: 'Free (exact pixels)' },
  { value: '1:1', label: '1:1 square' },
  { value: '4:5', label: '4:5 portrait' },
  { value: '4:3', label: '4:3' },
  { value: '3:2', label: '3:2' },
  { value: '16:9', label: '16:9 wide' },
  { value: '9:16', label: '9:16 story' },
  { value: '3:4', label: '3:4 portrait' },
] as const;
type Ratio = (typeof RATIOS)[number]['value'];

export default function CropTool() {
  const [file, setFile] = useState<File | null>(null);
  const { img, error: loadError } = useLoadedImage(file);
  const [ratio, setRatio] = useState<Ratio>('1:1');
  const [zoom, setZoom] = useState(1);
  const [ox, setOx] = useState(0);
  const [oy, setOy] = useState(0);
  const [free, setFree] = useState({ x: 0, y: 0, width: 100, height: 100 });
  const [fmt, setFmt] = useState<Fmt>('png');
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (img) setFree({ x: 0, y: 0, width: img.width, height: img.height });
    setResults([]);
  }, [img]);

  const rect = useMemo(() => {
    if (!img) return null;
    if (ratio === 'free') return clampCrop(free.x, free.y, free.width, free.height, img.width, img.height);
    const [a, b] = ratio.split(':').map(Number) as [number, number];
    return passportCrop(img.width, img.height, a / b, zoom, ox, oy);
  }, [img, ratio, free, zoom, ox, oy]);

  const preview = useMemo(() => {
    if (!img || !rect) return null;
    const s = Math.min(1, 640 / Math.max(rect.width, rect.height));
    return renderToCanvas(img, {
      fmt: 'png',
      width: Math.max(1, Math.round(rect.width * s)),
      height: Math.max(1, Math.round(rect.height * s)),
      src: rect,
    });
  }, [img, rect]);

  const go = async () => {
    if (!img || !rect || !file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await canvasToBlob(renderToCanvas(img, { fmt, src: rect }), fmt, 0.92);
      setResults([{ id: 'out', name: renameForOp(file.name, fmt, 'cropped'), blob }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const num = (key: 'x' | 'y' | 'width' | 'height', label: string) => (
    <Field label={label}>
      <input
        className={inputClass}
        type="number"
        min={0}
        value={free[key]}
        onChange={e => setFree({ ...free, [key]: Number(e.target.value) })}
      />
    </Field>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone onFiles={f => setFile(f[0] ?? null)} />
        <Select label="Shape" value={ratio} onChange={setRatio} options={RATIOS} />
        {ratio === 'free' ? (
          <div className="grid grid-cols-2 gap-3">
            {num('x', 'Left (px)')}
            {num('y', 'Top (px)')}
            {num('width', 'Width (px)')}
            {num('height', 'Height (px)')}
          </div>
        ) : (
          <>
            <Range label="Zoom" value={zoom} min={1} max={5} step={0.05} onChange={setZoom} suffix="x" />
            <Range label="Move left or right" value={ox} min={-1} max={1} step={0.02} onChange={setOx} />
            <Range label="Move up or down" value={oy} min={-1} max={1} step={0.02} onChange={setOy} />
          </>
        )}
        {rect && (
          <p className="text-sm text-muted-foreground">
            Crop size: {rect.width} x {rect.height} pixels
          </p>
        )}
        <Select
          label="Format"
          value={fmt}
          onChange={setFmt}
          options={[
            { value: 'png', label: 'PNG (lossless)' },
            { value: 'jpeg', label: 'JPG' },
            { value: 'webp', label: 'WebP' },
          ]}
        />
        <Button onClick={go} disabled={!img || busy}>
          Crop image
        </Button>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        <CanvasPreview canvas={preview} label="Crop preview" />
        {busy && <Busy label="Cropping" />}
        <ResultList items={results} zipName="cropped.zip" />
      </div>
    </div>
  );
}
