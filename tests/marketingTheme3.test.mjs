import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { loadMarketingModules } from './support/marketingModules.mjs'

const { questions, taxonomy, daily, store, engine, downloads } = await loadMarketingModules()
const theme = 'theme-3-marketing-research'
const selected = questions.filter((q) => q.categoryId === theme)
const official = selected.filter((q) => q.sourceId === 'official-workbook')
const originals = selected.filter((q) => q.sourceId === 'marketing-original')
const empty = store.createEmptyStudyData()
const now = new Date('2026-12-13T00:00:00Z')
const config = { qualificationId: 'marketing', sourceId: 'marketing-original', categoryId: theme, mode: 'all', count: 'all' }

test('theme-three official questions preserve payload, IDs and eligibility with new classifications', () => {
  const payload = official.map(({ marketing: _metadata, ...q }) => q)
  assert.equal(createHash('sha256').update(JSON.stringify(payload)).digest('hex'),
    'd45c8d0c64b519867717ba26351ecddf29cd3e10d9b78ea97279a5152f8f72aa')
  const expected = [
    ['017', 3, 'research-design', 'descriptive'],
    ['018', 4, 'exploratory-methods', 'group-interview'],
    ['019', 4, 'data-collection', 'observation-method'],
    ['020', 4, 'measurement-scales', 'interval'],
    ['021', 4, 'hypothesis-testing', 'null-hypothesis'],
    ['022', 4, 'statistical-analysis', 'mean-comparison'],
  ]
  assert.equal(official.length, expected.length)
  for (const [suffix, choices, concept, subConcept] of expected) {
    const q = official.find((item) => item.id === `marketing-theme-3-${suffix}`)
    assert.equal(q.choices.length, choices)
    assert.equal(q.marketing.difficulty, null)
    assert.equal(q.marketing.concept, concept)
    assert.equal(q.marketing.subConcept, subConcept)
  }
  const session = daily.createDailyCycleSession(official, empty, now, () => 0.5)
  assert.deepEqual([...session.map((q) => q.id)].sort(), expected.slice(1).map(([suffix]) => `marketing-theme-3-${suffix}`))
})

test('35 distinct four-choice originals cover every requested theme-three subtopic', () => {
  assert.equal(selected.length, 41)
  assert.equal(originals.length, 35)
  assert.equal(engine.filterQuestions(questions, empty, config).length, 35)
  const coverage = {}
  for (const q of selected) {
    assert.equal(q.marketing.theme, theme)
    assert.equal(q.marketing.domain, 'marketing-research')
    assert.equal(q.marketing.section, 2)
    assert.ok(taxonomy.marketingConcepts[q.marketing.concept]?.includes(q.marketing.subConcept))
    if (q.sourceKind !== 'original') continue
    assert.match(q.id, /^marketing-original-theme-3-\d{3}$/)
    assert.equal(q.choices.length, 4)
    assert.equal(new Set(q.choices).size, 4)
    assert.ok(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4)
    assert.equal(q.shuffleChoices, true)
    assert.ok(q.marketing.tags.includes(q.marketing.subConcept))
    const subtopics = coverage[q.marketing.concept] ??= []
    subtopics.push(q.marketing.subConcept)
  }
  const counts = Object.fromEntries(Object.entries(coverage).map(([key, items]) => [key, items.length]))
  assert.deepEqual(counts, {
    'research-process': 6, 'research-design': 3, 'exploratory-methods': 4,
    'data-collection': 8, 'measurement-scales': 5, 'hypothesis-testing': 2, 'statistical-analysis': 7,
  })
  for (const [concept, subtopics] of Object.entries(coverage)) {
    const expected = taxonomy.marketingConcepts[concept].filter((topic) => topic !== 'mean-comparison')
    assert.deepEqual([...new Set(subtopics)].sort(), [...expected].sort())
  }
})

test('daily selection admits each new item in the full bank when its review is due', () => {
  for (const q of originals) {
    const data = store.recordAnswer(empty, q.id, (q.correctIndex + 1) % 4, false)
    data.records[q.id].lastAnsweredAt = '2026-12-11T00:00:00Z'
    const cycle = daily.createDailyCycleSession(questions, data, now, () => 0.5)
    assert.equal(cycle.length, 30)
    assert.ok(cycle.some((item) => item.id === q.id), q.id)
  }
})

test('an error on an official question increases priority of new peers at domain, concept and subConcept levels', () => {
  const interval = originals.find((q) => q.marketing.subConcept === 'interval')
  const ordinal = originals.find((q) => q.marketing.subConcept === 'ordinal')
  const causal = originals.find((q) => q.marketing.subConcept === 'causal')
  const data = store.recordAnswer(empty, 'marketing-theme-3-020', 0, false)
  data.records['marketing-theme-3-020'].lastAnsweredAt = '2026-12-12T00:00:00Z'
  const weaknesses = daily.topicWeakness(questions, data, now)
  const weight = (q) => daily.dailyPriority(q, data, now, weaknesses).weight
  assert.ok(weight(interval) > weight(ordinal))
  assert.ok(weight(ordinal) > weight(causal))
  assert.ok(weight(causal) > daily.dailyPriority(causal, data, now).weight)
  const round = [official[3], ...questions.filter((q) => q.categoryId !== theme && q.choices.length === 4).slice(0, 29)]
  const followUp = daily.planFollowUp(round, 0, questions, data, now, () => 0.5)
  assert.equal(followUp.question.id, interval.id)
  assert.ok(followUp.slot >= 15)
})

test('theme-three old IDs and new shuffled answers survive backups and normal mode filters', async () => {
  const [old] = official
  const [added, unanswered] = originals
  const oldData = store.recordAnswer(empty, old.id, old.correctIndex, true)
  const imported = await store.importStudyData(new Blob([JSON.stringify(oldData)]))
  const shown = engine.prepareQuestion(added)
  assert.equal(shown.choices[shown.correctIndex], added.choices[added.correctIndex])
  const answer = engine.originalAnswerIndex(shown, (shown.correctIndex + 1) % 4)
  const data = store.toggleFlag(store.recordAnswer(imported, added.id, answer, false), added.id)
  store.exportStudyData(data)
  const restored = await store.importStudyData(downloads.at(-1))
  assert.equal(restored.records[old.id].lastAnswer, old.correctIndex)
  assert.equal(restored.records[added.id].lastAnswer, answer)
  const filter = (mode) => [...engine.filterQuestions([old, added, unanswered], restored, { ...config, mode }).map((q) => q.id)]
  assert.deepEqual(filter('all'), [added.id, unanswered.id])
  assert.deepEqual(filter('unanswered'), [unanswered.id])
  assert.deepEqual(filter('flagged'), [added.id])
  assert.deepEqual(filter('mistakes'), [added.id])
})
