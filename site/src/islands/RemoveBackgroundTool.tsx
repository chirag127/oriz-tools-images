import { useEffect, useState } from 'react';
import { canvasToBlob, drawCanvas } from '~/lib/canvas';
import { baseName } from '~/lib/format';
import { progressInfo } from '~/lib/removeBg';
import { Busy, Button, Dropzone, ErrorNote } from './kit';
import { ResultList, type ResultItem, Select, useLoadedImage } from './parts';

export default function RemoveBackgroundTool() {
  const [file, setFile] = useState<File | null>(null);
  const { img, error: loadError } = useLoadedImage(file);
  const [cutout, setCutout] = useState<Blob | null>(null);
  const [bg, setBg] = useState<'transparent' | '#ffffff' | '#0066cc' | '#d32f2f' | '#e0e0e0'>('transparent');
  const [progress, setProgress] = useState<{ percent: number; label: string } | null>(null);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCutout(null);
    setResults([]);
  }, [file]);

  const run = async () => {
    if (!file) return;
    setError(null);
    setProgress({ percent: 0, label: 'Starting' });
    try {
      const { removeBackground } = await import('@imgly/background-removal');
      const blob = await removeBackground(img ? await toPng(img.bitmap) : file, {
        output: { format: 'image/png' },
        progress: (key: string, current: number, total: number) => setProgress(progressInfo(key, current, total)),
      });
      setCutout(blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setProgress(null);
    }
  };

  useEffect(() => {
    if (!cutout || !file) return;
    let dead = false;
    (async () => {
      const bitmap = await createImageBitmap(cutout);
      const canvas = drawCanvas(bitmap.width, bitmap.height, ctx => {
        if (bg !== 'transparent') {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, bitmap.width, bitmap.height);
        }
        ctx.drawImage(bitmap, 0, 0);
      });
      bitmap.close();
      const blob = await canvasToBlob(canvas, 'png', 1);
      if (!dead) setResults([{ id: 'out', name: `${baseName(file.name)}-no-background.png`, blob, before: file.size }]);
    })().catch(e => setError(e instanceof Error ? e.message : String(e)));
    return () => {
      dead = true;
    };
  }, [cutout, bg, file]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone onFiles={f => setFile(f[0] ?? null)} hint="People, products and pets work best." />
        <Select
          label="Behind the subject"
          value={bg}
          onChange={setBg}
          options={[
            { value: 'transparent', label: 'Transparent' },
            { value: '#ffffff', label: 'White' },
            { value: '#e0e0e0', label: 'Light grey' },
            { value: '#0066cc', label: 'Blue' },
            { value: '#d32f2f', label: 'Red' },
          ]}
        />
        <Button onClick={run} disabled={!img || progress !== null}>
          Remove background
        </Button>
        <p className="text-sm text-muted-foreground">
          The first run downloads an open source model. After that your browser reuses it.
        </p>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        {progress && <Busy label={progress.label} percent={progress.percent} />}
        <ResultList items={results} zipName="no-background.zip" />
      </div>
    </div>
  );
}

async function toPng(bitmap: ImageBitmap): Promise<Blob> {
  const canvas = drawCanvas(bitmap.width, bitmap.height, ctx => ctx.drawImage(bitmap, 0, 0));
  return canvasToBlob(canvas, 'png', 1);
}
