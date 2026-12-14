/** OCR helpers that do not need the browser. The engine itself loads in the island. */

export interface OcrLang {
  code: string;
  label: string;
}

export const OCR_LANGS: readonly OcrLang[] = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi' },
  { code: 'ben', label: 'Bengali' },
  { code: 'mar', label: 'Marathi' },
  { code: 'tam', label: 'Tamil' },
  { code: 'tel', label: 'Telugu' },
  { code: 'kan', label: 'Kannada' },
  { code: 'mal', label: 'Malayalam' },
  { code: 'guj', label: 'Gujarati' },
  { code: 'pan', label: 'Punjabi' },
  { code: 'urd', label: 'Urdu' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
];

/** Tidy raw OCR output: trim line ends, collapse 3+ blank lines to one blank line. */
export function cleanOcrText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(l => l.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Word count for the result line. */
export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}
