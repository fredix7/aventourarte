import { Component, HostListener, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { CommonModule, DOCUMENT } from '@angular/common';
import { pageSeo, updatePageSeo } from '../../shared/guide-seo';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { TRAVEL_TREE, TravelNode } from '../../data/travel-data';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { filter, Subscription } from 'rxjs';
import { InfoGeneralComponent } from '../../info-general.component/info-general.component';
import { ImageService } from '../../shared/image.service';
import { ImgUrlPipe } from '../../shared/img-url.pipe';
import { ImageFallbackDirective } from '../../shared/image-fallback.directive';
import { GuideEditorialAuditComponent } from '../guide-editorial-audit/guide-editorial-audit.component';
import { PlanFilterComponent } from '../plan-filter/plan-filter.component';
import { GuideShareComponent } from '../guide-share/guide-share.component';
import { PracticalInfoComponent } from '../practical-info/practical-info.component';
import { GuideFeedbackComponent } from '../guide-feedback/guide-feedback.component';
import { AnalyticsService } from '../../shared/analytics.service';
import { ReaderReportComponent } from '../reader-report/reader-report.component';
import { ReaderReportService } from '../../shared/reader-report.service';
import { filterPlanSections, sectionPlanItems } from '../../shared/plan-filter';
import {
  AllergenDefinition,
  AllergenId,
  DishAllergenProfile,
  GASTRONOMY_ALLERGENS,
  resolveDishAllergenProfile,
  profileAvoidsSelectedAllergens,
  profileHasSelectedAllergen
} from '../../shared/gastronomy-allergens';
import {
  DIETARY_PREFERENCES,
  DietaryPreferenceId,
  FoodPreferenceFilterResult,
  FoodPreferenceProfile,
  evaluateFoodPreferenceProfile,
  hasFoodPreferenceSelection
} from '../../shared/gastronomy-preferences';
import { assessGastronomyMatch, GastronomyMatch } from '../../shared/gastronomy-matches';
import {
  PLAN_TYPES,
  PlanTypeDefinition,
  PlanTypeId,
  planTypesFor
} from '../../shared/plan-types';

import { CADIZ_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/cadiz.guide';
import { CHIPIONA_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/chipiona.guide';
import { JEREZ_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/jerez.guide';
import { ROTA_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/rota.guide';
import { SAN_FERNANDO_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/san-fernando.guide';
import { SANLUCAR_BARRAMEDA_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/sanlucar-barrameda.guide';
import { TREBUJENA_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/trebujena.guide';
import { VEJER_GUIDE } from '../../guides/europa/espana/andalucia/cadiz/vejer.guide';

import { ALMENSILLA_GUIDE } from '../../guides/europa/espana/andalucia/sevilla/almensilla.guide';
import { CORIA_GUIDE } from '../../guides/europa/espana/andalucia/sevilla/coria.guide';
import { LEBRIJA_GUIDE } from '../../guides/europa/espana/andalucia/sevilla/lebrija.guide';
import { MAIRENA_ALJARAFE_GUIDE } from '../../guides/europa/espana/andalucia/sevilla/mairena-aljarafe.guide';

import { MALTA_GUIDE } from '../../guides/europa/malta/malta.guide';
import { ROMA_VATICANO_GUIDE } from '../../guides/europa/italia/roma-vaticano.guide';
import { BUCAREST_GUIDE } from '../../guides/europa/rumania/bucarest.guide';
import { COPENHAGUE_GUIDE } from '../../guides/europa/dinamarca/copenhague.guide';
import { MALMO_GUIDE } from '../../guides/europa/suecia/malmo.guide';
//import { RIO_DE_JANEIRO_GUIDE } from '../../guides/america/sudamerica/brasil/rio-janeiro.guide';

export const GUIDE_REGISTRY: Readonly<Record<string, any>> = {
  'europa/dinamarca/copenhague': COPENHAGUE_GUIDE,
  'europa/suecia/malmo': MALMO_GUIDE,
  'europa/espana/andalucia/cadiz/cadiz': CADIZ_GUIDE,
  'europa/espana/andalucia/cadiz/chipiona': CHIPIONA_GUIDE,
  'europa/espana/andalucia/cadiz/jerez-de-la-frontera': JEREZ_GUIDE,
  'europa/espana/andalucia/cadiz/rota': ROTA_GUIDE,
  'europa/espana/andalucia/cadiz/san-fernando': SAN_FERNANDO_GUIDE,
  'europa/espana/andalucia/cadiz/sanlucar-de-barrameda': SANLUCAR_BARRAMEDA_GUIDE,
  'europa/espana/andalucia/cadiz/trebujena': TREBUJENA_GUIDE,
  'europa/espana/andalucia/cadiz/vejer-de-la-frontera': VEJER_GUIDE,

  'europa/espana/andalucia/sevilla/almensilla': ALMENSILLA_GUIDE,
  'europa/espana/andalucia/sevilla/coria-del-rio': CORIA_GUIDE,
  'europa/espana/andalucia/sevilla/lebrija': LEBRIJA_GUIDE,
  'europa/espana/andalucia/sevilla/mairena-del-aljarafe': MAIRENA_ALJARAFE_GUIDE,
  
  'europa/italia/roma-vaticano': ROMA_VATICANO_GUIDE,
  'europa/malta/malta': MALTA_GUIDE,
  'europa/rumania/bucarest': BUCAREST_GUIDE,
  //'america/sudamerica/brasil/rio-de-janeiro': RIO_DE_JANEIRO_GUIDE
};

@Component({
  selector: 'app-guide-viewer',
  standalone: true,
  imports: [
    CommonModule,
    CdkTrapFocus,
    RouterLink,
    InfoGeneralComponent,
    MatExpansionModule,
    MatIconModule,
    ImgUrlPipe,
    ImageFallbackDirective,
    GuideEditorialAuditComponent,
    PlanFilterComponent,
    GuideShareComponent,
    PracticalInfoComponent,
    GuideFeedbackComponent,
    ReaderReportComponent
  ],
  templateUrl: './guide-viewer.component.html',
  styleUrls: ['./guide-viewer.component.scss']
})
export class GuideViewerComponent implements OnDestroy {
  readonly analytics = inject(AnalyticsService);
  readonly reports = inject(ReaderReportService);
  guide: any = null;
  pageStyle: Record<string, string> = {};
  requestedGuidePath: string | null = null;
  pageNotFound = false;
  currentGuidePath = '';
  editorialMode = false;
  showScrollTop = false;
  activeTabId = '';
  tabs: { id: string; label: string; icon: string; sections: any[] }[] = [];
  selectedPlanTypes: ReadonlySet<PlanTypeId> = new Set();
  availablePlanTypes: readonly PlanTypeDefinition[] = [];
  visiblePlanSections: any[] = [];
  totalPlanCount = 0;
  matchingPlanCount = 0;
  readonly allergens = GASTRONOMY_ALLERGENS;
  readonly dietaryPreferences = DIETARY_PREFERENCES;
  selectedAllergens = new Set<AllergenId>();
  selectedDiet: DietaryPreferenceId | null = null;
  avoidAlcohol = false;
  avoidPork = false;
  expandedPhoto: { src: string; alt: string; gallery: string[]; index: number } | null = null;
  zoomLevel = 1;
  panX = 0;
  panY = 0;
  isPanning = false;

  private activePointers = new Map<number, { x: number; y: number }>();
  private dragStart: { x: number; y: number; panX: number; panY: number } | null = null;
  private pinchStartDistance = 0;
  private pinchStartZoom = 1;
  private pointerMoved = false;

  private readonly guides = GUIDE_REGISTRY;
  private readonly document = inject(DOCUMENT);
  private routerEventsSubscription?: Subscription;

  constructor(private route: ActivatedRoute, private router: Router, private img: ImageService) {}

  ngOnInit() {
    this.loadGuideFromUrl();
    this.routerEventsSubscription?.unsubscribe();
    this.routerEventsSubscription = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.loadGuideFromUrl());
  }

  ngOnDestroy() {
    this.routerEventsSubscription?.unsubscribe();
    document.body.style.overflow = '';
  }

  @HostListener('window:scroll')
  onScroll() {
    this.showScrollTop = (window.scrollY || 0) > 350;
  }

  @HostListener('document:keydown', ['$event'])
  handlePhotoKeys(event: KeyboardEvent) {
    if (!this.expandedPhoto) return;

    if (event.key === 'Escape') this.closePhoto();
    if (event.key === 'ArrowLeft') this.previousPhoto();
    if (event.key === 'ArrowRight') this.nextPhoto();
  }

  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  hasDetails(item: any): boolean {
    return Boolean(
      item.acceso ||
      item.fecha ||
      item.horario ||
      item.direccion ||
      item.maps ||
      item.mapaUrl ||
      item.telefono ||
      item.web ||
      item.guiaRelacionada ||
      item.reserva ||
      item.precio ||
      item.precioOrientativo
    );
  }

  planTypes(item: any): readonly PlanTypeDefinition[] {
    return planTypesFor(item);
  }

  togglePlanType(typeId: PlanTypeId) {
    if (!this.availablePlanTypes.some(type => type.id === typeId)) return;
    const nextSelection = new Set(this.selectedPlanTypes);
    if (nextSelection.has(typeId)) nextSelection.delete(typeId);
    else nextSelection.add(typeId);
    this.selectedPlanTypes = nextSelection;
    this.updateVisiblePlans();
    this.analytics.action('plan_filter', { action: nextSelection.has(typeId) ? 'select' : 'remove', plan: typeId });
  }

  clearPlanFilters(measure = false) {
    if (measure && this.selectedPlanTypes.size) this.analytics.action('plan_filter', { action: 'clear' });
    this.selectedPlanTypes = new Set();
    this.updateVisiblePlans();
  }

  private initializePlanFilters() {
    const sections = this.tabs.find(tab => tab.id === 'que-ver')?.sections ?? [];
    const items = sections.flatMap(section => sectionPlanItems(section));
    const availableIds = new Set(items.flatMap(item => item.tiposPlan ?? []));
    this.availablePlanTypes = PLAN_TYPES.filter(type => availableIds.has(type.id));
    this.totalPlanCount = items.length;
    this.clearPlanFilters();
  }

  private updateVisiblePlans() {
    const sections = this.tabs.find(tab => tab.id === 'que-ver')?.sections ?? [];
    this.visiblePlanSections = filterPlanSections(sections, this.selectedPlanTypes);
    this.matchingPlanCount = this.visiblePlanSections.reduce(
      (total, section) => total + sectionPlanItems(section).length, 0
    );
  }

  trackByDayName(_index: number, day: any): string {
    return day.dia;
  }

  mapUrl(item: any): string {
    if (item.maps) return item.maps;
    if (item.mapaUrl) return item.mapaUrl;

    const query = encodeURIComponent(
      [item.nombre, item.direccion, this.guide?.nombre].filter(Boolean).join(', ')
    );

    if (typeof navigator !== 'undefined') {
      const userAgent = navigator.userAgent || '';

      if (/iPad|iPhone|iPod/.test(userAgent)) {
        return `https://maps.apple.com/?q=${query}`;
      }

      if (/Android/i.test(userAgent)) {
        return `geo:0,0?q=${query}`;
      }
    }

    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }

  buildGuideTabs(): { id: string; label: string; icon: string; sections: any[] }[] {
    if (!this.guide?.secciones?.length) return [];

    const isSpainGuide = this.guide.path?.includes('/espana/');
    const tabDefinitions = [
      {
        id: 'historia',
        label: 'Historia',
        icon: 'history_edu',
        match: (title: string) => title.includes('historia')
      },
      {
        id: 'geografia-clima',
        label: 'Geografía y clima',
        icon: 'terrain',
        match: (title: string) => title.includes('geografia') || title.includes('clima')
      },
      {
        id: 'que-ver',
        label: 'Qué ver',
        icon: 'explore',
        match: (title: string) =>
          title.includes('visitar') ||
          title.includes('ruta') ||
          title.includes('itinerario') ||
          title.includes('consejo de ruta')
      },
      {
        id: 'gastronomia',
        label: 'Gastronomía',
        icon: 'restaurant_menu',
        match: (title: string) => title.includes('gastronomia')
      },
      {
        id: 'donde-comer',
        label: 'Dónde comer',
        icon: 'restaurant',
        match: (title: string) => title.includes('donde comer')
      },
      {
        id: 'cultura',
        label: 'Cultura y vida local',
        icon: 'groups',
        match: (title: string) =>
          title.includes('cultura') || title.includes('vida local') || title.includes('tradiciones')
      },
      {
        id: 'fiestas',
        label: 'Fiestas y festivos',
        icon: 'celebration',
        match: (title: string) =>
          isSpainGuide && (title.includes('fiesta') || title.includes('festivo'))
      },
      {
        id: 'consejos',
        label: 'Consejos prácticos',
        icon: 'tips_and_updates',
        match: (title: string) =>
          !isSpainGuide && (title.includes('consejo') || title.includes('practico'))
      }
    ];

    const assignedSections = new Set<any>();
    const tabs = tabDefinitions
      .map(tab => {
        const sections = this.guide.secciones.filter((section: any) => {
          const normalizedTitle = this.normalizeTitle(section.titulo);
          const matches = tab.match(normalizedTitle);
          if (matches) assignedSections.add(section);
          return matches;
        });

        return { id: tab.id, label: tab.label, icon: tab.icon, sections };
      })
      .filter(tab => tab.sections.length);

    const uncategorizedSections = this.guide.secciones.filter((section: any) => !assignedSections.has(section));
    if (uncategorizedSections.length) {
      tabs.push({
        id: 'mas-info',
        label: 'Más info',
        icon: 'travel_explore',
        sections: uncategorizedSections
      });
    }

    if (!tabs.some(tab => tab.id === this.activeTabId)) {
      this.activeTabId = tabs[0]?.id ?? '';
    }

    return tabs;
  }

  setActiveTab(tabId: string) {
    this.activeTabId = tabId;
  }

  isGastronomySection(section: any): boolean {
    return this.normalizeTitle(section?.titulo).includes('gastronomia');
  }

  toggleAllergen(allergenId: AllergenId) {
    const nextSelection = new Set(this.selectedAllergens);

    if (nextSelection.has(allergenId)) {
      nextSelection.delete(allergenId);
    } else {
      nextSelection.add(allergenId);
    }

    this.selectedAllergens = nextSelection;
  }

  clearAllergenSelection() {
    this.selectedAllergens = new Set<AllergenId>();
  }

  isAllergenSelected(allergenId: AllergenId): boolean {
    return this.selectedAllergens.has(allergenId);
  }

  hasAllergenSelection(): boolean {
    return this.selectedAllergens.size > 0;
  }

  toggleDietaryPreference(preferenceId: DietaryPreferenceId) {
    this.selectedDiet = this.selectedDiet === preferenceId ? null : preferenceId;
  }

  toggleAvoidAlcohol() {
    this.avoidAlcohol = !this.avoidAlcohol;
  }

  toggleAvoidPork() {
    this.avoidPork = !this.avoidPork;
  }

  clearFoodPreferenceSelection() {
    this.selectedDiet = null;
    this.avoidAlcohol = false;
    this.avoidPork = false;
  }

  clearGastronomyFilters() {
    this.clearFoodPreferenceSelection();
    this.clearAllergenSelection();
  }

  isDietaryPreferenceSelected(preferenceId: DietaryPreferenceId): boolean {
    return this.selectedDiet === preferenceId;
  }

  hasFoodPreferenceSelection(): boolean {
    return hasFoodPreferenceSelection({
      diet: this.selectedDiet,
      avoidAlcohol: this.avoidAlcohol,
      avoidPork: this.avoidPork
    });
  }

  hasGastronomyFilterSelection(): boolean {
    return this.hasFoodPreferenceSelection() || this.hasAllergenSelection();
  }

  allergenDefinition(allergenId: AllergenId): AllergenDefinition {
    return this.allergens.find(allergen => allergen.id === allergenId) ?? {
      id: allergenId,
      label: allergenId,
      shortLabel: allergenId.slice(0, 2),
      symbol: '•'
    };
  }

  dishAllergenProfile(item: any): DishAllergenProfile | null {
    return resolveDishAllergenProfile(item, this.guide?.path ?? '');
  }

  foodPreferenceProfile(item: any): FoodPreferenceProfile | null {
    return item?.perfilAlimentario ?? null;
  }

  dietProfileLabel(profile: FoodPreferenceProfile): string {
    if (profile.dieta.certeza !== 'confirmado') {
      return profile.dieta.certeza === 'variable' ? 'Dieta variable' : 'Dieta por confirmar';
    }

    const labels: Record<string, string> = {
      vegano: 'Vegano',
      vegetariano: 'Vegetariano',
      pescetariano: 'Pescetariano',
      ninguno: 'Incluye carne'
    };

    return labels[profile.dieta.compatibilidad] ?? 'Dieta por confirmar';
  }

  alcoholProfileLabel(profile: FoodPreferenceProfile): string {
    const labels: Record<FoodPreferenceProfile['alcohol'], string> = {
      contiene: 'Contiene alcohol',
      'puede-contener': 'Puede contener alcohol',
      'no-contiene': 'Sin alcohol en la receta descrita',
      desconocido: 'Alcohol por confirmar'
    };

    return labels[profile.alcohol];
  }

  porkProfileLabel(profile: FoodPreferenceProfile): string {
    const labels: Record<FoodPreferenceProfile['cerdo'], string> = {
      contiene: 'Contiene cerdo',
      'puede-contener': 'Puede contener cerdo',
      'no-contiene': 'Sin cerdo en la receta descrita',
      desconocido: 'Cerdo por confirmar'
    };

    return labels[profile.cerdo];
  }

  foodPreferenceFilterResult(item: any): FoodPreferenceFilterResult {
    return evaluateFoodPreferenceProfile(this.foodPreferenceProfile(item), {
      diet: this.selectedDiet,
      avoidAlcohol: this.avoidAlcohol,
      avoidPork: this.avoidPork
    });
  }

  gastronomyFilterState(item: any): FoodPreferenceFilterResult {
    return this.gastronomyMatch(item).state;
  }

  gastronomyMatch(item: any): GastronomyMatch {
    return assessGastronomyMatch(
      this.foodPreferenceProfile(item),
      this.dishAllergenProfile(item),
      { diet: this.selectedDiet, avoidAlcohol: this.avoidAlcohol, avoidPork: this.avoidPork },
      this.selectedAllergens
    );
  }

  contentItems(group: any, prioritizeGastronomy = false): any[] {
    const items = group?.lugares ?? group?.platos ?? [];
    if (!prioritizeGastronomy || !this.hasGastronomyFilterSelection()) return items;

    const rank: Record<FoodPreferenceFilterResult, number> = {
      compatible: 0, unknown: 1, incompatible: 2, neutral: 3
    };
    return items.map((item: any, index: number) => ({
      item, index, rank: rank[this.gastronomyFilterState(item)]
    })).sort((a: any, b: any) => a.rank - b.rank || a.index - b.index)
      .map((entry: any) => entry.item);
  }

  gastronomySummary(section: any) {
    const matches = this.sectionItems(section).map(item => ({ item, ...this.gastronomyMatch(item) }));
    const compatible = matches.filter(match => match.state === 'compatible');
    return {
      compatible: compatible.length,
      unknown: matches.filter(match => match.state === 'unknown').length,
      incompatible: matches.filter(match => match.state === 'incompatible').length,
      picks: compatible.slice(0, 3).map(match => match.item)
    };
  }

  dishAnchor(section: any, item: any): string {
    const sectionIndex = this.guide?.secciones?.indexOf(section) ?? -1;
    return `gastronomy-dish-${sectionIndex}-${this.sectionItems(section).indexOf(item)}`;
  }

  dishLabelIds(section: any, item: any): string {
    const anchor = this.dishAnchor(section, item);
    return this.hasGastronomyFilterSelection()
      ? `${anchor}-title ${anchor}-status`
      : `${anchor}-title`;
  }

  focusDish(section: any, item: any) {
    const card = document.getElementById(this.dishAnchor(section, item));
    if (!card) return;
    card.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start'
    });
    card.focus({ preventScroll: true });
  }

  trackByItem(_: number, item: any): any {
    return item;
  }

  isCompatibleWithSelectedAllergens(item: any): boolean {
    if (!this.hasAllergenSelection()) return false;

    const profile = this.dishAllergenProfile(item);
    return profileAvoidsSelectedAllergens(profile, this.selectedAllergens);
  }

  hasSelectedAllergen(item: any): boolean {
    if (!this.hasAllergenSelection()) return false;

    const profile = this.dishAllergenProfile(item);
    return profileHasSelectedAllergen(profile, this.selectedAllergens);
  }

  hasUnknownAllergenProfile(item: any): boolean {
    const profile = this.dishAllergenProfile(item);
    return this.hasAllergenSelection() && (!profile || profile.status === 'variable');
  }

  sectionItems(section: any): any[] {
    return this.sectionContentGroups(section)
      .flatMap(group => group?.lugares ?? group?.platos ?? []);
  }

  sectionContentGroups(section: any): any[] {
    return section?.subsecciones?.length ? section.subsecciones : [section];
  }

  compatibleDishCount(section: any): number {
    return this.sectionItems(section)
      .filter(item => this.gastronomyFilterState(item) === 'compatible')
      .length;
  }

  openPhoto(src: string, alt: string, gallery: string[] = [src]) {
    const cleanGallery = this.uniquePhotos(gallery.length ? gallery : [src]);
    const index = Math.max(cleanGallery.indexOf(src), 0);

    this.expandedPhoto = { src, alt, gallery: cleanGallery, index };
    this.resetPhotoTransform();
    document.body.style.overflow = 'hidden';
  }

  closePhoto() {
    this.expandedPhoto = null;
    this.resetPhotoTransform();
    document.body.style.overflow = '';
  }

  closePhotoFromBackdrop(event: Event) {
    if (event.target === event.currentTarget && !this.pointerMoved) {
      this.closePhoto();
    }
  }

  nextPhoto() {
    if (!this.expandedPhoto || this.expandedPhoto.gallery.length < 2) return;
    this.showGalleryPhoto(this.expandedPhoto.index + 1);
  }

  previousPhoto() {
    if (!this.expandedPhoto || this.expandedPhoto.gallery.length < 2) return;
    this.showGalleryPhoto(this.expandedPhoto.index - 1);
  }

  zoomIn() {
    this.setZoom(this.zoomLevel + 0.25);
  }

  zoomOut() {
    this.setZoom(this.zoomLevel - 0.25);
  }

  resetZoom() {
    this.resetPhotoTransform();
  }

  zoomPhotoWheel(event: WheelEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.setZoom(this.zoomLevel + (event.deltaY < 0 ? 0.18 : -0.18));
  }

  startLightboxPointer(event: PointerEvent) {
    event.preventDefault();
    event.stopPropagation();

    this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.pointerMoved = false;

    if (this.activePointers.size === 1) {
      this.isPanning = this.zoomLevel > 1;
      this.dragStart = { x: event.clientX, y: event.clientY, panX: this.panX, panY: this.panY };
    }

    if (this.activePointers.size === 2) {
      this.isPanning = false;
      this.dragStart = null;
      this.pinchStartDistance = this.pointerDistance();
      this.pinchStartZoom = this.zoomLevel;
    }
  }

  moveLightboxPointer(event: PointerEvent) {
    if (!this.activePointers.has(event.pointerId)) return;

    event.preventDefault();
    event.stopPropagation();
    this.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.activePointers.size === 2 && this.pinchStartDistance > 0) {
      this.pointerMoved = true;
      this.setZoom(this.pinchStartZoom * (this.pointerDistance() / this.pinchStartDistance));
      return;
    }

    if (!this.dragStart || this.zoomLevel <= 1) return;

    this.isPanning = true;
    this.pointerMoved = true;
    this.panX = this.dragStart.panX + event.clientX - this.dragStart.x;
    this.panY = this.dragStart.panY + event.clientY - this.dragStart.y;
  }

  endLightboxPointer(event: PointerEvent) {
    event.stopPropagation();
    this.activePointers.delete(event.pointerId);
    this.isPanning = false;
    this.pinchStartDistance = 0;

    const remainingPointer = [...this.activePointers.values()][0];
    this.dragStart = remainingPointer
      ? { x: remainingPointer.x, y: remainingPointer.y, panX: this.panX, panY: this.panY }
      : null;

    window.setTimeout(() => {
      this.pointerMoved = false;
    });
  }

  galleryFor(primary?: string, photos?: string[]): string[] {
    return this.uniquePhotos([primary, ...(photos ?? [])].filter(Boolean) as string[]);
  }

  photoFrameBg(src: string): string {
    return `url(${this.img.url(src, { w: 900, crop: 'fill' })})`;
  }

  lightboxImageStyle(): Record<string, string> {
    return {
      transform: `translate(${this.panX}px, ${this.panY}px) scale(${this.zoomLevel})`
    };
  }

  guideLocationLabel(): string {
    if (!this.guide?.path) return 'Guía AvenTourArte';

    const segments = this.guide.path.split('/').slice(0, -1);

    const hiddenSegments = new Set([
      'europa',
      'africa',
      'america',
      'asia',
      'oceania',
      'antartida',
      'caribe',
      'centroamerica',
      'norteamerica',
      'sudamerica'
    ]);

    const visibleSegments = segments.filter(
      (segment: string) => !hiddenSegments.has(segment)
    );

    const locationSegments = visibleSegments.map(
      (segment: string) => this.formatLocationSegment(segment)
    );

    return locationSegments.reverse().join(', ') || 'Guía AvenTourArte';
  }

  sectionIcon(title: string): string {
    const normalizedTitle = this.normalizeTitle(title);

    if (normalizedTitle.includes('historia')) return 'history_edu';
    if (normalizedTitle.includes('geografia') || normalizedTitle.includes('clima')) return 'terrain';
    if (normalizedTitle.includes('visitar') || normalizedTitle.includes('ruta')) return 'explore';
    if (normalizedTitle.includes('gastronomia') || normalizedTitle.includes('comer')) return 'restaurant';
    if (normalizedTitle.includes('cultura') || normalizedTitle.includes('vida')) return 'groups';
    if (normalizedTitle.includes('fiesta') || normalizedTitle.includes('festivo')) return 'celebration';
    if (normalizedTitle.includes('consejo')) return 'route';

    return 'travel_explore';
  }

  trackByTabId(_: number, tab: { id: string }): string {
    return tab.id;
  }

  trackBySectionTitle(_: number, section: any): string {
    return section.titulo;
  }

  private formatLocationSegment(segment: string): string {
    const locationNames: Record<string, string> = {
      espana: 'España',
      cadiz: 'Cádiz',
      andalucia: 'Andalucía',
      sevilla: 'Sevilla',
      italia: 'Italia',
      rumania: 'Rumanía',
      brasil: 'Brasil',
      usa: 'Estados Unidos',
      mexico: 'México',
      turquia: 'Turquía'
    };

    return locationNames[segment] ?? segment
      .split('-')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  private loadGuideFromUrl() {
    this.editorialMode = this.route.snapshot.queryParamMap.get('editorial') === '1';
    const placePath = this.route.snapshot.paramMap.get('guidePath') ?? '';
    const publishedGuide = Object.hasOwn(this.guides, placePath) ? this.guides[placePath] : null;
    this.pageNotFound = Boolean(this.route.snapshot.data?.['notFound']) ||
      Boolean(placePath && !publishedGuide && !this.isRegisteredDestination(placePath));
    const unavailable = this.pageNotFound ? 'missing' : placePath && !publishedGuide ? 'planned' : undefined;
    updatePageSeo(this.document, pageSeo(publishedGuide ? placePath : null, unavailable));
    this.analytics.visit(publishedGuide ? placePath : '', this.editorialMode);

    if (publishedGuide) {
      this.closePhoto();
      this.guide = publishedGuide;
      this.currentGuidePath = placePath;
      this.requestedGuidePath = null;
      this.activeTabId = '';
      this.clearAllergenSelection();
      this.clearFoodPreferenceSelection();
      this.applyGuideStyle(this.guide);
      this.tabs = this.buildGuideTabs();
      this.initializePlanFilters();
      return;
    }

    this.guide = null;
    this.currentGuidePath = '';
    this.closePhoto();
    this.requestedGuidePath = placePath || null;
    this.pageStyle = {};
    this.activeTabId = '';
    this.clearAllergenSelection();
    this.clearFoodPreferenceSelection();
    this.tabs = [];
    this.initializePlanFilters();
  }

  private isRegisteredDestination(path: string, nodes: TravelNode[] = TRAVEL_TREE): boolean {
    return nodes.some(node => node.path === path || this.isRegisteredDestination(path, node.hijos ?? []));
  }

  private normalizeTitle(title: string): string {
    return (title || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  private showGalleryPhoto(index: number) {
    if (!this.expandedPhoto) return;

    const gallery = this.expandedPhoto.gallery;
    const nextIndex = (index + gallery.length) % gallery.length;
    this.expandedPhoto = {
      ...this.expandedPhoto,
      src: gallery[nextIndex],
      index: nextIndex
    };
    this.resetPhotoTransform();
  }

  private uniquePhotos(photos: string[]): string[] {
    return [...new Set(photos.filter(Boolean))];
  }

  private setZoom(value: number) {
    this.zoomLevel = Math.min(Math.max(value, 0.5), 4);

    if (this.zoomLevel <= 1) {
      this.panX = 0;
      this.panY = 0;
    }
  }

  private resetPhotoTransform() {
    this.zoomLevel = 1;
    this.panX = 0;
    this.panY = 0;
    this.isPanning = false;
    this.pointerMoved = false;
    this.activePointers.clear();
    this.dragStart = null;
    this.pinchStartDistance = 0;
  }

  private pointerDistance(): number {
    const pointers = [...this.activePointers.values()];
    if (pointers.length < 2) return 0;

    return Math.hypot(pointers[0].x - pointers[1].x, pointers[0].y - pointers[1].y);
  }

  private applyGuideStyle(guide: any) {
    const isMobile = window.matchMedia('(max-width: 768px)').matches;

    this.pageStyle = {
      '--bg-image': `url(${this.img.background(guide.background, isMobile)})`,
      '--bg-pos': guide.bgPos ?? '50% 50%',
      '--bg-pos-mobile': guide.bgPosMobile ?? guide.bgPos ?? '50% 50%',
      '--bg-dim': String(guide.bgDim ?? 0.10),
      '--bg-size': guide.bgSize ?? 'cover',
      '--bg-size-mobile': guide.bgSizeMobile ?? guide.bgSize ?? 'cover',
      '--flag-image': `url(${this.img.url(guide.flag, { w: 1400, crop: 'fit' })})`,
      '--flag-opacity': String(guide.flagOverlay ? (guide.flagOpacity ?? 0.18) : 0),
      '--flag-opacity-mobile': String(guide.flagOverlay ? (guide.flagOpacityMobile ?? 0.22) : 0),
      '--flag-size': guide.flagSize ?? '75%',
      '--flag-size-mobile': guide.flagSizeMobile ?? '95%',
    };
  }

  groupByDay(lugares: any[]): { dia: string, lugares: any[] }[] {
    const dias: { dia: string, lugares: any[] }[] = [];
    const chunkSize = 3;

    for (let i = 0; i < lugares.length; i += chunkSize) {
      dias.push({
        dia: `Día ${Math.floor(i / chunkSize) + 1}`,
        lugares: lugares.slice(i, i + chunkSize)
      });
    }

    return dias;
  }
}
