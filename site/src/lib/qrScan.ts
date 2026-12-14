/** Classify the text found in a scanned QR code. */

export type ScanKind = 'url' | 'wifi' | 'upi' | 'email' | 'tel' | 'sms' | 'vcard' | 'text';

export interface ScanResult {
  kind: ScanKind;
  text: string;
  /** Human readable label for the kind. */
  label: string;
  /** Safe link to open, only for http and https URLs. */
  href?: string;
}

const LABELS: Record<ScanKind, string> = {
  url: 'Web link',
  wifi: 'Wi-Fi network',
  upi: 'UPI payment',
  email: 'Email',
  tel: 'Phone number',
  sms: 'SMS',
  vcard: 'Contact card',
  text: 'Text',
};

export function classifyScan(raw: string): ScanResult {
  const text = raw.trim();
  const make = (kind: ScanKind, href?: string): ScanResult => ({ kind, text, label: LABELS[kind], href });
  if (/^https?:\/\//i.test(text)) return make('url', text);
  if (/^WIFI:/i.test(text)) return make('wifi');
  if (/^upi:\/\//i.test(text)) return make('upi');
  if (/^mailto:/i.test(text)) return make('email');
  if (/^tel:/i.test(text)) return make('tel');
  if (/^(smsto|sms):/i.test(text)) return make('sms');
  if (/^BEGIN:VCARD/i.test(text)) return make('vcard');
  return make('text');
}

/** Read the fields of a WIFI: payload. Handles escaped separators. */
export function parseWifi(
  text: string,
): { ssid: string; password: string; encryption: string; hidden: boolean } | null {
  if (!/^WIFI:/i.test(text)) return null;
  const body = text.slice(5);
  const fields: Record<string, string> = {};
  let key = '';
  let value = '';
  let readingKey = true;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i] as string;
    if (ch === '\\' && i + 1 < body.length) {
      value += body[i + 1];
      i += 1;
    } else if (readingKey && ch === ':') {
      readingKey = false;
    } else if (!readingKey && ch === ';') {
      fields[key] = value;
      key = '';
      value = '';
      readingKey = true;
    } else if (readingKey) {
      key += ch;
    } else {
      value += ch;
    }
  }
  return {
    ssid: fields.S ?? '',
    password: fields.P ?? '',
    encryption: fields.T ?? 'nopass',
    hidden: fields.H === 'true',
  };
}
