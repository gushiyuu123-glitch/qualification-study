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

export function withMarketingMetadata(question) {
  if (question.qualificationId !== 'marketing') return question
  const existing = question.marketing ?? {}
  const [concept = null, subConcept = null] = legacyTheme1[question.id] ?? []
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
      tags: ['segmentation', 'targeting', 'positioning'].includes(concept) ? ['stp', concept] : [],
      // null means unassessed; do not invent difficulty/concept for other themes.
      difficulty: null,
      ...existing,
    },
  }
}
