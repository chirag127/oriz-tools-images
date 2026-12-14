import { useState } from 'react';
import { baseName } from '~/lib/format';
import { cleanOcrText, countWords, OCR_LANGS } from '~/lib/ocr';
import { downloadBlob } from '~/lib/canvas';
import { Busy, Button, Dropzone, ErrorNote } from './kit';
import { Select } from './parts';

export default function OcrTool() {
  const [file, setFile] = useState<File | null>(null);
  const [lang, setLang] = useState('eng');
  const [text, setText] = useState('');
  const [progress, setProgress] = useState<{ percent: number; label: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const run = async () => {
    if (!file) return;
    setError(null);
    setText('');
    setProgress({ percent: 0, label: 'Loading the reader' });
    let worker: {
      recognize: (f: File) => Promise<{ data: { text: string } }>;
      terminate: () => Promise<unknown>;
    } | null = null;
    try {
      const { createWorker } = await import('tesseract.js');
      worker = await createWorker(lang, 1, {
        logger: (m: { status: string; progress: number }) =>
          setProgress({
            percent: Math.round(m.progress * 100),
            label: m.status === 'recognizing text' ? 'Reading the text' : 'Loading language data (first use only)',
          }),
      });
      const { data } = await worker.recognize(file);
      setText(cleanOcrText(data.text));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      await worker?.terminate();
      setProgress(null);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone accept="image/*" onFiles={f => setFile(f[0] ?? null)} hint="PNG, JPG, WebP or a screenshot." />
        <Select
          label="Language of the text"
          value={lang}
          onChange={setLang}
          options={OCR_LANGS.map(l => ({ value: l.code, label: l.label }))}
        />
        <Button onClick={run} disabled={!file || progress !== null}>
          Read text
        </Button>
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error} />
        {progress && <Busy label={progress.label} percent={progress.percent} />}
        {text && (
          <>
            <label className="grid gap-1.5 text-sm font-medium">
              Recognized text ({countWords(text)} words)
              <textarea
                className="min-h-64 w-full rounded-md border border-input bg-transparent p-3 font-mono text-sm"
                value={text}
                onChange={e => setText(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={async () => {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? 'Copied' : 'Copy text'}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  downloadBlob(new Blob([text], { type: 'text/plain' }), `${baseName(file?.name ?? 'text')}.txt`)
                }
              >
                Save as .txt
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
