import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Button, cn } from '@chirag127/oriz-shell';
import { UploadIcon } from 'lucide-react';

export interface DropzoneProps {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  hint?: string;
}

/** Drop, click or paste an image. */
export function Dropzone({ accept = 'image/*,.heic,.heif', multiple = false, onFiles, hint }: DropzoneProps) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const emit = useCallback(
    (list: FileList | File[] | null) => {
      const files = Array.from(list ?? []);
      if (files.length) onFiles(multiple ? files : files.slice(0, 1));
    },
    [onFiles, multiple],
  );
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter(f => f.type.startsWith('image/'));
      if (files.length) emit(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [emit]);
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Add image. Drop a file here, press Enter to choose, or paste."
      onClick={() => ref.current?.click()}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          ref.current?.click();
        }
      }}
      onDragOver={e => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={e => {
        e.preventDefault();
        setOver(false);
        emit(e.dataTransfer.files);
      }}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        over ? 'border-primary bg-muted' : 'border-border hover:bg-muted/50',
      )}
    >
      <UploadIcon className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="font-medium">Drop {multiple ? 'images' : 'an image'} here, click to choose, or paste</p>
      <p className="text-sm text-muted-foreground">{hint ?? 'Files stay on your device.'}</p>
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={e => {
          emit(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('grid gap-1.5 text-sm font-medium', className)}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  'h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30';

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
      {message}
    </p>
  );
}

export function Busy({ label, percent }: { label: string; percent?: number }) {
  return (
    <div role="status" className="grid gap-2 text-sm">
      <p>{label}</p>
      {percent !== undefined && (
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  );
}

export { Button, cn };

/** Revoke object URLs when the list changes or the island unmounts. */
export function useObjectUrl(blob: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export const FORMAT_OPTIONS = [
  { value: 'jpeg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
  { value: 'webp', label: 'WebP' },
  { value: 'avif', label: 'AVIF' },
] as const;
