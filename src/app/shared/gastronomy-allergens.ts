export type AllergenId =
  | 'gluten'
  | 'crustaceos'
  | 'huevo'
  | 'pescado'
  | 'cacahuetes'
  | 'soja'
  | 'leche'
  | 'frutos-cascara'
  | 'apio'
  | 'mostaza'
  | 'sesamo'
  | 'sulfitos'
  | 'altramuces'
  | 'moluscos';


export interface AllergenDefinition {
  id: AllergenId;
  label: string;
  shortLabel: string;
  symbol: string;
}

export interface DishAllergenProfile {
  /** Solo los perfiles completos pueden considerarse compatibles con una selección. */
  status?: 'complete' | 'variable';
  /** Ingredientes alergénicos propios de la receta tradicional descrita. */
  contains: AllergenId[];
  /** Ingredientes que dependen de la variante, el relleno o la preparación. */
  possible?: AllergenId[];
}

export const GASTRONOMY_ALLERGENS: readonly AllergenDefinition[] = [
  { id: 'gluten', label: 'Cereales con gluten', shortLabel: 'Gl', symbol: '🌾' },
  { id: 'crustaceos', label: 'Crustáceos', shortLabel: 'Cr', symbol: '🦐' },
  { id: 'huevo', label: 'Huevo', shortLabel: 'Hu', symbol: '🥚' },
  { id: 'pescado', label: 'Pescado', shortLabel: 'Pe', symbol: '🐟' },
  { id: 'cacahuetes', label: 'Cacahuetes', shortLabel: 'Ca', symbol: '🥜' },
  { id: 'soja', label: 'Soja', shortLabel: 'So', symbol: '🌱' },
  { id: 'leche', label: 'Leche', shortLabel: 'Le', symbol: '🥛' },
  { id: 'frutos-cascara', label: 'Frutos de cáscara', shortLabel: 'Fr', symbol: '🌰' },
  { id: 'apio', label: 'Apio', shortLabel: 'Ap', symbol: '🥬' },
  { id: 'mostaza', label: 'Mostaza', shortLabel: 'Mo', symbol: '🟡' },
  { id: 'sesamo', label: 'Sésamo', shortLabel: 'Se', symbol: '⚪' },
  { id: 'sulfitos', label: 'Sulfitos', shortLabel: 'Su', symbol: '🍷' },
  { id: 'altramuces', label: 'Altramuces', shortLabel: 'Al', symbol: '🌼' },
  { id: 'moluscos', label: 'Moluscos', shortLabel: 'Ml', symbol: '🐚' }
];

const complete = (
  contains: AllergenId[] = [],
  possible: AllergenId[] = []
): DishAllergenProfile => ({ status: 'complete', contains, possible });

const variable = (
  contains: AllergenId[] = [],
  possible: AllergenId[] = []
): DishAllergenProfile => ({ status: 'variable', contains, possible });

const DISH_ALLERGEN_PROFILES: Record<string, DishAllergenProfile> = Object.fromEntries(
  ([
    // Brasil
    // Río de Janeiro
    ['Caipirinha', complete()],
    ['Picanha (corte de carne brasileña)', complete()],
    ['Brigadeiro', complete(['leche'], ['soja'])],
    ['Feijoada', complete()],
    ['Moqueca', complete([], ['pescado', 'crustaceos', 'moluscos'])],
    ['Guayaba (fruta local)', complete()],

    // Dinamarca
    // Copenhague
    ['Smørrebrød · sild, roast beef, æg og rejer, flæskesteg, fiskefilet o leverpostej', variable(['gluten'], ['pescado', 'crustaceos', 'huevo', 'leche', 'mostaza', 'sulfitos'])],
    ['Stjerneskud', variable(['gluten', 'pescado', 'crustaceos'], ['huevo', 'leche', 'mostaza', 'sulfitos'])],
    ['Rød pølse y hot dog danés · el clásico del pølsevogn', variable([], ['gluten', 'huevo', 'leche', 'mostaza', 'apio', 'soja', 'sulfitos'])],
    ['Stegt flæsk med persillesovs', variable(['leche'], ['gluten', 'apio'])],
    ['Frikadeller', variable(['gluten', 'huevo', 'leche'], ['mostaza', 'apio'])],
    ['Flæskesteg y flæskestegssandwich', variable([], ['gluten', 'leche', 'huevo', 'mostaza', 'apio', 'sulfitos'])],
    ['Tarteletter med høns i asparges', variable(['gluten', 'leche'], ['huevo', 'apio'])],
    ['Wienerbrød · spandauer, kanelsnegl y tebirkes', variable(['gluten', 'leche'], ['huevo', 'frutos-cascara', 'soja'])],
    ['Flødeboller', variable(['huevo'], ['gluten', 'leche', 'frutos-cascara', 'soja'])],
    ['Sportskage de La Glace', variable(['gluten', 'huevo', 'leche', 'frutos-cascara'])],
    ['Cerveza danesa y snaps · Carlsberg, Tuborg y akvavit', variable([], ['gluten'])],


    // España
    // Andalucia
    // Cádiz provincia
    // Cádiz Ciudad
    ['Pescaíto frito', variable(['pescado'], ['gluten', 'moluscos'])],
    ['Cazón en adobo', complete(['pescado'], ['gluten'])],
    ['Ortiguillas fritas', complete([], ['gluten'])],
    ['Huevas aliñadas', complete(['pescado'], ['sulfitos'])],
    ['Dobladillo de caballa', complete(['gluten', 'pescado', 'huevo'], ['mostaza'])],
    ['Caballa con piriñaca', complete(['pescado'], ['sulfitos'])],
    ['Caballa con babetas o fideos con caballa', complete(['gluten', 'pescado'])],
    ['Menudo gaditano', variable([], ['gluten'])],
    ['Papas con choco', complete(['moluscos'], ['sulfitos', 'gluten'])],
    ['Chicharrones especiales de Cádiz', variable([], ['gluten'])],
    ['Ropa vieja gaditana', variable([], ['sulfitos', 'pescado'])],
    ['Carne al toro', complete([], ['sulfitos', 'gluten'])],
    ['Pollo a la canilla', complete([], ['sulfitos'])],
    ['Pan de Cádiz o turrón de Cádiz', complete(['huevo', 'frutos-cascara'])],
    ['Erizos de mar y ostiones del Carnaval', complete(['moluscos'])],
    ['Panizas y huevos de fraile', variable()],

    // Chipiona
    ['Moscatel de Chipiona', complete([], ['sulfitos'])],
    ['Sopa de galeras de Chipiona', variable(['crustaceos', 'gluten'], ['sulfitos'])],
    ['Berza chipionera', variable([], ['apio', 'gluten', 'sulfitos'])],
    ['Carne ibérica al moscatel', variable([], ['sulfitos', 'gluten'])],
    ['Cachitos', variable(['gluten'], ['leche', 'soja', 'mostaza', 'sulfitos'])],
    ['Helado de moscatel con pasas', variable(['leche'], ['sulfitos', 'huevo'])],

    // Jerez de la Frontera
    ['Riñones al Jerez', variable([], ['sulfitos', 'gluten'])],
    ['Cola de toro al Jerez', variable([], ['gluten', 'sulfitos', 'apio', 'leche'])],
    ['Berza jerezana', variable([], ['gluten', 'apio', 'soja', 'leche', 'sulfitos'])],
    ['Menudo a la jerezana', variable([], ['gluten', 'sulfitos', 'apio', 'soja', 'leche'])],
    ['Ajo jerezano o ajo caliente', variable(['gluten'], ['huevo', 'sulfitos', 'soja', 'leche'])],
    ['Chicharrones de Jerez', variable([], ['sulfitos'])],
    ['Alcauciles a la jerezana', variable([], ['sulfitos', 'gluten', 'huevo'])],
    ['Tagarninas esparragás', variable(['gluten'], ['huevo', 'sulfitos', 'frutos-cascara'])],
    ['Aneto jerezano', variable(['gluten', 'huevo', 'leche'], ['sulfitos', 'apio', 'soja'])],
    ['Tocino de cielo', variable(['huevo'], ['leche', 'gluten', 'sulfitos', 'soja', 'frutos-cascara', 'cacahuetes'])],
    ['Carmelas de Jerez (Carmelitas)', variable(['gluten', 'leche', 'huevo'], ['soja', 'frutos-cascara'])],
    ['Pocitos de Jerez', variable(['gluten', 'huevo'], ['leche', 'sulfitos'])],
    ['Pestiños de Jerez', variable(['gluten'], ['sesamo', 'sulfitos'])],
    ['Vinagre de Jerez', variable([], ['sulfitos', 'huevo'])],
    ['Vino Fino', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Amontillado', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Oloroso', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Palo Cortado', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Pedro Ximénez (PX)', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Pale Cream', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Medium', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Cream', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vino Mosto de Jerez', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Vermut de Jerez', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Brandy de Jerez', variable([], ['sulfitos'])],

    // Rota
    ['Urta a la roteña', complete(['pescado'], ['gluten', 'sulfitos'])],
    ['Sopa de urta', variable(['pescado', 'crustaceos', 'moluscos'], ['gluten', 'huevo', 'sulfitos'])],
    ['Arranque roteño', complete(['gluten'])],
    ['Pizza roteña', variable(['gluten', 'leche'], ['huevo', 'pescado', 'crustaceos', 'mostaza', 'soja'])],
    ['Arroz al Shorty’s', variable(['crustaceos', 'soja'], ['gluten', 'huevo'])],
    ['Carne al Shorty’s', variable([], ['soja', 'gluten'])],
    ['Mayetito', variable(['huevo', 'frutos-cascara'], ['gluten', 'leche', 'soja', 'sulfitos'])],
    ['Tintilla de Rota', variable([], ['sulfitos', 'huevo', 'leche'])],

    // San Fernando
    ['Camarón de la Bahía', complete(['crustaceos'], ['sulfitos'])],
    ['Cañaílla', complete(['moluscos'], ['sulfitos'])],
    ['Bienmesabe (Cazón en adobo)', complete(['gluten', 'pescado'], ['sulfitos'])],
    ['Bocas de La Isla', complete(['crustaceos'], ['sulfitos'])],
    ['Ostiones de estero', complete(['moluscos'])],
    ['Pescados de estero', variable(['pescado'], ['gluten', 'sulfitos'])],
    ['Sal marina virgen y flor de sal de San Fernando', complete()],
    ['Papas con chocos', complete(['moluscos'], ['sulfitos'])],
    ['Habichuelas con chocos', complete(['moluscos'], ['sulfitos'])],
    ['Caballas con tomate y fideos', complete(['gluten', 'pescado'], ['huevo', 'sulfitos'])],
    ['Caballas en adobo', complete(['gluten', 'pescado'], ['sulfitos'])],
    ['Caballas asadas con piriñaca', complete(['pescado'], ['sulfitos'])],
    ['Coquinas a la marinera', complete(['moluscos', 'gluten'], ['sulfitos'])],
    ['Arroz con ostiones', complete(['moluscos'], ['crustaceos', 'sulfitos'])],
    ['Churros', complete(['gluten'])],
    ['Roscos de Semana Santa', complete(['gluten', 'huevo', 'leche'])],
    ['Tortas de Nochebuena', complete(['gluten'], ['huevo', 'sulfitos'])],
    
    // Sanlúcar de Barrameda
    ['Langostino de Sanlúcar', complete(['crustaceos'])],
    ['Tortillitas de Camarones', complete(['gluten', 'crustaceos'])],
    ['Papas Aliñás', variable([], ['sulfitos', 'pescado'])],
    ['Salpicón de Marisco', variable([], ['crustaceos', 'moluscos', 'pescado', 'sulfitos'])],
    ['Guisos Marineros', variable([], ['gluten', 'pescado', 'crustaceos', 'moluscos', 'sulfitos'])],
    ['Sopa de Galeras', variable(['crustaceos'], ['moluscos', 'sulfitos'])],
    ['Alpisteras de Sanlúcar', complete(['gluten', 'huevo'])],
    ['Manzanilla de Sanlúcar', complete([], ['sulfitos'])],

    // Trebujena
    ['Garbanzos como conejo', complete([], ['sulfitos'])],
    ['Ajo caliente o ajo trebujenero', complete(['gluten'])],
    ['Garbanzos con cardos de aporcar', variable([], ['gluten', 'sulfitos'])],
    ['Habas en cuero', complete()],
    ['Papa con asadura', variable([], ['sulfitos'])],
    ['Papas con alcauciles', complete(['gluten'], ['sulfitos'])],
    ['Sangre con tomate', variable([], ['sulfitos'])],
    ['Sopa de tomate', variable(['gluten'], ['huevo'])],
    ['Albur de estero (lisa de estero)', variable(['pescado'], ['gluten', 'sulfitos'])],
    ['Espoleá', complete(['gluten', 'leche'])],
    ['Hornazo de Trebujena', complete(['gluten', 'sesamo'], ['sulfitos'])],
    ['Castañas con arroz', complete()],
    ['Mosto de Trebujena', complete([], ['sulfitos'])],
    ['Trebujito', complete([], ['sulfitos'])],
    ['Mistela', complete([], ['sulfitos'])],

    // Vejer de la Frontera
    ['Lomo en manteca', complete([], ['gluten'])],
    ['Almuerzo campero', complete([], ['sulfitos', 'gluten'])],
    ['Berza vejeriega', variable([], ['gluten'])],
    ['Ternera de La Janda y carne retinta', variable([], ['gluten', 'huevo', 'leche', 'sulfitos'])],
    ['Atún rojo de almadraba', variable(['pescado'])],
    ['Pan duro', variable([], ['gluten', 'sesamo', 'sulfitos'])],
    ['Tortas vejeriegas', complete(['gluten'])],
    ['Rosquetes vejeriegos', complete(['gluten', 'huevo'], ['sesamo'])],
    ['Vinos de Vejer y Tierra de Cádiz', complete([], ['sulfitos'])],

    // Sevilla provincia
    // Almensilla
    ['Aceitunas de mesa de Almensilla', variable([], ['sulfitos'])],
    ['Pan tostado con aceite de oliva y sardinas de La Tostá', complete(['gluten', 'pescado'], ['sesamo'])],
    ['Sopeao de Almensilla y piri', variable(['gluten', 'huevo', 'pescado'])],
    ['Migas con jamón y pasas', complete(['gluten'], ['sulfitos'])],
    ['Alcauciles rellenos de carne de cerdo', variable([], ['gluten', 'huevo', 'leche', 'sulfitos'])],
    ['Liebre almensillera: sopa y arroz', variable([], ['gluten', 'huevo', 'sulfitos'])],
    ['Galletas fritas y rollitos de masa rellenos de flan', variable(['gluten'], ['huevo', 'leche', 'soja'])],
    ['Repostería de Semana Santa: hojuelas, torrijas, rosquitos, pestiños, rosas y empanadillas', variable(['gluten'], ['huevo', 'leche', 'sesamo', 'sulfitos', 'frutos-cascara'])],
    ['Mosto de Almensilla', complete([], ['sulfitos'])],

    // Coria del Río
    ['Albures de Coria y sus preparaciones tradicionales', variable(['pescado'], ['gluten', 'crustaceos', 'sulfitos'])],
    ['Torteritos de albur', variable(['pescado', 'gluten'], ['huevo'])],
    ['Camarones de Coria', variable(['crustaceos'], ['gluten', 'huevo'])],
    ['Arroz con cangrejo', variable(['crustaceos'], ['moluscos', 'pescado', 'sulfitos'])],
    ['Orejitas de Abad', variable(['gluten', 'huevo'], ['sesamo'])],
    ['Keicho Sake o Sake de Coria', complete(['leche'])],
    
    // Lebrija
    ['Vinos de Lebrija', variable([], ['sulfitos', 'huevo', 'leche'])],
    ['Telera de Lebrija', variable(['gluten'])],
    ['Ajo lebrijano o ajo molinero', variable(['gluten'], ['huevo'])],
    ['Puchera lebrijana', variable([], ['gluten', 'sulfitos'])],
    ['Caracoles blanquillos de Lebrija', variable(['moluscos'])],
    ['Habas corchas', complete([])],
    ['Tortas de aceite con sal', variable(['gluten'])],
    ['Rosquetes de Lebrija', variable(['gluten'], ['huevo', 'leche'])],
    ['Borrachitas de Lebrija', variable(['gluten'])],
    ['Dulces de las concepcionistas: corderos, rebaños y coronillas', variable(['frutos-cascara'], ['gluten'])],

    // Mairena del Aljarafe
    ['Mosto del Aljarafe', variable([], ['sulfitos'])],
    ['Sopeao del Aljarafe', complete(['gluten'])],
    ['Aliños, picadillos y ensaladas del Aljarafe', variable([], ['pescado', 'huevo', 'crustaceos', 'moluscos'])],
    ['Aceitunas Manzanilla y Gordal de Sevilla', variable([], ['pescado', 'frutos-cascara'])],
    ['Caldereta del Aljarafe', variable([], ['sulfitos'])],
    ['Menudo con garbanzos', variable([], ['gluten'])],
    ['Carrillada', variable([], ['sulfitos'])],
    ['Cola de toro', variable([], ['sulfitos', 'gluten', 'huevo', 'leche'])],
    ['Ropa vieja de puchero', variable()],
    ['Tostón de sardinas', complete(['gluten', 'pescado'], ['leche'])],

    /////////////////////////////////////////////////////////////// FIN ESPAÑA ////////////////////////////////////

    // Italia
    // Roma
    ['Carbonara', complete(['gluten', 'huevo', 'leche'])],
    ['Cacio e pepe', complete(['gluten', 'leche'])],
    ['Bucatini all’amatriciana', complete(['gluten', 'leche'])],
    ['Lasaña', complete(['gluten', 'leche'], ['huevo', 'apio', 'sulfitos'])],
    ['Pizza romana', variable(['gluten'], ['leche', 'pescado'])],
    ['Pizza bianca / pizza rossa', complete(['gluten'])],
    ['Pinsa romana', variable(['gluten'], ['soja', 'leche', 'pescado'])],
    ['Focaccia', complete(['gluten'])],
    ['Panini', variable(['gluten'], ['leche'])],
    ['Supplì', complete(['leche'], ['gluten', 'huevo'])],
    ['Carciofi alla giudia', complete()],
    ['Fiori di zucca fritti', complete(['leche', 'pescado'], ['gluten', 'huevo'])],
    ['Saltimbocca alla romana', complete([], ['sulfitos'])],
    ['Polpette al sugo', complete(['gluten', 'huevo'], ['leche'])],
    ['Spritz Aperol', complete(['sulfitos'])],
    ['Tiramisú', complete(['gluten', 'huevo', 'leche'])],
    ['Gelato', variable([], ['leche', 'huevo', 'frutos-cascara', 'soja'])],

    // Malta
    ['Fenek (Conejo Maltés)', variable([], ['gluten', 'sulfitos'])],
    ['Torta tal-lampuki', variable(['gluten', 'pescado'], ['huevo', 'leche', 'frutos-cascara', 'sesamo'])],
    ['Ftira', variable(['gluten'], ['pescado', 'leche', 'huevo'])],
    ['Pastizzi', variable(['gluten'], ['leche', 'huevo'])],
    ['Qassatat', variable(['gluten'], ['leche', 'huevo', 'pescado'])],
    ['Ġbejna', variable(['leche'], ['gluten', 'sulfitos'])],
    ['Imqaret', variable(['gluten'], ['leche', 'huevo', 'soja'])],
    ['Bigilla con galletti', variable(['gluten'], ['leche', 'soja', 'sesamo'])],
    ['Timpana', variable(['gluten', 'huevo', 'leche'], ['apio', 'soja'])],
    ['Kinnie', variable()],
    ['Kafè msajjar', variable([], ['leche', 'soja', 'frutos-cascara', 'gluten'])],

    // Rumania
    // Bucarest
    ['Sarmale', complete([], ['leche'])],
    ['Mici', complete([], ['mostaza', 'gluten'])],
    ['Covrigi', complete(['gluten'], ['sesamo', 'leche'])],
    ['Covrig relleno (Twist)', variable(['gluten'], ['leche'])],
    ['Zacuscă', complete([], ['gluten'])],
    ['Ciorbă de fasole', variable([], ['gluten', 'apio'])],
    ['Varză călită', complete()],
    ['Plăcintă', variable(['gluten'], ['leche', 'huevo'])],
    ['Cozonac', variable(['gluten'], ['huevo', 'leche', 'frutos-cascara'])],
    ['Palinca', complete()],
    ['Ensalada de berenjenas', variable([], ['gluten', 'huevo', 'mostaza'])],
    ['Tochitură', variable(['huevo', 'leche'])],

    // Suecia
    // Malmö
    ['Köttbullar — albóndigas suecas', variable(['gluten', 'huevo', 'leche'], ['soja', 'apio', 'mostaza', 'sulfitos'])],
    ['Äggakaka — torta de huevo de Escania', complete(['gluten', 'huevo', 'leche'])],
    ['Falafel de Malmö', variable([], ['gluten', 'sesamo', 'leche', 'huevo', 'soja'])],
    ['Kanelbulle — bollo de canela', variable(['gluten'], ['leche', 'huevo', 'frutos-cascara', 'soja'])],
    ['Kardemummabulle — bollo de cardamomo', variable(['gluten'], ['leche', 'huevo', 'frutos-cascara', 'soja'])],
    ['Spettekaka — dulce tradicional de Escania', complete(['huevo'])],

  ] as [string, DishAllergenProfile][]).map(([name, profile]) => [normalizeDishName(name), profile])
);

const GUIDE_DISH_ALLERGEN_OVERRIDES: Record<string, DishAllergenProfile> = {
  [guideDishKey('europa/espana/andalucia/cadiz/cadiz', 'Pescaíto frito')]:
    variable(['gluten'], ['pescado', 'moluscos', 'crustaceos', 'sulfitos']),
  [guideDishKey('europa/espana/andalucia/cadiz/cadiz', 'Caballa con babetas o fideos con caballa')]:
    complete(['gluten', 'pescado'], ['huevo', 'sulfitos']),
  [guideDishKey('europa/espana/andalucia/cadiz/cadiz', 'Chicharrones especiales de Cádiz')]:
    complete(),
  [guideDishKey('europa/espana/andalucia/cadiz/cadiz', 'Panizas y huevos de fraile')]:
    complete([], ['sulfitos']),
  [guideDishKey('europa/espana/andalucia/cadiz/cadiz', 'Erizos de mar y ostiones del Carnaval')]:
    variable([], ['moluscos']),
  [guideDishKey('europa/espana/andalucia/cadiz/cadiz', 'Corrusquillos de Cádiz')]:
    complete(['gluten', 'huevo'], ['cacahuetes', 'frutos-cascara']),
  [guideDishKey('europa/espana/andalucia/cadiz/cadiz', 'Pan de Cádiz o turrón de Cádiz')]:
    complete(['huevo', 'frutos-cascara'], ['sulfitos']),
  [guideDishKey('europa/espana/andalucia/cadiz/san-fernando', 'Tortillitas de camarones')]:
    complete(['gluten', 'crustaceos'], ['sulfitos']),
  [guideDishKey('europa/espana/andalucia/cadiz/san-fernando', 'Pescaíto frito')]:
    variable(['gluten'], ['pescado', 'moluscos', 'crustaceos', 'sulfitos']),
  [guideDishKey('europa/espana/andalucia/cadiz/san-fernando', 'Panizas y huevos de fraile')]:
    complete([], ['sulfitos']),
};

export function dishAllergenProfile(name: string, guidePath = ''): DishAllergenProfile | null {
  const guideProfile = GUIDE_DISH_ALLERGEN_OVERRIDES[guideDishKey(guidePath, name)];
  if (guideProfile) return guideProfile;

  return DISH_ALLERGEN_PROFILES[normalizeDishName(name)] ?? null;
}

/** La ficha y su auditoría deben usar la misma receta y las mismas variantes. */

export function resolveDishAllergenProfile(item: {
  nombre?: string;
  alergenos?: AllergenId[];
  perfilAlergenos?: string;
  posiblesAlergenos?: AllergenId[];
} | null | undefined, guidePath = ''): DishAllergenProfile | null {
  const base = dishAllergenProfile(item?.nombre ?? '', guidePath);

  const inlineContains = Array.isArray(item?.alergenos)
    ? item.alergenos
    : null;

  const inlinePossible = Array.isArray(item?.posiblesAlergenos)
    ? item.posiblesAlergenos
    : null;

  if (inlineContains === null && inlinePossible === null) return base;

  const contains = [...new Set(inlineContains ?? base?.contains ?? [])];
  const isComplete = inlineContains !== null && item?.perfilAlergenos === 'complete';

  // La receta concreta define los ingredientes confirmados. Si es variable,
  // el registro aporta posibles variantes, sin convertirlas en ingredientes suyos.
  const possible = [...new Set([
    ...(inlinePossible ?? []),
    ...(isComplete || inlineContains === null ? [] : (base?.contains ?? [])),
    ...(isComplete ? [] : (base?.possible ?? []))
  ])].filter(id => !contains.includes(id));

  return { status: isComplete ? 'complete' : 'variable', contains, possible };
}

export function profileAvoidsSelectedAllergens(
  profile: DishAllergenProfile | null,
  selectedAllergens: Iterable<AllergenId>
): boolean {
  const selected = new Set(selectedAllergens);
  if (!selected.size || !profile || profile.status !== 'complete') return false;

  return ![...profile.contains, ...(profile.possible ?? [])]
    .some(allergenId => selected.has(allergenId));
}

export function profileHasSelectedAllergen(
  profile: DishAllergenProfile | null,
  selectedAllergens: Iterable<AllergenId>
): boolean {
  const selected = new Set(selectedAllergens);
  if (!selected.size || !profile) return false;

  return [...profile.contains, ...(profile.possible ?? [])]
    .some(allergenId => selected.has(allergenId));
}

function guideDishKey(guidePath: string, name: string): string {
  return `${(guidePath || '').toLowerCase()}|${normalizeDishName(name)}`;
}

function normalizeDishName(name: string): string {
  return (name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .toLowerCase();
}
