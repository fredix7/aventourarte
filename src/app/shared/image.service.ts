import { Injectable } from '@angular/core';
import { imageUrl } from './image-url';

@Injectable({ providedIn: 'root' })
export class ImageService {
  readonly url = imageUrl;

  background(src: string | undefined | null, isMobile: boolean, effect?: string): string {
    const w = isMobile ? 1400 : 2600;
    return this.url(src, {
      w,
      crop: 'scale',
      quality: 'auto',
      format: 'auto',
      dpr: 'auto',
      effect,
    });
  }
}
