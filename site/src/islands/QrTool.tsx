import { useEffect, useMemo, useRef, useState } from 'react';
import { downloadBlob, drawCanvas, loadImage } from '~/lib/canvas';
import {
  buildEmail,
  buildSms,
  buildText,
  buildUpi,
  buildUrl,
  buildVcard,
  buildWifi,
  isValidUpiId,
  PAYLOAD_TYPES,
  type PayloadType,
  payloadBytes,
  QR_MAX_BYTES,
  type WifiEnc,
} from '~/lib/qrPayload';
import { classifyScan, parseWifi, type ScanResult } from '~/lib/qrScan';
import { Button, Dropzone, ErrorNote, Field, inputClass } from './kit';
import { Range, Select } from './parts';

type Level = 'L' | 'M' | 'Q' | 'H';
const text = (v: string, set: (s: string) => void, label: string, type = 'text') => (
  <Field label={label}>
    <input className={inputClass} type={type} value={v} onChange={e => set(e.target.value)} />
  </Field>
);

function Maker() {
  const [type, setType] = useState<PayloadType>('url');
  const [f, setF] = useState<Record<string, string>>({ url: 'https://oriz.in', enc: 'WPA' });
  const [size, setSize] = useState(320);
  const [fg, setFg] = useState('#000000');
  const [bg, setBg] = useState('#ffffff');
  const [level, setLevel] = useState<Level>('M');
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const set = (k: string) => (v: string) => setF(prev => ({ ...prev, [k]: v }));
  const g = (k: string) => f[k] ?? '';

  const payload = useMemo(() => {
    switch (type) {
      case 'text':
        return buildText(g('text'));
      case 'url':
        return buildUrl(g('url'));
      case 'wifi':
        return g('ssid')
          ? buildWifi({
              ssid: g('ssid'),
              password: g('pass'),
              encryption: (g('enc') || 'WPA') as WifiEnc,
              hidden: g('hidden') === 'yes',
            })
          : '';
      case 'vcard':
        return g('first') || g('last')
          ? buildVcard({
              firstName: g('first'),
              lastName: g('last'),
              org: g('org'),
              title: g('title'),
              phone: g('phone'),
              email: g('email'),
              url: g('site'),
            })
          : '';
      case 'upi':
        return g('pa') ? buildUpi({ pa: g('pa'), pn: g('pn'), am: g('am'), tn: g('tn') }) : '';
      case 'email':
        return g('to') ? buildEmail({ to: g('to'), subject: g('subject'), body: g('body') }) : '';
      case 'sms':
        return g('phone') ? buildSms({ to: g('phone'), body: g('msg') }) : '';
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, f]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    if (!payload) {
      setError(null);
      el.getContext('2d')?.clearRect(0, 0, el.width, el.height);
      return;
    }
    if (payloadBytes(payload) > QR_MAX_BYTES[level]) {
      setError('Too much data for this error correction level. Shorten the text or choose a lower level.');
      return;
    }
    let dead = false;
    import('qrcode')
      .then(({ default: QR }) =>
        QR.toCanvas(el, payload, {
          width: size,
          margin: 2,
          errorCorrectionLevel: level,
          color: { dark: fg, light: bg },
        }),
      )
      .then(() => !dead && setError(null))
      .catch(e => !dead && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      dead = true;
    };
  }, [payload, size, fg, bg, level]);

  const savePng = () => {
    canvasRef.current?.toBlob(b => b && downloadBlob(b, 'qr-code.png'), 'image/png');
  };
  const saveSvg = async () => {
    const { default: QR } = await import('qrcode');
    const svg = await QR.toString(payload, {
      type: 'svg',
      margin: 2,
      errorCorrectionLevel: level,
      color: { dark: fg, light: bg },
    });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
  };

  const upiBad = type === 'upi' && g('pa') && !isValidUpiId(g('pa'));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Select
          label="What is in the code"
          value={type}
          onChange={setType}
          options={PAYLOAD_TYPES.map(p => ({ value: p.id, label: p.label }))}
        />
        {type === 'text' && (
          <Field label="Text">
            <textarea
              className={`${inputClass} h-24 py-2`}
              value={g('text')}
              onChange={e => set('text')(e.target.value)}
            />
          </Field>
        )}
        {type === 'url' && text(g('url'), set('url'), 'Web address')}
        {type === 'wifi' && (
          <>
            {text(g('ssid'), set('ssid'), 'Network name')}
            {text(g('pass'), set('pass'), 'Password')}
            <Select
              label="Security"
              value={(g('enc') || 'WPA') as WifiEnc}
              onChange={set('enc')}
              options={[
                { value: 'WPA', label: 'WPA or WPA2' },
                { value: 'WEP', label: 'WEP' },
                { value: 'nopass', label: 'None' },
              ]}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={g('hidden') === 'yes'}
                onChange={e => set('hidden')(e.target.checked ? 'yes' : '')}
              />{' '}
              Hidden network
            </label>
          </>
        )}
        {type === 'vcard' && (
          <div className="grid grid-cols-2 gap-3">
            {text(g('first'), set('first'), 'First name')}
            {text(g('last'), set('last'), 'Last name')}
            {text(g('org'), set('org'), 'Company')}
            {text(g('title'), set('title'), 'Job title')}
            {text(g('phone'), set('phone'), 'Phone', 'tel')}
            {text(g('email'), set('email'), 'Email', 'email')}
            {text(g('site'), set('site'), 'Website')}
          </div>
        )}
        {type === 'upi' && (
          <>
            {text(g('pa'), set('pa'), 'UPI ID (name@bank)')}
            {upiBad && <p className="text-sm text-destructive">This does not look like a UPI ID.</p>}
            {text(g('pn'), set('pn'), 'Payee name')}
            {text(g('am'), set('am'), 'Amount in INR (optional)', 'number')}
            {text(g('tn'), set('tn'), 'Note (optional)')}
          </>
        )}
        {type === 'email' && (
          <>
            {text(g('to'), set('to'), 'To', 'email')}
            {text(g('subject'), set('subject'), 'Subject')}
            {text(g('body'), set('body'), 'Message')}
          </>
        )}
        {type === 'sms' && (
          <>
            {text(g('phone'), set('phone'), 'Phone number', 'tel')}
            {text(g('msg'), set('msg'), 'Message')}
          </>
        )}
        <Range label="Size" value={size} min={160} max={1024} step={16} onChange={setSize} suffix=" px" />
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            Dots <input type="color" value={fg} onChange={e => setFg(e.target.value)} aria-label="Dot colour" />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            Background{' '}
            <input type="color" value={bg} onChange={e => setBg(e.target.value)} aria-label="Background colour" />
          </label>
        </div>
        <Select
          label="Error correction"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'L', label: 'L (7 percent)' },
            { value: 'M', label: 'M (15 percent, default)' },
            { value: 'Q', label: 'Q (25 percent)' },
            { value: 'H', label: 'H (30 percent, for logos)' },
          ]}
        />
      </div>
      <div className="grid content-start justify-items-start gap-3" aria-live="polite">
        <ErrorNote message={error} />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Your QR code"
          className="max-w-full rounded-md border"
          style={{ display: payload && !error ? 'block' : 'none' }}
        />
        {!payload && <p className="text-sm text-muted-foreground">Fill in the fields to see your QR code.</p>}
        {payload && !error && (
          <div className="flex flex-wrap gap-2">
            <Button onClick={savePng}>Download PNG</Button>
            <Button variant="outline" onClick={saveSvg}>
              Download SVG
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export function Scanner() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const decode = async (data: ImageData) => {
    const { default: jsQR } = await import('jsqr');
    return jsQR(data.data, data.width, data.height, { inversionAttempts: 'attemptBoth' });
  };

  const scanFile = async (files: File[]) => {
    setError(null);
    setResult(null);
    const file = files[0];
    if (!file) return;
    try {
      const img = await loadImage(file);
      const max = 1600;
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = drawCanvas(img.width * s, img.height * s, ctx =>
        ctx.drawImage(img.bitmap, 0, 0, img.width * s, img.height * s),
      );
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is not available.');
      const code = await decode(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (code) setResult(classifyScan(code.data));
      else setError('No QR code found. Try a sharper, closer image.');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  useEffect(() => {
    if (!camera) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let dead = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        const v = videoRef.current;
        if (!v || dead) return;
        v.srcObject = stream;
        await v.play();
        const canvas = document.createElement('canvas');
        const tick = async () => {
          if (dead) return;
          if (v.readyState >= 2 && v.videoWidth) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx?.drawImage(v, 0, 0);
            const code = ctx ? await decode(ctx.getImageData(0, 0, canvas.width, canvas.height)) : null;
            if (code) {
              setResult(classifyScan(code.data));
              setCamera(false);
              return;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setError('The camera could not start. Allow camera access, or scan from an image instead.');
        setCamera(false);
      }
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach(t => t.stop());
    };
  }, [camera]);

  const wifi = result?.kind === 'wifi' ? parseWifi(result.text) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="grid content-start gap-4">
        <Dropzone accept="image/*" onFiles={scanFile} hint="A photo or screenshot that has a QR code." />
        <Button
          variant="outline"
          onClick={() => {
            setError(null);
            setResult(null);
            setCamera(c => !c);
          }}
        >
          {camera ? 'Stop camera' : 'Scan with camera'}
        </Button>
        {camera && (
          <video
            ref={videoRef}
            muted
            playsInline
            className="w-full max-w-md rounded-md border"
            aria-label="Camera view"
          />
        )}
      </div>
      <div className="grid content-start gap-3" aria-live="polite">
        <ErrorNote message={error} />
        {result && (
          <div className="grid gap-2 rounded-lg border p-4 text-sm">
            <p className="font-medium">{result.label}</p>
            {wifi ? (
              <ul className="grid gap-1">
                <li>Network: {wifi.ssid}</li>
                <li>Password: {wifi.password || 'none'}</li>
                <li>Security: {wifi.encryption}</li>
              </ul>
            ) : (
              <p className="break-all font-mono">{result.text}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => navigator.clipboard.writeText(result.text)}>
                Copy
              </Button>
              {result.href && (
                <a
                  className="inline-flex h-8 items-center rounded-md border px-2.5 text-sm hover:bg-muted"
                  href={result.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open link
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function QrTool() {
  const [tab, setTab] = useState<'make' | 'scan'>('make');
  return (
    <div className="grid gap-6">
      <div role="tablist" aria-label="QR mode" className="flex gap-2">
        <Button
          role="tab"
          aria-selected={tab === 'make'}
          variant={tab === 'make' ? 'default' : 'outline'}
          onClick={() => setTab('make')}
        >
          Make a QR code
        </Button>
        <Button
          role="tab"
          aria-selected={tab === 'scan'}
          variant={tab === 'scan' ? 'default' : 'outline'}
          onClick={() => setTab('scan')}
        >
          Scan a QR code
        </Button>
      </div>
      {tab === 'make' ? <Maker /> : <Scanner />}
    </div>
  );
}
