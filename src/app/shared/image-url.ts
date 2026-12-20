import { environment } from '../../environments/environment';

type ImgOpts = {
  w?: number;
  h?: number;
  crop?: 'fill' | 'fit' | 'scale' | 'pad' | 'crop';
  gravity?: string;
  format?: string;
  quality?: string;
  dpr?: string | number;
  effect?: string;
};

export function imageUrl(src: string | undefined | null, opts: ImgOpts = {}): string {
  if (!src) return '';

  // Local o URL absoluta
  if (!src.startsWith('cld:')) return src;

  const publicId = src.replace(/^cld:/, '').replace(/^\/+/, '');

  const q = opts.quality ?? 'auto';
  const f = opts.format ?? 'auto';

  const transforms: string[] = [`q_${q}`, `f_${f}`];

  if (opts.dpr) transforms.push(`dpr_${opts.dpr}`);
  if (opts.w) transforms.push(`w_${opts.w}`);
  if (opts.h) transforms.push(`h_${opts.h}`);
  if (opts.crop) transforms.push(`c_${opts.crop}`);
  if (opts.gravity) transforms.push(`g_${opts.gravity}`);
  if (opts.effect) transforms.push(`e_${opts.effect}`);

  const t = transforms.join(',');

  return `https://res.cloudinary.com/${environment.cloudinary.cloudName}/image/upload/${t}/${publicId}`;
}
