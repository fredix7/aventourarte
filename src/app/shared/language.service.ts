import { Injectable, signal } from '@angular/core';

export type AppLanguage = 'es' | 'en' | 'fr' | 'pt';

@Injectable({
  providedIn: 'root'
})
export class LanguageService {
  readonly currentLanguage = signal<AppLanguage>('es');

  setLanguage(language: AppLanguage) {
    // Solo se traducen los controles de la cabecera. La guía sigue en español.
    this.currentLanguage.set(language);
  }
}
