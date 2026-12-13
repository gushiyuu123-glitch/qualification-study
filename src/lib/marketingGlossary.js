import { marketingGlossary } from '../data/marketingGlossary.js'

export function groupMarketingGlossary(questions, categories) {
  const references = new Map(questions
    .filter((question) => question.qualificationId === 'marketing' && question.sourceId === 'official-workbook')
    .map((question) => [question.id, question]))
  const byCategory = new Map(categories.map(({ id }) => [id, []]))

  for (const term of marketingGlossary) {
    const question = references.get(term.questionId)
    const entries = byCategory.get(question?.marketing?.theme)
    if (entries) entries.push(term)
  }

  return categories.map(({ id, label }) => ({ id, label, terms: byCategory.get(id) }))
}

function normalize(text) {
  return text.normalize('NFKC').toLowerCase()
}

export function filterMarketingGlossary(groups, query) {
  const tokens = normalize(query).trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return groups

  return groups.map((group) => ({
    ...group,
    terms: group.terms.filter((term) => {
      const searchable = normalize([
        term.name, term.meaning, term.cue, term.keywords, ...term.mapping.flat(),
      ].join(' '))
      return tokens.every((token) => searchable.includes(token))
    }),
  })).filter((group) => group.terms.length > 0)
}
