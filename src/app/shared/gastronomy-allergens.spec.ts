import { GUIDE_REGISTRY } from '../components/guide-viewer/guide-viewer.component';
import { assessGastronomyMatch } from './gastronomy-matches';
import {
  GASTRONOMY_ALLERGENS,
  dishAllergenProfile,
  resolveDishAllergenProfile,
  profileAvoidsSelectedAllergens,
  profileHasSelectedAllergen
} from './gastronomy-allergens';

describe('gastronomy allergens', () => {
  const collectDishes = (section: any): any[] => [
    ...(section.platos ?? []),
    ...(section.subsecciones ?? []).flatMap(collectDishes)
  ];
  const gastronomyCards = Object.values(GUIDE_REGISTRY).flatMap(guide =>
    guide.secciones.flatMap(collectDishes)
      .map((dish: any) => ({ guidePath: guide.path, dish }))
  );

  it('defines the 14 EU allergens without duplicate identifiers', () => {
    expect(GASTRONOMY_ALLERGENS.length).toBe(14);
    expect(new Set(GASTRONOMY_ALLERGENS.map(allergen => allergen.id)).size).toBe(14);
  });

  it('has a profile for every published gastronomy card', () => {
    const missingProfiles = gastronomyCards.filter(
      card => !resolveDishAllergenProfile(card.dish, card.guidePath)
    );

    expect(gastronomyCards.length).toBeGreaterThan(0);
    expect(missingProfiles).toEqual([]);
    expect(gastronomyCards.filter(card => card.guidePath === 'europa/dinamarca/copenhague').length)
      .toBe(11);
    expect(gastronomyCards.filter(card => card.guidePath === 'europa/suecia/malmo').length)
      .toBe(6);
  });

  it('uses valid, distinct allergen identifiers on all published dishes', () => {
    const validIds = new Set(GASTRONOMY_ALLERGENS.map(allergen => allergen.id));
    for (const card of gastronomyCards) {
      const profile = resolveDishAllergenProfile(card.dish, card.guidePath);
      if (!profile) continue;
      const ids = [...profile.contains, ...(profile.possible ?? [])];
      expect(ids.every(id => validIds.has(id))).withContext(card.dish.nombre).toBeTrue();
      expect(new Set(ids).size).withContext(card.dish.nombre).toBe(ids.length);
    }
  });

  it('normalizes accents and applies guide-specific recipe variants', () => {
    const tortillitas = dishAllergenProfile('Tortillitas de camarones');

    expect(tortillitas?.contains).toContain('crustaceos');
    expect(tortillitas?.contains).toContain('gluten');
    const cadizFish = dishAllergenProfile('PESCAÍTO FRITO', 'europa/espana/andalucia/cadiz/cadiz');
    const sanFernandoFish = dishAllergenProfile('Pescaíto frito', 'europa/espana/andalucia/cadiz/san-fernando');
    expect(cadizFish?.possible).toContain('pescado');
    expect(cadizFish?.contains).not.toContain('pescado');
    expect(cadizFish?.contains).toContain('gluten');
    expect(sanFernandoFish?.status).toBe('variable');
    expect(sanFernandoFish?.contains).toEqual(['gluten']);

    expect(sanFernandoFish?.possible).toContain('pescado');
    expect(sanFernandoFish?.possible).toContain('moluscos');
    expect(sanFernandoFish?.possible).toContain('crustaceos');
    expect(sanFernandoFish?.possible).toContain('sulfitos');

    expect(sanFernandoFish?.possible).not.toContain('gluten');
    expect(
      dishAllergenProfile(
        'Papas aliñás',
        'europa/espana/andalucia/cadiz/san-fernando'
      )?.possible
    ).not.toContain('huevo');
  });

  it('distinguishes the vegetarian recipes in Jerez from allergen safety across pastry shops', () => {
    const path = 'europa/espana/andalucia/cadiz/jerez-de-la-frontera';
    const vegetarian = { diet: 'vegetariano', avoidAlcohol: false, avoidPork: false } as const;
    for (const [name, ingredients, variants] of [
      ['Tocino de cielo', ['huevo'], ['leche', 'gluten', 'sulfitos', 'soja', 'frutos-cascara', 'cacahuetes']],
      ['Carmelas de Jerez (Carmelitas)', ['gluten', 'leche', 'huevo'], ['soja', 'frutos-cascara']]
    ] as const) {
      const card = gastronomyCards.find(c => c.guidePath === path && c.dish.nombre === name);
      expect(card).withContext(name).toBeDefined();
      const food = card!.dish.perfilAlimentario;
      const allergens = resolveDishAllergenProfile(card!.dish, path);
      expect(allergens?.status).withContext(name).toBe('variable');
      expect(allergens?.contains).toEqual([...ingredients]);
      expect(allergens?.possible).toEqual([...variants]);
      expect(assessGastronomyMatch(food, allergens, vegetarian, []).state).toBe('compatible');
      expect(assessGastronomyMatch(food, allergens, { ...vegetarian, diet: 'vegano' }, []).state)
        .toBe('incompatible');
      expect(assessGastronomyMatch(food, allergens, vegetarian, ['huevo']).state).toBe('incompatible');
      expect(assessGastronomyMatch(food, allergens, vegetarian, [variants[0]]).state).toBe('incompatible');
      expect(assessGastronomyMatch(food, allergens, vegetarian, ['sesamo']).state).toBe('unknown');
      expect(profileAvoidsSelectedAllergens(allergens, ['sesamo'])).toBeFalse();
      expect(assessGastronomyMatch(food, allergens, { ...vegetarian, avoidAlcohol: true }, []).state)
        .toBe(name === 'Tocino de cielo' ? 'unknown' : 'compatible');
    }
  });

  it('keeps Sanlúcar allergen labels unchanged by the Cádiz recipe revision', () => {
    const path = 'europa/espana/andalucia/cadiz/sanlucar-de-barrameda';
    const profileFor = (name: string) => {
      const card = gastronomyCards.find(card => card.guidePath === path && card.dish.nombre === name);
      expect(card).withContext(name).toBeDefined();
      return resolveDishAllergenProfile(card!.dish, path);
    };
    const fish = profileFor('Pescaíto Frito');
    expect(fish?.contains).toContain('pescado');
    expect(fish?.possible).toContain('gluten');
    expect(fish?.contains).not.toContain('gluten');
    expect(fish?.status).toBe('variable');
    expect(fish?.contains).not.toContain('crustaceos');
    expect(fish?.possible ?? []).not.toContain('crustaceos');
    const ortiguillas = profileFor('Ortiguillas fritas');
    expect(ortiguillas?.possible).toContain('gluten');
    expect(ortiguillas?.contains).not.toContain('gluten');
  });

  it('keeps the approved Cádiz recipe labels when resolving its current cards', () => {
    const path = 'europa/espana/andalucia/cadiz/cadiz';
    const scenarios = [
      ['Caballa con babetas o fideos con caballa', 'huevo', 'possible'],
      ['Chicharrones especiales de Cádiz', 'gluten', 'absent'],
      ['Panizas y huevos de fraile', 'sulfitos', 'possible'],
      ['Erizos de mar y ostiones del Carnaval', 'moluscos', 'possible'],
      ['Corrusquillos de Cádiz', 'huevo', 'contains'],
      ['Corrusquillos de Cádiz', 'cacahuetes', 'possible'],
      ['Pan de Cádiz o turrón de Cádiz', 'sulfitos', 'possible']
    ] as const;
    for (const [name, allergen, field] of scenarios) {
      const card = gastronomyCards.find(card => card.guidePath === path && card.dish.nombre === name);
      expect(card).withContext(name).toBeDefined();
      const profile = resolveDishAllergenProfile(card!.dish, path);
      expect(profile).withContext(name).not.toBeNull();
      if (field === 'absent') {
        expect(profile?.status).withContext(name).toBe('complete');
        expect(profile?.contains).withContext(name).not.toContain(allergen);
        expect(profile?.possible ?? []).withContext(name).not.toContain(allergen);
      } else {
        expect(profile?.[field] ?? []).withContext(name).toContain(allergen);
        if (field === 'possible') {
          expect(profile?.contains).withContext(name).not.toContain(allergen);
        }
      }
    }
  });

  it('keeps the card ingredients and preserves registry risks for variable recipes', () => {
    const profile = resolveDishAllergenProfile({
      nombre: 'Carbonara',
      alergenos: ['gluten'],
      perfilAlergenos: 'variable',
      posiblesAlergenos: ['leche']
    });

    expect(profile?.contains).toEqual(['gluten']);
    expect(profile?.possible).toEqual(['leche', 'huevo']);
    expect(profileAvoidsSelectedAllergens(profile, ['pescado'])).toBeFalse();
    expect(profileHasSelectedAllergen(profile, ['leche'])).toBeTrue();
    expect(profileHasSelectedAllergen(profile, ['huevo'])).toBeTrue();
    expect(resolveDishAllergenProfile({ nombre: 'Carbonara' }))
      .toEqual(dishAllergenProfile('Carbonara'));
    expect(resolveDishAllergenProfile(null)).toBeNull();
  });

  it('lets explicitly complete recipes override registry variants', () => {
    const profile = resolveDishAllergenProfile({
      nombre: 'Carbonara', alergenos: ['gluten'], perfilAlergenos: 'complete',
      posiblesAlergenos: ['leche']
    });
    expect(profile).toEqual({ status: 'complete', contains: ['gluten'], possible: ['leche'] });
    expect(profileAvoidsSelectedAllergens(profile, ['huevo'])).toBeTrue();
  });

  it('deduplicates inline and registry allergens without listing confirmed ingredients as possible', () => {
    const profile = resolveDishAllergenProfile({
      nombre: 'Carbonara', alergenos: ['gluten', 'huevo', 'gluten'],
      perfilAlergenos: 'variable', posiblesAlergenos: ['leche', 'huevo', 'leche']
    });
    expect(profile).toEqual({ status: 'variable', contains: ['gluten', 'huevo'], possible: ['leche'] });
  });

  it('preserves registry ingredients when a card only adds possible allergens', () => {
    const base = dishAllergenProfile('Carbonara');
    const original = JSON.stringify(base);
    const profile = resolveDishAllergenProfile({
      nombre: 'Carbonara', posiblesAlergenos: ['soja', 'leche', 'soja']
    });

    expect(profile).toEqual({
      status: 'variable', contains: ['gluten', 'huevo', 'leche'], possible: ['soja']
    });
    expect(profileAvoidsSelectedAllergens(profile, ['pescado'])).toBeFalse();
    expect(JSON.stringify(base)).toBe(original);
  });

  it('does not treat possible-only data as a complete ingredient list', () => {
    const profile = resolveDishAllergenProfile({
      nombre: 'Receta local sin registro', perfilAlergenos: 'complete',
      posiblesAlergenos: ['leche']
    });

    expect(profile).toEqual({ status: 'variable', contains: [], possible: ['leche'] });
  });

  it('does not highlight variable profiles or recipes with possible matches', () => {
    const variableProfile = dishAllergenProfile('Gelato', 'europa/italia/roma');
    const carbonara = dishAllergenProfile('Carbonara', 'europa/italia/roma');
    const sarmale = dishAllergenProfile('Sarmale', 'europa/rumania/bucarest');

    expect(profileAvoidsSelectedAllergens(variableProfile, ['pescado'])).toBeFalse();
    expect(profileAvoidsSelectedAllergens(carbonara, ['pescado'])).toBeTrue();
    expect(profileAvoidsSelectedAllergens(sarmale, ['leche'])).toBeFalse();
    expect(profileHasSelectedAllergen(sarmale, ['leche'])).toBeTrue();
  });

  it('requires an explicit complete status before treating an inline recipe as compatible', () => {
    const unconfirmed = resolveDishAllergenProfile({ nombre: 'Receta sin confirmar', alergenos: [] });
    expect(unconfirmed?.status).toBe('variable');
    expect(profileAvoidsSelectedAllergens(unconfirmed, ['gluten'])).toBeFalse();

    const confirmed = resolveDishAllergenProfile({
      nombre: 'Receta confirmada', alergenos: [], perfilAlergenos: 'complete'
    });
    expect(confirmed?.status).toBe('complete');
    expect(profileAvoidsSelectedAllergens(confirmed, ['gluten'])).toBeTrue();
  });
});
