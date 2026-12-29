import { useEffect, useRef, useState } from 'react';
import { DownloadIcon } from 'lucide-react';
import { NativeSelect, NativeSelectOption } from '@chirag127/oriz-ui';
import { buildZip } from '~/lib/archive';
import { blobToBytes, bytesToBlob, downloadBlob, type LoadedImage, loadImage } from '~/lib/canvas';
import { formatBytes, percentSaved } from '~/lib/format';
import { Button, useObjectUrl } from './kit';

/** Load a File into a decoded image and report errors in plain words. */
export function useLoadedImage(file: File | null): { img: LoadedImage | null; error: string | null } {
  const [img, setImg] = useState<LoadedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let dead = false;
    setImg(null);
    setError(null);
    if (!file) return;
    loadImage(file)
      .then(i => {
        if (!dead) setImg(i);
      })
      .catch(e => {
        if (!dead) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      dead = true;
    };
  }, [file]);
  return { img, error };
}

/** Object URLs for a list of blobs, revoked when the list changes. */
export function useObjectUrlList(blobs: Blob[]): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const made = blobs.map(b => URL.createObjectURL(b));
    setUrls(made);
    return () => {
      for (const u of made) URL.revokeObjectURL(u);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blobs.length, blobs[0], blobs[blobs.length - 1]]);
  return urls;
}

/** Draws a canvas scaled down to fit the page. */
export function CanvasPreview({ canvas, label }: { canvas: HTMLCanvasElement | null; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!canvas) {
      el.width = 1;
      el.height = 1;
      return;
    }
    el.width = canvas.width;
    el.height = canvas.height;
    el.getContext('2d')?.drawImage(canvas, 0, 0);
  }, [canvas]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label}
      className="max-h-[28rem] max-w-full rounded-md border bg-[repeating-conic-gradient(#8881_0%_25%,transparent_0%_50%)] bg-[length:16px_16px] object-contain"
      style={{ display: canvas ? 'block' : 'none' }}
    />
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix = '',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span className="flex justify-between">
        {label}
        <span className="font-normal text-muted-foreground">
          {value}
          {suffix}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>{label}</span>
      <NativeSelect className="w-full" value={value} onChange={e => onChange(e.target.value as T)}>
        {options.map(o => (
          <NativeSelectOption key={o.value} value={o.value}>
            {o.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}

export interface ResultItem {
  id: string;
  name: string;
  blob: Blob;
  before?: number;
}

function Thumb({ blob }: { blob: Blob }) {
  const url = useObjectUrl(blob);
  if (!url) return <div className="size-14 rounded bg-muted" />;
  return <img src={url} alt="" className="size-14 rounded border object-cover" />;
}

function uniqueNames(entries: { name: string; data: Uint8Array }[]) {
  const seen = new Map<string, number>();
  return entries.map(e => {
    const n = seen.get(e.name) ?? 0;
    seen.set(e.name, n + 1);
    if (n === 0) return e;
    const dot = e.name.lastIndexOf('.');
    const name = dot > 0 ? `${e.name.slice(0, dot)}-${n}${e.name.slice(dot)}` : `${e.name}-${n}`;
    return { name, data: e.data };
  });
}

export function ResultList({ items, zipName }: { items: ResultItem[]; zipName: string }) {
  const [zipping, setZipping] = useState(false);
  if (items.length === 0) return <p className="text-sm text-muted-foreground">Results appear here.</p>;
  const zipAll = async () => {
    setZipping(true);
    try {
      const entries = await Promise.all(items.map(async i => ({ name: i.name, data: await blobToBytes(i.blob) })));
      downloadBlob(bytesToBlob(buildZip(uniqueNames(entries)), 'application/zip'), zipName);
    } finally {
      setZipping(false);
    }
  };
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <ul className="grid min-w-0 grid-cols-1 gap-2">
        {items.map(i => (
          <li key={i.id} className="flex items-center gap-3 rounded-lg border p-2">
            <Thumb blob={i.blob} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate font-medium">{i.name}</p>
              <p className="text-muted-foreground">
                {i.before !== undefined
                  ? `${formatBytes(i.before)} to ${formatBytes(i.blob.size)} (${percentSaved(i.before, i.blob.size)}% smaller)`
                  : formatBytes(i.blob.size)}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => downloadBlob(i.blob, i.name)}>
              <DownloadIcon aria-hidden="true" /> Save
            </Button>
          </li>
        ))}
      </ul>
      {items.length > 1 && (
        <Button onClick={zipAll} disabled={zipping}>
          <DownloadIcon aria-hidden="true" /> {zipping ? 'Making ZIP' : `Download all (${items.length}) as ZIP`}
        </Button>
      )}
    </div>
  );
}
