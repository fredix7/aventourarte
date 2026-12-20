import { GUIDE_REGISTRY } from '../components/guide-viewer/guide-viewer.component';
import { pageSeo, previews, publicBase, updatePageSeo } from './guide-seo';
import { guideShareUrl } from './guide-url';

describe('Guide SEO', () => {
  const jerez = 'europa/espana/andalucia/cadiz/jerez-de-la-frontera';

  it('uses the public registry, individual titles and descriptions, and existing photos', () => {
    const paths = Object.keys(GUIDE_REGISTRY);
    expect(Object.keys(previews).sort()).toEqual([...paths].sort());
    const pages = paths.map(route => {
      const seo = pageSeo(route);
      const tags = seo.tags;
      expect(tags['og:url']).toBe(guideShareUrl(route, publicBase));
      expect(tags['og:title']).toBe(seo.title);
      expect(tags['og:description']).toBe(tags['description']);
      expect(tags['og:locale']).toBe('es_ES');
      expect(tags['og:image']).toMatch(/^https:\/\/res\.cloudinary\.com\/.+w_1200,h_630/);
      expect(tags['og:image:alt']).toBeTruthy();
      expect(tags['twitter:image']).toBe(tags['og:image']);
      expect(tags['robots']).toBeUndefined();
      expect(JSON.stringify(GUIDE_REGISTRY[route])).toContain(previews[route].photo);
      return seo;
    });
    expect(new Set(pages.map(page => page.title)).size).toBe(paths.length);
    expect(new Set(pages.map(page => page.tags['description'])).size).toBe(paths.length);
  });

  it('clears stale guide previews and noindex on subsequent navigation', () => {
    const doc = document.implementation.createHTMLDocument();
    const meta = (key: string) => doc.head.querySelector<HTMLMetaElement>(
      `meta[property="${key}"], meta[name="${key}"]`
    )?.content;
    doc.head.insertAdjacentHTML('beforeend', '<meta name="viewport" content="width=device-width">');
    updatePageSeo(doc, pageSeo(jerez));
    expect(meta('og:image')).toContain('alcazar-interior');
    updatePageSeo(doc, pageSeo('europa/suecia/malmo'));
    expect(doc.title).toContain('Malmö');
    expect(doc.querySelectorAll('meta[property="og:image"]').length).toBe(1);
    expect(meta('og:image')).toContain('castillo-malmo');
    for (const state of ['planned', 'missing'] as const) {
      updatePageSeo(doc, pageSeo(null, state));
      expect(meta('robots')).toBe('noindex');
      expect(meta('og:image')).toBeUndefined();
      expect(meta('description')).toBeUndefined();
    }
    updatePageSeo(doc, pageSeo(null));
    expect(meta('robots')).toBeUndefined();
    expect(meta('og:url')).toBe(publicBase);
    expect(meta('twitter:image')).toBeUndefined();
    expect(meta('viewport')).toBe('width=device-width');
    expect(() => pageSeo('constructor')).toThrow();
  });
});
