/** Progress helpers for the background removal model download and run. */

/** Turn a progress callback (key, current, total) into a percent and a short label. */
export function progressInfo(key: string, current: number, total: number): { percent: number; label: string } {
  const percent = total > 0 ? Math.min(100, Math.max(0, Math.round((current / total) * 100))) : 0;
  const [type, subtype = ''] = key.split(':');
  if (type === 'fetch') return { percent, label: 'Downloading the model (first use only)' };
  if (subtype === 'inference') return { percent, label: 'Finding the subject' };
  if (subtype === 'mask') return { percent, label: 'Cutting out the background' };
  if (subtype === 'encode') return { percent, label: 'Saving the result' };
  return { percent, label: 'Preparing the image' };
}
