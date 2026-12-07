import type { FactoryReviewContext } from './guide-factory-context';
import { isFactoryLocationInScope } from './guide-factory-context';
import type { FactoryQaIssue, FactoryQaResult } from './guide-factory-qa';
import { buildFactoryQaResult } from './guide-factory-qa';
import {
  validateSpanishMunicipalGuideRules,
  validateSpanishMunicipalTargetRules,
  validateGuideItineraryStructure,
  validateGastronomyFoodProfiles,
  validatePublishedInternalLanguage,
  validateGuideTechnicalUrls,
  validateGuideImageReferences,
  collectPublishedGuideText,
  validatePublishedTemporalReferences,
  validatePublishedLanguageCandidates
} from './guide-factory-rules';

export type FactoryQaRuleSet = 'generic' | 'spanish-municipal';

function assertReviewContext(value: unknown): asserts value is FactoryReviewContext {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError('Factory QA requiere un contexto de revisión explícito válido.');
  }
  const candidate = value as Record<string, unknown>;
  if (candidate['scope'] === 'guide') return;
  if (candidate['scope'] !== 'targets' || !Array.isArray(candidate['targets'])) {
    throw new TypeError('Factory QA requiere scope guide o targets con un array de targets.');
  }
  for (const target of candidate['targets']) {
    if (typeof target !== 'string'
      || !isFactoryLocationInScope({ scope: 'targets', targets: [target] }, target)) {
      throw new TypeError('Cada target debe ser una location válida de Factory QA.');
    }
  }
}

/** APROBADA se refiere solo a las reglas ejecutadas y al alcance recibido. */
export function runFactoryQa(
  guide: unknown,
  context: FactoryReviewContext,
  ruleSet: FactoryQaRuleSet
): FactoryQaResult {
  assertReviewContext(context);
  if (ruleSet !== 'generic' && ruleSet !== 'spanish-municipal') {
    throw new TypeError('Factory QA requiere un conjunto de reglas explícito válido.');
  }

  const issues: FactoryQaIssue[] = [];
  if (ruleSet === 'spanish-municipal') {
    if (context.scope === 'guide') {
      issues.push(...validateSpanishMunicipalGuideRules(guide));
    } else {
      issues.push(...validateSpanishMunicipalTargetRules(guide, context));
    }
  } else {
    // EDIT-012 es internacional: itinerary precede a las cuatro reglas transversales.
    issues.push(...validateGuideItineraryStructure(guide, context));
  }
  issues.push(
    ...validateGastronomyFoodProfiles(guide, context),
    ...validatePublishedInternalLanguage(guide, context),
    ...validateGuideTechnicalUrls(guide, context),
    ...validateGuideImageReferences(guide, context),
    ...validatePublishedTemporalReferences(collectPublishedGuideText(guide, context)),
    ...validatePublishedLanguageCandidates(collectPublishedGuideText(guide, context))
  );
  return buildFactoryQaResult(issues);
}
