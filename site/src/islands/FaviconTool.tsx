import { useEffect, useState } from 'react';
import { buildIco, buildZip, FAVICON_SIZES, faviconHtml, webManifest } from '~/lib/archive';
import { blobToBytes, bytesToBlob, canvasToBlob, downloadBlob, renderSquare } from '~/lib/canvas';
import { Busy, Button, Dropzone, ErrorNote, Field, inputClass } from './kit';
import { useLoadedImage, useObjectUrlList } from './parts';

export default function FaviconTool() {
  const [file, setFile] = useState<File | null>(null);
  const { img, error: loadError } = useLoadedImage(file);
  const [siteName, setSiteName] = useState('My site');
  const [pngs, setPngs] = useState<{ size: number; blob: Blob }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const urls = useObjectUrlList(pngs.map(p => p.blob));

  useEffect(() => {
    if (!img) {
      setPngs([]);
      return;
    }
    let dead = false;
    (async () => {
      const out: { size: number; blob: Blob }[] = [];
      for (const size of FAVICON_SIZES) out.push({ size, blob: await canvasToBlob(renderSquare(img, size), 'png', 1) });
      if (!dead) setPngs(out);
    })().catch(e => setError(e instanceof Error ? e.message : String(e)));
    return () => {
      dead = true;
    };
  }, [img]);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const bytes = await Promise.all(pngs.map(async p => ({ size: p.size, png: await blobToBytes(p.blob) })));
      const ico = buildIco(bytes.filter(b => b.size <= 48));
      const enc = new TextEncoder();
      const pick = (s: number) => bytes.find(b => b.size === s)?.png ?? new Uint8Array();
      const zip = buildZip([
        { name: 'favicon.ico', data: ico },
        { name: 'icon-16.png', data: pick(16) },
        { name: 'icon-32.png', data: pick(32) },
        { name: 'icon-48.png', data: pick(48) },
        { name: 'apple-touch-icon.png', data: pick(180) },
        { name: 'icon-192.png', data: pick(192) },
        { name: 'icon-512.png', data: pick(512) },
        { name: 'site.webmanifest', data: enc.encode(webManifest(siteName)) },
        { name: 'head-snippet.html', data: enc.encode(faviconHtml()) },
      ]);
      downloadBlob(bytesToBlob(zip, 'application/zip'), 'favicons.zip');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone onFiles={f => setFile(f[0] ?? null)} hint="A square logo of 512 x 512 pixels or more works best." />
        <Field label="Site name (for the web manifest)">
          <input className={inputClass} value={siteName} onChange={e => setSiteName(e.target.value)} />
        </Field>
        <Button onClick={download} disabled={pngs.length === 0 || busy}>
          Download favicon pack (ZIP)
        </Button>
        <pre role="region" aria-label="Favicon HTML" tabIndex={0} className="overflow-x-auto rounded-md border bg-muted p-3 text-xs">{faviconHtml()}</pre>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error ?? loadError} />
        {busy && <Busy label="Building the ZIP" />}
        {pngs.length > 0 && (
          <ul className="flex flex-wrap items-end gap-4">
            {pngs.map((p, i) => (
              <li key={p.size} className="grid justify-items-center gap-1 text-xs text-muted-foreground">
                {urls[i] && (
                  <img
                    src={urls[i]}
                    alt={`${p.size} pixel icon`}
                    width={Math.min(p.size, 128)}
                    height={Math.min(p.size, 128)}
                    className="rounded border"
                  />
                )}
                {p.size} px
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
