import { useEffect, useMemo, useState } from 'react';
import { canvasToBlob, drawCanvas } from '~/lib/canvas';
import { baseName } from '~/lib/format';
import { PASSPORT_PRESETS, passportCrop, photoPixels, sheetLayout } from '~/lib/passport';
import { Busy, Button, Dropzone, ErrorNote } from './kit';
import { CanvasPreview, Range, ResultList, type ResultItem, Select, useLoadedImage } from './parts';

export default function PassportTool() {
  const [file, setFile] = useState<File | null>(null);
  const { img, error: loadError } = useLoadedImage(file);
  const [presetId, setPresetId] = useState(PASSPORT_PRESETS[0]?.id ?? '35x45');
  const [dpi, setDpi] = useState<'300' | '600'>('300');
  const [zoom, setZoom] = useState(1);
  const [ox, setOx] = useState(0);
  const [oy, setOy] = useState(-0.3);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preset =
    PASSPORT_PRESETS.find(p => p.id === presetId) ?? (PASSPORT_PRESETS[0] as (typeof PASSPORT_PRESETS)[number]);
  const px = photoPixels(preset, Number(dpi));

  useEffect(() => setResults([]), [img]);

  const photo = useMemo(() => {
    if (!img) return null;
    const src = passportCrop(img.width, img.height, px.width / px.height, zoom, ox, oy);
    return drawCanvas(px.width, px.height, ctx => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, px.width, px.height);
      ctx.drawImage(img.bitmap, src.x, src.y, src.width, src.height, 0, 0, px.width, px.height);
    });
  }, [img, px.width, px.height, zoom, ox, oy]);

  const go = async () => {
    if (!img || !photo || !file) return;
    setBusy(true);
    setError(null);
    try {
      const d = Number(dpi);
      const sheetW = 4 * d;
      const sheetH = 6 * d;
      const gap = Math.round(d / 30);
      const layout = sheetLayout(sheetW, sheetH, px.width, px.height, gap, Math.round(d / 15));
      const sheet = drawCanvas(sheetW, sheetH, ctx => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, sheetW, sheetH);
        for (const s of layout.slots) ctx.drawImage(photo, s.x, s.y);
      });
      const base = baseName(file.name);
      setResults([
        { id: 'one', name: `${base}-${preset.id}.jpg`, blob: await canvasToBlob(photo, 'jpeg', 0.95) },
        {
          id: 'sheet',
          name: `${base}-${preset.id}-4x6-sheet-${layout.slots.length}up.jpg`,
          blob: await canvasToBlob(sheet, 'jpeg', 0.95),
        },
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone onFiles={f => setFile(f[0] ?? null)} hint="Front facing photo, plain light background." />
        <Select
          label="Photo size"
          value={presetId}
          onChange={setPresetId}
          options={PASSPORT_PRESETS.map(p => ({ value: p.id, label: p.label }))}
        />
        <Select
          label="Print resolution"
          value={dpi}
          onChange={setDpi}
          options={[
            { value: '300', label: '300 DPI (standard print)' },
            { value: '600', label: '600 DPI (some online portals)' },
          ]}
        />
        <Range label="Zoom" value={zoom} min={1} max={3} step={0.05} onChange={setZoom} suffix="x" />
        <Range label="Move left or right" value={ox} min={-1} max={1} step={0.02} onChange={setOx} />
        <Range label="Move up or down" value={oy} min={-1} max={1} step={0.02} onChange={setOy} />
        <p className="text-sm text-muted-foreground">
          Output: {px.width} x {px.height} pixels. Keep the face centered and the head about 70 to 80 percent of the
          height.
        </p>
        <Button onClick={go} disabled={!img || busy}>
          Make photo and 4 x 6 sheet
        </Button>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        <CanvasPreview canvas={photo} label="Passport photo preview" />
        {busy && <Busy label="Building the sheet" />}
        <ResultList items={results} zipName="passport-photos.zip" />
      </div>
    </div>
  );
}
