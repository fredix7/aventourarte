import { guideShareUrl } from './guide-url';
import { imageUrl } from './image-url';

export const publicBase = 'https://fredix7.github.io/aventourarte/';

interface Preview {
  title: string;
  description: string;
  photo: `cld:${string}`;
  alt: string;
}

// Solo las rutas activas en GUIDE_REGISTRY se publican. La foto debe existir en su guía.
export const previews: Readonly<Record<string, Preview>> = {
  'europa/dinamarca/copenhague': {
    title: 'Qué ver en Copenhague y cómo organizar tu viaje',
    description: 'Organiza tu visita a Copenhague por días, desde las plazas del centro y los palacios de Slotsholmen hasta las casas de colores de Nyhavn.',
    photo: 'cld:europa/dinamarca/copenhague/nyhavn',
    alt: 'Puerto de Nyhavn en Copenhague'
  },
  'europa/suecia/malmo': {
    title: 'Qué ver en Malmö desde Copenhague',
    description: 'Cruza el Øresund desde Copenhague y recorre Malmö a pie. Visita el castillo, pasea por Kungsparken y descubre las plazas del casco antiguo.',
    photo: 'cld:europa/suecia/malmo/castillo-malmo',
    alt: 'Castillo de Malmö'
  },
  'europa/espana/andalucia/cadiz/cadiz': {
    title: 'Qué ver en Cádiz y dónde comer',
    description: 'Recorre Cádiz desde el barrio del Pópulo hasta la playa de La Caleta. Encuentra paradas para comer, visitas al Teatro Romano y planes junto al mar.',
    photo: 'cld:europa/espana/andalucia/cadiz/cadiz/playa-caleta',
    alt: 'Playa de La Caleta en Cádiz'
  },
  'europa/espana/andalucia/cadiz/chipiona': {
    title: 'Qué ver en Chipiona entre el faro y la Cruz del Mar',
    description: 'Sigue las huellas de Rocío Jurado en Chipiona, pasea por la Cruz del Mar y prepara tu visita al faro. Consulta dónde comer y qué probar.',
    photo: 'cld:europa/espana/andalucia/cadiz/chipiona/santuario-regla',
    alt: 'Santuario de Nuestra Señora de Regla en Chipiona'
  },
  'europa/espana/andalucia/cadiz/jerez-de-la-frontera': {
    title: 'Qué ver y dónde comer en Jerez de la Frontera',
    description: 'Del Alcázar a los tabancos de Jerez de la Frontera, descubre bodegas, peñas flamencas y plazas. Elige qué visitar, qué probar y dónde comer.',
    photo: 'cld:europa/espana/andalucia/cadiz/jerez/alcazar-interior',
    alt: 'Jardines y palacio del Alcázar de Jerez de la Frontera'
  },
  'europa/espana/andalucia/cadiz/rota': {
    title: 'Qué ver en Rota y dónde comer',
    description: 'Pasea por el casco histórico de Rota, visita el Castillo de Luna y sigue junto al mar hasta La Costilla. Descubre la cocina local y dónde probarla.',
    photo: 'cld:europa/espana/andalucia/cadiz/rota/castillo-luna',
    alt: 'Castillo de Luna en Rota'
  },
  'europa/espana/andalucia/cadiz/san-fernando': {
    title: 'Qué ver en San Fernando, Cádiz',
    description: 'Explora la antigua Isla de León desde el Puente Zuazo hasta el Real Teatro de las Cortes. Consulta visitas, gastronomía y fiestas de San Fernando.',
    photo: 'cld:europa/espana/andalucia/cadiz/san-fernando/teatro-cortes',
    alt: 'Real Teatro de las Cortes en San Fernando'
  },
  'europa/espana/andalucia/cadiz/sanlucar-de-barrameda': {
    title: 'Qué ver y dónde comer en Sanlúcar de Barrameda',
    description: 'Recorre el Barrio Alto de Sanlúcar de Barrameda, visita el Castillo de Santiago y las bodegas de manzanilla y planea una salida por el Guadalquivir.',
    photo: 'cld:europa/espana/andalucia/cadiz/sanlucar-de-barrameda/castillo-santiago',
    alt: 'Castillo de Santiago en Sanlúcar de Barrameda'
  },
  'europa/espana/andalucia/cadiz/trebujena': {
    title: 'Qué ver en Trebujena junto al Guadalquivir',
    description: 'Conoce Trebujena entre viñedos y marismas. Pasea por la plaza de España y el Castillo del Altozano y descubre qué comer en el Bajo Guadalquivir.',
    photo: 'cld:europa/espana/andalucia/cadiz/trebujena/marismas',
    alt: 'Puesta de sol en las marismas de Trebujena'
  },
  'europa/espana/andalucia/cadiz/vejer-de-la-frontera': {
    title: 'Qué ver y dónde comer en Vejer de la Frontera',
    description: 'Pasea por las calles blancas de Vejer de la Frontera, atraviesa la Puerta de la Segur y descubre las murallas, la plaza de España y la cocina local.',
    photo: 'cld:europa/espana/andalucia/cadiz/vejer/plaza-espana',
    alt: 'Plaza de España en Vejer de la Frontera'
  },
  'europa/espana/andalucia/sevilla/almensilla': {
    title: 'Qué ver en Almensilla y sus haciendas',
    description: 'Descubre las haciendas de Almensilla, la parroquia de Nuestra Señora de la Antigua y los azulejos del pueblo. Consulta dónde comer en el Aljarafe.',
    photo: 'cld:europa/espana/andalucia/sevilla/almensilla/hacienda-de-san-antonio',
    alt: 'Hacienda de San Antonio en Almensilla'
  },
  'europa/espana/andalucia/sevilla/coria-del-rio': {
    title: 'Qué ver y dónde comer en Coria del Río',
    description: 'Sigue el paseo fluvial de Coria del Río, sube al Cerro de San Juan y descubre cómo el Guadalquivir ha marcado la historia y la cocina del pueblo.',
    photo: 'cld:europa/espana/andalucia/sevilla/coria/cerro-san-juan',
    alt: 'Cerro de San Juan en Coria del Río'
  },
  'europa/espana/andalucia/sevilla/lebrija': {
    title: 'Qué ver en Lebrija y dónde comer',
    description: 'Recorre las plazas y cuestas de Lebrija entre la Giraldilla, las peñas flamencas y las bodegas. Consulta las fiestas y los sabores de la cocina local.',
    photo: 'cld:europa/espana/andalucia/sevilla/lebrija/ayuntamiento-lebrija',
    alt: 'Ayuntamiento de Lebrija'
  },
  'europa/espana/andalucia/sevilla/mairena-del-aljarafe': {
    title: 'Qué ver en Mairena del Aljarafe',
    description: 'Llega en metro desde Sevilla y combina el casco antiguo de Mairena del Aljarafe con el parque de Porzuna. Encuentra visitas y lugares para comer.',
    photo: 'cld:europa/espana/andalucia/sevilla/mairena-aljarafe/parque-porzuna-2',
    alt: 'Parque de Porzuna en Mairena del Aljarafe'
  },
  'europa/italia/roma-vaticano': {
    title: 'Roma y Ciudad del Vaticano en rutas por días',
    description: 'Organiza tu viaje a Roma y Ciudad del Vaticano. Combina la Fontana di Trevi, el Panteón y los Museos Vaticanos con paradas para comer en cada ruta.',
    photo: 'cld:europa/italia/roma/fontana-trevi',
    alt: 'Fontana di Trevi en Roma'
  },
  'europa/malta/malta': {
    title: 'Qué ver en Malta desde La Valeta',
    description: 'Planifica tu viaje a Malta por días. Empieza en La Valeta, asómate a los jardines de Barrakka y organiza tus visitas a las Tres Ciudades y Sliema.',
    photo: 'cld:europa/malta/la-valeta/jardines-superiores-barrakka',
    alt: 'Jardines superiores de Barrakka en La Valeta, Malta'
  },
  'europa/rumania/bucarest': {
    title: 'Qué ver en Bucarest y excursiones a Transilvania',
    description: 'Prepara tu ruta por Bucarest, desde el Palacio del Parlamento hasta el parque Cișmigiu, y descubre cómo combinar la capital con una visita a Transilvania.',
    photo: 'cld:europa/rumania/bucarest/palacio-parlamento',
    alt: 'Palacio del Parlamento de Bucarest'
  }
};

export interface PageSeo {
  title: string;
  tags: Record<string, string>;
}

export function pageSeo(path: string | null, unavailable?: 'missing' | 'planned'): PageSeo {
  if (unavailable) {
    const label = unavailable === 'missing' ? 'Página no encontrada' : 'Guía en preparación';
    return { title: label + ' | AvenTourArte', tags: { robots: 'noindex' } };
  }
  const preview = path && Object.hasOwn(previews, path) ? previews[path] : null;
  if (path && !preview) throw new Error('Falta la vista previa de ' + path);
  const title = preview ? preview.title + ' | AvenTourArte' : 'AvenTourArte | Guías de viaje';
  const description = preview?.description ??
    'Elige destino y prepara tu viaje con recorridos, gastronomía, fiestas y consejos prácticos de AvenTourArte.';
  const tags: Record<string, string> = {
    description,
    'og:type': 'website',
    'og:site_name': 'AvenTourArte',
    'og:locale': 'es_ES',
    'og:url': path ? guideShareUrl(path, publicBase) : publicBase,
    'og:title': title,
    'og:description': description,
    'twitter:card': preview ? 'summary_large_image' : 'summary',
    'twitter:title': title,
    'twitter:description': description
  };
  if (preview) {
    const image = imageUrl(preview.photo, { format: 'jpg', w: 1200, h: 630, crop: 'fill', gravity: 'auto' });
    Object.assign(tags, {
      'og:image': image,
      'og:image:alt': preview.alt,
      'og:image:width': '1200',
      'og:image:height': '630',
      'twitter:image': image,
      'twitter:image:alt': preview.alt
    });
  }
  return { title, tags };
}

// Al navegar sin recargar, reemplazar solo las etiquetas que también genera GitHub Pages.
export function updatePageSeo(doc: Document, seo: PageSeo): void {
  doc.title = seo.title;
  doc.head.querySelectorAll('meta[data-ava-seo]').forEach(node => node.remove());
  for (const [key, value] of Object.entries(seo.tags)) {
    const tag = doc.createElement('meta');
    tag.setAttribute('data-ava-seo', '');
    tag.setAttribute(key.startsWith('og:') ? 'property' : 'name', key);
    tag.content = value;
    doc.head.appendChild(tag);
  }
}
