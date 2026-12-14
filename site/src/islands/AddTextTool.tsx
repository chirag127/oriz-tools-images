import { useEffect, useMemo, useState } from 'react';
import { canvasToBlob, renderMeme } from '~/lib/canvas';
import { renameForOp, type Fmt } from '~/lib/imageMath';
import { Busy, Button, Dropzone, ErrorNote, Field, inputClass } from './kit';
import { CanvasPreview, Range, ResultList, type ResultItem, Select, useLoadedImage } from './parts';

export default function AddTextTool() {
  const [file, setFile] = useState<File | null>(null);
  const { img, error: loadError } = useLoadedImage(file);
  const [top, setTop] = useState('');
  const [bottom, setBottom] = useState('');
  const [sizePct, setSizePct] = useState(9);
  const [outline, setOutline] = useState(6);
  const [color, setColor] = useState('#ffffff');
  const [upper, setUpper] = useState(true);
  const [fmt, setFmt] = useState<Fmt>('png');
  const [results, setResults] = useState<ResultItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setResults([]), [img]);

  const opts = { top, bottom, sizePct, color, outline, upper };
  const preview = useMemo(() => {
    if (!img) return null;
    return renderMeme(img, opts, 'png', Math.min(1, 720 / img.width));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, top, bottom, sizePct, color, outline, upper]);

  const go = async () => {
    if (!img || !file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await canvasToBlob(renderMeme(img, opts, fmt), fmt, 0.92);
      setResults([{ id: 'out', name: renameForOp(file.name, fmt, 'meme'), blob }]);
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
        <Field label="Top text">
          <input className={inputClass} value={top} onChange={e => setTop(e.target.value)} />
        </Field>
        <Field label="Bottom text">
          <input className={inputClass} value={bottom} onChange={e => setBottom(e.target.value)} />
        </Field>
        <Range label="Text size" value={sizePct} min={3} max={20} onChange={setSizePct} suffix="%" />
        <Range label="Outline" value={outline} min={0} max={15} onChange={setOutline} />
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            Text colour
            <input type="color" value={color} onChange={e => setColor(e.target.value)} aria-label="Text colour" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={upper} onChange={e => setUpper(e.target.checked)} /> Capital letters
          </label>
        </div>
        <Select
          label="Format"
          value={fmt}
          onChange={setFmt}
          options={[
            { value: 'png', label: 'PNG' },
            { value: 'jpeg', label: 'JPG' },
            { value: 'webp', label: 'WebP' },
          ]}
        />
        <Button onClick={go} disabled={!img || busy}>
          Save picture
        </Button>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        <CanvasPreview canvas={preview} label="Meme preview" />
        {busy && <Busy label="Saving" />}
        <ResultList items={results} zipName="memes.zip" />
      </div>
    </div>
  );
}
