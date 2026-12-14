import { useEffect, useMemo, useState } from 'react';
import { canvasToBlob, renderRotated } from '~/lib/canvas';
import { renameForOp, type Fmt } from '~/lib/imageMath';
import { Busy, Button, Dropzone, ErrorNote } from './kit';
import { CanvasPreview, Range, ResultList, type ResultItem, Select, useLoadedImage } from './parts';

export default function RotateTool() {
  const [file, setFile] = useState<File | null>(null);
  const { img, error: loadError } = useLoadedImage(file);
  const [angle, setAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [fmt, setFmt] = useState<Fmt>('png');
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAngle(0);
    setFlipH(false);
    setFlipV(false);
    setResults([]);
  }, [img]);

  const preview = useMemo(() => {
    if (!img) return null;
    return renderRotated(img, angle, flipH, flipV, 'png', Math.min(1, 640 / Math.max(img.width, img.height)));
  }, [img, angle, flipH, flipV]);

  const turn = (d: number) => setAngle(a => (((a + d) % 360) + 360) % 360);

  const go = async () => {
    if (!img || !file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await canvasToBlob(renderRotated(img, angle, flipH, flipV, fmt), fmt, 0.92);
      setResults([{ id: 'out', name: renameForOp(file.name, fmt, 'rotated'), blob }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone onFiles={f => setFile(f[0] ?? null)} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Rotate and flip">
          <Button variant="outline" onClick={() => turn(-90)} disabled={!img}>
            Rotate left 90
          </Button>
          <Button variant="outline" onClick={() => turn(90)} disabled={!img}>
            Rotate right 90
          </Button>
          <Button variant={flipH ? 'default' : 'outline'} onClick={() => setFlipH(v => !v)} disabled={!img}>
            Flip left to right
          </Button>
          <Button variant={flipV ? 'default' : 'outline'} onClick={() => setFlipV(v => !v)} disabled={!img}>
            Flip top to bottom
          </Button>
        </div>
        <Range label="Angle" value={angle} min={0} max={359} onChange={setAngle} suffix=" deg" />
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
          Save image
        </Button>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        <CanvasPreview canvas={preview} label="Rotated preview" />
        {busy && <Busy label="Saving" />}
        <ResultList items={results} zipName="rotated.zip" />
      </div>
    </div>
  );
}
