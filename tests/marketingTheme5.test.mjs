import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, taxonomy, daily, store, engine, downloads } = await loadMarketingModules()
const theme = 'theme-5-product-strategy'
const selected = questions.filter((q) => q.categoryId === theme)
const official = selected.filter((q) => q.sourceId === 'official-workbook')
const originals = selected.filter((q) => q.sourceId === 'marketing-original')
const empty = store.createEmptyStudyData()
const now = new Date('2026-12-13T00:00:00Z')
const config = { qualificationId: 'marketing', sourceId: 'marketing-original', categoryId: theme, mode: 'all', count: 'all' }
const hash = (items) => createHash('sha256').update(JSON.stringify(items)).digest('hex')
const draw = (bank, data = empty) => daily.createDailyCycleSession(bank, data, now, () => 0.5)

test('theme-five official question content and themes 1–4 and 7–9 retain their baseline data', () => {
  // Theme 6 is intentionally expanded and covered separately.
  assert.equal(hash(questions.filter((q) => !/^theme-[56]-/.test(q.categoryId))),
    '105d0eed3d0e43b109b080777954af1fe342f6a2c2e97a4a6e3db558189bb174')
  assert.equal(hash(official.map(({ marketing: _metadata, ...q }) => q)),
    'e69556e83d26c81366f0665e5a65494971bd12d6f37c56e940af8d271833afb8')
})

test('official Q35–44 retain the choice counts and enter daily practice only with four choices', () => {
  const expected = [
    ['035', 4, 'product-classification', 'classification-comparison'],
    ['036', 4, 'product-mix', 'product-mix-dimensions'],
    ['037', 4, 'pioneer-follower', 'pioneer-advantages'],
    ['038', 6, 'new-product-development-process', 'business-analysis'],
    ['039', 4, 'new-product-development-approaches', 'relay'],
    ['040', 4, 'product-life-cycle', 'stage-order'],
    ['041', 4, 'plc-marketing-mix', 'maturity-strategy'],
    ['042', 4, 'style-fad', 'fad'],
    ['043', 4, 'brand-identity-equity', 'brand-identity'],
    ['044', 5, 'innovation-diffusion', 'early-majority'],
  ]
  assert.equal(official.length, expected.length)
  for (const [suffix, choices, concept, subConcept] of expected) {
    const q = official.find((item) => item.id === `marketing-theme-5-${suffix}`)
    assert.equal(q.choices.length, choices)
    assert.equal(q.marketing.concept, concept)
    assert.equal(q.marketing.subConcept, subConcept)
    assert.equal(q.marketing.difficulty, null)
  }
  const dailyIds = expected.filter(([, count]) => count === 4).map(([suffix]) => `marketing-theme-5-${suffix}`)
  assert.deepEqual([...draw(official).map((q) => q.id)].sort(), dailyIds)
})

test('40 distinct, shuffled four-choice originals cover the ten topic groups and every specified subtopic', () => {
  assert.equal(selected.length, 50)
  assert.equal(engine.filterQuestions(questions, empty, config).length, 40)
  assert.equal(originals.length, 40)
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  assert.equal(new Set(questions.map((q) => q.prompt)).size, questions.length)
  const counts = {}
  const coverage = new Map()
  const correctPositions = [0, 0, 0, 0]
  for (const q of selected) {
    const { concept, subConcept, domain, section, tags, difficulty } = q.marketing
    assert.equal(q.marketing.theme, theme)
    assert.equal(domain, 'product-strategy')
    assert.equal(section, 4)
    assert.ok(taxonomy.marketingConcepts[concept]?.includes(subConcept))
    if (q.sourceKind !== 'original') continue
    assert.match(q.id, /^marketing-original-theme-5-\d{3}$/)
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
    assert.equal(q.shuffleChoices, true)
    assert.ok(difficulty === 2 || difficulty === 3)
    correctPositions[q.correctIndex]++
    counts[concept] = (counts[concept] ?? 0) + 1
    const topics = coverage.get(concept) ?? new Set()
    for (const tag of tags) topics.add(tag)
    topics.add(subConcept)
    coverage.set(concept, topics)
  }
  assert.deepEqual(correctPositions, [10, 10, 10, 10])
  assert.deepEqual(counts, {
    'product-classification': 4, 'product-mix': 4, 'pioneer-follower': 4,
    'new-product-development-process': 5, 'new-product-development-approaches': 3,
    'product-life-cycle': 5, 'plc-marketing-mix': 4, 'style-fad': 2,
    'brand-identity-equity': 4, 'innovation-diffusion': 5,
  })
  for (const [concept, covered] of coverage) {
    for (const topic of taxonomy.marketingConcepts[concept]) {
      assert.ok(covered.has(topic), `${concept}/${topic}`)
    }
  }
})

test('daily practice draws each new item when due, with thirty unique IDs per round', () => {
  for (const q of originals) {
    const data = store.recordAnswer(empty, q.id, (q.correctIndex + 1) % 4, false)
    data.records[q.id].lastAnsweredAt = '2026-12-11T00:00:00Z'
    const session = draw(questions, data)
    assert.equal(session.length, 30)
    assert.equal(new Set(session.map((item) => item.id)).size, 30)
    assert.ok(session.some((item) => item.id === q.id), q.id)
  }
})

test('a missed original boosts shared concept and subConcept and schedules a related follow-up', () => {
  const missed = originals.find((q) => q.marketing.subConcept === 'brand-identity')
  const exact = official.find((q) => q.marketing.subConcept === 'brand-identity')
  const sameConcept = originals.find((q) => q.marketing.subConcept === 'brand-equity')
  const sameDomain = originals.find((q) => q.marketing.subConcept === 'width')
  const data = store.recordAnswer(empty, missed.id, 0, false)
  data.records[missed.id].lastAnsweredAt = '2026-12-12T00:00:00Z'
  const weaknesses = daily.topicWeakness(questions, data, now)
  const weight = (q) => daily.dailyPriority(q, data, now, weaknesses).weight
  assert.ok(weight(exact) > weight(sameConcept))
  assert.ok(weight(sameConcept) > weight(sameDomain))
  assert.ok(weight(sameDomain) > daily.dailyPriority(sameDomain, data, now).weight)
  const round = [missed, ...questions.filter((q) => q.categoryId !== theme && q.choices.length === 4).slice(0, 29)]
  const later = daily.planFollowUp(round, 0, questions, data, now, () => 0.5)
  assert.equal(later.question.id, exact.id)
  assert.ok(later.slot >= 15)
})

test('theme-five answers keep canonical indexes, legacy records, backup and regular study filters', async () => {
  const sixChoice = official.find((q) => q.id.endsWith('038'))
  const [added, unseen] = originals
  const legacy = store.recordAnswer(empty, sixChoice.id, sixChoice.correctIndex, true)
  const imported = await store.importStudyData(new Blob([JSON.stringify(legacy)]))
  const shown = engine.prepareQuestion(added)
  assert.equal(shown.choices[shown.correctIndex], added.choices[added.correctIndex])
  const wrongIndex = engine.originalAnswerIndex(shown, (shown.correctIndex + 1) % 4)
  const data = store.toggleFlag(store.recordAnswer(imported, added.id, wrongIndex, false), added.id)
  store.exportStudyData(data)
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(restored.records[sixChoice.id].lastAnswer, sixChoice.correctIndex)
  assert.equal(restored.records[added.id].lastAnswer, wrongIndex)
  const filter = (mode) => [...engine.filterQuestions([sixChoice, added, unseen], restored, { ...config, mode }).map((q) => q.id)]
  assert.deepEqual(filter('all'), [added.id, unseen.id])
  assert.deepEqual(filter('unanswered'), [unseen.id])
  assert.deepEqual(filter('flagged'), [added.id])
  assert.deepEqual(filter('mistakes'), [added.id])
})
