// Marketing-only metadata. Existing category/source/question IDs remain stable.
export const marketingDomains = [
  { id: 'basic-concepts', label: '基本概念', theme: 'theme-1-basic-market', section: 1 },
  { id: 'market-environment', label: '市場環境', theme: 'theme-1-basic-market', section: 1 },
  { id: 'strategic-marketing', label: '戦略的マーケティング', theme: 'theme-2-strategic-marketing', section: 2 },
  { id: 'marketing-research', label: 'マーケティング・リサーチ', theme: 'theme-3-marketing-research', section: 2 },
  { id: 'consumer-behavior', label: '消費者行動', theme: 'theme-4-consumer-behavior', section: 3 },
  { id: 'product-strategy', label: '製品戦略', theme: 'theme-5-product-strategy', section: 4 },
  { id: 'pricing-strategy', label: '価格戦略', theme: 'theme-6-pricing-strategy', section: 4 },
  { id: 'communication-strategy', label: 'コミュニケーション戦略', theme: 'theme-7-communication-strategy', section: 3 },
  { id: 'channel-strategy', label: 'チャネル戦略', theme: 'theme-8-channel-strategy', section: 5 },
  { id: 'service-marketing', label: 'サービス・マーケティング', theme: 'theme-9-service-marketing', section: 6 },
]

export const marketingConcepts = {
  'marketing-concept': ['customer-orientation', 'product-vs-marketing'],
  stp: ['process-order'],
  segmentation: ['definition', 'geographic', 'demographic', 'psychographic', 'behavioral'],
  targeting: ['market-selection', 'undifferentiated', 'differentiated', 'concentrated'],
  positioning: ['relative-perception', 'design-sequence', 'importance', 'uniqueness', 'superiority', 'criteria'],
  'marketing-mix': ['four-ps', 'controllability'],
  'four-cs': ['customer-solution', 'customer-cost', 'convenience', 'communication', 'mapping'],
  'marketing-management': ['target-fit', 'mix-consistency'],
  'environment-analysis': ['macro-vs-market', 'political', 'economic', 'social', 'technological', 'competition-substitutes'],
  'five-forces': ['framework-elements', 'rivalry', 'new-entrants', 'substitutes', 'buyer-power', 'supplier-power'],
  swot: ['strength', 'weakness', 'opportunity', 'threat', 'internal-external', 'cross-swot'],
  'ansoff-matrix': ['matrix-structure', 'market-penetration', 'product-development', 'market-development', 'diversification'],
  ppm: ['classification', 'star', 'question-mark', 'cash-cow', 'dog', 'axes', 'cash-allocation'],
  'generic-strategies': ['cost-leadership', 'differentiation', 'focus', 'cost-focus', 'differentiation-focus', 'stuck-in-the-middle'],
  'market-position-strategy': ['role-strategy-mapping', 'leader', 'challenger', 'follower', 'nicher'],
  'business-definition': ['marketing-myopia', 'marketing-hyperopia', 'customer-value'],
  'research-process': ['decision-support', 'problem-definition', 'research-design', 'data-collection-design', 'measurement-analysis', 'reporting'],
  'research-design': ['exploratory', 'descriptive', 'causal'],
  'exploratory-methods': ['literature-search', 'experience-survey', 'group-interview', 'case-analysis'],
  'data-collection': ['primary-data', 'secondary-data', 'population', 'sample', 'sampling', 'random-sampling', 'communication-method', 'observation-method'],
  'measurement-scales': ['nominal', 'ordinal', 'interval', 'ratio', 'operations'],
  'hypothesis-testing': ['null-hypothesis', 'significance-level'],
  'statistical-analysis': ['chi-square', 'correlation', 't-test', 'anova', 'regression', 'factor-analysis', 'cluster-analysis', 'mean-comparison'],
  perception: ['perception-process', 'perceptual-bias', 'perceived-quality', 'perceptual-map', 'just-noticeable-difference'],
  'brand-categorization': ['awareness-set', 'unawareness-set', 'processed-set', 'foggy-set', 'evoked-set', 'hold-set', 'reject-set', 'evoked-set-size'],
  schema: ['schema-definition', 'schema-congruence', 'moderate-incongruity'],
  'consumer-decision-process': ['problem-recognition', 'internal-search', 'external-search', 'alternative-evaluation', 'purchase', 'postpurchase-evaluation'],
  'problem-solving': ['extensive-problem-solving', 'limited-problem-solving', 'routine-response', 'pattern-comparison'],
  'decision-strategies': ['additive', 'weighted-additive', 'conjunctive', 'disjunctive', 'lexicographic', 'affect-referral'],
  involvement: ['high-involvement', 'low-involvement'],
  'assael-buying-behavior': ['complex', 'variety-seeking', 'dissonance-reducing', 'habitual'],
  'construal-level': ['psychological-distance', 'high-level', 'low-level'],
  'maslow-needs': ['physiological', 'safety', 'social', 'esteem', 'self-actualization', 'deficiency-growth'],
  'reference-groups': ['informational', 'normative', 'value-expressive', 'product-brand-influence'],
  'prospect-theory': ['reference-point', 'loss-aversion', 'diminishing-sensitivity', 'endowment-effect', 'internal-reference-price'],
  'product-classification': ['convenience-goods', 'shopping-goods', 'specialty-goods', 'unsought-goods', 'classification-comparison'],
  'product-mix': ['width', 'depth', 'length', 'consistency', 'product-line', 'product-item', 'product-mix-dimensions'],
  'pioneer-follower': ['pioneer-advantages', 'follower-advantages', 'entry-barrier', 'experience-effect'],
  'new-product-development-process': ['idea-generation', 'screening', 'business-analysis', 'development', 'testing', 'commercialization', 'process-order'],
  'new-product-development-approaches': ['relay', 'rugby', 'overlap', 'compressed-link', 'approach-comparison'],
  'product-life-cycle': ['introduction', 'growth', 'maturity', 'decline', 'sales-profit', 'stage-order'],
  'plc-marketing-mix': ['introduction-strategy', 'growth-strategy', 'maturity-strategy', 'decline-strategy'],
  'style-fad': ['style', 'fad', 'planned-obsolescence'],
  'brand-identity-equity': ['brand-identity', 'brand-equity', 'functional-value', 'emotional-value', 'brand-awareness', 'perceived-quality', 'brand-association', 'brand-loyalty', 'bi-be-relationship'],
  'innovation-diffusion': ['innovators', 'early-adopters', 'early-majority', 'late-majority', 'laggards', 'opinion-leader', 'chasm', 'sixteen-percent-rule', 'adopter-percentages'],
  'price-characteristics': ['revenue', 'marketing-mix-interaction', 'volume-and-unit-cost', 'demand-response'],
  'launch-pricing': ['penetration-pricing', 'skimming-pricing', 'launch-pricing-comparison'],
  'competitive-position-pricing': ['leader-pricing', 'challenger-pricing', 'nicher-pricing', 'follower-pricing', 'position-comparison'],
  'cost-and-network-effects': ['experience-effect', 'network-externality', 'economies-of-scope', 'economies-of-scale', 'effect-comparison'],
  'price-elasticity': ['elasticity-calculation', 'elastic', 'inelastic', 'cross-elasticity', 'absolute-value'],
  'consumer-price-roles': ['sacrifice', 'quality-signal', 'symbolic-value', 'role-comparison'],
  'pricing-methods': ['cost-plus', 'break-even', 'conjoint-analysis', 'internal-reference-price'],
  'pricing-tactics': ['prestige-pricing', 'odd-pricing', 'price-lining', 'customary-pricing', 'captive-pricing', 'bundle-pricing'],
  'consumer-response-models': ['sender-receiver', 'receiver-oriented-objective', 'aida', 'aidma', 'aisas', 'model-comparison'],
  'promotion-tools': ['advertising', 'sales-promotion', 'personal-selling', 'publicity', 'tool-comparison'],
  'push-pull-strategy': ['push', 'pull', 'brand-difference', 'involvement', 'strategy-comparison'],
  'integrated-marketing-communications': ['receiver-view', 'long-term-effect', 'integrated-touchpoints', 'strategic-integration', 'purchase-history-data', 'imc-comparison'],
  'elaboration-likelihood-model': ['central-processing', 'peripheral-processing', 'motivation', 'ability-knowledge', 'message-content', 'peripheral-cues', 'processing-comparison'],
  'sales-promotion-effects': ['purchase-acceleration', 'cannibalization', 'effect-comparison'],
  'distribution-forms': ['direct-distribution', 'indirect-distribution', 'merchant', 'commerce', 'form-comparison'],
  'merchant-functions': ['transaction-reduction', 'information-condensation', 'inventory-pooling', 'function-comparison'],
  'wheel-of-retailing': ['low-cost-entry', 'imitation', 'price-competition', 'service-upgrade', 'cycle'],
  'retail-vacuum': ['price-service-tradeoff', 'mid-price-mid-service', 'vacuum-opportunity', 'theory-comparison'],
  'hhi': ['squared-share-sum', 'calculation', 'concentration', 'maximum-value', 'market-comparison'],
  'channel-strategy': ['channel-definition', 'channel-design', 'channel-management', 'retail-format-selection', 'design-management-comparison'],
  'channel-structure': ['length', 'width', 'width-length-relation', 'structure-comparison'],
  'distribution-intensity': ['intensive-distribution', 'selective-distribution', 'exclusive-distribution', 'product-type-mapping', 'control-tradeoff'],
  'channel-conflict': ['sales-terms', 'market-risk-sharing', 'assortment-conflict', 'conflict-comparison'],
  'channel-power': ['market-dominance', 'power-bases', 'economic-power-base', 'non-economic-power-base', 'expertise', 'legitimacy', 'identification', 'transaction-dependence', 'sales-dependence', 'purchase-dependence', 'power-comparison'],
  'service-spectrum': ['tangibility-intangibility', 'spectrum-position', 'mixed-offering', 'service-dominant-logic'],
  'service-characteristics': ['intangibility', 'variability', 'inseparability-collaboration', 'perishability'],
  'service-quality': ['search-quality', 'experience-quality', 'credence-quality', 'process-quality', 'quality-comparison'],
  'service-strategy-types': ['rule-service', 'process-service', 'club-service', 'open-service', 'rule-club', 'process-club', 'rule-open', 'process-open', 'type-comparison'],
  'service-encounter': ['moment-of-truth', 'customer-contact', 'service-quality-at-contact', 'empowerment'],
  'service-profit-chain': ['employee-satisfaction', 'employee-retention-productivity', 'service-value', 'customer-satisfaction', 'customer-loyalty', 'growth-profitability', 'chain-order'],
  'service-triangle': ['external-marketing', 'internal-marketing', 'interactive-marketing', 'triangle-comparison'],
  'service-package': ['tangible-ownership', 'tangible-use', 'information-ownership', 'information-use', 'service-use', 'package-comparison'],
}

const legacyTheme1 = {
  'marketing-theme-1-001': ['marketing-concept', 'customer-orientation'],
  'marketing-theme-1-002': ['segmentation', 'demographic'],
  'marketing-theme-1-003': ['segmentation', 'psychographic'],
  'marketing-theme-1-004': ['targeting', 'market-selection'],
  'marketing-theme-1-005': ['positioning', 'relative-perception'],
  'marketing-theme-1-006': ['positioning', 'criteria'],
  'marketing-theme-1-007': ['marketing-mix', 'four-ps'],
  'marketing-theme-1-008': ['four-cs', 'mapping'],
  'marketing-theme-1-009': ['marketing-management', 'mix-consistency'],
  'marketing-theme-1-010': ['environment-analysis', 'macro-vs-market'],
}

// Broad matching questions keep a broad primary classification; tags record
// their individual topics without pretending each topic was tested separately.
const legacyTheme2 = {
  'marketing-theme-2-011': ['five-forces', 'framework-elements', ['five-forces', 'rivalry', 'new-entrants', 'substitutes', 'buyer-power', 'supplier-power']],
  'marketing-theme-2-012': ['swot', 'threat', ['swot', 'threat', 'internal-external']],
  'marketing-theme-2-013': ['ansoff-matrix', 'matrix-structure', ['ansoff-matrix', 'market-penetration', 'product-development', 'market-development', 'diversification']],
  'marketing-theme-2-014': ['ppm', 'classification', ['ppm', 'question-mark', 'cash-cow', 'dog']],
  'marketing-theme-2-015': ['generic-strategies', 'cost-leadership', ['generic-strategies', 'cost-leadership', 'differentiation', 'focus']],
  'marketing-theme-2-016': ['market-position-strategy', 'role-strategy-mapping', ['market-position-strategy', 'leader', 'challenger', 'follower', 'nicher']],
}

const legacyTheme3 = {
  'marketing-theme-3-017': ['research-design', 'descriptive', ['research-design', 'exploratory', 'descriptive', 'causal']],
  'marketing-theme-3-018': ['exploratory-methods', 'group-interview', ['exploratory-methods', 'literature-search', 'experience-survey', 'group-interview', 'case-analysis']],
  'marketing-theme-3-019': ['data-collection', 'observation-method', ['data-collection', 'secondary-data', 'population', 'sample', 'sampling', 'random-sampling', 'communication-method', 'observation-method']],
  'marketing-theme-3-020': ['measurement-scales', 'interval', ['measurement-scales', 'nominal', 'ordinal', 'interval', 'ratio', 'operations']],
  'marketing-theme-3-021': ['hypothesis-testing', 'null-hypothesis', ['hypothesis-testing', 'null-hypothesis', 'significance-level']],
  'marketing-theme-3-022': ['statistical-analysis', 'mean-comparison', ['statistical-analysis', 'mean-comparison', 'chi-square', 'correlation', 't-test', 'anova', 'regression']],
}

const legacyTheme4 = {
  'marketing-theme-4-023': ['perception', 'perceptual-map', ['perception', 'perception-process', 'perceived-quality', 'perceptual-map']],
  'marketing-theme-4-024': ['brand-categorization', 'evoked-set-size', ['brand-categorization', 'evoked-set', 'evoked-set-size']],
  'marketing-theme-4-025': ['schema', 'moderate-incongruity', ['schema', 'schema-congruence', 'moderate-incongruity']],
  'marketing-theme-4-026': ['consumer-decision-process', 'problem-recognition', ['consumer-decision-process', 'problem-recognition']],
  'marketing-theme-4-027': ['problem-solving', 'pattern-comparison', ['problem-solving', 'extensive-problem-solving', 'limited-problem-solving', 'routine-response']],
  'marketing-theme-4-028': ['decision-strategies', 'weighted-additive', ['decision-strategies', 'additive', 'weighted-additive', 'conjunctive', 'disjunctive', 'lexicographic']],
  'marketing-theme-4-029': ['involvement', 'high-involvement', ['involvement', 'high-involvement']],
  'marketing-theme-4-030': ['assael-buying-behavior', 'dissonance-reducing', ['assael-buying-behavior', 'dissonance-reducing']],
  'marketing-theme-4-031': ['construal-level', 'psychological-distance', ['construal-level', 'psychological-distance', 'high-level', 'low-level']],
  'marketing-theme-4-032': ['maslow-needs', 'deficiency-growth', ['maslow-needs', 'physiological', 'esteem', 'self-actualization', 'deficiency-growth']],
  'marketing-theme-4-033': ['reference-groups', 'product-brand-influence', ['reference-groups', 'informational', 'product-brand-influence']],
  'marketing-theme-4-034': ['prospect-theory', 'diminishing-sensitivity', ['prospect-theory', 'reference-point', 'loss-aversion', 'diminishing-sensitivity']],
}

const legacyTheme5 = {
  'marketing-theme-5-035': ['product-classification', 'classification-comparison', ['product-classification', 'convenience-goods', 'shopping-goods', 'specialty-goods', 'unsought-goods']],
  'marketing-theme-5-036': ['product-mix', 'product-mix-dimensions', ['product-mix', 'width', 'depth', 'length', 'consistency']],
  'marketing-theme-5-037': ['pioneer-follower', 'pioneer-advantages', ['pioneer-follower', 'pioneer-advantages', 'follower-advantages', 'entry-barrier', 'experience-effect']],
  'marketing-theme-5-038': ['new-product-development-process', 'business-analysis', ['new-product-development-process', 'business-analysis']],
  'marketing-theme-5-039': ['new-product-development-approaches', 'relay', ['new-product-development-approaches', 'relay', 'approach-comparison']],
  'marketing-theme-5-040': ['product-life-cycle', 'stage-order', ['product-life-cycle', 'growth', 'maturity', 'sales-profit']],
  'marketing-theme-5-041': ['plc-marketing-mix', 'maturity-strategy', ['plc-marketing-mix', 'introduction-strategy', 'growth-strategy', 'maturity-strategy', 'decline-strategy']],
  'marketing-theme-5-042': ['style-fad', 'fad', ['style-fad', 'style', 'fad', 'planned-obsolescence']],
  'marketing-theme-5-043': ['brand-identity-equity', 'brand-identity', ['brand-identity-equity', 'brand-identity', 'brand-equity', 'functional-value', 'emotional-value']],
  'marketing-theme-5-044': ['innovation-diffusion', 'early-majority', ['innovation-diffusion', 'innovators', 'early-adopters', 'early-majority', 'late-majority', 'laggards', 'opinion-leader']],
}

const legacyTheme6 = {
  'marketing-theme-6-045': ['price-characteristics', 'volume-and-unit-cost', ['price-characteristics', 'revenue', 'marketing-mix-interaction', 'volume-and-unit-cost', 'demand-response']],
  'marketing-theme-6-046': ['launch-pricing', 'launch-pricing-comparison', ['launch-pricing', 'penetration-pricing', 'skimming-pricing', 'launch-pricing-comparison']],
  'marketing-theme-6-047': ['competitive-position-pricing', 'challenger-pricing', ['competitive-position-pricing', 'leader-pricing', 'challenger-pricing', 'nicher-pricing', 'follower-pricing', 'position-comparison']],
  'marketing-theme-6-048': ['cost-and-network-effects', 'economies-of-scale', ['cost-and-network-effects', 'experience-effect', 'network-externality', 'economies-of-scope', 'economies-of-scale', 'effect-comparison']],
  'marketing-theme-6-049': ['price-elasticity', 'absolute-value', ['price-elasticity', 'elasticity-calculation', 'elastic', 'inelastic', 'cross-elasticity', 'absolute-value']],
  'marketing-theme-6-050': ['consumer-price-roles', 'role-comparison', ['consumer-price-roles', 'sacrifice', 'quality-signal', 'symbolic-value', 'role-comparison']],
  'marketing-theme-6-051': ['pricing-methods', 'break-even', ['pricing-methods', 'cost-plus', 'break-even', 'conjoint-analysis', 'internal-reference-price']],
}

const legacyTheme7 = {
  'marketing-theme-7-052': ['consumer-response-models', 'model-comparison', ['consumer-response-models', 'model-comparison', 'aida', 'aidma', 'aisas', 'receiver-oriented-objective']],
  'marketing-theme-7-053': ['promotion-tools', 'tool-comparison', ['promotion-tools', 'tool-comparison', 'advertising', 'sales-promotion', 'personal-selling', 'publicity']],
  'marketing-theme-7-054': ['push-pull-strategy', 'push', ['push-pull-strategy', 'push', 'brand-difference', 'involvement']],
  'marketing-theme-7-055': ['push-pull-strategy', 'pull', ['push-pull-strategy', 'pull', 'brand-difference', 'involvement']],
  'marketing-theme-7-056': ['integrated-marketing-communications', 'imc-comparison', ['integrated-marketing-communications', 'imc-comparison', 'receiver-view', 'long-term-effect', 'integrated-touchpoints', 'purchase-history-data']],
  'marketing-theme-7-057': ['elaboration-likelihood-model', 'processing-comparison', ['elaboration-likelihood-model', 'processing-comparison', 'central-processing', 'peripheral-processing', 'motivation', 'ability-knowledge', 'message-content', 'peripheral-cues']],
  'marketing-theme-7-058': ['sales-promotion-effects', 'cannibalization', ['sales-promotion-effects', 'cannibalization', 'purchase-acceleration', 'effect-comparison']],
}

const legacyTheme8 = {
  'marketing-theme-8-059': ['distribution-forms', 'form-comparison', ['distribution-forms', 'form-comparison', 'direct-distribution', 'indirect-distribution', 'merchant', 'commerce']],
  'marketing-theme-8-060': ['merchant-functions', 'function-comparison', ['merchant-functions', 'function-comparison', 'transaction-reduction', 'information-condensation', 'inventory-pooling']],
  'marketing-theme-8-061': ['wheel-of-retailing', 'cycle', ['wheel-of-retailing', 'cycle', 'low-cost-entry', 'imitation', 'price-competition', 'service-upgrade']],
  'marketing-theme-8-062': ['retail-vacuum', 'theory-comparison', ['retail-vacuum', 'theory-comparison', 'price-service-tradeoff', 'mid-price-mid-service', 'vacuum-opportunity']],
  'marketing-theme-8-063': ['hhi', 'calculation', ['hhi', 'calculation', 'squared-share-sum', 'concentration', 'maximum-value']],
  'marketing-theme-8-064': ['channel-strategy', 'design-management-comparison', ['channel-strategy', 'design-management-comparison', 'channel-definition', 'channel-design', 'channel-management', 'retail-format-selection']],
  'marketing-theme-8-065': ['channel-structure', 'structure-comparison', ['channel-structure', 'structure-comparison', 'length', 'width']],
  'marketing-theme-8-066': ['distribution-intensity', 'product-type-mapping', ['distribution-intensity', 'product-type-mapping', 'intensive-distribution', 'selective-distribution', 'exclusive-distribution', 'width-length-relation']],
  'marketing-theme-8-067': ['channel-conflict', 'conflict-comparison', ['channel-conflict', 'conflict-comparison', 'sales-terms', 'market-risk-sharing', 'assortment-conflict']],
  'marketing-theme-8-068': ['channel-power', 'power-bases', ['channel-power', 'power-bases', 'economic-power-base', 'non-economic-power-base', 'expertise', 'legitimacy', 'identification']],
  'marketing-theme-8-069': ['channel-power', 'transaction-dependence', ['channel-power', 'transaction-dependence', 'sales-dependence', 'purchase-dependence', 'power-comparison']],
}

const legacyTheme9 = {
  'marketing-theme-9-070': ['service-spectrum', 'spectrum-position', ['service-spectrum', 'spectrum-position', 'tangibility-intangibility']],
  'marketing-theme-9-071': ['service-quality', 'search-quality', ['service-quality', 'search-quality', 'experience-quality', 'credence-quality', 'process-quality', 'quality-comparison']],
  'marketing-theme-9-072': ['service-characteristics', 'inseparability-collaboration', ['service-characteristics', 'inseparability-collaboration', 'variability']],
  'marketing-theme-9-073': ['service-strategy-types', 'rule-open', ['service-strategy-types', 'rule-open', 'rule-service', 'open-service', 'type-comparison']],
  'marketing-theme-9-074': ['service-encounter', 'empowerment', ['service-encounter', 'empowerment', 'moment-of-truth', 'customer-contact', 'service-quality-at-contact']],
  'marketing-theme-9-075': ['service-profit-chain', 'employee-satisfaction', ['service-profit-chain', 'employee-satisfaction', 'employee-retention-productivity', 'service-value', 'customer-satisfaction', 'customer-loyalty', 'growth-profitability', 'chain-order']],
  'marketing-theme-9-076': ['service-triangle', 'triangle-comparison', ['service-triangle', 'triangle-comparison', 'external-marketing', 'internal-marketing', 'interactive-marketing']],
}

export function withMarketingMetadata(question) {
  if (question.qualificationId !== 'marketing') return question
  const existing = question.marketing ?? {}
  const [concept = null, subConcept = null, tags] =
    legacyTheme1[question.id] ?? legacyTheme2[question.id] ?? legacyTheme3[question.id]
    ?? legacyTheme4[question.id] ?? legacyTheme5[question.id] ?? legacyTheme6[question.id]
    ?? legacyTheme7[question.id] ?? legacyTheme8[question.id] ?? legacyTheme9[question.id] ?? []
  const domainId = existing.domain ?? (
    question.categoryId === 'theme-1-basic-market'
      ? (concept === 'environment-analysis' ? 'market-environment' : concept ? 'basic-concepts' : null)
      : marketingDomains.find((domain) => domain.theme === question.categoryId)?.id
  )
  const domain = marketingDomains.find((item) => item.id === domainId)
  return {
    ...question,
    marketing: {
      theme: question.categoryId,
      domain: domain?.id ?? null,
      section: domain?.section ?? null,
      concept,
      subConcept,
      tags: tags ?? (['segmentation', 'targeting', 'positioning'].includes(concept) ? ['stp', concept] : []),
      // null means unassessed; do not invent difficulty/concept for other themes.
      difficulty: null,
      ...existing,
    },
  }
}
